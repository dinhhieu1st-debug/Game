import { currentTurnPlayerId, nextTurnPlayerId, setTurnPlayer } from './seats';

export const TURN_DURATION_MS = 10_000;

export function timeoutAction(hasActiveTrick: boolean): 'pass' | 'play-lowest' {
  return hasActiveTrick ? 'pass' : 'play-lowest';
}

export type PassState = {
  players: { id: string; seatIndex?: number }[];
  turn: number;
  currentTurnPlayerId?: string | null;
  table: { playerId: string } | null;
  pass: number;
  passedIds?: string[];
  events: unknown[];
};

export function nextActiveTurnPlayerId(players: { id: string; seatIndex?: number }[], currentId: string, passedIds: string[] = []): string | null {
  const passed = new Set(passedIds);
  let cursor = currentId;
  for (let step = 0; step < players.length; step++) {
    const candidate = nextTurnPlayerId(players, cursor);
    if (!candidate) return null;
    if (!passed.has(candidate)) return candidate;
    cursor = candidate;
  }
  return null;
}

export function advancePass(state: PassState, playerId: string) {
  if (!state.table) return { ok: false as const, error: 'Không có bộ bài để bỏ lượt.' };
  if (currentTurnPlayerId(state) !== playerId) return { ok: false as const, error: 'Not your turn.' };
  const leaderIndex = state.players.findIndex(player => player.id === state.table!.playerId);
  if (leaderIndex < 0) return { ok: false as const, error: 'Không tìm thấy người đánh bộ bài trên bàn.' };

  const passedIds = Array.isArray(state.passedIds) ? [...state.passedIds] : [];
  if (!passedIds.includes(playerId)) passedIds.push(playerId);

  const next = { ...state, passedIds, events: [...state.events] };
  next.pass = passedIds.length;
  next.events.push({ type: 'pass', playerId });

  const remainingOpponents = state.players.filter(p => p.id !== state.table!.playerId && !passedIds.includes(p.id));
  if (remainingOpponents.length === 0) {
    next.pass = 0;
    next.passedIds = [];
    next.table = null;
    Object.assign(next, setTurnPlayer(next, state.table.playerId));
  } else {
    const followingPlayerId = nextActiveTurnPlayerId(state.players, playerId, passedIds);
    if (!followingPlayerId) return { ok: false as const, error: 'Next seat was not found.' };
    Object.assign(next, setTurnPlayer(next, followingPlayerId));
  }
  return { ok: true as const, state: next };
}
