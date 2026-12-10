/** Default no-wager Tiến Lên Miền Nam rules. Server code owns turn and hand state. */
import type { Card, Rank, Suit } from './SamLocEngine';

export type TienLenComboKind = 'single' | 'pair' | 'triple' | 'straight' | 'pair-run' | 'quad';
export type TienLenCombo = { type: TienLenComboKind; cards: Card[]; high: number; length: number; highSuit: number };
export type TienLenRules = {
  minStraight: number;
  minPairRun: number;
  threePairRunCutsSingleTwo: boolean;
  fourPairRunCutsQuad: boolean;
  fourPairRunCutsTwoPair: boolean;
};

export const DEFAULT_TIEN_LEN_RULES: TienLenRules = {
  minStraight: 3,
  minPairRun: 3,
  threePairRunCutsSingleTwo: true,
  fourPairRunCutsQuad: true,
  fourPairRunCutsTwoPair: true,
};

const RANKS: Rank[] = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const SUITS: Suit[] = ['spades','clubs','diamonds','hearts'];
const suitValue = (suit: Suit) => SUITS.indexOf(suit);
const rankValue = (rank: Rank) => RANKS.indexOf(rank);
const sortCards = (cards: Card[]) => [...cards].sort((a,b) => rankValue(a.rank)-rankValue(b.rank) || suitValue(a.suit)-suitValue(b.suit));

export function getTienLenCombination(cards: Card[], rules = DEFAULT_TIEN_LEN_RULES): TienLenCombo | null {
  if (!cards.length || new Set(cards.map(card => card.id)).size !== cards.length) return null;
  const sorted = sortCards(cards);
  const ranks = sorted.map(card => rankValue(card.rank));
  const highCard = sorted.reduce((best, card) => rankValue(card.rank) > rankValue(best.rank) || (card.rank === best.rank && suitValue(card.suit) > suitValue(best.suit)) ? card : best);
  const result = (type: TienLenComboKind, high: number, length = cards.length): TienLenCombo => ({ type, cards: sorted, high, length, highSuit: suitValue(highCard.suit) });

  if (cards.length === 1) return result('single', ranks[0]);
  if (sorted.every(card => card.rank === sorted[0].rank)) {
    if (cards.length === 2) return result('pair', ranks[0]);
    if (cards.length === 3) return result('triple', ranks[0]);
    if (cards.length === 4) return result('quad', ranks[0]);
    return null;
  }

  if (cards.length >= rules.minStraight && !cards.some(card => card.rank === '2') && ranks.every((rank, i) => i === 0 || rank === ranks[i-1] + 1)) {
    return result('straight', ranks.at(-1)!);
  }

  if (cards.length >= rules.minPairRun * 2 && cards.length % 2 === 0 && !cards.some(card => card.rank === '2')) {
    const counts = new Map<Rank, number>();
    for (const card of cards) counts.set(card.rank, (counts.get(card.rank) || 0) + 1);
    const pairRanks = [...counts].filter(([,count]) => count === 2).map(([rank]) => rankValue(rank)).sort((a,b) => a-b);
    if (pairRanks.length * 2 === cards.length && pairRanks.every((rank, i) => i === 0 || rank === pairRanks[i-1] + 1)) {
      return result('pair-run', pairRanks.at(-1)!, pairRanks.length);
    }
  }
  return null;
}

export function canTienLenBeat(next: TienLenCombo, previous: TienLenCombo, rules = DEFAULT_TIEN_LEN_RULES): boolean {
  const pairOfTwos = previous.type === 'pair' && previous.cards.every(card => card.rank === '2');
  const singleTwo = previous.type === 'single' && previous.cards[0].rank === '2';
  if (next.type === 'quad' && (singleTwo || pairOfTwos)) return true;
  if (next.type === 'pair-run' && next.length === 3 && singleTwo && rules.threePairRunCutsSingleTwo) return true;
  if (next.type === 'pair-run' && next.length >= 4 && pairOfTwos && rules.fourPairRunCutsTwoPair) return true;
  if (next.type === 'pair-run' && next.length >= 4 && previous.type === 'quad' && rules.fourPairRunCutsQuad) return true;
  if (next.type !== previous.type || next.length !== previous.length) return false;
  return next.high > previous.high || (next.high === previous.high && next.highSuit > previous.highSuit);
}

export function validateTienLenPlay(hand: Card[], chosen: Card[], previous: TienLenCombo | null, openingCard: Card | null, rules = DEFAULT_TIEN_LEN_RULES): { valid: boolean; combo?: TienLenCombo; error?: string } {
  if (!chosen.length) return { valid: false, error: 'Chọn lá bài muốn đánh.' };
  const owned = new Set(hand.map(card => card.id));
  if (chosen.some(card => !owned.has(card.id))) return { valid: false, error: 'Có lá bài không thuộc bài của bạn.' };
  const combo = getTienLenCombination(chosen, rules);
  if (!combo) return { valid: false, error: 'Các lá đã chọn chưa tạo thành bộ Tiến Lên hợp lệ.' };
  if (!previous && openingCard && !chosen.some(card => card.id === openingCard.id)) return { valid: false, error: 'Nước mở đầu phải có lá bài thấp nhất của ván.' };
  if (previous && !canTienLenBeat(combo, previous, rules)) return { valid: false, error: 'Bộ bài chưa chặn được bài trên bàn.' };
  return { valid: true, combo };
}

export function lowestTienLenCard(cards: Card[]): Card | null {
  return cards.length ? sortCards(cards)[0] : null;
}

export function calculateTienLenPoints(winnerId: string, hands: Record<string, Card[]>): { id: string; delta: number; cardsLeft: number }[] {
  const losers = Object.entries(hands).filter(([id]) => id !== winnerId);
  const earned = losers.reduce((sum, [, cards]) => sum + cards.length, 0);
  return Object.entries(hands).map(([id, cards]) => ({ id, delta: id === winnerId ? earned : -cards.length, cardsLeft: cards.length }));
}
