import { registerGame, shuffleArr } from '../game-registry.js'

const ROLE_NAME = {
  wolf: 'Ma Sói',
  seer: 'Tiên Tri',
  doctor: 'Bảo Vệ',
  villager: 'Dân Làng'
}

function buildRoles(n) {
  const wolfCount = n >= 10 ? 3 : n >= 7 ? 2 : 1
  const roles = [...Array(wolfCount).fill('wolf'), 'seer', 'doctor']
  while (roles.length < n) roles.push('villager')
  return shuffleArr(roles)
}

function checkWin(g, finish) {
  const aliveWolves = g.roles.map((r, i) => r === 'wolf' && g.alive[i] ? i : -1).filter(i => i >= 0)
  const aliveOthers = g.roles.map((r, i) => r !== 'wolf' && g.alive[i] ? i : -1).filter(i => i >= 0)
  if (aliveWolves.length === 0) {
    const winners = g.roles.map((r, i) => r !== 'wolf' ? i : -1).filter(i => i >= 0)
    winners.forEach(i => { g.score[i] = 1 })
    finish(g, winners, 'Phe Dân Làng tiêu diệt hết Ma Sói')
    return true
  }
  if (aliveWolves.length >= aliveOthers.length) {
    const winners = g.roles.map((r, i) => r === 'wolf' ? i : -1).filter(i => i >= 0)
    winners.forEach(i => { g.score[i] = 1 })
    finish(g, winners, 'Phe Ma Sói áp đảo ngôi làng')
    return true
  }
  return false
}

