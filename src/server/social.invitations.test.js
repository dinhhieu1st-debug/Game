import { describe, expect, it } from 'vitest';
import { socialRoutes } from './social.js';

class InvitationDb {
  invitations = [];
  notifications = [];
  failBatch = false;
  blocked = false;
  blockAtClaim = false;

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      if (sql.includes('FROM users WHERE id=?')) return [1,2].includes(statement.params[0]) ? { id: statement.params[0] } : null;
      if (sql.includes('FROM blocked_users')) return this.blocked ? { found: 1 } : null;
      if (sql.includes('SELECT id FROM invitations WHERE from_user=')) { const row = this.invitations.find(invite => invite.from_user === statement.params[0] && invite.to_user === statement.params[1] && invite.room_id === statement.params[2] && invite.status === 'pending'); return row ? structuredClone(row) : null; }
      if (sql.includes('FROM invitations WHERE id=? AND to_user=?')) { const row = this.invitations.find(invite => invite.id === statement.params[0] && invite.to_user === statement.params[1]); return row ? structuredClone(row) : null; }
      if (sql.includes('SELECT status FROM invitations')) { const row = this.invitations.find(invite => invite.id === statement.params[0] && invite.to_user === statement.params[1]); return row ? structuredClone(row) : null; }
      return null;
    };
    statement.run = async () => {
      if (sql.includes("SET status='accepted'")) {
        if (this.blockAtClaim) this.blocked = true;
        if (sql.includes('NOT EXISTS (SELECT 1 FROM blocked_users') && this.blocked) return { meta: { changes: 0 } };
        return this.#update(statement, 'accepted', 'pending');
      }
      if (sql.includes("SET status='declined'")) return this.#update(statement, 'declined', 'pending');
      if (sql.includes("SET status='pending'")) return this.#update(statement, 'pending', 'accepted');
      return { meta: { changes: 0 } };
    };
    statement.all = async () => ({ results: [] });
    return statement;
  }

  #update(statement, next, expected) {
    const invite = this.invitations.find(row => row.id === statement.params[0] && row.to_user === statement.params[1] && row.status === expected);
    if (!invite) return { meta: { changes: 0 } };
    invite.status = next;
    return { meta: { changes: 1 } };
  }

  async batch(statements) {
    if (this.failBatch) throw new Error('simulated D1 batch failure');
    const inviteStatement = statements.find(statement => statement.sql.startsWith('INSERT INTO invitations'));
    const notificationStatement = statements.find(statement => statement.sql.startsWith('INSERT INTO notifications'));
    const [id, from_user, to_user, room_id] = inviteStatement.params;
    if (this.invitations.some(row => row.from_user === from_user && row.to_user === to_user && row.room_id === room_id && row.status === 'pending')) throw new Error('unique pending invitation');
    this.invitations.push({ id, from_user, to_user, room_id, status: 'pending' });
    this.notifications.push({ id: notificationStatement.params[0], user_id: notificationStatement.params[1], kind: notificationStatement.params[2], payload: JSON.parse(notificationStatement.params[3]) });
    return [{ success: true }, { success: true }];
  }
}

function makeContext() {
  const DB = new InvitationDb();
  let joinStatus = 200;
  let joinCalls = 0;
  let invitationHeader = null;
  const room = { idFromName: id => id, get: () => ({ fetch: async request => {
    if (new URL(request.url).pathname === '/state') return Response.json({ room: { status: 'waiting', owner: '1', players: [{ id: '1' }, { id: '2' }] } });
    if (new URL(request.url).pathname === '/join') { joinCalls++; invitationHeader = request.headers.get('x-invitation-id'); return new Response(JSON.stringify({ room: { roomId: 'ROOM01' } }), { status: joinStatus, headers: { 'content-type': 'application/json' } }); }
    return new Response(null, { status: 404 });
  } }) };
  const env = { DB, ROOMS: room };
  const route = (path, method = 'POST', body, userId = 1) => socialRoutes(new Request(`https://game.test${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  }), env, new URL(`https://game.test${path}`), async () => userId === 1 ? { id: 1, username: 'sender', display_name: 'Sender' } : { id: 2, username: 'receiver', display_name: 'Receiver' });
  return { DB, route, setJoinStatus: status => { joinStatus = status; }, setBlocked: value => { DB.blocked = value; }, blockAtClaim: () => { DB.blockAtClaim = true; }, getJoinCalls: () => joinCalls, getInvitationHeader: () => invitationHeader };
}

describe('room invitation API', () => {
  it('only lets the room host invite a member', async () => {
    const { route, getJoinCalls } = makeContext();
    const response = await route('/api/invitations', 'POST', { targetUserId: 1, roomId: 'ROOM01' }, 2);
    expect(response.status).toBe(403);
    expect(getJoinCalls()).toBe(0);
  });

  it('writes one pending invite and its notification in one D1 batch; rejects duplicates', async () => {
    const { DB, route } = makeContext();
    const first = await route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'room01' });
    expect(first.status).toBe(201);
    expect(DB.invitations).toHaveLength(1);
    expect(DB.notifications).toMatchObject([{ user_id: 2, kind: 'room-invitation', payload: { roomId: 'ROOM01', fromName: 'sender' } }]);
    const duplicate = await route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'ROOM01' });
    expect(duplicate.status).toBe(409);
    expect(DB.notifications).toHaveLength(1);
  });

  it('does not leave an accepted invitation stuck when room admission fails; retry forwards the accepted invitation identity', async () => {
    const { DB, route, setJoinStatus, getInvitationHeader } = makeContext();
    const sent = await route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'ROOM01' });
    const id = (await sent.json()).id;
    setJoinStatus(409);
    expect((await route(`/api/invitations/${id}/accept`, 'POST', undefined, 2)).status).toBe(409);
    expect(DB.invitations[0].status).toBe('pending');
    setJoinStatus(200);
    expect((await route(`/api/invitations/${id}/accept`, 'POST', undefined, 2)).status).toBe(200);
    expect(DB.invitations[0].status).toBe('accepted');
    expect(getInvitationHeader()).toBe(id);
    expect((await route(`/api/invitations/${id}/accept`, 'POST', undefined, 2)).status).toBe(200);
  });

  it('rejects a pending room invitation if either player blocks the other before acceptance', async () => {
    const { DB, route, setBlocked, getJoinCalls } = makeContext();
    const sent = await route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'ROOM01' });
    const id = (await sent.json()).id;
    setBlocked(true);

    const response = await route(`/api/invitations/${id}/accept`, 'POST', undefined, 2);

    expect(response.status).toBe(403);
    expect(DB.invitations[0].status).toBe('pending');
    expect(getJoinCalls()).toBe(0);
  });

  it('atomically refuses the invitation claim if a block appears after the initial check', async () => {
    const { DB, route, blockAtClaim, getJoinCalls } = makeContext();
    const sent = await route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'ROOM01' });
    const id = (await sent.json()).id;
    blockAtClaim();

    const response = await route(`/api/invitations/${id}/accept`, 'POST', undefined, 2);

    expect(response.status).toBe(403);
    expect(DB.invitations[0].status).toBe('pending');
    expect(getJoinCalls()).toBe(0);
  });

  it('does not persist an invitation if the notification batch fails', async () => {
    const { DB, route } = makeContext();
    DB.failBatch = true;
    await expect(route('/api/invitations', 'POST', { targetUserId: 2, roomId: 'ROOM01' })).rejects.toThrow('Could not save room invitation.');
    expect(DB.invitations).toHaveLength(0);
    expect(DB.notifications).toHaveLength(0);
  });
});
