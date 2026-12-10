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
    statement.run = async () => {
      const p = statement.params;
      if (sql.startsWith('INSERT INTO admin_logs')) this.logs.push({ adminId: p[0], action: p[1], targetType: p[2], targetId: p[3], details: p[4] });
      if (sql.startsWith('UPDATE admin_logs SET action=')) {
        const log = this.logs.find(entry => entry.adminId === p[2] && entry.targetType === p[3] && entry.targetId === p[4] && entry.details === p[5]);
        if (log) { log.action = p[0]; log.details = p[1]; }
      }
      return { meta: { changes: 1 } };
    };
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

function call(db, path, userId, method = 'GET', options = {}) {
  const url = new URL(`https://game.test${path}`);
  const headers = options.body ? { 'content-type': 'application/json' } : {};
  return adminRoutes(new Request(url, { method, headers, ...(options.body ? { body: JSON.stringify(options.body) } : {}) }), { DB: db, ...options.env }, url, async () => userId ? { id: userId, username: `u${userId}` } : null);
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

  it('requires a reason and records the admin room-close outcome around the DO action', async () => {
    const db = new AdminDb();
    let calls = 0, actionPath = '';
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async request => { calls++; actionPath = new URL(request.url).pathname; return new Response(JSON.stringify({ ok: true }), { status: 200 }); } }) };
    const path = '/api/admin/rooms/ROOM01/close';
    expect((await call(db, path, 1, 'POST', { env: { ROOMS } })).status).toBe(400);
    expect((await call(db, path, 1, 'POST', { env: { ROOMS }, body: { reason: 'too short' } })).status).toBe(400);
    expect(calls).toBe(0);

    const response = await call(db, path, 1, 'POST', { env: { ROOMS }, body: { reason: 'Reported room abuse, ticket MOD-42.' } });
    expect(response.status).toBe(200);
    expect(actionPath).toBe('/admin-close');
    expect(calls).toBe(1);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ reason: 'Reported room abuse, ticket MOD-42.', outcome: 'applied' });
  });

  it('records a rejected room-close result without claiming the room was closed', async () => {
    const db = new AdminDb();
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async () => new Response(JSON.stringify({ error: 'Room already closed.' }), { status: 409 }) }) };
    const response = await call(db, '/api/admin/rooms/ROOM01/close', 1, 'POST', { env: { ROOMS }, body: { reason: 'Duplicate moderation request.' } });
    expect(response.status).toBe(409);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room-rejected');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ outcome: 'rejected', reason: 'Duplicate moderation request.' });
  });

  it('preserves an audit record with uncertain outcome when the DO call fails', async () => {
    const db = new AdminDb();
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async () => { throw new Error('simulated network failure'); } }) };
    const response = await call(db, '/api/admin/rooms/ROOM01/close', 1, 'POST', { env: { ROOMS }, body: { reason: 'Investigating a reported exploit.' } });
    expect(response.status).toBe(503);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room-uncertain');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ outcome: 'uncertain', reason: 'Investigating a reported exploit.' });
  });
});
