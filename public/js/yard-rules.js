// Pure, deterministic rule helpers for the 3 local Sân Trường games (28, 29, 30)
// Shared by public/js/yard.js and unit tests (tests/v2.2/rules/).

export const RPS_CHOICES = ['Búa', 'Kéo', 'Bao']

// Returns 1 if player wins, -1 if opponent wins, 0 if draw
export function resolveRpsRound(playerIdx, oppIdx) {
  if (![0, 1, 2].includes(playerIdx) || ![0, 1, 2].includes(oppIdx)) {
    throw new Error('Lựa chọn Oẳn Tù Tì không hợp lệ')
  }
  if (playerIdx === oppIdx) return 0
  return (playerIdx + 1) % 3 === oppIdx ? 1 : -1
}

export function createRpsMatch() {
  return { a: 0, b: 0, target: 3, winner: null }
}

export function playRpsTurn(state, playerIdx, oppIdx) {
  if (state.winner !== null) return { ...state, outcome: 0, finished: true }
  const outcome = resolveRpsRound(playerIdx, oppIdx)
  if (outcome === 1) state.a++
  else if (outcome === -1) state.b++
  if (state.a >= state.target) state.winner = 0
  else if (state.b >= state.target) state.winner = 1
  return { ...state, outcome, finished: state.winner !== null }
}

// Frame-rate independent rope physics for Nhảy Dây (30 / 60 / 120 FPS identical)
export function createJumpState() {
  return { score: 0, misses: 0, maxScore: 10, maxMisses: 3, elapsedMs: 0, position: 0, hitThisCycle: false, done: false }
}

export function ropeCycleDurationMs(score) {
  return Math.max(800, 1700 - score * 65)
}

export function stepJumpState(state, dtMs) {
  if (state.done || dtMs <= 0) return state
  state.elapsedMs += dtMs
  const dur = ropeCycleDurationMs(state.score)
  while (state.elapsedMs >= dur && !state.done) {
    state.elapsedMs -= dur
    if (!state.hitThisCycle) state.misses++
    state.hitThisCycle = false
    if (state.misses >= state.maxMisses) state.done = true
  }
  state.position = state.done ? 0 : Math.min(1, state.elapsedMs / ropeCycleDurationMs(state.score))
  return state
}

export function triggerJump(state) {
  if (state.done || state.hitThisCycle) return { accepted: false, state }
  state.hitThisCycle = true
  if (state.position >= 0.4 && state.position <= 0.6) {
    state.score++
    if (state.score >= state.maxScore) state.done = true
    return { accepted: true, hit: true, state }
  }
  state.misses++
  if (state.misses >= state.maxMisses) state.done = true
  return { accepted: true, hit: false, state }
}

// Lật Hình (Memory Pairs) pure state machine
export const PAIR_ICONS = ['🪁', '⚽', '🧸', '🥁', '🎯', '🪀']

export function createMemoryState(deck) {
  const cards = deck ? [...deck] : [...PAIR_ICONS, ...PAIR_ICONS]
  return {
    cards,
    matched: Array(cards.length).fill(false),
    open: [],
    locked: false,
    turns: 0,
    maxTurns: 12,
    found: 0,
    totalPairs: cards.length / 2,
    done: false,
    won: false
  }
}

export function flipMemoryCard(state, index) {
  if (state.done || state.locked) return { accepted: false, reason: 'locked' }
  if (!Number.isInteger(index) || index < 0 || index >= state.cards.length) return { accepted: false, reason: 'range' }
  if (state.matched[index] || state.open.includes(index)) return { accepted: false, reason: 'already-open' }

  state.open.push(index)
  if (state.open.length === 1) return { accepted: true, pending: false }

  const [i, j] = state.open
  state.turns++
  if (state.cards[i] === state.cards[j]) {
    state.matched[i] = state.matched[j] = true
    state.open = []
    state.found++
    if (state.found === state.totalPairs) { state.done = true; state.won = true }
    else if (state.turns >= state.maxTurns) { state.done = true; state.won = false }
    return { accepted: true, match: true, pending: false }
  }

  state.locked = true
  if (state.turns >= state.maxTurns) { state.done = true; state.won = false }
  return { accepted: true, match: false, pending: true }
}

export function resolveMemoryMismatch(state) {
  state.open = []
  state.locked = false
  return state
}
