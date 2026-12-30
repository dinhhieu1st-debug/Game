import { registerGame, shuffleArr } from '../game-registry.js'

const SUITS = ['s', 'h', 'd', 'c']
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]

function newDeck() {
  const d = []
  for (const s of SUITS) for (const r of RANKS) d.push({ r, s })
  return shuffleArr(d)
}

export function evaluate5(cards) {
  const ranks = cards.map(c => c.r).sort((a, b) => b - a)
  const flush = cards.every(c => c.s === cards[0].s)
  const counts = new Map()
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1)
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])

  let straightHigh = 0
  if (counts.size === 5) {
    if (ranks[0] - ranks[4] === 4) straightHigh = ranks[0]
    else if (ranks[0] === 14 && ranks[1] === 5 && ranks[4] === 2) straightHigh = 5
  }

  let cat = 0
  let tb = ranks
  if (flush && straightHigh) { cat = 8; tb = [straightHigh] }
  else if (groups[0][1] === 4) { cat = 7; tb = [groups[0][0], groups[1][0]] }
  else if (groups[0][1] === 3 && groups[1][1] === 2) { cat = 6; tb = [groups[0][0], groups[1][0]] }
  else if (flush) { cat = 5; tb = ranks }
  else if (straightHigh) { cat = 4; tb = [straightHigh] }
  else if (groups[0][1] === 3) { cat = 3; tb = [groups[0][0], ...groups.slice(1).map(x => x[0])] }
  else if (groups[0][1] === 2 && groups[1][1] === 2) { cat = 2; tb = [groups[0][0], groups[1][0], groups[2][0]] }
  else if (groups[0][1] === 2) { cat = 1; tb = [groups[0][0], ...groups.slice(1).map(x => x[0])] }

  return [cat, ...tb]
}

export function compareScores(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function evaluateBest(cards) {
  let best = null
  const n = cards.length
  for (let a = 0; a < n - 4; a++)
    for (let b = a + 1; b < n - 3; b++)
      for (let c = b + 1; c < n - 2; c++)
        for (let d = c + 1; d < n - 1; d++)
          for (let e = d + 1; e < n; e++) {
            const sc = evaluate5([cards[a], cards[b], cards[c], cards[d], cards[e]])
            if (!best || compareScores(sc, best) > 0) best = sc
          }
  return best
}

const HAND_NAMES = ['Mậu thầu', 'Một đôi', 'Hai đôi', 'Sám cô', 'Sảnh', 'Thùng', 'Cù lũ', 'Tứ quý', 'Thùng phá sảnh']

function nextActive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (!g.folded[idx] && !g.allin[idx] && g.chips[idx] >= 0) return idx
  }
  return -1
}

function resolveShowdown(g, finish) {
  while (g.board.length < 5) g.board.push(g.deck.pop())
  g.street = 'showdown'
  const contenders = []
  for (let i = 0; i < g.n; i++) {
    if (!g.folded[i]) contenders.push({ p: i, sc: evaluateBest([...g.hands[i], ...g.board]) })
  }
  // Side-pot distribution by contribution levels
  const levels = [...new Set(g.contrib.filter(c => c > 0))].sort((a, b) => a - b)
  let prev = 0
  const won = Array(g.n).fill(0)
  for (const lvl of levels) {
    let slice = 0
    for (let i = 0; i < g.n; i++) {
      if (g.contrib[i] > prev) slice += Math.min(g.contrib[i], lvl) - prev
    }
    const elig = contenders.filter(x => g.contrib[x.p] >= lvl)
    if (elig.length && slice > 0) {
      let best = elig[0].sc
      for (const x of elig) if (compareScores(x.sc, best) > 0) best = x.sc
      const winners = elig.filter(x => compareScores(x.sc, best) === 0)
        .sort((a, b) => ((a.p - g.dealer - 1 + g.n) % g.n) - ((b.p - g.dealer - 1 + g.n) % g.n))
      const share = Math.floor(slice / winners.length)
      let rem = slice - share * winners.length
      for (const w of winners) {
        won[w.p] += share + (rem > 0 ? 1 : 0)
        if (rem > 0) rem--
      }
    }
    prev = lvl
  }
  for (let i = 0; i < g.n; i++) g.chips[i] += won[i]
  g.score = [...g.chips]
  const maxWon = Math.max(...won)
  const topWinners = won.map((v, i) => [v, i]).filter(([v]) => v === maxWon).map(([, i]) => i)
  const bestHand = contenders.find(x => x.p === topWinners[0])
  const label = bestHand ? HAND_NAMES[bestHand.sc[0]] : ''
  return finish(g, topWinners.length === 1 ? topWinners[0] : topWinners, 'Showdown · ' + label)
}

