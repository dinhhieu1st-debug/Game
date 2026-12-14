import { beforeAll, describe, expect, it, vi } from 'vitest';
import worker, { GameRoom } from '../../worker.js';

beforeAll(() => {
  if (!crypto.subtle.timingSafeEqual) Object.defineProperty(crypto.subtle, 'timingSafeEqual', {
    value: (left, right) => {
      const a = new Uint8Array(left.buffer || left, left.byteOffset || 0, left.byteLength);
      const b = new Uint8Array(right.buffer || right, right.byteOffset || 0, right.byteLength);
      if (a.length !== b.length) throw new Error('Inputs must have equal length.');
      let difference = 0;
      for (let index = 0; index < a.length; index++) difference |= a[index] ^ b[index];
      return difference === 0;
    },
  });
});

class AuthDb {
  users = new Map();
  sessions = new Map();
  invitations = new Map();
  notifications = [];
  nextId = 1;
  failBatchAfterFirst = false;

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql.startsWith('INSERT INTO users(username,password_hash)')) {
        const [username, password_hash] = p;
        if ([...this.users.values()].some(user => user.username.toLocaleLowerCase() === username.toLocaleLowerCase())) throw new Error('unique username');
        const user = { id: this.nextId++, username, password_hash, coins: 1000, is_suspended: 0, created_at: new Date().toISOString() };
        this.users.set(user.id, user);
        return { id: user.id, username: user.username, coins: user.coins };
      }
      if (sql.startsWith('SELECT id,username,coins,password_hash FROM users WHERE username=?')) {
        return [...this.users.values()].find(user => user.username.toLocaleLowerCase() === String(p[0]).toLocaleLowerCase()) || null;
      }
      if (sql.startsWith('SELECT id FROM users WHERE id=?')) return this.users.has(p[0]) ? { id: p[0] } : null;
      if (sql.startsWith('SELECT 1 AS found FROM blocked_users')) return null;
      if (sql.startsWith('SELECT id FROM invitations WHERE from_user=?')) {
        return [...this.invitations.values()].find(invite => invite.from_user === p[0] && invite.to_user === p[1] && invite.room_id === p[2] && invite.status === 'pending') || null;
      }
      if (sql.startsWith('SELECT id,from_user,to_user,room_id,status FROM invitations WHERE id=?')) {
        const invite = this.invitations.get(p[0]);
        return invite?.to_user === p[1] ? structuredClone(invite) : null;
      }
      if (sql.startsWith('SELECT id FROM invitations WHERE id=?')) {
        const invite = this.invitations.get(p[0]);
        return invite && String(invite.to_user) === String(p[1]) && invite.room_id === p[2] && invite.status === 'accepted' ? { id: invite.id } : null;
      }
      if (sql.startsWith('SELECT status FROM invitations WHERE id=?')) {
        const invite = this.invitations.get(p[0]);
        return invite?.to_user === p[1] ? { status: invite.status } : null;
      }
      if (sql === 'SELECT password_hash FROM users WHERE id=?') return this.users.get(p[0]) ? { password_hash: this.users.get(p[0]).password_hash } : null;
      if (sql.includes('FROM sessions s JOIN users u ON u.id=s.user_id')) {
        const session = this.sessions.get(p[0]);
        const user = session && this.users.get(session.user_id);
        return user && !user.is_suspended ? { id: user.id, username: user.username, coins: user.coins, expires_at: session.expires_at, display_name: user.username } : null;
      }
      return null;
    };
    statement.all = async () => {
      if (sql.startsWith('SELECT created_at AS createdAt,expires_at AS expiresAt,token_hash=? AS isCurrent FROM sessions')) {
        const [currentHash, userId] = statement.params;
        return { results: [...this.sessions.entries()].filter(([, session]) => session.user_id === userId).map(([hash, session]) => ({ createdAt: session.created_at, expiresAt: session.expires_at, isCurrent: hash === currentHash ? 1 : 0 })) };
      }
      return { results: [] };
    };
    statement.run = async () => {
      const p = statement.params;
      if (sql.startsWith('INSERT INTO sessions(')) this.sessions.set(p[0], { user_id: p[1], expires_at: p[2], created_at: new Date().toISOString() });
      else if (sql.startsWith('DELETE FROM sessions WHERE token_hash=')) this.sessions.delete(p[0]);
      else if (sql.startsWith('DELETE FROM sessions WHERE user_id=? AND token_hash<>?')) {
        let changes = 0;
        for (const [hash, session] of this.sessions) if (session.user_id === p[0] && hash !== p[1]) { this.sessions.delete(hash); changes++; }
        return { meta: { changes } };
      }
      else if (sql.startsWith('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?')) {
        const user = this.users.get(p[1]);
        if (user?.password_hash === p[2]) { user.password_hash = p[0]; return { meta: { changes: 1 } }; }
        return { meta: { changes: 0 } };
      } else if (sql.startsWith('DELETE FROM sessions WHERE user_id=? AND token_hash<>?')) {
        const userId = p[0], currentHash = p[1], newHash = p[3];
        if (this.users.get(p[2])?.password_hash === newHash) for (const [hash, session] of this.sessions) if (session.user_id === userId && hash !== currentHash) this.sessions.delete(hash);
      }
      else if (sql.startsWith('INSERT INTO invitations(')) {
        const [id, from_user, to_user, room_id] = p;
        this.invitations.set(id, { id, from_user, to_user, room_id, status: 'pending' });
      } else if (sql.startsWith("UPDATE invitations SET status='accepted'")) {
        const invite = this.invitations.get(p[0]);
        if (invite?.to_user === p[1] && invite.status === 'pending') { invite.status = 'accepted'; return { meta: { changes: 1 } }; }
        return { meta: { changes: 0 } };
      } else if (sql.startsWith("UPDATE invitations SET status='pending'")) {
        const invite = this.invitations.get(p[0]);
        if (invite?.to_user === p[1] && invite.status === 'accepted') { invite.status = 'pending'; return { meta: { changes: 1 } }; }
        return { meta: { changes: 0 } };
      } else if (sql.startsWith('INSERT INTO notifications(')) {
        this.notifications.push({ id: p[0], user_id: p[1], kind: p[2], payload: p[3] });
      }
      return { meta: { changes: 1 } };
    };
    return statement;
  }

  async batch(statements) {
    const users = structuredClone(this.users), sessions = structuredClone(this.sessions), results = [];
    try { for (const statement of statements) { results.push(await statement.run()); if (this.failBatchAfterFirst && results.length === 1) { this.failBatchAfterFirst = false; throw new Error('simulated batch failure'); } } return results; }
    catch (error) { this.users = users; this.sessions = sessions; throw error; }
  }
}

