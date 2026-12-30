import { registerGame, randInt } from '../game-registry.js'

export const TILES = [
  { name: 'Khởi hành (+200)', type: 'go' },
  { name: 'Phố Cổ', type: 'prop', price: 60, rent: 10, color: '#a16207' },
  { name: 'Cơ Hội', type: 'chance' },
  { name: 'Hồ Gươm', type: 'prop', price: 80, rent: 14, color: '#a16207' },
  { name: 'Thuế Thu Nhập (-100)', type: 'tax', amount: 100 },
  { name: 'Ga Hà Nội', type: 'prop', price: 150, rent: 25, color: '#64748b' },
  { name: 'Nhà Tù', type: 'jail' },
  { name: 'Đà Nẵng', type: 'prop', price: 120, rent: 22, color: '#0284c7' },
  { name: 'Hội An', type: 'prop', price: 140, rent: 26, color: '#0284c7' },
  { name: 'Cơ Hội', type: 'chance' },
  { name: 'Huế', type: 'prop', price: 160, rent: 30, color: '#9333ea' },
  { name: 'Nha Trang', type: 'prop', price: 180, rent: 34, color: '#9333ea' },
  { name: 'Đỗ Xe Miễn Phí', type: 'free' },
  { name: 'Đà Lạt', type: 'prop', price: 200, rent: 40, color: '#16a34a' },
  { name: 'Phú Quốc', type: 'prop', price: 220, rent: 45, color: '#16a34a' },
  { name: 'Cơ Hội', type: 'chance' },
  { name: 'Ga Sài Gòn', type: 'prop', price: 150, rent: 25, color: '#64748b' },
  { name: 'Thuế Xa Xỉ (-150)', type: 'tax', amount: 150 },
  { name: 'Vào Tù!', type: 'gotojail' },
  { name: 'Bến Thành', type: 'prop', price: 260, rent: 55, color: '#dc2626' },
  { name: 'Thủ Thiêm', type: 'prop', price: 280, rent: 60, color: '#dc2626' },
  { name: 'Cơ Hội', type: 'chance' },
  { name: 'Vịnh Hạ Long', type: 'prop', price: 320, rent: 75, color: '#ca8a04' },
  { name: 'Sài Gòn Center', type: 'prop', price: 360, rent: 90, color: '#ca8a04' }
]

function nextAlive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (!g.bankrupt[idx]) return idx
  }
  return from
}

function checkBankrupt(g, p, finish, creditor = -1) {
  if (g.cash[p] >= 0) return false
  // Auto-liquidate houses (50% refund) before declaring bankruptcy
  for (let i = 0; i < g.houses.length && g.cash[p] < 0; i++) {
    while (g.owners[i] === p && g.houses[i] > 0 && g.cash[p] < 0) {
      const refund = Math.round((TILES[i].price || 100) * 0.3)
      g.houses[i]--
      g.cash[p] += refund
    }
  }
  g.score[p] = g.cash[p]
  if (g.cash[p] >= 0) return false
  g.bankrupt[p] = true
  const validCreditor = creditor >= 0 && creditor !== p && !g.bankrupt[creditor] ? creditor : -1
  g.owners = g.owners.map(o => o === p ? validCreditor : o)
  g.houses = g.houses.map((h, i) => g.owners[i] === -1 ? 0 : h)
  const alive = g.bankrupt.map((b, i) => !b ? i : -1).filter(i => i >= 0)
  if (alive.length === 1) {
    g.score[alive[0]] = g.cash[alive[0]]
    finish(g, alive[0], 'Đối thủ phá sản')
    return true
  }
  return false
}

