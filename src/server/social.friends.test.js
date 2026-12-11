import { describe, expect, it } from 'vitest';
import { socialRoutes } from './social.js';

class SocialDb {
  requests = [];
  friends = new Set();
  blocked = new Set();
  notifications = [];
  reports = [];
  declineBeforeNextBatch = false;
  acceptBeforeNextDecline = false;
  blockBeforeFriendInsert = false;
  searches = [];

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql === 'SELECT COUNT(*) AS unread FROM notifications WHERE user_id=? AND is_read=0') return { unread: this.notifications.filter(row => row.user_id === p[0] && !row.is_read).length };
      if (sql === 'SELECT id FROM users WHERE id=?') return [1,2].includes(p[0]) ? { id: p[0] } : null;
      if (sql.includes('FROM sessions s JOIN users u')) return { id: 1, username: 'alice', coins: 1000, display_name: 'Alice', expires_at: new Date(Date.now() + 60_000).toISOString() };
      if (sql.includes('FROM blocked_users')) return this.blocked.has(`${p[0]}:${p[1]}`) || this.blocked.has(`${p[2]}:${p[3]}`) ? { found: 1 } : null;
      if (sql.includes('FROM friends WHERE user_id=? AND friend_id=?')) return this.friends.has(`${p[0]}:${p[1]}`) ? { found: 1 } : null;
      if (sql.includes("FROM friend_requests WHERE from_user=? AND to_user=? AND status='pending'")) {
        const row = this.requests.find(item => item.from_user === p[0] && item.to_user === p[1] && item.status === 'pending');
        return row ? structuredClone(row) : null;
      }
      if (sql.includes('SELECT id,status FROM friend_requests WHERE from_user=? AND to_user=?')) {
        const row = this.requests.find(item => item.from_user === p[0] && item.to_user === p[1]);
        return row ? structuredClone(row) : null;
      }
      if (sql.includes('SELECT id,from_user,to_user,status FROM friend_requests WHERE id=?')) {
        const row = this.requests.find(item => item.id === p[0] && item.to_user === p[1] && item.status === 'pending');
        return row ? structuredClone(row) : null;
      }
      if (sql === 'SELECT username FROM users WHERE id=?') return { username: p[0] === 1 ? 'alice' : 'bob' };
      if (sql.includes('SELECT id FROM users WHERE id=?')) return [1,2,3].includes(p[0]) ? { id: p[0] } : null;
      return null;
    };
    statement.run = async () => {
      if (sql.startsWith('DELETE FROM blocked_users')) {
        const removed = this.blocked.delete(`${statement.params[0]}:${statement.params[1]}`);
        return { meta: { changes: removed ? 1 : 0 } };
      }
      if (sql.startsWith('INSERT INTO notifications')) {
        this.notifications.push({ id: statement.params[0], user_id: statement.params[1], kind: statement.params[2], payload: JSON.parse(statement.params[3]) });
        return { meta: { changes: 1 } };
      }
      if (sql.startsWith('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?')) {
        const row = this.notifications.find(item => item.id === statement.params[0] && item.user_id === statement.params[1]);
        if (row) row.is_read = 1;
        return { meta: { changes: row ? 1 : 0 } };
      }
      if (sql.startsWith('UPDATE notifications SET is_read=1 WHERE user_id=?')) {
        let changes = 0;
        for (const row of this.notifications) if (row.user_id === statement.params[0] && !row.is_read) { row.is_read = 1; changes++; }
        return { meta: { changes } };
      }
      if (sql.startsWith('INSERT INTO player_reports')) {
        this.reports.push({ id: statement.params[0], reporter_id: statement.params[1], reported_user_id: statement.params[2], reason: statement.params[3], details: statement.params[4] });
        return { meta: { changes: 1 } };
      }
      if (sql.startsWith("UPDATE friend_requests SET status='declined'") && this.acceptBeforeNextDecline) {
        const request = this.requests.find(row => row.id === statement.params[0] && row.status === 'pending');
        if (request) {
          request.status = 'accepted';
          this.friends.add(`${request.to_user}:${request.from_user}`);
          this.friends.add(`${request.from_user}:${request.to_user}`);
        }
        this.acceptBeforeNextDecline = false;
      }
      if (sql.startsWith("UPDATE friend_requests SET status='declined'")) {
        const request = this.requests.find(row => row.id === statement.params[0] && row.status === 'pending');
        if (request) request.status = 'declined';
        return { meta: { changes: request ? 1 : 0 } };
      }
      return { meta: { changes: 0 } };
    };
    statement.all = async () => {
      const p = statement.params;
      if (sql.startsWith('SELECT id,username,coins FROM users')) {
        this.searches.push({ params: p });
        const hidden = this.blocked.has('1:2') || this.blocked.has('2:1');
        return { results: hidden ? [] : [{ id: 2, username: 'bob', coins: 1000 }] };
      }
      if (sql.startsWith('SELECT id,kind,payload,is_read AS isRead,created_at AS createdAt FROM notifications')) {
        const rows = this.notifications.filter(row => row.user_id === p[0]).slice(0, 50).map(row => ({ id: row.id, kind: row.kind, payload: JSON.stringify(row.payload), isRead: row.is_read || 0, createdAt: 'test-time' }));
        return { results: rows };
      }
      if (sql.includes('FROM friends f JOIN users')) return { results: [...this.friends].filter(edge => Number(edge.split(':')[0]) === p[0]).map(edge => ({ id: Number(edge.split(':')[1]), username: edge.split(':')[1] === '1' ? 'alice' : 'bob', displayName: '', xp: 0 })) };
      if (sql.includes('FROM friend_requests r JOIN users u ON u.id=r.from_user')) return { results: this.requests.filter(row => row.to_user === p[0] && row.status === 'pending').map(row => ({ id: row.id, userId: row.from_user, username: row.from_user === 1 ? 'alice' : 'bob' })) };
      if (sql.includes('FROM friend_requests r JOIN users u ON u.id=r.to_user')) return { results: this.requests.filter(row => row.from_user === p[0] && row.status === 'pending').map(row => ({ id: row.id, userId: row.to_user, username: row.to_user === 1 ? 'alice' : 'bob' })) };
      return { results: [] };
    };
    return statement;
  }

  async batch(statements) {
    if (this.declineBeforeNextBatch) {
      const pending = this.requests.find(request => request.status === 'pending');
      if (pending) pending.status = 'declined';
      this.declineBeforeNextBatch = false;
    }
    const results = [];
    for (const statement of statements) {
      const p = statement.params, sql = statement.sql;
      if (sql.startsWith('DELETE FROM friend_requests')) {
        const index = this.requests.findIndex(row => row.id === p[0] && row.status === 'declined');
        if (index >= 0) this.requests.splice(index, 1);
        results.push({ meta: { changes: index >= 0 ? 1 : 0 } });
      } else if (sql.startsWith('INSERT INTO friend_requests')) {
        if (this.requests.some(row => row.from_user === p[1] && row.to_user === p[2])) throw new Error('unique from/to request');
        this.requests.push({ id: p[0], from_user: p[1], to_user: p[2], status: 'pending' });
        results.push({ meta: { changes: 1 } });
      } else if (sql.startsWith('INSERT INTO notifications')) {
        this.notifications.push({ id: p[0], user_id: p[1], kind: p[2], payload: JSON.parse(p[3]) });
        results.push({ meta: { changes: 1 } });
      } else if (sql.startsWith("UPDATE friend_requests SET status='accepted'")) {
        const request = this.requests.find(row => row.id === p[0] && row.to_user === p[1] && row.status === 'pending');
        if (request) request.status = 'accepted';
        results.push({ meta: { changes: request ? 1 : 0 } });
      } else if (sql.startsWith('INSERT OR IGNORE INTO friends')) {
        const request = this.requests.find(row => row.id === p[2] && row.to_user === p[3] && row.status === 'accepted');
        if (this.blockBeforeFriendInsert && request) this.blocked.add(`${request.from_user}:${request.to_user}`);
        const relation = `${p[0]}:${p[1]}`;
        const blocked = request && (this.blocked.has(`${request.from_user}:${request.to_user}`) || this.blocked.has(`${request.to_user}:${request.from_user}`));
        const inserted = !!request && !blocked && !this.friends.has(relation);
        if (inserted) this.friends.add(relation);
        results.push({ meta: { changes: inserted ? 1 : 0 } });
      } else if (sql.startsWith('INSERT OR IGNORE INTO blocked_users')) {
        const relation = `${p[0]}:${p[1]}`, inserted = !this.blocked.has(relation);
        this.blocked.add(relation);
        results.push({ meta: { changes: inserted ? 1 : 0 } });
      } else if (sql.startsWith('DELETE FROM friends')) {
        const first = this.friends.delete(`${p[0]}:${p[1]}`), second = this.friends.delete(`${p[2]}:${p[3]}`);
        results.push({ meta: { changes: Number(first) + Number(second) } });
      } else if (sql.startsWith("UPDATE friend_requests SET status='declined' WHERE status='pending'")) {
        let changes = 0;
        for (const request of this.requests) if (request.status === 'pending' && ((request.from_user === p[0] && request.to_user === p[1]) || (request.from_user === p[2] && request.to_user === p[3]))) { request.status = 'declined'; changes++; }
        results.push({ meta: { changes } });
      } else throw new Error(`Unexpected statement: ${sql}`);
    }
    return results;
  }
}

