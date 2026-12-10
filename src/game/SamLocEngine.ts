import { secureShuffle } from './shuffle';

/** Rules engine for the default no-wager Sam Bac ruleset. */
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
  const a23=cards.length===3&&['A','2','3'].every(r=>cards.some(c=>c.rank===r));
  const regular=values.every((v,i)=>i===0||v===values[i-1]+1);
  if (cards.length>=3 && (a23||regular) && !cards.some(c=>c.rank==='2'&&!a23))
    return {type:'straight',cards:sorted,high:a23?1:values.at(-1)!,length:cards.length};
  return null;
}

export function canBeat(next: Combination, previous: Combination): boolean {
  if (next.type==='quad' && previous.type==='single' && previous.cards[0].rank==='2') return true;
  if (next.type==='quad' && previous.type==='pair' && previous.cards.every(c=>c.rank==='2')) return true;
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
  if ([...counts.values()].filter(n=>n>=2).length>=5) return 'five-pairs';
  return null;
}

export function validateBaoMot(playerId:string, players:{id:string;hand:Card[]}[], chosen:Card[]):{valid:boolean;required?:Card;reason?:string} {
  const playerIndex=players.findIndex(p=>p.id===playerId);if(playerIndex<0)return{valid:false,reason:'Player not found.'};
  const targetIndex=players.findIndex(p=>p.id!==playerId&&p.hand.length===1);if(targetIndex<0||chosen.length!==1)return{valid:true};
  if((targetIndex-1+players.length)%players.length!==playerIndex)return{valid:true};
  const player=players[playerIndex];
  const max=[...player.hand].sort((a,b)=>rankValue(b.rank)-rankValue(a.rank))[0];
  if(max&&chosen[0].id!==max.id)return{valid:false,required:max,reason:'The seat before the player reporting one must play their highest single.'};
  return{valid:true};
}
export function calculateSettlement(players:SettlementPlayer[], stake=1, opts:{instant?:boolean;failedSam?:{playerId:string;capturedBy:string};}={}):Settlement {
  if(!Number.isFinite(stake)||stake<0)throw new Error('Diem luyen tap khong hop le.');
  const winner=players.find(p=>p.winner);if(!winner&&!opts.failedSam)return players.map(p=>({id:p.id,delta:0,reasons:['Van chua co nguoi thang']}));
  const deltas=new Map(players.map(p=>[p.id,0]));const reasons=new Map(players.map(p=>[p.id,[] as string[]]));
  if(opts.failedSam){const loser=players.find(p=>p.id===opts.failedSam!.playerId),catcher=players.find(p=>p.id===opts.failedSam!.capturedBy);if(loser&&catcher&&loser.id!==catcher.id){const amount=20*stake*(players.length-1);deltas.set(loser.id,-amount);deltas.set(catcher.id,amount);reasons.get(loser.id)!.push('Failed Sam');reasons.get(catcher.id)!.push('Blocked Sam');return players.map(p=>({id:p.id,delta:deltas.get(p.id)!,reasons:reasons.get(p.id)!}))}}
  if(!winner)return players.map(p=>({id:p.id,delta:0,reasons:['No winner']}));
  for(const p of players){if(p.id===winner.id)continue;const count=p.remaining.length,cong=count===10,twos=p.remaining.filter(c=>c.rank==='2').length,rankCounts=new Map<Rank,number>();for(const card of p.remaining)rankCounts.set(card.rank,(rankCounts.get(card.rank)||0)+1);const quads=[...rankCounts.values()].filter(n=>n===4).length;let loss=opts.instant?20*stake:cong?15*stake:count*stake;const why=[opts.instant?'Thang trang':cong?'Cong':`${count} la`];if(!opts.instant){loss+=twos*5*stake+quads*10*stake;if(twos)why.push(`Thoi ${twos} la 2`);if(quads)why.push('Thoi tu quy')}deltas.set(p.id,-loss);deltas.set(winner.id,(deltas.get(winner.id)||0)+loss);reasons.get(p.id)!.push(...why)}
  return players.map(p=>({id:p.id,delta:deltas.get(p.id)!,reasons:reasons.get(p.id)!}));
}