registerGame('typhu', {
  name: 'Cờ Tỷ Phú',
  min: 2,
  max: 6,
  category: 'board',
  help: 'Tiền trong trận ($1.500/người) độc lập hoàn toàn với ví xu. Tung 2 xúc xắc, mua đất, xây nhà (tối đa 4 cấp), thu tiền thuê, rút thẻ Cơ Hội và thoát Nhà Tù. Người cuối cùng không phá sản thắng!',
  create(first, n) {
    return {
      pos: Array(n).fill(0),
      cash: Array(n).fill(1500),
      jail: Array(n).fill(0),
      bankrupt: Array(n).fill(false),
      owners: Array(TILES.length).fill(-1),
      houses: Array(TILES.length).fill(0),
      phase: 'roll', // 'roll' | 'action'
      doublesCount: 0,
      extraTurn: false,
      lastDice: null,
      lastLog: 'Bắt đầu Cờ Tỷ Phú! Mỗi người có $1.500.',
      turn: first,
      score: Array(n).fill(1500)
    }
  },
  view(g) { return { ...g, tiles: TILES } },
  move(g, p, action, check, finish) {
    check(!g.bankrupt[p], 'Bạn đã phá sản')

    if (action.op === 'payBail') {
      check(g.phase === 'roll' && g.jail[p] > 0 && g.cash[p] >= 50, 'Không thể nộp tiền ra tù lúc này')
      g.cash[p] -= 50
      g.jail[p] = 0
      g.score[p] = g.cash[p]
      g.lastLog = 'Đã nộp $50 ra tù! Hãy tung xúc xắc.'
      return 'keepTurn'
    }

    if (action.op === 'roll') {
      check(g.phase === 'roll', 'Hãy hoàn tất thao tác rồi kết thúc lượt')
      const d1 = randInt(6) + 1
      const d2 = randInt(6) + 1
      const isDouble = d1 === d2
      g.lastDice = [d1, d2]

      if (g.jail[p] > 0) {
        if (isDouble) {
          g.jail[p] = 0
          g.doublesCount = 0
          g.extraTurn = false
          g.lastLog = `Tung đôi ${d1}-${d2}, ra tù miễn phí!`
        } else {
          g.jail[p]--
          if (g.jail[p] === 0) g.cash[p] -= 50
          g.lastLog = `Trong tù (${d1}+${d2}). ${g.jail[p] ? 'Chờ lượt sau.' : 'Nộp $50 ra tù.'}`
          g.score[p] = g.cash[p]
          if (!checkBankrupt(g, p, finish)) g.turn = nextAlive(g, p)
          return 'keepTurn'
        }
      } else if (isDouble) {
        g.doublesCount = (g.doublesCount || 0) + 1
        if (g.doublesCount >= 3) {
          g.pos[p] = 6
          g.jail[p] = 2
          g.doublesCount = 0
          g.extraTurn = false
          g.lastLog = `Tung 3 lần đôi liên tiếp (${d1}-${d2}) → Vào Tù!`
          g.turn = nextAlive(g, p)
          return 'keepTurn'
        }
        g.extraTurn = true
      } else {
        g.doublesCount = 0
        g.extraTurn = false
      }

      const next = (g.pos[p] + d1 + d2) % TILES.length
      if (g.pos[p] + d1 + d2 >= TILES.length) g.cash[p] += 200
      g.pos[p] = next
      const tile = TILES[next]
      let creditor = -1

      if (tile.type === 'gotojail') {
        g.pos[p] = 6
        g.jail[p] = 2
        g.doublesCount = 0
        g.extraTurn = false
        g.lastLog = `Tung ${d1}+${d2} → Vào Tù!`
        g.turn = nextAlive(g, p)
        return 'keepTurn'
      }
      if (tile.type === 'tax') {
        g.cash[p] -= tile.amount
        g.lastLog = `Tung ${d1}+${d2} → ${tile.name}.`
      } else if (tile.type === 'chance') {
        const delta = [100, -80, 150, -50][randInt(4)]
        g.cash[p] += delta
        g.lastLog = `Cơ Hội: ${delta > 0 ? 'Nhận thưởng +$' + delta : 'Chi phí -$' + (-delta)}.`
      } else if (tile.type === 'prop') {
        const owner = g.owners[next]
        if (owner >= 0 && owner !== p) {
          creditor = owner
          const rent = tile.rent * (1 + g.houses[next])
          g.cash[p] -= rent
          g.cash[owner] += rent
          g.score[owner] = g.cash[owner]
          g.lastLog = `Trả tiền thuê $${rent} tại ${tile.name}.`
        } else {
          g.lastLog = `Đến ${tile.name} ($${tile.price}).`
        }
      } else {
        g.lastLog = `Tung ${d1}+${d2} → ${tile.name}.`
      }

      g.score[p] = g.cash[p]
      if (checkBankrupt(g, p, finish, creditor)) return 'keepTurn'
      g.phase = 'action'
      return 'keepTurn'
    }

    check(g.phase === 'action', 'Hãy tung xúc xắc trước')
    const idx = g.pos[p]
    const tile = TILES[idx]

    if (action.op === 'buy') {
      check(tile.type === 'prop' && g.owners[idx] === -1 && g.cash[p] >= tile.price, 'Không thể mua ô này')
      g.cash[p] -= tile.price
      g.owners[idx] = p
      g.score[p] = g.cash[p]
      g.lastLog = `Đã mua ${tile.name}!`
      return 'keepTurn'
    }

    if (action.op === 'build') {
      const target = Number(action.tile ?? idx)
      const t = TILES[target]
      const cost = Math.round((t?.price || 100) * 0.6)
      check(t?.type === 'prop' && g.owners[target] === p && g.houses[target] < 4 && g.cash[p] >= cost, 'Không thể xây nhà tại đây')
      g.cash[p] -= cost
      g.houses[target]++
      g.score[p] = g.cash[p]
      g.lastLog = `Xây nhà cấp ${g.houses[target]} tại ${t.name} (-$${cost}).`
      return 'keepTurn'
    }

    if (action.op === 'sellHouse') {
      const target = Number(action.tile ?? idx)
      const t = TILES[target]
      check(t?.type === 'prop' && g.owners[target] === p && g.houses[target] > 0, 'Không có nhà để bán tại đây')
      const refund = Math.round((t.price || 100) * 0.3)
      g.houses[target]--
      g.cash[p] += refund
      g.score[p] = g.cash[p]
      g.lastLog = `Bán 1 cấp nhà tại ${t.name} (+$${refund}).`
      return 'keepTurn'
    }

    check(action.op === 'endTurn', 'Hành động không hợp lệ')
    g.phase = 'roll'
    if (g.extraTurn && !g.bankrupt[p] && g.jail[p] === 0) {
      g.extraTurn = false
      g.lastLog = 'Tung đôi — được đi thêm lượt!'
    } else {
      g.doublesCount = 0
      g.extraTurn = false
      g.turn = nextAlive(g, p)
    }
    return 'keepTurn'
  }
})
