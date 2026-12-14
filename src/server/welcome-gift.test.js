import { describe, expect, it } from 'vitest';
import { profileRoutes } from './profiles.js';

class GiftDb {
  coins = new Map([[1, 1000], [2, 1000]]);
  offers = new Set(['1']);
  claims = new Set();

  prepare(sql) {
    const statement = { params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql.startsWith('SELECT EXISTS(')) return { offered: Number(this.offers.has(String(p[0]).replace('welcome-offer-', ''))), claimed: Number(this.claims.has(String(p[2]).replace('welcome-claim-', ''))) };
      if (sql === 'SELECT coins FROM users WHERE id=?') return { coins: this.coins.get(p[0]) };
      return null;
    };
    return statement;
  }

  async batch(statements) {
    let changed = 0;
    return statements.map((statement, index) => {
      const p = statement.params;
      if (index === 0) {
        const id = String(p[0]);
        const valid = this.offers.has(id) && !this.claims.has(id);
        if (valid) this.claims.add(id);
        changed = Number(valid);
        return { meta: { changes: changed } };
      }
      const [grant, userId, ceiling] = p;
      const balance = this.coins.get(userId);
      const applied = changed === 1 && balance <= ceiling;
      if (applied) this.coins.set(userId, balance + grant);
      changed = Number(applied);
      return { meta: { changes: changed } };
    });
  }
}

function call(DB, path, userId, method = 'GET') {
  const url = new URL(`https://game.test${path}`);
  const req = new Request(url, { method });
  return profileRoutes(req, { DB }, url, async () => userId ? { id: userId, username: `user${userId}` } : null);
}

describe('one-time welcome virtual coin gift', () => {
  it('requires login and shows the offer only for accounts with a registration offer', async () => {
    const DB = new GiftDb();
    expect((await call(DB, '/api/welcome-gift', null)).status).toBe(401);
    expect(await (await call(DB, '/api/welcome-gift', 1)).json()).toEqual({ available: true, claimed: false });
    expect(await (await call(DB, '/api/welcome-gift', 2)).json()).toEqual({ available: false, claimed: false });
  });

  it('grants one billion virtual coins once, with retries unable to duplicate the credit', async () => {
    const DB = new GiftDb();
    expect((await call(DB, '/api/welcome-gift/claim', null, 'POST')).status).toBe(401);
    const claimed = await call(DB, '/api/welcome-gift/claim', 1, 'POST');
    expect(claimed.status).toBe(200);
    expect(await claimed.json()).toMatchObject({ ok: true, granted: 1_000_000_000, balance: 1_000_001_000 });
    expect(DB.coins.get(1)).toBe(1_000_001_000);
    expect((await call(DB, '/api/welcome-gift/claim', 1, 'POST')).status).toBe(409);
    expect(DB.coins.get(1)).toBe(1_000_001_000);
    expect(DB.coins.get(2)).toBe(1000);
  });
});
