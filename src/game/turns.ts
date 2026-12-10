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
  events: unknown[];
};

export function advancePass(state: PassState, playerId: string) {
  if (!state.table) return { ok: false as const, error: 'Không có bộ bài để bỏ lượt.' };
  if (currentTurnPlayerId(state) !== playerId) return { ok: false as const, error: 'Not your turn.' };
  const leaderIndex = state.players.findIndex(player => player.id === state.table!.playerId);
  if (leaderIndex < 0) return { ok: false as const, error: 'Không tìm thấy người đánh bộ bài trên bàn.' };

  const next = { ...state, events: [...state.events] };
  next.pass++;
  next.events.push({ type: 'pass', playerId });
  if (next.pass >= next.players.length - 1) {
    next.pass = 0;
    next.table = null;
    Object.assign(next, setTurnPlayer(next, state.table.playerId));
  } else {
    const followingPlayerId = nextTurnPlayerId(state.players, playerId);
    if (!followingPlayerId) return { ok: false as const, error: 'Next seat was not found.' };
    Object.assign(next, setTurnPlayer(next, followingPlayerId));
  }
  return { ok: true as const, state: next };
}
