export type SeatedPlayer = { id: string; seatIndex?: number; [key: string]: unknown };
export type TurnState = { players: SeatedPlayer[]; turn?: number; currentTurnPlayerId?: string | null };

export function orderedSeats<T extends SeatedPlayer>(players: T[]): T[] {
  return players.map((player, order) => ({ player, order }))
    .sort((a, b) => (a.player.seatIndex ?? a.order) - (b.player.seatIndex ?? b.order) || a.order - b.order)
    .map(({ player }) => player);
}

export function currentTurnPlayerId(state: TurnState): string | null {
  if (state.currentTurnPlayerId && state.players.some(player => player.id === state.currentTurnPlayerId)) return state.currentTurnPlayerId;
  return state.players[state.turn ?? -1]?.id ?? null;
}

export function setTurnPlayer<T extends TurnState>(state: T, playerId: string | null): T {
  const turn = playerId === null ? -1 : state.players.findIndex(player => player.id === playerId);
  if (playerId !== null && turn < 0) throw new Error('Turn player must be seated in this match.');
  return { ...state, currentTurnPlayerId: playerId, turn };
}

export function nextTurnPlayerId(players: SeatedPlayer[], playerId: string): string | null {
  const ordered = orderedSeats(players);
  const index = ordered.findIndex(player => player.id === playerId);
  return index < 0 || !ordered.length ? null : ordered[(index + 1) % ordered.length].id;
}

export function allocateSeatIndex(players: SeatedPlayer[], capacity: number): number | null {
  const occupied = new Set(players.map(player => player.seatIndex).filter((value): value is number => Number.isInteger(value)));
  for (let seatIndex = 0; seatIndex < capacity; seatIndex++) if (!occupied.has(seatIndex)) return seatIndex;
  return null;
}

/** One-time compatibility migration for rooms persisted before stable seats existed. */
export function migrateStableSeats<T extends TurnState & { members?: SeatedPlayer[]; status?: string }>(state: T): { state: T; changed: boolean } {
  let changed = false;
  const occupied = new Set<number>();
  const players = state.players.map((player, originalIndex) => {
    let seatIndex = player.seatIndex;
    if (!Number.isInteger(seatIndex) || occupied.has(seatIndex!)) {
      seatIndex = originalIndex;
      while (occupied.has(seatIndex)) seatIndex++;
      changed = true;
    }
    occupied.add(seatIndex!);
    return seatIndex === player.seatIndex ? player : { ...player, seatIndex };
  });
  const byId = new Map(players.map(player => [player.id, player.seatIndex!]));
  const members = state.members?.map(member => {
    const seatIndex = byId.get(member.id);
    return seatIndex === undefined || member.seatIndex === seatIndex ? member : (changed = true, { ...member, seatIndex });
  });
  const previousTurnId = state.currentTurnPlayerId;
  const activeMatch = ['starting', 'playing', 'sam-check'].includes(state.status ?? '');
  const currentId = activeMatch
    ? previousTurnId && players.some(player => player.id === previousTurnId) ? previousTurnId : players[state.turn ?? -1]?.id ?? null
    : null;
  const expectedTurn = currentId === null ? -1 : players.findIndex(player => player.id === currentId);
  if (currentId !== previousTurnId || state.turn !== expectedTurn) changed = true;
  if (!changed) return { state, changed: false };
  const next = { ...state, players, ...(members ? { members } : {}), currentTurnPlayerId: currentId };
  next.turn = expectedTurn;
  return { state: next, changed: true };
}
