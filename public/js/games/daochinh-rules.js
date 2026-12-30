import { registerGame, shuffleArr } from '../game-registry.js'

const ROLES = ['duke', 'assassin', 'captain', 'ambassador', 'contessa']
const ROLE_LABELS = {
  duke: 'Công Tước',
  assassin: 'Sát Thủ',
  captain: 'Đội Trưởng',
  ambassador: 'Đại Sứ',
  contessa: 'Nữ Bá Tước'
}

function nextAlive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (g.influences[idx].some(c => !c.lost)) return idx
  }
  return from
}

function loseOneInfluence(g, p, finish) {
  const card = g.influences[p].find(c => !c.lost)
  if (card) card.lost = true
  const alive = g.influences.map((inf, i) => inf.some(c => !c.lost) ? i : -1).filter(i => i >= 0)
  if (alive.length === 1) {
    g.score[alive[0]] = 1
    finish(g, alive[0], 'Người cuối cùng còn ảnh hưởng')
    return true
  }
  return false
}

function executePending(g, finish) {
  const { op, actor, target } = g.pending
  g.pending = null
  if (op === 'foreignAid') {
    g.coins[actor] += 2
    g.lastLog = 'Viện trợ thành công (+2 xu).'
  } else if (op === 'tax') {
    g.coins[actor] += 3
    g.lastLog = 'Thu thuế thành công (+3 xu).'
  } else if (op === 'assassinate') {
    g.lastLog = 'Ám sát thành công!'
    if (loseOneInfluence(g, target, finish)) return
  } else if (op === 'steal') {
    const amt = Math.min(2, g.coins[target])
    g.coins[target] -= amt
    g.coins[actor] += amt
    g.lastLog = `Tống tiền thành công (+${amt} xu).`
  } else if (op === 'exchange') {
    // Draw 2 from deck, keep best 2 alive cards (auto-swap 1 for simplicity & speed)
    const aliveIdx = g.influences[actor].findIndex(c => !c.lost)
    if (aliveIdx >= 0 && g.deck.length) {
      const oldRole = g.influences[actor][aliveIdx].role
      g.influences[actor][aliveIdx].role = g.deck.pop()
      g.deck.unshift(oldRole)
      g.deck = shuffleArr(g.deck)
    }
    g.lastLog = 'Đại Sứ đã đổi 1 lá ảnh hưởng.'
  }
  g.turn = nextAlive(g, actor)
}