function makeRoute(db, userId = 1) {
  const user = { id: userId, username: userId === 1 ? 'alice' : 'bob', display_name: userId === 1 ? 'Alice' : 'Bob' };
  return (path, method = 'POST', body) => socialRoutes(new Request(`https://game.test${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  }), { DB: db }, new URL(`https://game.test${path}`), async () => user);
}

describe('friend request API', () => {
  it('allows a new request after a prior request was declined', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'old', from_user: 1, to_user: 2, status: 'declined' });
    const response = await makeRoute(db)('/api/friends/request', 'POST', { userId: 2 });
    expect(response.status).toBe(201);
    expect(db.requests).toHaveLength(1);
    expect(db.requests[0]).toMatchObject({ from_user: 1, to_user: 2, status: 'pending' });
    expect(db.notifications).toHaveLength(1);
  });

  it('creates both friend links only when the pending request is atomically accepted', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'req-1', from_user: 1, to_user: 2, status: 'pending' });
    const response = await makeRoute(db, 2)('/api/friends/requests/req-1/accept');
    expect(response.status).toBe(200);
    expect(db.requests[0].status).toBe('accepted');
    expect(db.friends).toEqual(new Set(['2:1','1:2']));
    expect(db.notifications).toHaveLength(1);
  });

  it('does not create friendship if a concurrent decline or block wins the request transition', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'req-2', from_user: 1, to_user: 2, status: 'pending' });
    db.declineBeforeNextBatch = true;
    const response = await makeRoute(db, 2)('/api/friends/requests/req-2/accept');
    expect(response.status).toBe(409);
    expect(db.requests[0].status).toBe('declined');
    expect(db.friends.size).toBe(0);
  });

  it('does not send duplicate notifications for an already pending request', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'req-3', from_user: 1, to_user: 2, status: 'pending' });
    const response = await makeRoute(db)('/api/friends/request', 'POST', { userId: 2 });
    expect(response.status).toBe(409);
    expect(db.notifications).toHaveLength(0);
  });

  it('reports a conflict instead of claiming decline succeeded if acceptance wins concurrently', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'req-4', from_user: 1, to_user: 2, status: 'pending' });
    db.acceptBeforeNextDecline = true;
    const response = await makeRoute(db, 2)('/api/friends/requests/req-4/decline');
    expect(response.status).toBe(409);
    expect(db.requests[0].status).toBe('accepted');
    expect(db.friends.size).toBe(2);
  });

  it('never creates a friend link if a block lands between acceptance and friend-row writes', async () => {
    const db = new SocialDb();
    db.requests.push({ id: 'req-5', from_user: 1, to_user: 2, status: 'pending' });
    db.blockBeforeFriendInsert = true;
    const response = await makeRoute(db, 2)('/api/friends/requests/req-5/accept');
    expect(response.status).toBe(200);
    expect(db.requests[0].status).toBe('accepted');
    expect(db.friends.size).toBe(0);
  });

  it('block removes the mutual friendship and cancels pending requests in both directions', async () => {
    const db = new SocialDb();
    db.friends.add('1:2'); db.friends.add('2:1');
    db.requests.push({ id: 'out', from_user: 1, to_user: 2, status: 'pending' });
    db.requests.push({ id: 'in', from_user: 2, to_user: 1, status: 'pending' });
    const response = await makeRoute(db)('/api/blocks/2');
    expect(response.status).toBe(200);
    expect(db.blocked.has('1:2')).toBe(true);
    expect(db.friends.size).toBe(0);
    expect(db.requests.every(request => request.status === 'declined')).toBe(true);
  });

  it('unblock removes only the block edge and does not restore friendship', async () => {
    const db = new SocialDb();
    db.blocked.add('1:2');
    const response = await makeRoute(db)('/api/blocks/2', 'DELETE');
    expect(response.status).toBe(200);
    expect(db.blocked.has('1:2')).toBe(false);
    expect(db.friends.size).toBe(0);
  });

  it('removes both friend links and ends pending requests in either direction', async () => {
    const db = new SocialDb();
    db.friends.add('1:2'); db.friends.add('2:1');
    db.requests.push({ id: 'out', from_user: 1, to_user: 2, status: 'pending' });
    db.requests.push({ id: 'in', from_user: 2, to_user: 1, status: 'pending' });
    const response = await makeRoute(db)('/api/friends/2', 'DELETE');
    expect(response.status).toBe(200);
    expect(db.friends.size).toBe(0);
    expect(db.requests.every(request => request.status === 'declined')).toBe(true);
  });

  it('returns friend requests only for the authenticated account and keeps search separated from social controls', async () => {
    const db = new SocialDb();
    const response = await makeRoute(db, 2)('/api/friends', 'GET');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ friends: [], incoming: [], outgoing: [] });
  });

  it('player search excludes blocked relationships and requires an authenticated session', async () => {
    const db = new SocialDb();
    const env = { DB: db, ASSETS: { fetch: async () => new Response('asset') } };
    const request = new Request('https://game.test/api/users?q=bo', { headers: { cookie: 'sam_session=session-1' } });
    const response = await (await import('../../worker.js')).default.fetch(request, env);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ users: [{ id: 2, username: 'bob', coins: 1000 }] });
    db.blocked.add('1:2');
    const hidden = await (await import('../../worker.js')).default.fetch(request, env);
    expect(hidden.status).toBe(200);
    expect(await hidden.json()).toEqual({ users: [] });
    const anonymous = await (await import('../../worker.js')).default.fetch(new Request('https://game.test/api/users?q=bo'), env);
    expect(anonymous.status).toBe(401);
  });

  it('notifications are scoped to the owner; read-one cannot mark another account notification', async () => {
    const db = new SocialDb();
    db.notifications.push({ id: 'note-a', user_id: 1, kind: 'one', payload: { text: 'private' }, is_read: 0 });
    db.notifications.push({ id: 'note-b', user_id: 2, kind: 'two', payload: { text: 'other' }, is_read: 0 });
    const own = await makeRoute(db, 1)('/api/notifications', 'GET');
    expect(await own.json()).toMatchObject({ unread: 1, notifications: [{ id: 'note-a', payload: { text: 'private' } }] });
    const other = await makeRoute(db, 2)('/api/notifications/note-a/read');
    expect(other.status).toBe(200);
    expect(db.notifications[0].is_read).toBe(0);
    const ownRead = await makeRoute(db, 1)('/api/notifications/note-a/read');
    expect(ownRead.status).toBe(200);
    expect(db.notifications[0].is_read).toBe(1);
    const ownReadAll = await makeRoute(db, 2)('/api/notifications/read-all');
    expect(ownReadAll.status).toBe(200);
    expect(db.notifications[1].is_read).toBe(1);
  });

  it('reports the total unread badge count even when the displayed inbox is capped', async () => {
    const db = new SocialDb();
    db.notifications = Array.from({ length: 55 }, (_, index) => ({ id: `note-${index}`, user_id: 1, kind: 'one', payload: {}, is_read: 0 }));
    const response = await makeRoute(db, 1)('/api/notifications', 'GET');
    const body = await response.json();
    expect(body.notifications).toHaveLength(50);
    expect(body.unread).toBe(55);
  });

  it('validates reports and stores only a report about another existing user', async () => {
    const db = new SocialDb();
    const invalid = await makeRoute(db)('/api/reports', 'POST', { userId: 1, reason: 'abuse' });
    expect(invalid.status).toBe(400);
    const valid = await makeRoute(db)('/api/reports', 'POST', { userId: 2, reason: 'harassment', details: 'Please review.' });
    expect(valid.status).toBe(201);
    expect(db.reports).toMatchObject([{ reporter_id: 1, reported_user_id: 2, reason: 'harassment', details: 'Please review.' }]);
  });
});
