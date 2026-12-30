import { registerGame, randInt, shuffleArr } from '../game-registry.js'

const CARD_META = {
  defuse: 'Gỡ Bom',
  bomb: 'Mèo Nổ',
  skip: 'Bỏ Lượt',
  attack: 'Tấn Công',
  shuffle: 'Xáo Bài',
  seefuture: 'Nhìn Trước',
  favor: 'Xin Bài',
  cat1: 'Mèo Cam',
  cat2: 'Mèo Mướp'
}

function nextAlive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (g.alive[idx]) return idx
  }
  return from
}

registerGame('meono', {
  name: 'Mèo Nổ',
  min: 2,
  max: 5,
  category: 'card',
  help: 'Đánh thẻ chiến thuật (Bỏ Lượt, Tấn Công, Xáo Bài, Nhìn Trước 3 lá, Xin Bài, đôi Mèo trộm bài) rồi rút 1 lá để kết thúc lượt. Rút trúng Mèo Nổ mà không có Gỡ Bom sẽ bị loại. Người sống sót cuối cùng thắng!',
  create(first, n) {
    let base = []
    for (let i = 0; i < 4; i++) base.push('skip', 'attack', 'shuffle', 'seefuture', 'favor', 'cat1', 'cat2')
    base = shuffleArr(base)
    const hands = Array.from({ length: n }, () => ['defuse', ...base.splice(0, 4)])
    const deck = shuffleArr([...base, ...Array(n - 1).fill('bomb'), 'defuse'])
    return {
      deck,
      hands,
      alive: Array(n).fill(true),
      turnsLeft: 1,
      pendingDefuse: null,
      peek: null,
      lastLog: 'Bắt đầu ván Mèo Nổ!',
      turn: first
    }
  },
  view(g, p) {
    const { deck, hands, peek, ...rest } = g
    return {
      ...rest,
      hand: hands[p] || [],
      counts: hands.map(h => h.length),
      deckCount: deck.length,
      peek: peek && peek.p === p ? peek.cards : null,
      cardMeta: CARD_META
    }
  },
  move(g, p, action, check, finish) {
    check(g.alive[p], 'Bạn đã bị loại')

    if (g.pendingDefuse === p) {
      check(action.op === 'insertBomb', 'Hãy chọn vị trí đặt lại Mèo Nổ vào bộ bài')
      const pos = Math.max(0, Math.min(g.deck.length, Number(action.pos) || 0))
      g.deck.splice(g.deck.length - pos, 0, 'bomb')
      g.pendingDefuse = null
      g.lastLog = 'Đã gỡ bom và đặt Mèo Nổ lại bộ bài!'
      g.turnsLeft--
      if (g.turnsLeft <= 0) {
        g.turnsLeft = 1
        g.turn = nextAlive(g, p)
      }
      return 'keepTurn'
    }

    check(g.pendingDefuse === null, 'Đang chờ đặt lại Mèo Nổ')
    const hand = g.hands[p]

    if (action.op === 'play') {
      const idx = action.index
      check(Number.isInteger(idx) && idx >= 0 && idx < hand.length, 'Thẻ không hợp lệ')
      const card = hand[idx]
      check(card !== 'defuse' && card !== 'bomb', 'Không thể đánh thẻ này trực tiếp')

      if (card === 'cat1' || card === 'cat2') {
        const pairIdx = hand.findIndex((c, i) => i !== idx && c === card)
        check(pairIdx >= 0, 'Cần 2 lá Mèo giống nhau để trộm bài')
        const target = Number(action.target)
        check(Number.isInteger(target) && target !== p && g.alive[target] && g.hands[target].length > 0, 'Chọn mục tiêu hợp lệ')
        const remove = [idx, pairIdx].sort((a, b) => b - a)
        for (const r of remove) hand.splice(r, 1)
        const stolen = g.hands[target].splice(randInt(g.hands[target].length), 1)[0]
        hand.push(stolen)
        g.lastLog = 'Đánh đôi Mèo trộm 1 lá bài!'
        return 'keepTurn'
      }

      hand.splice(idx, 1)
      if (card === 'skip') {
        g.lastLog = 'Dùng Bỏ Lượt!'
        g.turnsLeft--
        if (g.turnsLeft <= 0) { g.turnsLeft = 1; g.turn = nextAlive(g, p) }
        return 'keepTurn'
      }
      if (card === 'attack') {
        g.lastLog = 'Dùng Tấn Công! Người kế tiếp phải đi 2 lượt.'
        g.turn = nextAlive(g, p)
        g.turnsLeft = (g.turnsLeft > 1 ? g.turnsLeft : 0) + 2
        return 'keepTurn'
      }
      if (card === 'shuffle') {
        g.deck = shuffleArr(g.deck)
        g.peek = null
        g.lastLog = 'Đã xáo bộ bài!'
        return 'keepTurn'
      }
      if (card === 'seefuture') {
        g.peek = { p, cards: g.deck.slice(-3).reverse() }
        g.lastLog = 'Đã xem trước 3 lá trên cùng!'
        return 'keepTurn'
      }
      if (card === 'favor') {
        const target = Number(action.target)
        check(Number.isInteger(target) && target !== p && g.alive[target] && g.hands[target].length > 0, 'Chọn người để xin bài')
        const given = g.hands[target].pop()
        hand.push(given)
        g.lastLog = 'Đã xin 1 lá bài!'
        return 'keepTurn'
      }
    }

    check(action.op === 'draw', 'Hành động không hợp lệ')
    g.peek = null
    const drawn = g.deck.pop()
    if (drawn === 'bomb') {
      const defIdx = hand.indexOf('defuse')
      if (defIdx >= 0) {
        hand.splice(defIdx, 1)
        g.pendingDefuse = p
        g.lastLog = 'Rút trúng Mèo Nổ! Đã dùng Gỡ Bom.'
        return 'keepTurn'
      }
      g.alive[p] = false
      g.hands[p] = []
      g.lastLog = 'BÙM! Người chơi bị loại.'
      const survivors = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0)
      if (survivors.length === 1) {
        g.score[survivors[0]] = 1
        return finish(g, survivors[0], 'Sống sót cuối cùng')
      }
      g.turnsLeft = 1
      g.turn = nextAlive(g, p)
      return 'keepTurn'
    }

    if (drawn) hand.push(drawn)
    g.lastLog = 'Rút bài an toàn.'
    g.turnsLeft--
    if (g.turnsLeft <= 0) {
      g.turnsLeft = 1
      g.turn = nextAlive(g, p)
    }
    return 'keepTurn'
  },
  onTimeout(g, finish) {
    if (g.pendingDefuse !== null) {
      const p = g.pendingDefuse
      const pos = randInt(g.deck.length + 1)
      g.deck.splice(pos, 0, 'bomb')
      g.pendingDefuse = null
      g.lastLog = 'Hết giờ đặt bom — máy chủ tự đặt lại Mèo Nổ ngẫu nhiên.'
      g.turnsLeft--
      if (g.turnsLeft <= 0) { g.turnsLeft = 1; g.turn = nextAlive(g, p) }
      return true
    }
    return false
  }
})
