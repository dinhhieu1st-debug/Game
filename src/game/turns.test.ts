import { describe, expect, it } from 'vitest';
import { advancePass, TURN_DURATION_MS, timeoutAction } from './turns';
import { migrateStableSeats, orderedSeats } from './seats';

describe('turn timeout policy', () => {
  it('allows ten seconds for each turn', () => {
    expect(TURN_DURATION_MS).toBe(10_000);
  });

  it('passes when a trick is active', () => {
    expect(timeoutAction(true)).toBe('pass');
  });

  it('leads the lowest card when no trick is active', () => {
    expect(timeoutAction(false)).toBe('play-lowest');
  });

  it.each([2, 3, 4, 5])('returns the lead to the last player after all %i-seat opponents pass', (seatCount) => {
    const players = Array.from({ length: seatCount }, (_, index) => ({ id: `p${index}` }));
    let state = { players, turn: 1, table: { playerId: 'p0' }, pass: 0, events: [] as unknown[] };
    for (let index = 1; index < seatCount; index++) {
      const result = advancePass(state, `p${index}`);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      state = result.state;
    }
    expect(state.turn).toBe(0);
    expect(state.table).toBeNull();
    expect(state.pass).toBe(0);
  });

  it('keeps turn identity and pass order stable when the player array is reordered', () => {
    const players = [{ id: 'b', seatIndex: 1 }, { id: 'a', seatIndex: 0 }, { id: 'c', seatIndex: 2 }];
    expect(orderedSeats(players).map(player => player.id)).toEqual(['a', 'b', 'c']);
    const first = advancePass({ players, turn: 0, currentTurnPlayerId: 'b', table: { playerId: 'a' }, pass: 0, events: [] }, 'b');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.state.currentTurnPlayerId).toBe('c');
    expect(first.state.turn).toBe(2);
    const second = advancePass(first.state, 'c');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.state.currentTurnPlayerId).toBe('a');
    expect(second.state.turn).toBe(1);
    expect(second.state.table).toBeNull();
  });

  it('migrates legacy rooms to stable seat and turn identifiers only once', () => {
    const legacy = { status: 'playing', players: [{ id: 'a' }, { id: 'b' }], members: [{ id: 'a' }, { id: 'b' }], turn: 1 };
    const migrated = migrateStableSeats(legacy);
    expect(migrated.changed).toBe(true);
    expect(migrated.state.players.map(player => player.seatIndex)).toEqual([0, 1]);
    expect(migrated.state.members?.map(member => member.seatIndex)).toEqual([0, 1]);
    expect(migrated.state.currentTurnPlayerId).toBe('b');
    expect(migrateStableSeats(migrated.state).changed).toBe(false);
  });
});
