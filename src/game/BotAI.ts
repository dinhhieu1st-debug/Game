import {canBeat,getCombinationType,RANKS,type Card,type Combination} from './SamLocEngine';
import {canTienLenBeat,getTienLenCombination,type TienLenCombo} from './TienLenEngine';

const LOW_STRAIGHT_RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

function collectSamCandidates(hand: Card[]): Card[][] {
  const candidates: Card[][] = [];
  for (const c of hand) candidates.push([c]);
  const byRank = new Map<string, Card[]>();
  for (const c of hand) byRank.set(c.rank, [...(byRank.get(c.rank) || []), c]);
  for (const group of byRank.values()) {
    if (group.length >= 2) candidates.push(group.slice(0, 2));
    if (group.length >= 3) candidates.push(group.slice(0, 3));
    if (group.length >= 4) candidates.push(group.slice(0, 4));
  }
  // Standard straights (3..A) using one representative per rank
  const uniqueStandard = RANKS.slice(0, 12).map(r => byRank.get(r)?.[0]).filter((c): c is Card => !!c);
  for (let i = 0; i < uniqueStandard.length; i++) {
    for (let j = i + 2; j < uniqueStandard.length; j++) {
      const slice = uniqueStandard.slice(i, j + 1);
      if (getCombinationType(slice)?.type === 'straight') candidates.push(slice);
    }
  }
  // Low straights starting at A or 2 (A-2-3..., 2-3-4...)
  const uniqueLow = LOW_STRAIGHT_RANKS.slice(0, 12).map(r => byRank.get(r)?.[0]).filter((c): c is Card => !!c);
  for (let i = 0; i < uniqueLow.length; i++) {
    if (uniqueLow[i].rank !== 'A' && uniqueLow[i].rank !== '2') continue;
    for (let j = i + 2; j < uniqueLow.length; j++) {
      const slice = uniqueLow.slice(i, j + 1);
      if (getCombinationType(slice)?.type === 'straight') candidates.push(slice);
    }
  }
  return candidates;
}

/** A deterministic, conservative practice bot that obeys Sam Bac rules including Bao Mot and no finishing with 2. */
export function chooseBotPlay(hand:Card[],table:Combination|null,opponentCounts:number[],nextOpponentHasOne=false):Card[]|null {
  const candidates = collectSamCandidates(hand);
  const highestRank = hand.reduce((best, card) => RANKS.indexOf(card.rank) > RANKS.indexOf(best.rank) ? card : best, hand[0])?.rank;

  const legal = candidates
    .map(cards => ({ cards, combo: getCombinationType(cards) }))
    .filter((x): x is { cards: Card[]; combo: Combination } => {
      if (!x.combo) return false;
      if (table && !canBeat(x.combo, table)) return false;
      // Cannot finish with pure 2s (single/pair/triple/quad of 2) in Sam Bac; low straights like A-2-3 are allowed
      if (x.cards.length === hand.length && x.combo.type !== 'straight' && x.cards.every(c => c.rank === '2')) return false;
      // Must play highest single when next opponent has 1 card
      if (nextOpponentHasOne && x.combo.type === 'single' && x.cards[0].rank !== highestRank) return false;
      return true;
    });

  if (!legal.length) return null;
  legal.sort((a, b) => a.cards.length - b.cards.length || a.combo.high - b.combo.high);
  const urgent = nextOpponentHasOne || opponentCounts.some(n => n <= 1);
  return urgent && legal.length > 1 ? legal.at(-1)!.cards : legal[0].cards;
}

/** Find a compact legal practice move using the same rule engines as online play. */
export function choosePracticePlay(
  hand:Card[],
  gameType:'sam'|'tienlen',
  table:Combination|TienLenCombo|null,
  opts:{ opponentCounts?: number[]; nextOpponentHasOne?: boolean } = {}
):Card[]|null {
  if (gameType === 'sam') {
    return chooseBotPlay(hand, table as Combination|null, opts.opponentCounts || [], !!opts.nextOpponentHasOne);
  }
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