function advanceStreet(g, finish) {
  const alive = g.folded.map((f, i) => !f ? i : -1).filter(i => i >= 0)
  if (alive.length === 1) {
    const w = alive[0]
    g.chips[w] += g.pot
    g.score = [...g.chips]
    return finish(g, w, 'Đối thủ bỏ bài')
  }
  const canAct = alive.filter(i => !g.allin[i])
  if (g.street === 'river' || canAct.length <= 1) {
    return resolveShowdown(g, finish)
  }
  if (g.street === 'preflop') {
    g.board.push(g.deck.pop(), g.deck.pop(), g.deck.pop())
    g.street = 'flop'
  } else if (g.street === 'flop') {
    g.board.push(g.deck.pop())
    g.street = 'turn'
  } else if (g.street === 'turn') {
    g.board.push(g.deck.pop())
    g.street = 'river'
  }
  g.bets.fill(0)
  g.currentBet = 0
  g.minRaise = g.bb
  g.acted = g.folded.map((f, i) => f || g.allin[i])
  g.turn = nextActive(g, g.dealer)
}

registerGame('poker', {
  name: 'Poker · Texas Hold’em',
  min: 2,
  max: 6,
  category: 'card',
  help: 'Mỗi người nhận 2 lá riêng, 5 lá chung mở qua Flop, Turn, River. Chip mô phỏng (1.000/người) chỉ dùng trong ván, không liên quan ví xu. Hỗ trợ Check, Call, Raise, Fold, All-in và chia Side Pot.',
  create(first, n) {
    const deck = newDeck()
    const hands = Array.from({ length: n }, () => [deck.pop(), deck.pop()])
    const chips = Array(n).fill(1000)
    const bets = Array(n).fill(0)
    const contrib = Array(n).fill(0)
    const sb = 10, bb = 20
    const sbIdx = n === 2 ? first : (first + 1) % n
    const bbIdx = (sbIdx + 1) % n
    chips[sbIdx] -= sb; bets[sbIdx] = sb; contrib[sbIdx] = sb
    chips[bbIdx] -= bb; bets[bbIdx] = bb; contrib[bbIdx] = bb
    const turn = (bbIdx + 1) % n
    return {
      deck,
      hands,
      board: [],
      chips,
      bets,
      contrib,
      pot: sb + bb,
      sb,
      bb,
      dealer: first,
      currentBet: bb,
      minRaise: bb,
      street: 'preflop',
      folded: Array(n).fill(false),
      allin: Array(n).fill(false),
      acted: Array(n).fill(false),
      turn,
      score: [...chips]
    }
  },
  view(g, p) {
    const { deck, hands, ...rest } = g
    return {
      ...rest,
      hand: hands[p] || [],
      revealed: g.result && g.street === 'showdown'
        ? hands.map((h, i) => g.folded[i] ? null : h)
        : null
    }
  },
  move(g, p, action, check, finish) {
    check(!g.folded[p] && !g.allin[p], 'Bạn không thể hành động')
    const toCall = g.currentBet - g.bets[p]

    if (action.op === 'fold') {
      g.folded[p] = true
      g.acted[p] = true
    } else if (action.op === 'check') {
      check(toCall === 0, 'Cần Theo cược hoặc Tố')
      g.acted[p] = true
    } else if (action.op === 'call') {
      const pay = Math.min(toCall, g.chips[p])
      g.chips[p] -= pay
      g.bets[p] += pay
      g.contrib[p] += pay
      g.pot += pay
      if (g.chips[p] === 0) g.allin[p] = true
      g.acted[p] = true
    } else if (action.op === 'raise' || action.op === 'bet') {
      const total = Number(action.amount)
      check(Number.isInteger(total) && total >= g.currentBet + g.minRaise, 'Mức tố chưa đạt tối thiểu')
      const pay = total - g.bets[p]
      check(pay <= g.chips[p], 'Không đủ chip')
      g.minRaise = Math.max(g.minRaise, total - g.currentBet)
      g.currentBet = total
      g.chips[p] -= pay
      g.bets[p] += pay
      g.contrib[p] += pay
      g.pot += pay
      if (g.chips[p] === 0) g.allin[p] = true
      g.acted = g.folded.map((f, i) => f || g.allin[i] || i === p)
    } else if (action.op === 'allin') {
      const pay = g.chips[p]
      check(pay > 0, 'Đã hết chip')
      g.chips[p] = 0
      g.bets[p] += pay
      g.contrib[p] += pay
      g.pot += pay
      g.allin[p] = true
      if (g.bets[p] > g.currentBet) {
        const raiseSize = g.bets[p] - g.currentBet
        const fullRaise = raiseSize >= g.minRaise
        if (fullRaise) g.minRaise = raiseSize
        g.currentBet = g.bets[p]
        if (fullRaise) {
          g.acted = g.folded.map((f, i) => f || g.allin[i] || i === p)
        } else {
          // Short all-in does not reopen raising for players who already acted;
          // still mark players who must call as needing to respond (check roundDone uses bets === currentBet)
          g.acted[p] = true
        }
      } else {
        g.acted[p] = true
      }
    } else {
      check(false, 'Hành động không hợp lệ')
    }

    const alive = g.folded.filter(f => !f).length
    if (alive <= 1) {
      advanceStreet(g, finish)
      return 'keepTurn'
    }
    const roundDone = g.acted.every((a, i) => a || g.folded[i] || g.allin[i]) &&
      g.bets.every((b, i) => g.folded[i] || g.allin[i] || b === g.currentBet)
    if (roundDone) {
      advanceStreet(g, finish)
      return 'keepTurn'
    }
    g.turn = nextActive(g, p)
    return 'keepTurn'
  }
})
