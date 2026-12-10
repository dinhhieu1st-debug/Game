import { describe, expect, it } from 'vitest';
import { socialRoutes } from './social.js';

class SocialDb {
  requests = [];
  friends = new Set();
  blocked = new Set();
  notifications = [];
  declineBeforeNextBatch = false;
  acceptBeforeNextDecline = false;
  blockBeforeFriendInsert = false;

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql === 'SELECT id FROM users WHERE id=?') return [1,2].includes(p[0]) ? { id: p[0] } : null;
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
      return null;
    };
    statement.run = async () => {
      if (sql.startsWith('INSERT INTO notifications')) {
        this.notifications.push({ id: statement.params[0], user_id: statement.params[1], kind: statement.params[2], payload: JSON.parse(statement.params[3]) });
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
});
