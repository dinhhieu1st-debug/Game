import { registerGame, shuffleArr } from '../game-registry.js'

const ROLE_NAME = {
  sheriff: 'Cảnh Trưởng',
  deputy: 'Phó Tướng',
  outlaw: 'Thảo Khấu',
  renegade: 'Kẻ Phản Bội'
}

const CARD_NAME = {
  bang: 'Bắn (Bang!)',
  missed: 'Né Đạn',
  beer: 'Hồi Máu',
  draw2: 'Xe Ngựa (+2)',
  gatling: 'Loạn Tiễn (Toàn bàn)',
  scope: 'Ống Ngắm (+1 tầm)'
}

function buildRoles(n) {
  const base = ['sheriff', 'renegade', 'outlaw', 'outlaw']
  if (n >= 5) base.push('deputy')
  if (n >= 6) base.push('outlaw')
  if (n >= 7) base.push('deputy')
  return shuffleArr(base)
}

function buildDeck() {
  return shuffleArr([
    ...Array(18).fill('bang'),
    ...Array(10).fill('missed'),
    ...Array(6).fill('beer'),
    ...Array(4).fill('draw2'),
    ...Array(2).fill('gatling'),
    ...Array(2).fill('scope')
  ])
}

export function ringDistance(alive, a, b) {
  const ring = alive.map((ok, i) => ok ? i : -1).filter(i => i >= 0)
  const ia = ring.indexOf(a), ib = ring.indexOf(b)
  if (ia < 0 || ib < 0) return 99
  const diff = Math.abs(ia - ib)
  return Math.min(diff, ring.length - diff)
}

function nextAlive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (g.hp[idx] > 0) return idx
  }
  return from
}

function checkWin(g, finish) {
  const sheriffIdx = g.roles.indexOf('sheriff')
  const alive = g.roles.map((r, i) => g.hp[i] > 0 ? { i, r } : null).filter(Boolean)
  if (g.hp[sheriffIdx] <= 0) {
    if (alive.length === 1 && alive[0].r === 'renegade') {
      g.score[alive[0].i] = 1
      finish(g, alive[0].i, 'Kẻ Phản Bội sống sót cuối cùng')
      return true
    }
    const outlaws = g.roles.map((r, i) => r === 'outlaw' ? i : -1).filter(i => i >= 0)
    outlaws.forEach(i => { g.score[i] = 1 })
    finish(g, outlaws, 'Phe Thảo Khấu hạ gục Cảnh Trưởng')
    return true
  }
  if (!alive.some(x => x.r === 'outlaw' || x.r === 'renegade')) {
    const law = g.roles.map((r, i) => r === 'sheriff' || r === 'deputy' ? i : -1).filter(i => i >= 0)
    law.forEach(i => { g.score[i] = 1 })
    finish(g, law, 'Cảnh Trưởng và Phó Tướng dẹp sạch phản loạn')
    return true
  }
  return false
}