registerGame('daochinh', {
  name: 'Đảo Chính',
  min: 2,
  max: 6,
  category: 'card',
  anyTurn: true,
  help: 'Mỗi người có 2 lá vai trò bí mật và 2 xu. Thực hiện Thu nhập (+1), Viện trợ (+2), Đảo chính (7 xu), Thu thuế (Công Tước +3), Ám sát (Sát Thủ 3 xu), Tống tiền (Đội Trưởng +2) hoặc Đổi bài (Đại Sứ). Người khác có thể Thách thức hoặc Chặn. Người cuối cùng còn lá ảnh hưởng thắng!',
  create(first, n) {
    const deck = shuffleArr([...ROLES, ...ROLES, ...ROLES])
    const influences = Array.from({ length: n }, () => [
      { role: deck.pop(), lost: false },
      { role: deck.pop(), lost: false }
    ])
    return {
      deck,
      influences,
      coins: Array(n).fill(2),
      pending: null,
      lastLog: 'Bắt đầu ván Đảo Chính!',
      turn: first
    }
  },
  view(g, p) {
    const { deck, influences, ...rest } = g
    return {
      ...rest,
      deckCount: deck.length,
      influences: influences.map((inf, i) => inf.map(c => ({
        role: i === p || c.lost ? c.role : 'hidden',
        lost: c.lost
      }))),
      roleLabels: ROLE_LABELS
    }
  },
  move(g, p, action, check, finish) {
    const alive = idx => g.influences[idx].some(c => !c.lost)
    check(alive(p), 'Bạn đã mất hết ảnh hưởng')

    if (g.pending) {
      const pend = g.pending
      // Stage 2: Someone blocked the action — actor (or others) can accept ('pass') or 'challenge' the blocker!
      if (pend.blockedBy !== undefined) {
        check(p !== pend.blockedBy && !pend.blockPassed.includes(p), 'Bạn không thể phản ứng lúc này')
        if (action.op === 'pass') {
          pend.blockPassed.push(p)
          const others = g.influences.map((_, i) => i).filter(i => i !== pend.blockedBy && alive(i))
          if (others.every(i => pend.blockPassed.includes(i))) {
            g.lastLog = 'Chấp nhận chặn — hành động bị hủy.'
            const actor = pend.actor
            g.pending = null
            g.turn = nextAlive(g, actor)
          }
          return 'keepTurn'
        }
        if (action.op === 'challenge') {
          const blocker = pend.blockedBy
          const allowedRoles = pend.blockRoles || [pend.blockRole]
          const idx = g.influences[blocker].findIndex(c => !c.lost && allowedRoles.includes(c.role))
          if (idx >= 0) {
            // Blocker proved role! Challenger loses influence, block stands
            g.deck.push(g.influences[blocker][idx].role)
            g.deck = shuffleArr(g.deck)
            g.influences[blocker][idx].role = g.deck.pop()
            g.lastLog = 'Người chặn chứng minh thành công! Người thách thức mất 1 ảnh hưởng.'
            const actor = pend.actor
            g.pending = null
            if (loseOneInfluence(g, p, finish)) return 'keepTurn'
            g.turn = nextAlive(g, actor)
          } else {
            // Blocker bluffed! Blocker loses influence, original action executes
            g.lastLog = 'Bắt bài người chặn nói dối! Người chặn mất 1 ảnh hưởng.'
            if (loseOneInfluence(g, blocker, finish)) { g.pending = null; return 'keepTurn' }
            executePending(g, finish)
          }
          return 'keepTurn'
        }
        check(false, 'Chọn Cho qua (chấp nhận chặn) hoặc Thách thức người chặn')
      }

      check(p !== pend.actor && !pend.passed.includes(p), 'Bạn không thể phản ứng lúc này')

      if (action.op === 'pass') {
        pend.passed.push(p)
        const others = g.influences.map((_, i) => i).filter(i => i !== pend.actor && alive(i))
        if (others.every(i => pend.passed.includes(i))) executePending(g, finish)
        return 'keepTurn'
      }

      if (action.op === 'challenge') {
        check(pend.claimRole, 'Hành động này không thể thách thức')
        const idx = g.influences[pend.actor].findIndex(c => !c.lost && c.role === pend.claimRole)
        if (idx >= 0) {
          // Actor proved role! Challenger loses influence, actor swaps card & executes action
          g.deck.push(g.influences[pend.actor][idx].role)
          g.deck = shuffleArr(g.deck)
          g.influences[pend.actor][idx].role = g.deck.pop()
          g.lastLog = 'Thách thức thất bại! Người thách thức mất 1 ảnh hưởng.'
          if (loseOneInfluence(g, p, finish)) return 'keepTurn'
          executePending(g, finish)
        } else {
          // Actor bluffed! Actor loses influence, action cancelled
          g.lastLog = 'Bắt bài thành công! Người nói dối mất 1 ảnh hưởng.'
          const actor = pend.actor
          g.pending = null
          if (loseOneInfluence(g, actor, finish)) return 'keepTurn'
          g.turn = nextAlive(g, actor)
        }
        return 'keepTurn'
      }

      if (action.op === 'block') {
        const blockRoles = {
          foreignAid: ['duke'],
          assassinate: ['contessa'],
          steal: ['captain', 'ambassador']
        }[pend.op]
        check(blockRoles && (!pend.target || pend.target === p || pend.op === 'foreignAid'), 'Không thể chặn hành động này')
        pend.blockedBy = p
        pend.blockRoles = blockRoles
        pend.blockRole = blockRoles.includes(action.role) ? action.role : blockRoles[0]
        pend.blockPassed = []
        g.lastLog = `Người chơi #${p + 1} tuyên bố ${ROLE_LABELS[pend.blockRole]} để chặn! Chờ chấp nhận hoặc thách thức.`
        return 'keepTurn'
      }
      check(false, 'Chọn Cho qua, Thách thức hoặc Chặn')
    }

    check(p === g.turn, 'Chưa đến lượt bạn')
    if (g.coins[p] >= 10) check(action.op === 'coup', 'Đạt 10 xu bắt buộc phải Đảo chính')

    if (action.op === 'income') {
      g.coins[p] += 1
      g.lastLog = 'Thu nhập (+1 xu).'
      g.turn = nextAlive(g, p)
      return 'keepTurn'
    }
    if (action.op === 'coup') {
      const target = Number(action.target)
      check(g.coins[p] >= 7 && Number.isInteger(target) && target !== p && alive(target), 'Cần 7 xu và mục tiêu hợp lệ')
      g.coins[p] -= 7
      g.lastLog = 'Thực hiện Đảo chính!'
      if (loseOneInfluence(g, target, finish)) return 'keepTurn'
      g.turn = nextAlive(g, p)
      return 'keepTurn'
    }

    const target = Number(action.target)
    if (action.op === 'foreignAid') {
      g.pending = { op: 'foreignAid', actor: p, claimRole: null, passed: [] }
      g.lastLog = 'Đề nghị Viện trợ (+2 xu) — chờ phản ứng.'
      return 'keepTurn'
    }
    if (action.op === 'tax') {
      g.pending = { op: 'tax', actor: p, claimRole: 'duke', passed: [] }
      g.lastLog = 'Tuyên bố Công Tước thu thuế (+3 xu).'
      return 'keepTurn'
    }
    if (action.op === 'exchange') {
      g.pending = { op: 'exchange', actor: p, claimRole: 'ambassador', passed: [] }
      g.lastLog = 'Tuyên bố Đại Sứ đổi bài.'
      return 'keepTurn'
    }
    if (action.op === 'assassinate') {
      check(g.coins[p] >= 3 && Number.isInteger(target) && target !== p && alive(target), 'Cần 3 xu và mục tiêu hợp lệ')
      g.coins[p] -= 3
      g.pending = { op: 'assassinate', actor: p, target, claimRole: 'assassin', passed: [] }
      g.lastLog = 'Tuyên bố Sát Thủ ám sát!'
      return 'keepTurn'
    }
    if (action.op === 'steal') {
      check(Number.isInteger(target) && target !== p && alive(target), 'Chọn mục tiêu hợp lệ')
      g.pending = { op: 'steal', actor: p, target, claimRole: 'captain', passed: [] }
      g.lastLog = 'Tuyên bố Đội Trưởng tống tiền!'
      return 'keepTurn'
    }
    check(false, 'Hành động không hợp lệ')
  },
  onTimeout(g, finish) {
    if (g.pending) {
      if (g.pending.blockedBy !== undefined) {
        const actor = g.pending.actor
        g.pending = null
        g.lastLog = 'Hết giờ phản ứng chặn — hành động bị hủy.'
        g.turn = nextAlive(g, actor)
        return true
      }
      executePending(g, finish)
      return true
    }
    return false
  }
})
