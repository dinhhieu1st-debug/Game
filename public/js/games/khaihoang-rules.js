import { registerGame, randInt, shuffleArr } from '../game-registry.js'

const RES = ['wood', 'brick', 'wheat', 'sheep', 'ore']
const RES_LABEL = { wood: 'Gỗ', brick: 'Gạch', wheat: 'Lúa', sheep: 'Cừu', ore: 'Quặng', desert: 'Sa mạc' }
export const BUILD_COSTS = {
  road: { wood: 1, brick: 1 },
  settle: { wood: 1, brick: 1, wheat: 1, sheep: 1 },
  city: { wheat: 2, ore: 3 },
  bankTrade: 4
}
export const WIN_VP = 10

function makeMap() {
  const terrains = shuffleArr([
    'wood', 'wood', 'wood', 'wood',
    'brick', 'brick', 'brick',
    'wheat', 'wheat', 'wheat', 'wheat',
    'sheep', 'sheep', 'sheep', 'sheep',
    'ore', 'ore', 'ore',
    'desert'
  ])
  const nums = shuffleArr([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12])
  let ni = 0
  return terrains.map((res, i) => ({
    id: i,
    res,
    num: res === 'desert' ? 7 : nums[ni++],
    owner: -1,
    city: false
  }))
}

function recomputeVP(g) {
  let bestRoad = 4, roadHolder = -1
  for (let i = 0; i < g.n; i++) {
    if (g.roads[i] > bestRoad) { bestRoad = g.roads[i]; roadHolder = i }
  }
  g.longestRoad = roadHolder
  for (let i = 0; i < g.n; i++) {
    const sites = g.hexes.filter(h => h.owner === i)
    const vp = sites.reduce((s, h) => s + (h.city ? 2 : 1), 0) + (roadHolder === i ? 2 : 0)
    g.score[i] = vp
  }
}

registerGame('khaihoang', {
  name: 'Khai Hoang',
  min: 2,
  max: 4,
  category: 'board',
  help: 'Đảo 19 ô tài nguyên (Gỗ, Gạch, Lúa, Cừu, Quặng). Tung 2 xúc xắc thu hoạch tài nguyên theo số ô (ra 7 di chuyển Cướp). Xây Đường (+2 điểm Đường dài nhất từ 5 đường), Khu định cư (+1 điểm), Thành phố (+2 điểm) và đổi tài nguyên 4:1. Đạt 10 điểm trước thắng!',
  create(first, n) {
    const hexes = makeMap()
    const desert = hexes.findIndex(h => h.res === 'desert')
    const bank = Array.from({ length: n }, () => ({ wood: 2, brick: 2, wheat: 1, sheep: 1, ore: 0 }))
    // Give each player 1 starting settlement on a non-desert hex
    const avail = shuffleArr(hexes.map((h, i) => h.res !== 'desert' ? i : -1).filter(i => i >= 0))
    for (let i = 0; i < n; i++) hexes[avail[i]].owner = i
    const g = {
      hexes,
      robber: desert,
      res: bank,
      roads: Array(n).fill(1),
      longestRoad: -1,
      phase: 'roll', // 'roll' | 'robber' | 'build'
      lastRoll: null,
      lastLog: 'Tung 2 xúc xắc để thu hoạch tài nguyên!',
      turn: first
    }
    g.score = Array(n).fill(1)
    return g
  },
  view(g) { return { ...g, resLabel: RES_LABEL } },
  move(g, p, action, check, finish) {
    const r = g.res[p]

    if (g.phase === 'robber') {
      check(action.op === 'robber', 'Hãy chọn ô di chuyển Cướp')
      const idx = Number(action.hex)
      check(Number.isInteger(idx) && idx >= 0 && idx < 19 && idx !== g.robber, 'Chọn ô khác vị trí hiện tại')
      g.robber = idx
      const victim = g.hexes[idx].owner
      if (victim >= 0 && victim !== p) {
        const has = RES.filter(k => g.res[victim][k] > 0)
        if (has.length) {
          const stolen = has[randInt(has.length)]
          g.res[victim][stolen]--
          r[stolen]++
        }
      }
      g.phase = 'build'
      g.lastLog = 'Đã di chuyển Cướp! Giờ bạn có thể xây dựng hoặc giao dịch.'
      return 'keepTurn'
    }

    if (action.op === 'roll') {
      check(g.phase === 'roll', 'Đã tung xúc xắc lượt này')
      const sum = (randInt(6) + 1) + (randInt(6) + 1)
      g.lastRoll = sum
      if (sum === 7) {
        g.phase = 'robber'
        g.lastLog = 'Tung được 7! Chọn 1 ô để đặt Cướp.'
        return 'keepTurn'
      }
      for (const h of g.hexes) {
        if (h.num === sum && h.owner >= 0 && h.id !== g.robber && h.res !== 'desert') {
          g.res[h.owner][h.res] += h.city ? 2 : 1
        }
      }
      g.phase = 'build'
      g.lastLog = `Xúc xắc ra ${sum} — đã thu hoạch tài nguyên.`
      return 'keepTurn'
    }

    check(g.phase === 'build', 'Hãy tung xúc xắc trước')

    if (action.op === 'road') {
      check(r.wood >= 1 && r.brick >= 1, 'Cần 1 Gỗ + 1 Gạch để xây Đường')
      r.wood--; r.brick--
      g.roads[p]++
      g.lastLog = 'Xây thêm 1 đoạn Đường!'
    } else if (action.op === 'settle') {
      const idx = Number(action.hex)
      check(Number.isInteger(idx) && idx >= 0 && idx < 19 && g.hexes[idx].owner === -1 && g.hexes[idx].res !== 'desert', 'Ô đã có chủ hoặc là sa mạc')
      check(r.wood >= 1 && r.brick >= 1 && r.wheat >= 1 && r.sheep >= 1, 'Cần 1 Gỗ, 1 Gạch, 1 Lúa, 1 Cừu')
      r.wood--; r.brick--; r.wheat--; r.sheep--
      g.hexes[idx].owner = p
      g.lastLog = `Xây Khu định cư tại ô #${idx + 1}!`
    } else if (action.op === 'city') {
      const idx = Number(action.hex)
      check(Number.isInteger(idx) && idx >= 0 && idx < 19 && g.hexes[idx].owner === p && !g.hexes[idx].city, 'Chọn Khu định cư của bạn để nâng cấp')
      check(r.wheat >= 2 && r.ore >= 3, 'Cần 2 Lúa + 3 Quặng')
      r.wheat -= 2; r.ore -= 3
      g.hexes[idx].city = true
      g.lastLog = `Nâng cấp Thành phố tại ô #${idx + 1}!`
    } else if (action.op === 'trade') {
      const { give, get } = action
      check(RES.includes(give) && RES.includes(get) && give !== get && r[give] >= 4, 'Cần 4 tài nguyên cùng loại để đổi 1')
      r[give] -= 4
      r[get] += 1
      g.lastLog = `Đổi 4 ${RES_LABEL[give]} lấy 1 ${RES_LABEL[get]}.`
    } else if (action.op === 'endTurn') {
      g.phase = 'roll'
      g.turn = (p + 1) % g.n
      return 'keepTurn'
    } else {
      check(false, 'Hành động không hợp lệ')
    }

    recomputeVP(g)
    if (g.score[p] >= 10) return finish(g, p, 'Đạt 10 điểm chiến thắng')
    return 'keepTurn'
  }
})
