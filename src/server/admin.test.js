import { describe, expect, it } from 'vitest';
import { adminRoutes } from './admin.js';

class AdminDb {
  users = new Map([[1, { id: 1, is_suspended: 0 }], [2, { id: 2, is_suspended: 0 }]]);
  roles = new Set([1]);
  sessions = new Set([2]);
  reports = new Map([['report-1', { id: 'report-1', status: 'pending' }]]);
  logs = [];

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql.includes("SELECT role FROM admin_roles")) return this.roles.has(p[0]) ? { role: 'admin' } : null;
      if (sql === 'SELECT id,is_suspended FROM users WHERE id=?') return this.users.get(p[0]) || null;
      if (sql === 'SELECT id FROM player_reports WHERE id=?') return this.reports.get(p[0]) || null;
      return null;
    };
    statement.all = async () => ({ results: [] });
    statement.run = async () => ({ meta: { changes: 0 } });
    return statement;
  }

  async batch(statements) {
    let changes = 0;
    return statements.map(statement => {
      const { sql, params: p } = statement;
      if (sql.startsWith('UPDATE users SET is_suspended=')) {
        const row = this.users.get(p[1]), changed = !!row && row.is_suspended !== p[2];
        if (changed) row.is_suspended = p[0];
        changes = changed ? 1 : 0;
      } else if (sql.startsWith('UPDATE player_reports SET status=')) {
        const row = this.reports.get(p[1]), changed = !!row && row.status !== p[2];
        if (changed) row.status = p[0];
        changes = changed ? 1 : 0;
      } else if (sql.startsWith('INSERT INTO admin_logs')) {
        if (sql.includes('WHERE changes()=1') && changes === 1) this.logs.push({ adminId: p[0], action: p[1], targetType: p[2], targetId: p[3], details: p[4] });
        changes = sql.includes('WHERE changes()=1') && changes === 1 ? 1 : 0;
      } else if (sql.startsWith('DELETE FROM sessions')) {
        const removed = changes === 1 && this.sessions.delete(p[0]);
        changes = removed ? 1 : 0;
      } else throw new Error(`Unexpected batch SQL: ${sql}`);
      return { meta: { changes } };
    });
  }
}

function call(db, path, userId, method = 'GET') {
  const url = new URL(`https://game.test${path}`);
  return adminRoutes(new Request(url, { method }), { DB: db }, url, async () => userId ? { id: userId, username: `u${userId}` } : null);
}

describe('admin authorization and moderation routes', () => {
  it('rejects anonymous and non-admin access before changing account state', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/users/2/suspend', null, 'POST')).status).toBe(401);
    expect((await call(db, '/api/admin/users/2/suspend', 2, 'POST')).status).toBe(403);
    expect(db.users.get(2).is_suspended).toBe(0);
    expect(db.logs).toHaveLength(0);
  });

  it('prevents self-suspension and only logs actual suspend/unsuspend transitions', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/users/1/suspend', 1, 'POST')).status).toBe(409);
    const suspended = await call(db, '/api/admin/users/2/suspend', 1, 'POST');
    expect(suspended.status).toBe(200);
    expect(db.users.get(2).is_suspended).toBe(1);
    expect(db.sessions.has(2)).toBe(false);
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/users/2/suspend', 1, 'POST')).status).toBe(409);
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/users/2/unsuspend', 1, 'POST')).status).toBe(200);
    expect(db.users.get(2).is_suspended).toBe(0);
    expect(db.logs).toHaveLength(2);
  });

  it('only logs a real report status transition and distinguishes missing reports', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/reports/report-1/resolved', 1, 'POST')).status).toBe(200);
    expect(db.reports.get('report-1').status).toBe('resolved');
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/reports/report-1/resolved', 1, 'POST')).status).toBe(409);
    expect((await call(db, '/api/admin/reports/missing/resolved', 1, 'POST')).status).toBe(404);
    expect(db.logs).toHaveLength(1);
  });
});
