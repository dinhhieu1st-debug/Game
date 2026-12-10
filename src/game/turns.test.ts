import { describe, expect, it } from 'vitest';
import { advancePass, TURN_DURATION_MS, timeoutAction } from './turns';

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
});
