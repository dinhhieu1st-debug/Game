import { describe, expect, it } from 'vitest';
import { TURN_DURATION_MS, timeoutAction } from './turns';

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
});
