import { describe, expect, it } from 'vitest';
import { classifyDice, fairDice, TaiXiuRoom } from './TaiXiuRoom.js';
import { taiXiuRoutes } from './taixiu.js';

describe('Tài Xỉu rules and fairness', () => {
  it('classifies boundary totals and every triple correctly', () => {
    expect(classifyDice([1, 1, 1])).toEqual({ total: 3, outcome: 'TRIPLE' });
    expect(classifyDice([1, 1, 2])).toEqual({ total: 4, outcome: 'XIU' });
    expect(classifyDice([4, 3, 3])).toEqual({ total: 10, outcome: 'XIU' });
    expect(classifyDice([5, 3, 3])).toEqual({ total: 11, outcome: 'TAI' });
    expect(classifyDice([6, 6, 5])).toEqual({ total: 17, outcome: 'TAI' });
    expect(classifyDice([6, 6, 6])).toEqual({ total: 18, outcome: 'TRIPLE' });
    for (let face = 1; face <= 6; face++) expect(classifyDice([face, face, face]).outcome).toBe('TRIPLE');
  });

  it('derives stable, valid dice from the committed server seed and round id', async () => {
    const seed = '4d8f835d712151aa39c1a206754c166c3a1a85654548a088b8db2d311db69b5d';
    const first = await fairDice(seed, 'round-a');
    expect(first).toHaveLength(3);
    expect(first.every(face => face >= 1 && face <= 6)).toBe(true);
    expect(await fairDice(seed, 'round-a')).toEqual(first);
    expect(await fairDice(seed, 'round-b')).not.toEqual(first);
  });

  it('keeps the revealed dice visible under the lifted bowl before paying and closing the round', async () => {
    const alarms = [];
    const room = new TaiXiuRoom({ storage: { put: async () => {}, setAlarm: async time => alarms.push(time) } }, {
      DB: { prepare: () => ({ bind: () => ({ run: async () => ({ success: true }) }) }) },
    });
    let broadcasts = 0;
    room.broadcast = async () => { broadcasts++; };
    room.settleRound = async () => { throw new Error('payout must wait for the reveal animation alarm'); };
    const state = { roomId: 'global', roundId: 'round-1', phase: 'RESULT', phaseEndsAt: Date.now() - 1, dice: [2, 4, 6], bowlOpen: false };

    expect(await room.openBowl(state)).toBe(true);
    expect(state).toMatchObject({ phase: 'SETTLING', bowlOpen: true, dice: [2, 4, 6] });
    expect(state.phaseEndsAt).toBeGreaterThan(Date.now());
    expect(alarms).toHaveLength(1);
    expect(broadcasts).toBe(1);
    expect(await room.openBowl(state)).toBe(false);
  });

  it('protects every Tài Xỉu API behind the account session', async () => {
    const path = '/api/tai-xiu/rooms';
    const response = await taiXiuRoutes(new Request(`https://game.test${path}`), {}, new URL(`https://game.test${path}`), async () => null);
    expect(response.status).toBe(401);
  });

  it('uses one fixed server-wide room id', async () => {
    const { GLOBAL_ROOM_ID } = await import('./taixiu.js');
    expect(GLOBAL_ROOM_ID).toBe('00000000-0000-4000-8000-000000000001');
  });
});
