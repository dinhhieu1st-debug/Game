import { describe, expect, it } from 'vitest';
import { rewardsRoutes } from './rewards.js';

class RewardsDb {
  user = { id: 7, username: 'player' };
  history = 1;
  profile = { xp: 0, style_points: 12 };
  claims = new Set();
  inventory = new Set();
  notifications = [];
  failBatch = false;

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql.includes('AS progress FROM game_history')) return { progress: this.history };
      if (sql.includes("strftime('%Y-%W','now') AS period")) return { period: '2026-50' };
      if (sql.includes('SELECT 1 AS claimed FROM mission_claims')) return this.claims.has(`${p[0]}:${p[1]}:${p[2]}`) ? { claimed: 1 } : null;
      if (sql.startsWith('SELECT id,cost FROM store_items')) return p[0] === 'theme-spring' ? { id: 'theme-spring', cost: 10 } : null;
      if (sql.includes('SELECT 1 AS owned FROM user_inventory')) return this.inventory.has(`${p[0]}:${p[1]}`) ? { owned: 1 } : null;
      if (sql.includes('SELECT style_points AS stylePoints FROM player_profiles')) return { stylePoints: this.profile.style_points };
      return null;
    };
    statement.run = async () => ({ meta: { changes: 1 } });
    statement.all = async () => ({ results: [] });
    return statement;
  }

  async batch(statements) {
    if (this.failBatch) throw new Error('simulated atomic D1 batch failure');
    let changes = 0;
    const results = [];
    for (const statement of statements) {
      const { sql, params: p } = statement;
      if (sql.includes('INSERT OR IGNORE INTO mission_claims')) {
        const key = `${p[0]}:${p[1]}:${p[2]}`;
        changes = this.claims.has(key) ? 0 : 1;
        if (changes) this.claims.add(key);
      } else if (sql.startsWith('UPDATE player_profiles SET xp=')) {
        const applied = changes === 1;
        if (applied) { this.profile.xp += p[0]; this.profile.style_points += p[1]; }
        changes = applied ? 1 : 0;
      } else if (sql.includes("SELECT ?,?,'mission-reward'")) {
        if (changes === 1) this.notifications.push({ id: p[0], userId: p[1], payload: JSON.parse(p[2]) });
        changes = changes === 1 ? 1 : 0;
      } else if (sql.startsWith('INSERT OR IGNORE INTO user_inventory')) {
        const key = `${p[0]}:${p[1]}`;
        changes = this.profile.style_points >= p[3] && !this.inventory.has(key) ? 1 : 0;
        if (changes) this.inventory.add(key);
      } else if (sql.startsWith('UPDATE player_profiles SET style_points=')) {
        const applied = changes === 1;
        if (applied) this.profile.style_points -= p[0];
        changes = applied ? 1 : 0;
      } else throw new Error(`Unexpected batch statement: ${sql}`);
      results.push({ meta: { changes } });
    }
    return results;
  }
}

function makeRoute(db, path, method = 'POST', user = { id: 7, username: 'player' }) {
  return rewardsRoutes(new Request(`https://game.test${path}`, { method }), { DB: db }, new URL(`https://game.test${path}`), async () => user);
}

describe('rewards transaction routes', () => {
  it('claims an eligible mission once and applies XP, points and notification together', async () => {
    const db = new RewardsDb();
    const first = await makeRoute(db, '/api/missions/daily-one/claim');
    expect(first.status).toBe(200);
    expect(db.claims.size).toBe(1);
    expect(db.profile).toEqual({ xp: 15, style_points: 22 });
    expect(db.notifications).toHaveLength(1);
    const duplicate = await makeRoute(db, '/api/missions/daily-one/claim');
    expect(duplicate.status).toBe(409);
    expect(db.profile).toEqual({ xp: 15, style_points: 22 });
    expect(db.notifications).toHaveLength(1);
  });

  it('does not partially grant a mission when the atomic batch fails', async () => {
    const db = new RewardsDb();
    db.failBatch = true;
    await expect(makeRoute(db, '/api/missions/daily-one/claim')).rejects.toThrow('simulated atomic D1 batch failure');
    expect(db.claims.size).toBe(0);
    expect(db.profile).toEqual({ xp: 0, style_points: 12 });
    expect(db.notifications).toHaveLength(0);
  });

  it('buys once, atomically debits style points, and does not debit on duplicate or insufficient balance', async () => {
    const db = new RewardsDb();
    const first = await makeRoute(db, '/api/store/theme-spring/buy');
    expect(first.status).toBe(200);
    expect(db.profile.style_points).toBe(2);
    expect(db.inventory.has('7:theme-spring')).toBe(true);
    expect((await makeRoute(db, '/api/store/theme-spring/buy')).status).toBe(409);
    expect(db.profile.style_points).toBe(2);

    const poor = new RewardsDb();
    poor.profile.style_points = 9;
    expect((await makeRoute(poor, '/api/store/theme-spring/buy')).status).toBe(409);
    expect(poor.profile.style_points).toBe(9);
    expect(poor.inventory.size).toBe(0);
  });
});
