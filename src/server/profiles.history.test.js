import { describe, expect, it } from 'vitest';
import { recordCompletedRoom } from './profiles.js';

class HistoryDb {
  profiles = new Map();
  history = new Set();
  achievements = new Set();
  batchCount = 0;
  failBatchNumber = 0;

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql === 'SELECT username FROM users WHERE id=?') return [1, 2].includes(p[0]) ? { username: p[0] === 1 ? 'alice' : 'bob' } : null;
      if (sql === 'SELECT games_played,wins FROM player_profiles WHERE user_id=?') return this.profiles.get(p[0]) || null;
      return null;
    };
    statement.run = async () => {
      if (sql.startsWith('INSERT OR IGNORE INTO user_achievements')) this.achievements.add(`${statement.params[0]}:${sql.includes('first-game') ? 'first-game' : sql.includes('ten-games') ? 'ten-games' : 'first-win'}`);
      return { meta: { changes: 1 } };
    };
    return statement;
  }

  async batch(statements) {
    this.batchCount++;
    if (this.batchCount === this.failBatchNumber) throw new Error('simulated D1 player transaction failure');
    const p0 = statements[0].params, profileId = p0[0];
    if (!this.profiles.has(profileId)) this.profiles.set(profileId, { games_played: 0, wins: 0, xp: 0, style_points: 0, current_streak: 0, best_streak: 0 });
    const historyParams = statements[1].params;
    const key = `${historyParams[0]}:${historyParams[1]}`;
    const inserted = !this.history.has(key);
    if (inserted) this.history.add(key);
    if (inserted) {
      const stats = this.profiles.get(profileId), [xp, points, won, streak, best] = statements[2].params;
      stats.xp += xp; stats.style_points += points; stats.games_played++; stats.wins += won;
      stats.current_streak = won ? stats.current_streak + streak : 0;
      stats.best_streak = Math.max(stats.best_streak, stats.current_streak);
    }
    return [{ meta: { changes: 1 } }, { meta: { changes: inserted ? 1 : 0 } }, { meta: { changes: inserted ? 1 : 0 } }];
  }
}

function completedRound() {
  return {
    roundId: 'round-1', roomId: 'ROOM01', gameType: 'sam', roundWinner: '1',
    players: [{ id: '1' }, { id: '2' }],
    results: [{ id: '1', delta: 10 }, { id: '2', delta: -10 }],
    hands: { 1: [], 2: [{ value: '3', suit: '♠' }] },
  };
}

describe('completed-round profile accounting', () => {
  it('records history and profile stats once even when a completed room is retried', async () => {
    const DB = new HistoryDb(), room = completedRound(), env = { DB };
    await recordCompletedRoom(env, room);
    await recordCompletedRoom(env, { ...completedRound() });
    expect(DB.history).toEqual(new Set(['round-1:1','round-1:2']));
    expect(DB.profiles.get(1)).toMatchObject({ games_played: 1, wins: 1, xp: 20, style_points: 10, current_streak: 1 });
    expect(DB.profiles.get(2)).toMatchObject({ games_played: 1, wins: 0, xp: 10, style_points: 3, current_streak: 0 });
    expect(DB.achievements.has('1:first-win')).toBe(true);
    expect(DB.achievements.has('2:first-game')).toBe(true);
  });

  it('retries a partially recorded round without double-crediting earlier players', async () => {
    const DB = new HistoryDb(), room = completedRound(), env = { DB };
    DB.failBatchNumber = 2;
    await expect(recordCompletedRoom(env, room)).rejects.toThrow('simulated D1 player transaction failure');
    expect(DB.profiles.get(1).games_played).toBe(1);
    expect(DB.profiles.has(2)).toBe(false);
    DB.failBatchNumber = 0;
    await recordCompletedRoom(env, room);
    expect(DB.profiles.get(1).games_played).toBe(1);
    expect(DB.profiles.get(2).games_played).toBe(1);
    expect(room.recordedRoundId).toBe('round-1');
  });
});