class RoomStorage {
  values = new Map();
  alarmAt = null;
  async get(key) { const value = this.values.get(key); return value === undefined ? undefined : structuredClone(value); }
  async put(values) { for (const [key, value] of Object.entries(values)) this.values.set(key, structuredClone(value)); }
  async delete(key) { return this.values.delete(key); }
  async getAlarm() { return this.alarmAt; }
  async setAlarm(value) { this.alarmAt = value; }
  async deleteAlarm() { this.alarmAt = null; }
}

function request(path, { method = 'GET', body, cookie } = {}) {
  if (body && ['/api/register', '/api/login'].includes(path) && !Object.hasOwn(body, 'ageConfirmed')) body = { ...body, ageConfirmed: true };
  const headers = { ...(body ? { 'content-type': 'application/json' } : {}), ...(['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? { origin: 'https://game.test' } : {}), ...(cookie ? { cookie } : {}) };
  return new Request(`https://game.test${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe('authentication and cross-device session flow', () => {
  it('requires an explicit 18+ self-attestation for both registration and login', async () => {
    const db = new AuthDb();
    const register = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'younguser', password: 'correct-horse-42', ageConfirmed: false } }), { DB: db });
    expect(register.status).toBe(400);
    expect(db.users.size).toBe(0);
    const withoutAttestation = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'nobody', password: 'correct-horse-42', ageConfirmed: false } }), { DB: db });
    expect(withoutAttestation.status).toBe(400);
    expect(db.sessions.size).toBe(0);
  });

  it('requires an authenticated session before opening the global lobby socket', async () => {
    const response = await worker.fetch(request('/api/lobby/socket'), { DB: new AuthDb() });
    expect(response.status).toBe(401);
  });

  it('applies both authentication limits before registration or password verification', async () => {
    const db = new AuthDb();
    const keys = [];
    const allow = { limit: async ({ key }) => { keys.push(key); return { success: true }; } };
    const denyName = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
    const registration = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'LimitedUser', password: 'correct-horse-42' } }), { DB: db, AUTH_IP_LIMITER: allow, AUTH_NAME_LIMITER: denyName });
    expect(registration.status).toBe(429);
    expect(db.users.size).toBe(0);
    expect(keys).toEqual(['ip:unknown', 'ip-name:unknown:limiteduser']);
    keys.length = 0;
    const denyIp = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
    const ipLimited = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'AnotherUser', password: 'correct-horse-42' } }), { DB: db, AUTH_IP_LIMITER: denyIp, AUTH_NAME_LIMITER: allow });
    expect(ipLimited.status).toBe(429);
    expect(db.users.size).toBe(0);
    expect(keys).toEqual(['ip:unknown', 'ip-name:unknown:anotheruser']);

    await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'LimitedUser', password: 'correct-horse-42' } }), { DB: db });
    keys.length = 0;
    const login = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'LIMITEDUSER', password: 'wrong-password' } }), { DB: db, AUTH_IP_LIMITER: allow, AUTH_NAME_LIMITER: denyName });
    expect(login.status).toBe(429);
    expect(keys).toEqual(['ip:unknown', 'ip-name:unknown:limiteduser']);
  });

  it('fails closed with 503 when an authentication limiter is unavailable', async () => {
    const db = new AuthDb();
    const unavailable = { limit: async () => { throw new Error('rate limiter unavailable'); } };
    const response = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'nobody', password: 'wrong-password' } }), { DB: db, AUTH_IP_LIMITER: unavailable, AUTH_NAME_LIMITER: { limit: async () => ({ success: true }) } });
    expect(response.status).toBe(503);
    expect(db.users.size).toBe(0);
  });

  it('validates registration and stores only a salted password hash', async () => {
    const db = new AuthDb();
    expect((await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'ab', password: 'short' } }), { DB: db } )).status).toBe(400);
    const response = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'Alice_1', password: 'correct-horse-42' } }), { DB: db });
    expect(response.status).toBe(201);
    const cookie = response.headers.get('set-cookie');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
    const stored = db.users.get(1).password_hash;
    expect(stored).toMatch(/^pbkdf2\$100000\$/);
    expect(stored).not.toContain('correct-horse-42');
    expect(db.sessions.size).toBe(1);
    expect(db.notifications).toContainEqual({ id: 'welcome-offer-1', user_id: 1, kind: 'welcome-offer', payload: '{}' });
  });

  it('authenticates on another request, rejects wrong passwords, and invalidates logout sessions', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'traveler', password: 'correct-horse-42' } }), { DB: db });
    const rawCookie = registered.headers.get('set-cookie').split(';')[0];
    expect((await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'traveler', password: 'incorrect-password' } }), { DB: db })).status).toBe(401);
    const login = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'TRAVELER', password: 'correct-horse-42' } }), { DB: db });
    expect(login.status).toBe(200);
    const deviceCookie = login.headers.get('set-cookie').split(';')[0];
    const me = await worker.fetch(request('/api/me', { cookie: deviceCookie }), { DB: db });
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ user: { id: 1, username: 'traveler' } });

    const logout = await worker.fetch(request('/api/logout', { method: 'POST', cookie: deviceCookie }), { DB: db });
    expect(logout.status).toBe(200);
    expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');
    expect((await worker.fetch(request('/api/me', { cookie: deviceCookie }), { DB: db })).status).toBe(401);
    expect(db.sessions.size).toBe(1);
    expect(rawCookie).not.toBe(deviceCookie);
  });

  it('changes password atomically, keeps the current session and revokes other devices', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'passwordowner', password: 'correct-horse-42' } }), { DB: db });
    const currentCookie = registered.headers.get('set-cookie').split(';')[0];
    const otherLogin = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'passwordowner', password: 'correct-horse-42' } }), { DB: db });
    const otherCookie = otherLogin.headers.get('set-cookie').split(';')[0];

    const changed = await worker.fetch(request('/api/account/password', { method: 'PUT', cookie: currentCookie, body: { currentPassword: 'correct-horse-42', newPassword: 'new-strong-password-9' } }), { DB: db });
    expect(changed.status).toBe(200);
    expect(await changed.json()).toMatchObject({ ok: true, revokedOtherSessions: true });
    expect((await worker.fetch(request('/api/me', { cookie: currentCookie }), { DB: db })).status).toBe(200);
    expect((await worker.fetch(request('/api/me', { cookie: otherCookie }), { DB: db })).status).toBe(401);
    expect((await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'passwordowner', password: 'correct-horse-42' } }), { DB: db })).status).toBe(401);
    expect((await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'passwordowner', password: 'new-strong-password-9' } }), { DB: db })).status).toBe(200);
  });

  it('lists only the signed-in account sessions and revokes other sessions idempotently', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'sessionowner', password: 'correct-horse-42' } }), { DB: db });
    const currentCookie = registered.headers.get('set-cookie').split(';')[0];
    const second = await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'sessionowner', password: 'correct-horse-42' } }), { DB: db });
    const secondCookie = second.headers.get('set-cookie').split(';')[0];

    const listed = await worker.fetch(request('/api/account/sessions', { cookie: currentCookie }), { DB: db });
    expect(listed.status).toBe(200);
    const sessions = await listed.json();
    expect(sessions.sessions).toHaveLength(2);
    expect(sessions.sessions.filter(session => session.current)).toHaveLength(1);
    expect(JSON.stringify(sessions)).not.toContain('sam_session');
    expect(JSON.stringify(sessions)).not.toContain('token_hash');

    const revoked = await worker.fetch(request('/api/account/sessions/revoke-others', { method: 'POST', cookie: currentCookie }), { DB: db });
    expect(revoked.status).toBe(200);
    expect(await revoked.json()).toMatchObject({ ok: true, revokedCount: 1 });
    expect((await worker.fetch(request('/api/me', { cookie: currentCookie }), { DB: db })).status).toBe(200);
    expect((await worker.fetch(request('/api/me', { cookie: secondCookie }), { DB: db })).status).toBe(401);

    const repeated = await worker.fetch(request('/api/account/sessions/revoke-others', { method: 'POST', cookie: currentCookie }), { DB: db });
    expect(await repeated.json()).toMatchObject({ ok: true, revokedCount: 0 });
  });

  it('requires authentication for session listing and revocation', async () => {
    const db = new AuthDb();
    expect((await worker.fetch(request('/api/account/sessions'), { DB: db })).status).toBe(401);
    expect((await worker.fetch(request('/api/account/sessions/revoke-others', { method: 'POST' }), { DB: db })).status).toBe(401);
    expect(db.sessions.size).toBe(0);
  });

  it('rate limits session revocation before deleting any sessions', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'sessionlimit', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'sessionlimit', password: 'correct-horse-42' } }), { DB: db });
    const limited = await worker.fetch(request('/api/account/sessions/revoke-others', { method: 'POST', cookie }), { DB: db, AUTH_NAME_LIMITER: { limit: async ({ key }) => { expect(key).toBe('session-revoke:1'); return { success: false }; } } });
    expect(limited.status).toBe(429);
    expect(db.sessions.size).toBe(2);
  });

  it('rejects an incorrect current password without revoking existing sessions', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'passwordwrong', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    const previousHash = db.users.get(1).password_hash;
    const response = await worker.fetch(request('/api/account/password', { method: 'PUT', cookie, body: { currentPassword: 'incorrect-current', newPassword: 'new-strong-password-9' } }), { DB: db });
    expect(response.status).toBe(401);
    expect(db.users.get(1).password_hash).toBe(previousHash);
    expect(db.sessions.size).toBe(1);
  });

  it('validates password-change payload sizes before hashing or database mutation', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'passwordlimits', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    const previousHash = db.users.get(1).password_hash;
    const missing = await worker.fetch(request('/api/account/password', { method: 'PUT', cookie, body: { currentPassword: 'correct-horse-42', newPassword: 'short' } }), { DB: db });
    expect(missing.status).toBe(400);
    const oversized = await worker.fetch(request('/api/account/password', { method: 'PUT', cookie, body: { currentPassword: 'x'.repeat(129), newPassword: 'new-strong-password-9' } }), { DB: db });
    expect(oversized.status).toBe(400);
    expect(db.users.get(1).password_hash).toBe(previousHash);
    expect(db.sessions.size).toBe(1);
  });

  it('rolls back a password change if the session-revocation batch fails', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'passwordatomic', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    await worker.fetch(request('/api/login', { method: 'POST', body: { username: 'passwordatomic', password: 'correct-horse-42' } }), { DB: db });
    const previousHash = db.users.get(1).password_hash;
    db.failBatchAfterFirst = true;

    const response = await worker.fetch(request('/api/account/password', { method: 'PUT', cookie, body: { currentPassword: 'correct-horse-42', newPassword: 'new-strong-password-9' } }), { DB: db });
    expect(response.status).toBe(500);
    expect(db.users.get(1).password_hash).toBe(previousHash);
    expect(db.sessions.size).toBe(2);
    expect((await worker.fetch(request('/api/me', { cookie }), { DB: db })).status).toBe(200);
  });

  it('rejects cross-origin auth mutations before accessing the account store', async () => {
    const db = new AuthDb();
    const req = new Request('https://game.test/api/register', { method: 'POST', headers: { origin: 'https://attacker.test', 'content-type': 'application/json' }, body: JSON.stringify({ username: 'badguy', password: 'long-enough-password' }) });
    expect((await worker.fetch(req, { DB: db })).status).toBe(403);
    expect(db.users.size).toBe(0);
  });

  it('does not expose internal room creation actions through the authenticated room router', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'roomguard', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    let durableObjectCalls = 0;
    const ROOMS = { idFromName: value => value, get: () => ({ fetch: async () => { durableObjectCalls++; return new Response('should not reach Durable Object'); } }) };

    const response = await worker.fetch(request('/api/rooms/ROOM01/r-create', { method: 'POST', body: { roomId: 'ROOM01', name: 'overwrite' }, cookie }), { DB: db, ROOMS });

    expect(response.status).toBe(404);
    expect(durableObjectCalls).toBe(0);
  });

  it('routes private room state with the session identity and ignores caller-supplied identity headers', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'privacycheck', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    let forwardedUserId;
    const ROOMS = { idFromName: value => value, get: () => ({ fetch: async roomRequest => {
      forwardedUserId = roomRequest.headers.get('x-uid');
      return new Response(JSON.stringify({ error: 'You are not a member of this room.' }), { status: 403, headers: { 'content-type': 'application/json' } });
    } }) };
    const req = request('/api/rooms/ROOM01/state', { cookie });
    req.headers.set('x-uid', '999999');

    const response = await worker.fetch(req, { DB: db, ROOMS });

    expect(response.status).toBe(403);
    expect(forwardedUserId).toBe('1');
    expect(await response.json()).toMatchObject({ error: 'You are not a member of this room.' });
  });

  it('completes an authenticated room lifecycle through the public Worker routes', async () => {
    const db = new AuthDb();
    const ownerRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'roomowner', password: 'correct-horse-42' } }), { DB: db });
    const guestRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'roomguest', password: 'correct-horse-42' } }), { DB: db });
    const ownerCookie = ownerRegister.headers.get('set-cookie').split(';')[0];
    const guestCookie = guestRegister.headers.get('set-cookie').split(';')[0];
    const storage = new RoomStorage();
    const sockets = [];
    const ctx = { storage, getWebSockets: () => sockets, acceptWebSocket: socket => sockets.push(socket) };
    const room = new GameRoom(ctx, { DB: db });
    let roomId;
    const ROOMS = {
      idFromName: id => { roomId = id; return id; },
      get: () => ({ fetch: req => room.fetch(req) }),
    };
    const env = { DB: db, ROOMS };

    const created = await worker.fetch(request('/api/rooms', { method: 'POST', body: { gameType: 'tienlen', maxPlayers: 2 }, cookie: ownerCookie }), env);
    expect(created.status).toBe(200);
    expect(roomId).toMatch(/^[A-Z0-9]{10}$/);
    const joined = await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: guestCookie }), env);
    expect(joined.status).toBe(200);

    const connected = await storage.get('state');
    for (const player of connected.players) player.connected = true;
    for (const member of connected.members) member.connected = true;
    await storage.put({ state: connected });

    for (const cookie of [ownerCookie, guestCookie]) {
      expect((await worker.fetch(request(`/api/rooms/${roomId}/ready`, { method: 'POST', body: {}, cookie }), env)).status).toBe(200);
    }
    const started = await worker.fetch(request(`/api/rooms/${roomId}/start`, { method: 'POST', body: {}, cookie: ownerCookie }), env);
    expect(started.status).toBe(200);
    const startView = await started.json();
    expect(startView.room).toMatchObject({ status: 'playing', matchState: 'PLAYING', rulesVersion: 'tienlen-mien-nam-v1' });
    const state = await storage.get('state');
    const actorId = state.currentTurnPlayerId;
    const actorCookie = String(actorId) === '1' ? ownerCookie : guestCookie;
    const actorView = await worker.fetch(request(`/api/rooms/${roomId}/state`, { cookie: actorCookie }), env);
    const actor = await actorView.json();
    const opening = actor.openingCard || actor.hand[0];
    const play = await worker.fetch(request(`/api/rooms/${roomId}/play`, { method: 'POST', body: { cards: [opening] }, cookie: actorCookie }), env);
    expect(play.status).toBe(200);
    const afterPlay = await play.json();
    expect(afterPlay.room.table.cards).toEqual([opening]);

    const nextId = (await storage.get('state')).currentTurnPlayerId;
    const nextCookie = String(nextId) === '1' ? ownerCookie : guestCookie;
    const pass = await worker.fetch(request(`/api/rooms/${roomId}/pass`, { method: 'POST', body: {}, cookie: nextCookie }), env);
    expect(pass.status).toBe(200);

    const leaveCookie = nextCookie === ownerCookie ? guestCookie : ownerCookie;
    const leave = await worker.fetch(request(`/api/rooms/${roomId}/leave`, { method: 'POST', body: {}, cookie: leaveCookie }), env);
    expect(leave.status).toBe(200);
    const finalState = await storage.get('state');
    const leaver = finalState.players.find(player => String(player.id) === (leaveCookie === ownerCookie ? '1' : '2'));
    expect(leaver.forfeited).toBe(true);
    expect(finalState.players).toHaveLength(2);
    expect(finalState.members).toHaveLength(1);
  });

  it('requires and consumes an accepted invitation to enter a private room', async () => {
    const db = new AuthDb();
    const ownerRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'privatehost', password: 'correct-horse-42' } }), { DB: db });
    const guestRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'privateguest', password: 'correct-horse-42' } }), { DB: db });
    const ownerCookie = ownerRegister.headers.get('set-cookie').split(';')[0];
    const guestCookie = guestRegister.headers.get('set-cookie').split(';')[0];
    const storage = new RoomStorage();
    const ctx = { storage, getWebSockets: () => [], acceptWebSocket: () => undefined };
    const room = new GameRoom(ctx, { DB: db });
    let roomId;
    const ROOMS = { idFromName: id => { roomId = id; return id; }, get: () => ({ fetch: req => room.fetch(req) }) };
    const env = { DB: db, ROOMS };

    const created = await worker.fetch(request('/api/rooms', { method: 'POST', body: { gameType: 'sam', maxPlayers: 4, visibility: 'private' }, cookie: ownerCookie }), env);
    expect(created.status).toBe(200);
    const denied = await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: guestCookie }), env);
    expect(denied.status).toBe(403);

    const sent = await worker.fetch(request('/api/invitations', { method: 'POST', body: { targetUserId: 2, roomId }, cookie: ownerCookie }), env);
    expect(sent.status).toBe(201);
    const { id: invitationId } = await sent.json();
    const accepted = await worker.fetch(request(`/api/invitations/${invitationId}/accept`, { method: 'POST', cookie: guestCookie }), env);
    expect(accepted.status, await accepted.clone().text()).toBe(200);
    expect(db.invitations.get(invitationId)).toMatchObject({ to_user: 2, room_id: roomId, status: 'accepted' });
    expect((await storage.get('state')).members.map(member => member.id)).toEqual(['1', '2']);
    expect(db.notifications.filter(notification => notification.kind === 'room-invitation')).toHaveLength(1);
  });

  it('enforces waiting-room host transfer, kick and close through authenticated routes', async () => {
    const db = new AuthDb();
    const register = async username => {
      const response = await worker.fetch(request('/api/register', { method: 'POST', body: { username, password: 'correct-horse-42' } }), { DB: db });
      return response.headers.get('set-cookie').split(';')[0];
    };
    const ownerCookie = await register('lifecycleowner');
    const guestCookie = await register('lifecycleguest');
    const outsiderCookie = await register('lifecycleoutsider');
    const storage = new RoomStorage();
    const room = new GameRoom({ storage, getWebSockets: () => [], acceptWebSocket: () => undefined }, { DB: db });
    let roomId;
    const ROOMS = { idFromName: id => { roomId = id; return id; }, get: () => ({ fetch: req => room.fetch(req) }) };
    const env = { DB: db, ROOMS };

    const created = await worker.fetch(request('/api/rooms', { method: 'POST', body: { gameType: 'sam', maxPlayers: 3 }, cookie: ownerCookie }), env);
    expect(created.status).toBe(200);
    expect((await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: guestCookie }), env)).status).toBe(200);
    const connected = await storage.get('state');
    connected.players.find(player => player.id === '2').connected = true;
    connected.members.find(member => member.id === '2').connected = true;
    await storage.put({ state: connected });

    const deniedTransfer = await worker.fetch(request(`/api/rooms/${roomId}/transfer-host`, { method: 'POST', body: { playerId: '1' }, cookie: guestCookie }), env);
    expect(deniedTransfer.status).toBe(409);
    const transferred = await worker.fetch(request(`/api/rooms/${roomId}/transfer-host`, { method: 'POST', body: { playerId: '2' }, cookie: ownerCookie }), env);
    expect(transferred.status).toBe(200);
    expect((await storage.get('state')).owner).toBe('2');

    const kicked = await worker.fetch(request(`/api/rooms/${roomId}/kick`, { method: 'POST', body: { playerId: '1' }, cookie: guestCookie }), env);
    expect(kicked.status).toBe(200);
    expect((await storage.get('state')).memberStates['1']).toBe('KICKED');
    expect((await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: ownerCookie }), env)).status).toBe(403);

    const closed = await worker.fetch(request(`/api/rooms/${roomId}/close`, { method: 'POST', body: {}, cookie: guestCookie }), env);
    expect(closed.status).toBe(200);
    expect((await storage.get('state')).status).toBe('closed');
    expect((await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: outsiderCookie }), env)).status).toBe(409);
  });

  it('restores an authenticated room WebSocket through the public route without losing the private hand', async () => {
    const NativeResponse = globalThis.Response;
    class TestResponse extends NativeResponse {
      constructor(body, init = {}) {
        if (init.status === 101) {
          super(body, { ...init, status: 200 });
          Object.defineProperty(this, 'status', { value: 101 });
          this.webSocket = init.webSocket;
        } else super(body, init);
      }
    }
    class FakeSocket {
      attachment = null;
      messages = [];
      serializeAttachment(value) { this.attachment = structuredClone(value); }
      deserializeAttachment() { return structuredClone(this.attachment); }
      send(message) { this.messages.push(message); }
      close() {}
    }
    vi.stubGlobal('Response', TestResponse);
    vi.stubGlobal('WebSocketPair', class { constructor() { this[0] = new FakeSocket(); this[1] = new FakeSocket(); } });
    try {
      const db = new AuthDb();
      const ownerRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'socketowner', password: 'correct-horse-42' } }), { DB: db });
      const guestRegister = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'socketguest', password: 'correct-horse-42' } }), { DB: db });
      const ownerCookie = ownerRegister.headers.get('set-cookie').split(';')[0];
      const guestCookie = guestRegister.headers.get('set-cookie').split(';')[0];
      const storage = new RoomStorage();
      const sockets = [];
      const room = new GameRoom({ storage, getWebSockets: () => sockets, acceptWebSocket: socket => sockets.push(socket) }, { DB: db });
      let roomId;
      const ROOMS = { idFromName: id => { roomId = id; return id; }, get: () => ({ fetch: req => room.fetch(req) }) };
      const env = { DB: db, ROOMS };
      expect((await worker.fetch(request('/api/rooms', { method: 'POST', body: { gameType: 'tienlen', maxPlayers: 2 }, cookie: ownerCookie }), env)).status).toBe(200);
      expect((await worker.fetch(request(`/api/rooms/${roomId}/join`, { method: 'POST', body: {}, cookie: guestCookie }), env)).status).toBe(200);

      for (const cookie of [ownerCookie, guestCookie]) {
        const upgrade = request(`/api/rooms/${roomId}/socket`, { cookie });
        upgrade.headers.set('Upgrade', 'websocket');
        const response = await worker.fetch(upgrade, env);
        expect(response.status).toBe(101);
      }
      for (const cookie of [ownerCookie, guestCookie]) {
        expect((await worker.fetch(request(`/api/rooms/${roomId}/ready`, { method: 'POST', body: {}, cookie }), env)).status).toBe(200);
      }
      expect((await worker.fetch(request(`/api/rooms/${roomId}/start`, { method: 'POST', body: {}, cookie: ownerCookie }), env)).status).toBe(200);
      const beforeDisconnect = await storage.get('state');
      const guestSocket = sockets.find(socket => socket.deserializeAttachment().id === '2');
      sockets.splice(sockets.indexOf(guestSocket), 1);
      await room.webSocketClose(guestSocket);
      let state = await storage.get('state');
      expect(state.players.find(player => player.id === '2')).toMatchObject({ connected: false });
      expect(state.players.find(player => player.id === '2').reconnectUntil).toBeGreaterThan(Date.now());

      const reconnect = request(`/api/rooms/${roomId}/socket`, { cookie: guestCookie });
      reconnect.headers.set('Upgrade', 'websocket');
      expect((await worker.fetch(reconnect, env)).status).toBe(101);
      const afterReconnect = await storage.get('state');
      expect(afterReconnect.players.find(player => player.id === '2')).toMatchObject({ connected: true });
      expect(afterReconnect.players.find(player => player.id === '2')).not.toHaveProperty('reconnectUntil');
      expect(afterReconnect.hands).toEqual(beforeDisconnect.hands);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('forwards idempotency metadata but strips caller-controlled internal timeout/admin headers', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'actionroute', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    let forwarded;
    const ROOMS = { idFromName: value => value, get: () => ({ fetch: async roomRequest => {
      forwarded = { userId: roomRequest.headers.get('x-uid'), actionId: roomRequest.headers.get('x-action-id'), matchId: roomRequest.headers.get('x-match-id'), timeoutAuto: roomRequest.headers.get('x-timeout-auto'), admin: roomRequest.headers.get('x-admin') };
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    } }) };
    const req = request('/api/rooms/ROOM01/play', { method: 'POST', body: { cards: [{ value: '3', suit: '♠' }] }, cookie });
    req.headers.set('x-action-id', 'action-route-0001');
    req.headers.set('x-match-id', 'match-route-0001');
    req.headers.set('x-uid', '999999');
    req.headers.set('x-timeout-auto', '1');
    req.headers.set('x-admin', 'true');
    const response = await worker.fetch(req, { DB: db, ROOMS });
    expect(response.status, await response.clone().text()).toBe(200);
    expect(forwarded).toEqual({ userId: '1', actionId: 'action-route-0001', matchId: 'match-route-0001', timeoutAuto: null, admin: null });
  });

  it('paginates the public room directory with a stable cursor and rejects malformed cursors', async () => {
    const db = new AuthDb();
    const registered = await worker.fetch(request('/api/register', { method: 'POST', body: { username: 'roompages', password: 'correct-horse-42' } }), { DB: db });
    const cookie = registered.headers.get('set-cookie').split(';')[0];
    const rooms = Array.from({ length: 32 }, (_, index) => ({
      roomId: `ROOM${String(32 - index).padStart(2, '0')}`, name: `Room ${index + 1}`, gameType: 'sam', maxPlayers: 4,
      playerCount: 2, cursorCreatedAt: '2026-12-14 00:00:00',
    }));
    const basePrepare = db.prepare.bind(db);
    db.prepare = sql => {
      const statement = basePrepare(sql);
      if (sql.includes('cursorCreatedAt FROM rooms')) statement.all = async () => {
        const params = statement.params, limit = params.at(-1);
        const eligible = sql.includes('AND (created_at<?')
          ? rooms.filter(room => room.cursorCreatedAt < params[0] || (room.cursorCreatedAt === params[0] && room.roomId < params[2]))
          : rooms;
        return { results: eligible.slice(0, limit) };
      };
      return statement;
    };

    const first = await worker.fetch(request('/api/rooms', { cookie }), { DB: db });
    const firstPage = await first.json();
    expect(first.status).toBe(200);
    expect(firstPage.rooms).toHaveLength(30);
    expect(firstPage.hasMore).toBe(true);
    expect(firstPage.rooms[0]).not.toHaveProperty('cursorCreatedAt');
    const second = await worker.fetch(request('/api/rooms?cursor=' + encodeURIComponent(firstPage.nextCursor), { cookie }), { DB: db });
    const secondPage = await second.json();
    expect(secondPage.rooms.map(room => room.roomId)).toEqual(['ROOM02', 'ROOM01']);
    expect(secondPage.hasMore).toBe(false);
    expect(secondPage.nextCursor).toBeNull();

    const malformed = await worker.fetch(request('/api/rooms?cursor=not-a-cursor', { cookie }), { DB: db });
    expect(malformed.status).toBe(400);
  });

  it('emits structured 5xx logs without request paths or exception details', async () => {
    const logger = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await worker.fetch(new Request('https://game.test/private?token=secret-request-token'), {
        ASSETS: { fetch: async () => { throw new Error('sensitive database and account details'); } },
      });
      expect(response.status).toBe(500);
      expect(logger).toHaveBeenCalledOnce();
      const entry = JSON.parse(logger.mock.calls[0][0]);
      expect(entry).toMatchObject({ service: 'game-worker', event: 'request_failed', route: 'asset', method: 'GET', status: 500 });
      expect(entry.requestId).toBeTruthy();
      expect(JSON.stringify(entry)).not.toContain('secret-request-token');
      expect(JSON.stringify(entry)).not.toContain('sensitive database');
    } finally {
      logger.mockRestore();
    }
  });
});
