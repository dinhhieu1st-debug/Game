import { registerGame, shuffleArr } from '../game-registry.js'

const COLORS = ['red', 'blue', 'green', 'yellow']

function buildDeck() {
  const deck = []
  let id = 1
  for (const c of COLORS) {
    deck.push({ id: id++, c, v: '0' })
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2']) {
      deck.push({ id: id++, c, v }, { id: id++, c, v })
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: id++, c: 'wild', v: 'wild' }, { id: id++, c: 'wild', v: 'wild4' })
  }
  return shuffleArr(deck)
}

function drawFrom(g, count) {
  const out = []
  for (let i = 0; i < count; i++) {
    if (!g.deck.length) {
      if (g.discard.length <= 1) break
      const top = g.discard.pop()
      g.deck = shuffleArr(g.discard)
      g.discard = [top]
    }
    if (g.deck.length) out.push(g.deck.pop())
  }
  return out
}

export function canPlayElementia(card, top, activeColor) {
  if (card.c === 'wild') return true
  return card.c === activeColor || card.v === top.v
}

function cardPoints(card) {
  if (card.c === 'wild') return 50
  if (['skip', 'reverse', 'draw2'].includes(card.v)) return 20
  return Number(card.v) || 0
}

registerGame('elementia', {
  name: 'Elementia',
  min: 2,
  max: 6,
  category: 'card',
  help: 'Đánh lá trùng nguyên tố (màu) hoặc ký hiệu với lá trên bàn. Đổi chiều, Mất lượt, Rút +2, Đổi màu và Rút +4 (có thể thử thách). Ai hết bài trước thắng và ghi điểm từ bài còn lại của đối thủ.',
  create(first, n) {
    const deck = buildDeck()
    const hands = Array.from({ length: n }, () => deck.splice(0, 7))
    let firstIdx = deck.findIndex(c => c.c !== 'wild' && !['skip', 'reverse', 'draw2'].includes(c.v))
    if (firstIdx < 0) firstIdx = 0
    const [top] = deck.splice(firstIdx, 1)
    return {
      deck,
      discard: [top],
      hands,
      color: top.c,
      dir: 1,
      called: Array(n).fill(false),
      pendingWild4: null
    }
  },
  view(g, p) {
    const { deck, hands, pendingWild4, ...rest } = g
    return {
      ...rest,
      pendingWild4: pendingWild4 ? { actor: pendingWild4.actor, target: pendingWild4.target } : null,
      top: g.discard.at(-1),
      deckCount: deck.length,
      hand: hands[p] || [],
      counts: hands.map(h => h.length)
    }
  },
  move(g, p, action, check, finish) {
    const nextIdx = (from, step = 1) => ((from + g.dir * step) % g.n + g.n) % g.n

    if (g.pendingWild4) {
      check(p === g.pendingWild4.target, 'Đang chờ người bị +4 quyết định')
      const { actor, hadMatch } = g.pendingWild4
      g.pendingWild4 = null
      if (action.op === 'challenge') {
        if (hadMatch) {
          g.hands[actor].push(...drawFrom(g, 4))
          g.called[actor] = false
          return 'keepTurn'
        }
        g.hands[p].push(...drawFrom(g, 6))
        g.called[p] = false
        g.turn = nextIdx(p, 1)
        return 'keepTurn'
      }
      check(action.op === 'accept', 'Chọn Chấp nhận hoặc Thử thách')
      g.hands[p].push(...drawFrom(g, 4))
      g.called[p] = false
      g.turn = nextIdx(p, 1)
      return 'keepTurn'
    }

    if (action.op === 'draw') {
      const drawn = drawFrom(g, 1)
      if (drawn.length) g.hands[p].push(...drawn)
      g.called[p] = false
      g.turn = nextIdx(p, 1)
      return 'keepTurn'
    }

    check(action.op === 'play', 'Hành động không hợp lệ')
    const hand = g.hands[p]
    const idx = action.index
    check(Number.isInteger(idx) && idx >= 0 && idx < hand.length, 'Lá bài không tồn tại')
    const card = hand[idx]
    const top = g.discard.at(-1)
    check(canPlayElementia(card, top, g.color), 'Lá bài không khớp nguyên tố hoặc ký hiệu')

    const hadMatchBeforeWild4 = card.v === 'wild4' && hand.some((c, i) => i !== idx && c.c === g.color)
    let chosenColor = card.c
    if (card.c === 'wild') {
      check(COLORS.includes(action.color), 'Hãy chọn nguyên tố mới')
      chosenColor = action.color
    }

    hand.splice(idx, 1)
    g.discard.push(card)
    g.color = chosenColor
    g.called[p] = hand.length === 1 && !!action.callOne

    if (hand.length === 0) {
      if (card.v === 'draw2') {
        const target = nextIdx(p, 1)
        g.hands[target].push(...drawFrom(g, 2))
      } else if (card.v === 'wild4') {
        const target = nextIdx(p, 1)
        g.hands[target].push(...drawFrom(g, 4))
      }
      const pts = g.hands.reduce((sum, h) => sum + h.reduce((s, c) => s + cardPoints(c), 0), 0)
      g.score[p] = pts
      return finish(g, p, 'Hết bài trước')
    }

    if (card.v === 'reverse') {
      if (g.n === 2) {
        g.turn = p
        return 'keepTurn'
      }
      g.dir = -g.dir
      g.turn = nextIdx(p, 1)
      return 'keepTurn'
    }
    if (card.v === 'skip') {
      g.turn = nextIdx(p, 2)
      return 'keepTurn'
    }
    if (card.v === 'draw2') {
      const target = nextIdx(p, 1)
      g.hands[target].push(...drawFrom(g, 2))
      g.called[target] = false
      g.turn = nextIdx(p, 2)
      return 'keepTurn'
    }
    if (card.v === 'wild4') {
      const target = nextIdx(p, 1)
      g.pendingWild4 = { actor: p, target, hadMatch: hadMatchBeforeWild4 }
      g.turn = target
      return 'keepTurn'
    }

    g.turn = nextIdx(p, 1)
    return 'keepTurn'
  }
})
