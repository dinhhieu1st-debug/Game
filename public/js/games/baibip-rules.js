import { registerGame, shuffleArr } from '../game-registry.js'

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const SUITS = ['♠', '♥', '♦', '♣']

registerGame('baibip', {
  name: 'Bài Bịp',
  min: 2,
  max: 4,
  category: 'card',
  anyTurn: true,
  help: 'Đánh 1–4 lá bài úp và tuyên bố giá trị theo vòng (A → K). Người khác có thể Tố Bịp để lật bài vừa đánh: nếu nói dối người đánh ôm cả chồng bài; nếu thật người tố ôm chồng bài. Hết bài trước là thắng!',
  create(first, n) {
    const deck = []
    for (const r of RANKS) for (const s of SUITS) deck.push(r + s)
    const shuffled = shuffleArr(deck)
    const hands = Array.from({ length: n }, () => [])
    shuffled.forEach((c, i) => hands[i % n].push(c))
    return {
      hands,
      pile: [],
      rankIdx: 0,
      lastPlay: null,
      lastReveal: null,
      turn: first
    }
  },
  view(g, p) {
    const { hands, pile, lastPlay, ...rest } = g
    return {
      ...rest,
      hand: hands[p] || [],
      counts: hands.map(h => h.length),
      pileCount: pile.length,
      lastPlay: lastPlay ? { p: lastPlay.p, count: lastPlay.cards.length, rank: lastPlay.rank } : null,
      requiredRank: RANKS[g.rankIdx]
    }
  },
  move(g, p, action, check, finish) {
    if (action.op === 'bluff') {
      check(g.lastPlay && g.lastPlay.p !== p, 'Không thể tố lúc này')
      const { p: actor, cards, rank } = g.lastPlay
      const liar = cards.some(c => c.slice(0, -1) !== rank)
      const loser = liar ? actor : p
      g.hands[loser].push(...g.pile)
      g.lastReveal = { actor, challenger: p, rank, cards, liar, loser }
      g.pile = []
      g.lastPlay = null
      if (!liar && g.hands[actor].length === 0) {
        g.score[actor] = 1
        return finish(g, actor, 'Tố sai · đối thủ đã hết bài')
      }
      g.turn = liar ? p : actor
      return 'keepTurn'
    }

    if (action.op === 'accept') {
      check(g.lastPlay && g.hands[g.lastPlay.p].length === 0 && g.lastPlay.p !== p, 'Không có lượt hết bài để xác nhận')
      g.score[g.lastPlay.p] = 1
      return finish(g, g.lastPlay.p, 'Đã đánh hết bài không bị tố')
    }

    check(p === g.turn, 'Chưa đến lượt bạn')
    // If previous player had 0 cards and nobody challenged before next turn, previous player wins!
    if (g.lastPlay && g.hands[g.lastPlay.p].length === 0) {
      g.score[g.lastPlay.p] = 1
      return finish(g, g.lastPlay.p, 'Đã đánh hết bài không bị tố')
    }

    check(action.op === 'play' && Array.isArray(action.indices), 'Hãy chọn 1–4 lá bài để đánh úp')
    const uniq = [...new Set(action.indices)].sort((a, b) => b - a)
    check(uniq.length >= 1 && uniq.length <= 4, 'Chọn từ 1 đến 4 lá')
    const hand = g.hands[p]
    for (const idx of uniq) check(Number.isInteger(idx) && idx >= 0 && idx < hand.length, 'Lá bài không hợp lệ')

    const played = uniq.map(idx => hand.splice(idx, 1)[0])
    const rank = RANKS[g.rankIdx]
    g.pile.push(...played)
    g.lastPlay = { p, cards: played, rank }
    g.lastReveal = null
    g.rankIdx = (g.rankIdx + 1) % RANKS.length
    g.turn = (p + 1) % g.n
    return 'keepTurn'
  },
  onTimeout(g, finish) {
    if (g.lastPlay && g.hands[g.lastPlay.p].length === 0) {
      g.score[g.lastPlay.p] = 1
      finish(g, g.lastPlay.p, 'Hết cửa sổ tố · người đánh hết bài thắng')
      return true
    }
    return false
  }
})