registerGame('loantrieu', {
  name: 'Loạn Triều',
  min: 4,
  max: 7,
  category: 'board',
  help: 'Vai trò bí mật (Cảnh Trưởng lộ mặt +5 HP, Thảo Khấu, Phó Tướng, Kẻ Phản Bội). Tính khoảng cách theo vòng ngồi. Dùng thẻ Bắn, Né Đạn, Hồi Máu, Ống Ngắm và Loạn Tiễn để đạt mục tiêu phe mình!',
  create(first, n) {
    const roles = buildRoles(n)
    const sheriffIdx = roles.indexOf('sheriff')
    const deck = buildDeck()
    const maxHp = roles.map(r => r === 'sheriff' ? 5 : 4)
    const hp = [...maxHp]
    const hands = maxHp.map(h => deck.splice(0, h))
    return {
      roles,
      hp,
      maxHp,
      hands,
      deck,
      discard: [],
      range: Array(n).fill(1),
      banged: false,
      turn: sheriffIdx,
      lastLog: 'Cảnh Trưởng đi trước!'
    }
  },
  view(g, p) {
    const { roles, hands, deck, ...rest } = g
    return {
      ...rest,
      myRole: ROLE_NAME[roles[p]],
      hand: hands[p] || [],
      counts: hands.map(h => h.length),
      deckCount: deck.length,
      visibleRoles: roles.map((r, i) => (i === p || r === 'sheriff' || g.hp[i] <= 0 || g.result) ? ROLE_NAME[r] : 'Bí mật'),
      cardNames: CARD_NAME
    }
  },
  move(g, p, action, check, finish) {
    check(g.hp[p] > 0, 'Bạn đã bị loại')
    const draw = count => {
      for (let i = 0; i < count; i++) {
        if (!g.deck.length && g.discard.length) { g.deck = shuffleArr(g.discard); g.discard = [] }
        if (g.deck.length) g.hands[p].push(g.deck.pop())
      }
    }

    if (action.op === 'discard') {
      const idx = Number(action.index)
      check(Number.isInteger(idx) && idx >= 0 && idx < g.hands[p].length, 'Thẻ không hợp lệ')
      const [removed] = g.hands[p].splice(idx, 1)
      g.discard.push(removed)
      g.lastLog = 'Đã bỏ 1 lá bài thừa.'
      return 'keepTurn'
    }

    if (action.op === 'endTurn') {
      // Enforce hand limit <= current HP
      while (g.hands[p].length > g.hp[p]) {
        g.discard.push(g.hands[p].pop())
      }
      g.banged = false
      const nxt = nextAlive(g, p)
      g.turn = nxt
      // Next player draws 2 at start of turn
      for (let i = 0; i < 2; i++) {
        if (!g.deck.length && g.discard.length) { g.deck = shuffleArr(g.discard); g.discard = [] }
        if (g.deck.length) g.hands[nxt].push(g.deck.pop())
      }
      g.lastLog = 'Chuyển lượt và rút 2 thẻ.'
      return 'keepTurn'
    }

    check(action.op === 'play', 'Hành động không hợp lệ')
    const idx = Number(action.index)
    const hand = g.hands[p]
    check(Number.isInteger(idx) && idx >= 0 && idx < hand.length, 'Thẻ không hợp lệ')
    const card = hand[idx]
    check(card !== 'missed', 'Né Đạn tự kích hoạt khi bị bắn')

    if (card === 'beer') {
      check(g.hp[p] < g.maxHp[p], 'Máu đã đầy')
      hand.splice(idx, 1); g.discard.push(card)
      g.hp[p]++
      g.lastLog = 'Hồi 1 máu!'
      return 'keepTurn'
    }
    if (card === 'draw2') {
      hand.splice(idx, 1); g.discard.push(card)
      draw(2)
      g.lastLog = 'Dùng Xe Ngựa rút 2 lá!'
      return 'keepTurn'
    }
    if (card === 'scope') {
      hand.splice(idx, 1); g.discard.push(card)
      g.range[p]++
      g.lastLog = `Trang bị Ống Ngắm (tầm đánh ${g.range[p]})!`
      return 'keepTurn'
    }
    if (card === 'gatling') {
      hand.splice(idx, 1); g.discard.push(card)
      for (let q = 0; q < g.n; q++) {
        if (q === p || g.hp[q] <= 0) continue
        const mIdx = g.hands[q].indexOf('missed')
        if (mIdx >= 0) { g.hands[q].splice(mIdx, 1); g.discard.push('missed') }
        else g.hp[q]--
      }
      g.lastLog = 'Kích hoạt Loạn Tiễn tấn công toàn bàn!'
      checkWin(g, finish)
      return 'keepTurn'
    }
    if (card === 'bang') {
      check(!g.banged, 'Mỗi lượt chỉ Bắn 1 lần')
      const target = Number(action.target)
      check(Number.isInteger(target) && target !== p && g.hp[target] > 0, 'Chọn mục tiêu hợp lệ')
      const dist = ringDistance(g.hp.map(h => h > 0), p, target)
      check(dist <= g.range[p], `Ngoài tầm đánh (khoảng cách ${dist}, tầm ${g.range[p]})`)
      hand.splice(idx, 1); g.discard.push(card)
      g.banged = true
      const mIdx = g.hands[target].indexOf('missed')
      if (mIdx >= 0) {
        g.hands[target].splice(mIdx, 1); g.discard.push('missed')
        g.lastLog = 'Mục tiêu đã dùng Né Đạn!'
      } else {
        g.hp[target]--
        g.lastLog = `Bắn trúng! Mục tiêu còn ${g.hp[target]} HP.`
        checkWin(g, finish)
      }
      return 'keepTurn'
    }
    check(false, 'Thẻ không hợp lệ')
  }
})
