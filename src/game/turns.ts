export const TURN_DURATION_MS = 10_000;

export function timeoutAction(hasActiveTrick: boolean): 'pass' | 'play-lowest' {
  return hasActiveTrick ? 'pass' : 'play-lowest';
}

export type PassState = {
  players: { id: string }[];
  turn: number;
  table: { playerId: string } | null;
  pass: number;
  events: unknown[];
};

export function advancePass(state: PassState, playerId: string) {
  if (!state.table) return { ok: false as const, error: 'Không có bộ bài để bỏ lượt.' };
  if (state.players[state.turn]?.id !== playerId) return { ok: false as const, error: 'Không phải lượt bạn.' };
  const leaderIndex = state.players.findIndex(player => player.id === state.table!.playerId);
  if (leaderIndex < 0) return { ok: false as const, error: 'Không tìm thấy người đánh bộ bài trên bàn.' };

  const next = { ...state, events: [...state.events] };
  next.pass++;
  next.events.push({ type: 'pass', playerId });
  if (next.pass >= next.players.length - 1) {
    next.pass = 0;
    next.table = null;
    next.turn = leaderIndex;
  } else {
    next.turn = (state.turn + 1) % state.players.length;
  }
  return { ok: true as const, state: next };
}
