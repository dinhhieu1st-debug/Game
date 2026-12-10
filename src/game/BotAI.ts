import {canBeat,getCombinationType,type Card,type Combination} from './SamLocEngine';
import {canTienLenBeat,getTienLenCombination,type TienLenCombo} from './TienLenEngine';



/** A deterministic, conservative practice bot: uses the smallest legal response. */

export function chooseBotPlay(hand:Card[],table:Combination|null,opponentCounts:number[]):Card[]|null {

  const candidates:Card[][]=[];

  for(const c of hand)candidates.push([c]);

  const byRank=new Map<string,Card[]>();for(const c of hand)byRank.set(c.rank,[...(byRank.get(c.rank)||[]),c]);

  for(const group of byRank.values()){if(group.length>=2)candidates.push(group.slice(0,2));if(group.length>=3)candidates.push(group.slice(0,3));if(group.length>=4)candidates.push(group.slice(0,4))}

  const ordered=[...hand].sort((a,b)=>['3','4','5','6','7','8','9','10','J','Q','K','A','2'].indexOf(a.rank)-['3','4','5','6','7','8','9','10','J','Q','K','A','2'].indexOf(b.rank));

  for(let i=0;i<ordered.length;i++)for(let j=i+2;j<ordered.length;j++){const group=ordered.slice(i,j+1);if(group.length<=10&&getCombinationType(group)?.type==='straight')candidates.push(group)}

  const legal=candidates.map(cards=>({cards,combo:getCombinationType(cards)})).filter((x):x is {cards:Card[];combo:Combination}=>!!x.combo&&(!table||canBeat(x.combo,table)));

  if(!legal.length)return null;

  legal.sort((a,b)=>a.cards.length-b.cards.length||a.combo.high-b.combo.high);

  const urgent=opponentCounts.some(n=>n<=1);return urgent&&legal.length>1?legal.at(-1)!.cards:legal[0].cards;

}

/** Find a compact legal practice move using the same rule engines as online play. */
export function choosePracticePlay(hand:Card[], gameType:'sam'|'tienlen', table:Combination|TienLenCombo|null):Card[]|null {
  if (gameType === 'sam') return chooseBotPlay(hand, table as Combination|null, []);
  const legal:{cards:Card[]; combo:TienLenCombo}[]=[];
  // Practice hands contain at most 13 cards, so this bounded search is at most 8191 subsets.
  for (let mask=1; mask < (1 << hand.length); mask++) {
    const cards=hand.filter((_, index)=>(mask & (1 << index)) !== 0);
    const combo=getTienLenCombination(cards);
    if (combo && (!table || canTienLenBeat(combo, table as TienLenCombo))) legal.push({cards,combo});
  }
  legal.sort((a,b)=>a.cards.length-b.cards.length||a.combo.high-b.combo.high||a.combo.highSuit-b.combo.highSuit);
  return legal[0]?.cards ?? null;
}
