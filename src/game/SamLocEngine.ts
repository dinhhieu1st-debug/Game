import { secureShuffle } from './shuffle';

/** Rules engine for the default no-wager Sam Bac ruleset (sam-bac-v2). */
export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';
export type Rank = '3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K'|'A'|'2';
export type Card = { rank: Rank; suit: Suit; id: string };
export type ComboType = 'single'|'pair'|'triple'|'straight'|'quad';
export type Combination = { type: ComboType; cards: Card[]; high: number; length: number };
export type WinKind = 'dragon'|'four-twos'|'same-color'|'three-triples'|'five-pairs';
export type SettlementPlayer = { id: string; remaining: Card[]; winner?: boolean; capturedTwos?: number; capturedQuads?: number };
export type Settlement = { id: string; delta: number; reasons: string[] }[];

export const RANKS: Rank[] = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
export const SUITS: Suit[] = ['clubs','diamonds','hearts','spades'];
const rankValue = (rank: Rank) => RANKS.indexOf(rank);

/** Straight sequence order where A=0, 2=1, 3=2, ..., K=12, A_high=13. */
const LOW_STRAIGHT_ORDER: Rank[] = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

export function createDeck(): Card[] {
  return RANKS.flatMap(rank => SUITS.map(suit => ({rank, suit, id:`${rank}-${suit}`})));
}

