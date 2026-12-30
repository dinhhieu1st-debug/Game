/** Default no-wager Tiến Lên Miền Nam rules (tienlen-mien-nam-v2). Server code owns turn and hand state. */
import type { Card, Rank, Suit } from './SamLocEngine';

export type TienLenComboKind = 'single' | 'pair' | 'triple' | 'straight' | 'pair-run' | 'quad';
export type TienLenCombo = { type: TienLenComboKind; cards: Card[]; high: number; length: number; highSuit: number };
export type TienLenInstantWin = 'dragon' | 'four-twos' | 'five-pair-run' | 'six-pairs';
export type TienLenRules = {
  minStraight: number;
  minPairRun: number;
  threePairRunCutsSingleTwo: boolean;
  quadCutsThreePairRun: boolean;
  fourPairRunCutsSingleTwo: boolean;
  fourPairRunCutsQuad: boolean;
  fourPairRunCutsTwoPair: boolean;
  fourPairRunCutsThreePairRun: boolean;
};

export const DEFAULT_TIEN_LEN_RULES: TienLenRules = {
  minStraight: 3,
  minPairRun: 3,
  threePairRunCutsSingleTwo: true,
  quadCutsThreePairRun: true,
  fourPairRunCutsSingleTwo: true,
  fourPairRunCutsQuad: true,
  fourPairRunCutsTwoPair: true,
  fourPairRunCutsThreePairRun: true,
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
  const threePairRun = previous.type === 'pair-run' && previous.length === 3;

  if (next.type === 'quad') {
    if (singleTwo || pairOfTwos) return true;
    if (threePairRun && rules.quadCutsThreePairRun) return true;
  }
  if (next.type === 'pair-run' && next.length === 3 && singleTwo && rules.threePairRunCutsSingleTwo) return true;
  if (next.type === 'pair-run' && next.length >= 4) {
    if (singleTwo && rules.fourPairRunCutsSingleTwo) return true;
    if (pairOfTwos && rules.fourPairRunCutsTwoPair) return true;
    if (threePairRun && rules.fourPairRunCutsThreePairRun) return true;
    if (previous.type === 'quad' && rules.fourPairRunCutsQuad) return true;
  }
  if (next.type !== previous.type || next.length !== previous.length) return false;
  return next.high > previous.high || (next.high === previous.high && next.highSuit > previous.highSuit);
}

export function checkTienLenInstantWin(hand: Card[]): TienLenInstantWin | null {
  if (hand.length !== 13) return null;
  const counts = new Map<Rank, number>();
  for (const card of hand) counts.set(card.rank, (counts.get(card.rank) || 0) + 1);
  // Sảnh rồng 12 lá (3..A)
  if (RANKS.slice(0, 12).every(rank => (counts.get(rank) || 0) >= 1)) return 'dragon';
  // Tứ quý 2
  if ((counts.get('2') || 0) === 4) return 'four-twos';
  // 5 đôi thông (không chứa 2)
  const pairRanks = RANKS.slice(0, 12).filter(rank => (counts.get(rank) || 0) >= 2).map(rankValue);
  let consecutive = 0, maxConsecutive = 0;
  for (let i = 0; i < pairRanks.length; i++) {
    consecutive = i > 0 && pairRanks[i] === pairRanks[i - 1] + 1 ? consecutive + 1 : 1;
    if (consecutive > maxConsecutive) maxConsecutive = consecutive;
  }
  if (maxConsecutive >= 5) return 'five-pair-run';
  // 6 đôi (tứ quý tính là 2 đôi)
  const totalPairs = [...counts.values()].reduce((sum, count) => sum + Math.floor(count / 2), 0);
  if (totalPairs >= 6) return 'six-pairs';
  return null;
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

export function calculateTienLenPoints(
  winnerId: string,
  hands: Record<string, Card[]>,
  opts: { instant?: TienLenInstantWin | null } = {}
): { id: string; delta: number; cardsLeft: number; reasons: string[] }[] {
  const instantLabels: Record<TienLenInstantWin, string> = {
    dragon: 'Sảnh rồng',
    'four-twos': 'Tứ quý 2',
    'five-pair-run': '5 đôi thông',
    'six-pairs': '6 đôi',
  };
  let totalWon = 0;
  const rows: { id: string; delta: number; cardsLeft: number; reasons: string[] }[] = [];
  for (const [id, cards] of Object.entries(hands)) {
    if (id === winnerId) continue;
    const count = cards.length;
    const reasons: string[] = [];
    let loss = count;
    if (opts.instant) {
      loss = 26;
      reasons.push(`Thua tới trắng (${instantLabels[opts.instant]})`);
    } else {
      if (count === 13) {
        loss = 26;
        reasons.push('Cóng (13 lá)');
      } else {
        reasons.push(`Còn ${count} lá`);
      }
      const blackTwos = cards.filter(c => c.rank === '2' && (c.suit === 'spades' || c.suit === 'clubs')).length;
      const redTwos = cards.filter(c => c.rank === '2' && (c.suit === 'diamonds' || c.suit === 'hearts')).length;
      const rankCounts = new Map<Rank, number>();
      for (const card of cards) rankCounts.set(card.rank, (rankCounts.get(card.rank) || 0) + 1);
      const quads = [...rankCounts.values()].filter(n => n === 4).length;
      if (blackTwos) { loss += blackTwos * 3; reasons.push(`Thối ${blackTwos} heo đen`); }
      if (redTwos) { loss += redTwos * 6; reasons.push(`Thối ${redTwos} heo đỏ`); }
      if (quads) { loss += quads * 8; reasons.push(`Thối ${quads} tứ quý`); }
    }
    totalWon += loss;
    rows.push({ id, delta: -loss, cardsLeft: count, reasons });
  }
  return [
    { id: winnerId, delta: totalWon, cardsLeft: hands[winnerId]?.length || 0, reasons: [opts.instant ? `Tới trắng (${instantLabels[opts.instant]})` : 'Về nhất'] },
    ...rows,
  ];
}