registerGame('masoi', {
  name: 'Ma Sói',
  min: 5,
  max: 14,
  category: 'party',
  anyTurn: true,
  help: 'Quản trò tự động chu kỳ Đêm / Ngày (5–14 người). Vai trò: Ma Sói, Tiên Tri, Bảo Vệ và Dân Làng. Ban đêm mỗi vai hành động kín (Sói có kênh chat riêng); ban ngày thảo luận và bỏ phiếu treo cổ. Không lộ vai trò bí mật qua API.',
  create(first, n) {
    const roles = buildRoles(n)
    return {
      roles,
      alive: Array(n).fill(true),
      phase: 'night',
      day: 1,
      nightActions: { wolf: {}, seer: null, doctor: null },
      dayVotes: {},
      seerLogs: [],
      wolfChat: [],
      lastLog: 'Đêm 1 buông xuống… Ma Sói, Tiên Tri và Bảo Vệ hãy chọn mục tiêu.'
    }
  },
  view(g, p) {
    const { roles, nightActions, seerLogs, wolfChat, dayVotes, ...rest } = g
    const myRole = roles[p]
    const safeDayVotes = g.phase === 'day' && !g.result
      ? (dayVotes[p] !== undefined ? { [p]: dayVotes[p] } : {})
      : dayVotes
    return {
      ...rest,
      dayVotes: safeDayVotes,
      votedCount: Object.keys(dayVotes || {}).length,
      votedIds: Object.keys(dayVotes || {}).map(Number),
      myRole,
      myRoleName: ROLE_NAME[myRole],
      fellowWolves: myRole === 'wolf' ? roles.map((r, i) => r === 'wolf' ? i : -1).filter(i => i >= 0) : null,
      wolfChat: myRole === 'wolf' ? wolfChat.slice(-15) : null,
      seerLogs: myRole === 'seer' ? seerLogs : null,
      nightDone: g.phase === 'night' ? (
        myRole === 'wolf' ? nightActions.wolf[p] !== undefined :
        myRole === 'seer' ? nightActions.seer !== null :
        myRole === 'doctor' ? nightActions.doctor !== null : true
      ) : true,
      revealedRoles: g.result ? roles.map(r => ROLE_NAME[r]) : null
    }
  },
  move(g, p, action, check, finish) {
    check(g.alive[p], 'Bạn đã bị loại khỏi ván')

    if (action.op === 'wolfChat') {
      check(g.roles[p] === 'wolf', 'Chỉ Ma Sói mới được dùng kênh này')
      const text = String(action.text || '').trim()
      check(text.length > 0 && text.length <= 140, 'Tin nhắn không hợp lệ')
      g.wolfChat.push({ p, text })
      return 'keepTurn'
    }

    if (g.phase === 'night') {
      const role = g.roles[p]
      const target = Number(action.target)
      check(Number.isInteger(target) && target >= 0 && target < g.n && g.alive[target], 'Mục tiêu không hợp lệ')

      if (role === 'wolf') {
        check(action.op === 'kill' && g.roles[target] !== 'wolf', 'Ma Sói hãy chọn nạn nhân phe dân')
        g.nightActions.wolf[p] = target
      } else if (role === 'seer') {
        check(action.op === 'inspect' && target !== p, 'Tiên Tri hãy soi người khác')
        g.nightActions.seer = target
        g.seerLogs.push({ day: g.day, target, isWolf: g.roles[target] === 'wolf' })
      } else if (role === 'doctor') {
        check(action.op === 'protect', 'Bảo Vệ hãy chọn người cần bảo vệ')
        g.nightActions.doctor = target
      } else {
        check(false, 'Dân Làng đang ngủ vào ban đêm')
      }

      const aliveWolves = g.roles.map((r, i) => r === 'wolf' && g.alive[i] ? i : -1).filter(i => i >= 0)
      const aliveSeer = g.roles.findIndex((r, i) => r === 'seer' && g.alive[i])
      const aliveDoc = g.roles.findIndex((r, i) => r === 'doctor' && g.alive[i])

      const allDone =
        aliveWolves.every(i => g.nightActions.wolf[i] !== undefined) &&
        (aliveSeer < 0 || g.nightActions.seer !== null) &&
        (aliveDoc < 0 || g.nightActions.doctor !== null)

      if (allDone) {
        const counts = new Map()
        for (const t of Object.values(g.nightActions.wolf)) counts.set(t, (counts.get(t) || 0) + 1)
        const victim = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
        if (victim !== undefined && victim !== g.nightActions.doctor) {
          g.alive[victim] = false
          g.lastLog = `Trời sáng (Ngày ${g.day})! Người chơi #${victim + 1} đã bị Ma Sói cắn đêm qua.`
        } else {
          g.lastLog = `Trời sáng (Ngày ${g.day})! Đêm qua không có ai thiệt mạng.`
        }
        g.phase = 'day'
        g.dayVotes = {}
        checkWin(g, finish)
      }
      return 'keepTurn'
    }

    check(g.phase === 'day' && action.op === 'vote', 'Hãy bỏ phiếu vào ban ngày')
    const target = action.target === -1 ? -1 : Number(action.target)
    check(target === -1 || (Number.isInteger(target) && target >= 0 && target < g.n && g.alive[target]), 'Lựa chọn không hợp lệ')
    g.dayVotes[p] = target

    const aliveIds = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0)
    if (aliveIds.every(i => g.dayVotes[i] !== undefined)) {
      const tally = new Map()
      for (const t of Object.values(g.dayVotes)) {
        if (t >= 0) tally.set(t, (tally.get(t) || 0) + 1)
      }
      const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1])
      if (!sorted.length || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) {
        g.lastLog = 'Hòa phiếu hoặc đa số bỏ qua — không ai bị treo cổ.'
      } else {
        const lynched = sorted[0][0]
        g.alive[lynched] = false
        g.lastLog = `Cả làng bỏ phiếu loại người chơi #${lynched + 1}!`
      }
      if (!checkWin(g, finish)) {
        g.day++
        g.phase = 'night'
        g.nightActions = { wolf: {}, seer: null, doctor: null }
      }
    }
    return 'keepTurn'
  },
  onTimeout(g, finish) {
    if (g.phase === 'night') {
      const counts = new Map()
      for (const t of Object.values(g.nightActions.wolf)) counts.set(t, (counts.get(t) || 0) + 1)
      const victim = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
      if (victim !== undefined && victim !== g.nightActions.doctor) {
        g.alive[victim] = false
        g.lastLog = `Hết giờ Đêm ${g.day}! Người chơi #${victim + 1} đã bị Ma Sói cắn.`
      } else {
        g.lastLog = `Hết giờ Đêm ${g.day}! Không có ai thiệt mạng.`
      }
      g.phase = 'day'
      g.dayVotes = {}
      checkWin(g, finish)
      return true
    }
    if (g.phase === 'day') {
      const tally = new Map()
      for (const t of Object.values(g.dayVotes)) {
        if (t >= 0) tally.set(t, (tally.get(t) || 0) + 1)
      }
      const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1])
      if (!sorted.length || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) {
        g.lastLog = 'Hết giờ bỏ phiếu (hòa hoặc không có phiếu) — không ai bị loại.'
      } else {
        const lynched = sorted[0][0]
        g.alive[lynched] = false
        g.lastLog = `Hết giờ bỏ phiếu! Loại người chơi #${lynched + 1}.`
      }
      if (!checkWin(g, finish)) {
        g.day++
        g.phase = 'night'
        g.nightActions = { wolf: {}, seer: null, doctor: null }
      }
      return true
    }
    return false
  }
})