export function shuffle<T>(items: T[], random?: () => number): T[] {
  if (!random) return secureShuffle(items);
  const result = [...items];
  for (let i=result.length-1; i>0; i--) {
    const j=Math.floor(random()*(i+1)); [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

export function getCombinationType(cards: Card[]): Combination | null {
  if (!cards.length || new Set(cards.map(c=>c.id)).size!==cards.length) return null;
  const sorted=[...cards].sort((a,b)=>rankValue(a.rank)-rankValue(b.rank));
  const values=sorted.map(c=>rankValue(c.rank));
  if (cards.length===1) return {type:'single',cards:sorted,high:values[0],length:1};
  if (sorted.every(c=>c.rank===sorted[0].rank)) {
    if (cards.length===2) return {type:'pair',cards:sorted,high:values[0],length:2};
    if (cards.length===3) return {type:'triple',cards:sorted,high:values[0],length:3};
    if (cards.length===4) return {type:'quad',cards:sorted,high:values[0],length:4};
    return null;
  }
  if (cards.length>=3) {
    // 1. Standard straight (3..A, no 2)
    if (!cards.some(c=>c.rank==='2') && values.every((v,i)=>i===0||v===values[i-1]+1)) {
      return {type:'straight',cards:sorted,high:values.at(-1)! + 2,length:cards.length};
    }
    // 2. Low straight containing 2 (A-2-3..., or 2-3-4..., never wrapping K-A-2)
    if (cards.some(c=>c.rank==='2') && !cards.some(c=>c.rank==='K' && cards.some(x=>x.rank==='A'))) {
      const lowSorted=[...cards].sort((a,b)=>LOW_STRAIGHT_ORDER.indexOf(a.rank)-LOW_STRAIGHT_ORDER.indexOf(b.rank));
      const lowVals=lowSorted.map(c=>LOW_STRAIGHT_ORDER.indexOf(c.rank));
      if (lowVals.every((v,i)=>i===0||v===lowVals[i-1]+1) && (lowVals[0]===0 || lowVals[0]===1)) {
        // High rank aligned on the same scale as standard straights (3->2, 4->3, ..., A_high->13)
        return {type:'straight',cards:lowSorted,high:lowVals.at(-1)!,length:cards.length};
      }
    }
  }
  return null;
}

export function canBeat(next: Combination, previous: Combination): boolean {
  // In standard Sam Bac, one quad cuts one single 2 (not a pair of 2s).
  if (next.type==='quad' && previous.type==='single' && previous.cards[0].rank==='2') return true;
  if (next.type==='quad' && previous.type==='quad') return next.high>previous.high;
  return next.type===previous.type && next.length===previous.length && next.high>previous.high;
}

export function checkInstantWin(hand: Card[]): WinKind | null {
  if (hand.length!==10) return null;
  const c=getCombinationType(hand);
  if (c?.type==='straight'&&c.length===10) return 'dragon';
  if (hand.filter(x=>x.rank==='2').length===4) return 'four-twos';
  if (hand.every(x=>x.suit==='hearts'||x.suit==='diamonds')||hand.every(x=>x.suit==='clubs'||x.suit==='spades')) return 'same-color';
  const counts=new Map<Rank,number>();hand.forEach(x=>counts.set(x.rank,(counts.get(x.rank)||0)+1));
  if ([...counts.values()].filter(n=>n>=3).length>=3) return 'three-triples';
  const totalPairs=[...counts.values()].reduce((sum,n)=>sum+Math.floor(n/2),0);
  if (totalPairs>=5) return 'five-pairs';
  return null;
}

export function validateBaoMot(playerId:string, players:{id:string;hand:Card[]}[], chosen:Card[]):{valid:boolean;required?:Card;reason?:string} {
  const playerIndex=players.findIndex(p=>p.id===playerId);if(playerIndex<0)return{valid:false,reason:'Không tìm thấy người chơi.'};
  const nextIndex=(playerIndex+1)%players.length;
  const nextPlayer=players[nextIndex];
  if(!nextPlayer||nextPlayer.id===playerId||nextPlayer.hand.length!==1||chosen.length!==1)return{valid:true};
  const player=players[playerIndex];
  const max=[...player.hand].sort((a,b)=>rankValue(b.rank)-rankValue(a.rank))[0];
  if(max&&chosen[0].rank!==max.rank)return{valid:false,required:max,reason:'Người kế tiếp còn 1 lá: khi đánh lẻ phải đánh lá lớn nhất.'};
  return{valid:true};
}

export function calculateSettlement(players:SettlementPlayer[], stake=1, opts:{instant?:boolean;failedSam?:{playerId:string;capturedBy:string};}={}):Settlement {
  if(!Number.isFinite(stake)||stake<0)throw new Error('Điểm luyện tập không hợp lệ.');
  const winner=players.find(p=>p.winner);if(!winner&&!opts.failedSam)return players.map(p=>({id:p.id,delta:0,reasons:['Ván chưa có người thắng']}));
  const deltas=new Map(players.map(p=>[p.id,0]));const reasons=new Map(players.map(p=>[p.id,[] as string[]]));
  if(opts.failedSam){const loser=players.find(p=>p.id===opts.failedSam!.playerId),catcher=players.find(p=>p.id===opts.failedSam!.capturedBy);if(loser&&catcher&&loser.id!==catcher.id){const amount=20*stake*(players.length-1);deltas.set(loser.id,-amount);deltas.set(catcher.id,amount);reasons.get(loser.id)!.push('Báo Sâm thất bại');reasons.get(catcher.id)!.push('Chặn Sâm thành công');return players.map(p=>({id:p.id,delta:deltas.get(p.id)!,reasons:reasons.get(p.id)!}))}}
  if(!winner)return players.map(p=>({id:p.id,delta:0,reasons:['Ván chưa có người thắng']}));
  reasons.get(winner.id)!.push(opts.instant?'Thắng trắng':'Về nhất');
  for(const p of players){if(p.id===winner.id)continue;const count=p.remaining.length,cong=count===10,twos=p.remaining.filter(c=>c.rank==='2').length,rankCounts=new Map<Rank,number>();for(const card of p.remaining)rankCounts.set(card.rank,(rankCounts.get(card.rank)||0)+1);const quads=[...rankCounts.values()].filter(n=>n===4).length;let loss=opts.instant?20*stake:cong?15*stake:count*stake;const why=[opts.instant?'Thua tới trắng':cong?'Cóng (10 lá)':`Còn ${count} lá`];if(!opts.instant){loss+=twos*5*stake+quads*10*stake;if(twos)why.push(`Thối ${twos} lá 2`);if(quads)why.push('Thối tứ quý')}deltas.set(p.id,-loss);deltas.set(winner.id,(deltas.get(winner.id)||0)+loss);reasons.get(p.id)!.push(...why)}
  return players.map(p=>({id:p.id,delta:deltas.get(p.id)!,reasons:reasons.get(p.id)!}));
}
