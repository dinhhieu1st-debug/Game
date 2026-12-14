import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import worker, { checkRateLimit, GameRoom, RoomLobby, isSameOriginRequest } from '../../worker';
import { applyRoomStateModels } from '../game/stateModels';

class MemoryStorage {
  values = new Map<string, unknown>();
  alarmAt: number | null = null;
  failPut = false;
  failAlarmAttempts = 0;
  async get(key: string) { const value = this.values.get(key); return value === undefined ? undefined : structuredClone(value); }
  async getAlarm() { return this.alarmAt; }
  async put(key: string | Record<string, unknown>, value?: unknown) {
    if (this.failPut) throw new Error('simulated DO storage failure');
    for (const [entryKey, entryValue] of typeof key === 'string' ? [[key, value] as [string, unknown]] : Object.entries(key)) this.values.set(entryKey, structuredClone(entryValue));
  }
  async delete(key: string | string[]) { return Array.isArray(key) ? key.reduce((count, item) => count + Number(this.values.delete(item)), 0) : this.values.delete(key); }
  async setAlarm(time: number) { if (this.failAlarmAttempts > 0) { this.failAlarmAttempts--; throw new Error('simulated DO alarm failure'); } this.alarmAt = time; }
  async deleteAlarm() { if (this.failAlarmAttempts > 0) { this.failAlarmAttempts--; throw new Error('simulated DO alarm failure'); } this.alarmAt = null; }
}

function makeRoom(env: Record<string, unknown> = {}) {
  const storage = new MemoryStorage();
  const sockets: any[] = [];
  const ctx = { storage, getWebSockets: () => sockets, acceptWebSocket: () => undefined };
  return { room: new GameRoom(ctx as never, env), storage, sockets };
}

function fakeDirectoryDb(failures = 0) {
  const db = { runs: 0, failures, lastSql: '', lastBindings: [] as unknown[], prepare(sql: string) { db.lastSql = sql; return { bind(...bindings: unknown[]) { db.lastBindings = bindings; return { run: async () => { db.runs++; if (db.failures) { db.failures--; throw new Error('simulated D1 failure'); } return { success: true }; } }; } }; } };
  return db;
}

function request(path: string, userId: string, method = 'POST', body?: unknown) {
  return new Request(`https://room${path}`, {
    method,
    headers: { 'x-uid': userId, 'x-name': `Player ${userId}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function read(response: Response) { return { status: response.status, body: await response.json() as any }; }

async function createAndJoin(room: GameRoom, maxPlayers = 4) {
  await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'tienlen', maxPlayers }));
  await room.fetch(request('/join', 'b', 'POST', {}));
}

describe('GameRoom lifecycle integration', () => {
  it('locks the selected virtual stake for every player before dealing and refuses an underfunded table', async () => {
    const balances = new Map([[1, 100], [2, 100]]);
    const DB = {
      prepare(sql: string) { const statement = { params: [] as unknown[], bind(...params: unknown[]) { statement.params = params; return statement; }, first: async () => sql === 'SELECT coins FROM users WHERE id=?' ? { coins: balances.get(Number(statement.params[0])) ?? 0 } : null, run: async () => ({ meta: { changes: 1 } }) }; return statement; },
      async batch(statements: any[]) { return statements.map(statement => { const [stake, id, minimum] = statement.params; const balance = balances.get(id); if (balance === undefined || balance < minimum) return { meta: { changes: 0 } }; balances.set(id, balance - stake); return { meta: { changes: 1 } }; }); },
    };
    const { room } = makeRoom({ DB });
    await room.save({ roomId: 'WAGER1', name: 'Wager test', gameType: 'tienlen', visibility: 'public', maxPlayers: 2, owner: '1', players: [{ id: '1', name: 'A', seatIndex: 0, connected: true, ready: true }, { id: '2', name: 'B', seatIndex: 1, connected: true, ready: true }], members: [{ id: '1', name: 'A', seatIndex: 0, connected: true, ready: true }, { id: '2', name: 'B', seatIndex: 1, connected: true, ready: true }], hands: {}, status: 'waiting', roomState: 'READY', matchState: 'CREATED', stake: 25, stakeReserved: false, events: [] } as any);
    const started = await read(await room.fetch(request('/start', '1')));
    expect(started.status).toBe(200);
    expect(balances.get(1)).toBe(75); expect(balances.get(2)).toBe(75);
    balances.set(1, 100); balances.set(2, 0);
    const { room: blockedRoom } = makeRoom({ DB });
    await blockedRoom.save({ roomId: 'WAGER2', name: 'Underfunded test', gameType: 'tienlen', visibility: 'public', maxPlayers: 2, owner: '1', players: [{ id: '1', name: 'A', seatIndex: 0, connected: true, ready: true }, { id: '2', name: 'B', seatIndex: 1, connected: true, ready: true }], members: [{ id: '1', name: 'A', seatIndex: 0, connected: true, ready: true }, { id: '2', name: 'B', seatIndex: 1, connected: true, ready: true }], hands: {}, status: 'waiting', roomState: 'READY', matchState: 'CREATED', stake: 25, stakeReserved: false, events: [] } as any);
    const refused = await read(await blockedRoom.fetch(request('/start', '1')));
    expect(refused.status).toBe(409); expect(balances.get(1)).toBe(100); expect(balances.get(2)).toBe(0);
  });

  it('stores room chat under the authenticated seat, enforces message limits, and accepts only quick reactions', async () => {
    const { room, storage } = makeRoom();
    await room.save({ roomId: 'CHAT01', name: 'Chat test', gameType: 'sam', visibility: 'public', maxPlayers: 2, owner: 'a', players: [{ id: 'a', name: 'Alice' }, { id: 'b', name: 'Bob' }], members: [{ id: 'a' }, { id: 'b' }], hands: {}, status: 'playing', events: [], chatMessages: [] } as any);
    let attachment: any = { id: 'a' };
    const socket = { deserializeAttachment: () => attachment, serializeAttachment: (next: unknown) => { attachment = next; }, send: () => undefined };
    await room.webSocketMessage(socket as any, JSON.stringify({ type: 'chat', text: '<script>alert(1)</script>' }));
    let state = await storage.get('state') as any;
    expect(state.chatMessages[0]).toMatchObject({ name: 'Alice', playerId: 'a', text: '<script>alert(1)</script>' });
    expect(state.chatMessages[0].text).toHaveLength(25);
    await room.webSocketMessage(socket as any, JSON.stringify({ type: 'reaction', emoji: String.fromCodePoint(0x1F602) }));
    state = await storage.get('state') as any;
    expect(state.chatMessages).toHaveLength(1);
    attachment = { id: 'a', lastChatAt: Date.now() - 1000 };
    await room.webSocketMessage(socket as any, JSON.stringify({ type: 'reaction', emoji: String.fromCodePoint(0x1F602) }));
    state = await storage.get('state') as any;
    expect(state.chatMessages.at(-1)).toMatchObject({ type: 'reaction', emoji: String.fromCodePoint(0x1F602), name: 'Alice' });
  });

  it('persists a finished round before profile sync and retries D1 failures from the alarm', async () => {
    let failHistoryWrite = true;
    let successfulHistoryWrites = 0;
    const DB = {
      prepare(sql: string) {
        return {
          bind: (...params: unknown[]) => ({
            first: async () => sql === 'SELECT username FROM users WHERE id=?' ? { username: `player-${params[0]}` } : null,
            run: async () => ({ meta: { changes: 1 } }),
          }),
        };
      },
      batch: async () => {
        if (failHistoryWrite) throw new Error('simulated completed-round D1 failure');
        successfulHistoryWrites++;
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }, { meta: { changes: 1 } }];
      },
    };
    const { room, storage } = makeRoom({ DB });
    const finished = {
      roomId: 'ROUND01', name: 'Finished round', gameType: 'sam', visibility: 'public', maxPlayers: 2,
      owner: '1', players: [{ id: '1', name: 'A', seatIndex: 0 }, { id: '2', name: 'B', seatIndex: 1 }],
      members: [{ id: '1' }, { id: '2' }], hands: { 1: [], 2: [{ value: '3', suit: '♠' }] },
      roundId: 'round-outbox-1', roundWinner: '1', results: [{ id: '1', delta: 10 }, { id: '2', delta: -10 }],
      status: 'finished', events: [],
    };

    await room.save(finished as any);
    const afterD1Failure = await storage.get('state') as any;
    expect(afterD1Failure).toMatchObject({ status: 'finished', roundWinner: '1', profileSyncPending: true });
    expect(afterD1Failure.results).toEqual(finished.results);

    failHistoryWrite = false;
    afterD1Failure.profileSyncAt = Date.now() - 1;
    await storage.put('state', afterD1Failure);
    await room.alarm();
    const recovered = await storage.get('state') as any;
    expect(recovered).toMatchObject({ status: 'finished', recordedRoundId: 'round-outbox-1' });
    expect(recovered).not.toHaveProperty('profileSyncPending');
    expect(successfulHistoryWrites).toBe(2);
  });

  it('retries transient alarm writes and repairs an alarm missed after state persistence', async () => {
    const { room, storage } = makeRoom();
    storage.failAlarmAttempts = 3;
    await expect(room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ALARM1', name: 'Alarm retry', gameType: 'sam', maxPlayers: 4 }))).rejects.toThrow('simulated DO alarm failure');
    const state = await storage.get('state') as any;
    expect(state).toMatchObject({ roomId: 'ALARM1', status: 'waiting' });
    expect(storage.alarmAt).toBeNull();

    storage.failAlarmAttempts = 0;
    const snapshot = await room.fetch(request('/state', 'a', 'GET'));
    expect(snapshot.status).toBe(200);
    expect(storage.alarmAt).toBe(state.roomExpiresAt);
  });

  it('publishes public lobby changes only when the waiting-room directory projection changes', async () => {
    const directory = fakeDirectoryDb();
    const publications: string[] = [];
    const LOBBY = { idFromName: (id: string) => id, get: () => ({ fetch: async (request: Request) => { publications.push(new URL(request.url).pathname); return Response.json({ ok: true }); } }) };
    const { room, storage } = makeRoom({ DB: directory, LOBBY });
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'PUB001', name: 'Public table', gameType: 'tienlen', maxPlayers: 2 }));
    expect(publications).toEqual(['/publish']);
    await room.fetch(request('/join', 'b', 'POST', {}));
    expect(publications).toHaveLength(2);
    const waiting = await storage.get('state') as any;
    for (const player of waiting.players) player.connected = true;
    for (const member of waiting.members) member.connected = true;
    await storage.put('state', waiting);
    await room.fetch(request('/ready', 'a', 'POST', {}));
    await room.fetch(request('/ready', 'b', 'POST', {}));
    expect(publications).toHaveLength(2);
    const started = await room.fetch(request('/start', 'a', 'POST', {}));
    expect(await read(started)).toMatchObject({ status: 200 });
    expect(publications).toHaveLength(3);
    const playing = await storage.get('state') as any;
    playing.table = { playerId: playing.players[playing.turn].id, cards: [{ value: '3', suit: '♠' }] };
    playing.events.push({ type: 'play' });
    await room.save(playing);
    expect(publications).toHaveLength(3);
  });

  it('does not publish private room creation or membership to the public lobby', async () => {
    const publications: string[] = [];
    const LOBBY = { idFromName: (id: string) => id, get: () => ({ fetch: async (request: Request) => { publications.push(new URL(request.url).pathname); return Response.json({ ok: true }); } }) };
    const { room } = makeRoom({ DB: fakeDirectoryDb(), LOBBY });
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'PRV001', name: 'Private table', gameType: 'sam', maxPlayers: 4, visibility: 'private' }));
    await room.fetch(request('/join', 'b', 'POST', {}));
    expect(publications).toEqual([]);
  });

  it('retries a failed lobby publish from the room alarm after persisting the public room', async () => {
    let failures = 1;
    const LOBBY = { idFromName: (id: string) => id, get: () => ({ fetch: async () => failures-- > 0 ? new Response(null, { status: 503 }) : Response.json({ ok: true }) }) };
    const { room, storage } = makeRoom({ DB: fakeDirectoryDb(), LOBBY });
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'RETRY1', name: 'Retry table', gameType: 'sam', maxPlayers: 4 }));
    let state = await storage.get('state') as any;
    expect(state.lobbyUpdatePending).toBe(true);
    expect(state.directorySyncPending).toBe(true);
    expect(state.lobbyPublishAttempts).toBe(1);
    state.directorySyncAt = Date.now() - 1;
    await storage.put('state', state);
    await room.alarm();
    state = await storage.get('state') as any;
    expect(state).not.toHaveProperty('lobbyUpdatePending');
    expect(state).not.toHaveProperty('directorySyncPending');
    expect(state).not.toHaveProperty('lobbyPublishAttempts');
  });

  it('adds a restrictive CSP and baseline security headers to API and static responses', async () => {
    const api = await worker.fetch(new Request('https://game.test/api/health'), {} as never);
    expect(api.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(api.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(api.headers.get('content-security-policy')).toContain("connect-src 'self' wss://ame.dinhhieu1st.workers.dev");
    expect(api.headers.get('x-content-type-options')).toBe('nosniff');
    expect(api.headers.get('x-frame-options')).toBe('DENY');
    expect(api.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(api.headers.get('permissions-policy')).toContain('microphone=()');

    const page = await worker.fetch(new Request('https://game.test/'), { ASSETS: { fetch: async () => new Response('<!doctype html>') } } as never);
    expect(page.headers.get('content-security-policy')).toBe(api.headers.get('content-security-policy'));
    const assetHeaders = readFileSync(new URL('../../_headers', import.meta.url), 'utf8');
    expect(assetHeaders).toContain('/*');
    expect(assetHeaders).toContain("Content-Security-Policy: default-src 'self'");
    expect(assetHeaders).toContain('X-Content-Type-Options: nosniff');
  });

  it('keeps the room state authoritative and retries a failed D1 directory projection from its alarm', async () => {
    const DB = fakeDirectoryDb(2);
    const { room, storage } = makeRoom({ DB });
    const created = await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 5 }));
    expect(created.status).toBe(200);
    let state = await storage.get('state') as any;
    expect(state).toMatchObject({ status: 'waiting', directorySyncPending: true });
    expect(state.directorySyncAttempts).toBe(1);
    expect(storage.alarmAt).toBe(state.directorySyncAt);
    expect(DB.runs).toBe(1);

    state.directorySyncAt = Date.now() - 1;
    await storage.put('state', state);
    await room.alarm();

    state = await storage.get('state') as any;
    expect(state.directorySyncAttempts).toBe(2);
    expect(state.directorySyncAt - Date.now()).toBeGreaterThan(9_000);
    expect(state.directorySyncAt - Date.now()).toBeLessThanOrEqual(10_000);
    state.directorySyncAt = Date.now() - 1;
    await storage.put('state', state);
    await room.alarm();

    state = await storage.get('state') as any;
    expect(state.status).toBe('waiting');
    expect(state).not.toHaveProperty('directorySyncPending');
    expect(state).not.toHaveProperty('directorySyncAt');
    expect(state).not.toHaveProperty('directorySyncAttempts');
    expect(DB.runs).toBe(3);
    expect(DB.lastBindings).toEqual(expect.arrayContaining(['ROOM01', 'sam', 5, 1, '["a"]', 'waiting']));
    expect(storage.alarmAt).toBe(state.roomExpiresAt);
  });

  it('does not project a room into D1 when its authoritative DO snapshot cannot be persisted', async () => {
    const DB = fakeDirectoryDb();
    const { room, storage } = makeRoom({ DB });
    storage.failPut = true;

    await expect(room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 5 }))).rejects.toThrow('simulated DO storage failure');

    expect(DB.runs).toBe(0);
    expect(await storage.get('state')).toBeUndefined();
  });

  it('restricts administrative room closure and makes repeated close requests idempotent', async () => {
    const { room, storage } = makeRoom();
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 5 }));
    const denied = await room.fetch(new Request('https://room/admin-close', { method: 'POST', headers: { 'x-uid': 'admin', 'x-admin': 'false' } }));
    expect(denied.status).toBe(403);

    const authorized = () => room.fetch(new Request('https://room/admin-close', { method: 'POST', headers: { 'x-uid': 'admin', 'x-admin': 'true' } }));
    expect((await authorized()).status).toBe(200);
    expect((await authorized()).status).toBe(409);
    const state = await storage.get('state') as any;
    expect(state.status).toBe('closed');
    expect(state.events.filter((event: any) => event.type === 'admin-closed')).toHaveLength(1);
  });

  it('rejects cross-origin mutations while allowing same-origin browser requests', () => {
    expect(isSameOriginRequest(new Request('https://game.example/api/play', { method: 'POST', headers: { origin: 'https://attacker.example' } }))).toBe(false);
    expect(isSameOriginRequest(new Request('https://game.example/api/play', { method: 'POST', headers: { origin: 'https://game.example' } }))).toBe(true);
    expect(isSameOriginRequest(new Request('https://game.example/api/play', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } }))).toBe(false);
    expect(isSameOriginRequest(new Request('https://game.example/api/play', { method: 'POST' }))).toBe(false);
  });

  it('allows local development without a platform limiter and fails closed on limiter errors', async () => {
    expect(await checkRateLimit(undefined, 'test')).toBe(true);
    expect(await checkRateLimit({ limit: async () => ({ success: false }) }, 'test')).toBe(false);
    expect(await checkRateLimit({ limit: async () => { throw new Error('binding failure'); } }, 'test')).toBeNull();
  });

  it('prevents non-members from reading private room state', async () => {
    const { room } = makeRoom();
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 4 }));
    const result = await read(await room.fetch(request('/state', 'outsider', 'GET')));
    expect(result.status).toBe(403);
  });

  it('requires an accepted room invitation before joining a private room and persists its visibility', async () => {
    let invitationAccepted = false;
    const directory = fakeDirectoryDb();
    const originalPrepare = directory.prepare.bind(directory);
    const DB = { ...directory, prepare(sql: string) {
      if (sql.startsWith('SELECT id FROM invitations')) return { bind: (...params: unknown[]) => ({ first: async () => invitationAccepted && params[0] === 'invite-1' && params[1] === 'b' && params[2] === 'ROOM01' ? { id: 'invite-1' } : null }) };
      return originalPrepare(sql);
    } };
    const { room, storage } = makeRoom({ DB });
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Private room', gameType: 'sam', maxPlayers: 4, visibility: 'private' }));
    expect((await storage.get('state') as any).visibility).toBe('private');
    expect(directory.lastBindings[8]).toBe('private');

    const directJoin = await read(await room.fetch(request('/join', 'b', 'POST', {})));
    expect(directJoin.status).toBe(403);
    expect((await storage.get('state') as any).players).toHaveLength(1);

    invitationAccepted = true;
    const invitationJoin = await room.fetch(new Request('https://room/join', { method: 'POST', headers: { 'x-uid': 'b', 'x-name': 'Player b', 'x-invitation-id': 'invite-1' } }));
    expect(invitationJoin.status).toBe(200);
    expect((await invitationJoin.json() as any).room.players).toHaveLength(2);
  });

  it('keeps join idempotent and enforces ready before start', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    await room.fetch(request('/join', 'b', 'POST', {}));
    const before = await storage.get('state') as any;
    expect(before.players.map((player: any) => player.id)).toEqual(['a', 'b']);

    for (const player of before.players) player.connected = true;
    for (const member of before.members) member.connected = true;
    await storage.put('state', before);
    const denied = await read(await room.fetch(request('/start', 'a', 'POST', {})));
    expect(denied.status).toBe(409);

    await room.fetch(request('/ready', 'a', 'POST', {}));
    await room.fetch(request('/ready', 'b', 'POST', {}));
    const concurrentStarts = await Promise.all([room.fetch(request('/start', 'a', 'POST', {})), room.fetch(request('/start', 'a', 'POST', {}))]);
    const startStatuses = await Promise.all(concurrentStarts.map(response => response.status));
    expect(startStatuses.sort()).toEqual([200, 409]);
    const started = await read(concurrentStarts.find(response => response.status === 200)!);
    expect(started.body.room.status).toBe('playing');
  });

  it('uses persisted match state to reject a start even when the legacy status says waiting', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room, 2);
    const state = await storage.get('state') as any;
    for (const player of state.players) { player.connected = true; player.ready = true; }
    for (const member of state.members) { member.connected = true; member.ready = true; }
    await room.save(state);

    const inconsistent = await storage.get('state') as any;
    inconsistent.matchState = 'DEALING';
    await storage.put('state', inconsistent);
    const response = await room.fetch(request('/start', 'a', 'POST', {}));

    expect(response.status).toBe(409);
    const unchanged = await storage.get('state') as any;
    expect(unchanged).toMatchObject({ status: 'waiting', roomState: 'READY', matchState: 'DEALING' });
    expect(unchanged.matchId).toBeUndefined();
    expect(unchanged.hands).toEqual({});
  });

  it('rejects joins and plays when persisted lifecycle models contradict the legacy phase', async () => {
    const joinFixture = makeRoom();
    await joinFixture.room.fetch(request('/r-create', 'a', 'POST', { roomId: 'MODEL01', name: 'Model gate', gameType: 'sam', maxPlayers: 4 }));
    await joinFixture.room.fetch(request('/state', 'a', 'GET'));
    const waiting = await joinFixture.storage.get('state') as any;
    waiting.roomState = 'IN_GAME';
    waiting.matchState = 'PLAYING';
    await joinFixture.storage.put('state', waiting);
    expect((await joinFixture.room.fetch(request('/join', 'b', 'POST', {}))).status).toBe(409);
    expect((await joinFixture.storage.get('state') as any).players.map((player: any) => player.id)).toEqual(['a']);

    const playFixture = makeRoom();
    await createAndJoin(playFixture.room, 2);
    const ready = await playFixture.storage.get('state') as any;
    for (const player of ready.players) { player.connected = true; player.ready = true; }
    for (const member of ready.members) { member.connected = true; member.ready = true; }
    await playFixture.room.save(ready);
    const started = await read(await playFixture.room.fetch(request('/start', 'a', 'POST', {})));
    expect(started.status).toBe(200);
    const playing = await playFixture.storage.get('state') as any;
    const actor = playing.currentTurnPlayerId;
    const heldCard = playing.hands[actor][0];
    playing.matchState = 'DEALING';
    await playFixture.storage.put('state', playing);
    expect((await playFixture.room.fetch(request('/play', actor, 'POST', { cards: [heldCard] }))).status).toBe(409);
    expect((await playFixture.storage.get('state') as any).hands[actor]).toContainEqual(heldCard);
  });

  it('persists explicit room and match transitions and mirrors the legacy phase', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room, 2);
    const state = await storage.get('state') as any;
    for (const player of state.players) { player.connected = true; player.ready = true; }
    for (const member of state.members) { member.connected = true; member.ready = true; }
    await room.save(state);
    const ready = await storage.get('state') as any;
    expect(ready).toMatchObject({ status: 'waiting', roomState: 'READY', matchState: 'CREATED' });

    ready.roomState = 'IN_GAME';
    ready.matchState = 'DEALING';
    ready.startingAt = Date.now();
    await room.save(ready);
    const persisted = await storage.get('state') as any;
    expect(persisted).toMatchObject({ status: 'starting', roomState: 'IN_GAME', matchState: 'DEALING' });
  });

  it('rolls an abandoned dealing phase back to a ready room on its start alarm', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room, 2);
    const state = await storage.get('state') as any;
    for (const player of state.players) { player.connected = true; player.ready = true; }
    for (const member of state.members) { member.connected = true; member.ready = true; }
    state.status = 'starting';
    state.startingAt = Date.now() - 30_001;
    await room.save(state);

    await room.alarm();
    const recovered = await storage.get('state') as any;
    expect(recovered).toMatchObject({ status: 'waiting', roomState: 'READY', matchState: 'CREATED' });
    expect(recovered.matchId).toBeUndefined();
  });

  it('does not mark a player disconnected when an older tab closes after a replacement socket is live', async () => {
    const { room, storage, sockets } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.players.find((player: any) => player.id === 'a').connected = true;
    state.members.find((member: any) => member.id === 'a').connected = true;
    await storage.put('state', state);
    const oldSocket = { deserializeAttachment: () => ({ id: 'a' }) };
    const replacementSocket = { deserializeAttachment: () => ({ id: 'a' }) };
    sockets.push(oldSocket, replacementSocket);

    await room.webSocketClose(oldSocket as never);

    const after = await storage.get('state') as any;
    expect(after.players.find((player: any) => player.id === 'a').connected).toBe(true);
    expect(after.members.find((member: any) => member.id === 'a').connected).toBe(true);
  });

  it('marks a player disconnected after their final room socket closes', async () => {
    const { room, storage, sockets } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.players.find((player: any) => player.id === 'a').connected = true;
    state.members.find((member: any) => member.id === 'a').connected = true;
    await storage.put('state', state);
    const lastSocket = { deserializeAttachment: () => ({ id: 'a' }) };
    sockets.push(lastSocket);

    await room.webSocketClose(lastSocket as never);

    const after = await storage.get('state') as any;
    expect(after.players.find((player: any) => player.id === 'a').connected).toBe(false);
    expect(after.members.find((member: any) => member.id === 'a').connected).toBe(false);
  });

  it('schedules a 60-second reconnect grace on final socket close', async () => {
    const { room, storage, sockets } = makeRoom();
    await createAndJoin(room);
    const socket = { deserializeAttachment: () => ({ id: 'a' }) };
    sockets.push(socket);

    await room.webSocketClose(socket as never);

    const state = await storage.get('state') as any;
    expect(state.players[0].reconnectUntil).toBeGreaterThan(Date.now());
    expect(state.players[0].reconnectUntil - Date.now()).toBeLessThanOrEqual(60_000);
    expect(storage.alarmAt).toBe(state.players[0].reconnectUntil);
  });

  it('expires a waiting owner on a late request and transfers ownership before returning state', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.players[0] = { ...state.players[0], connected: false, reconnectUntil: Date.now() - 1 };
    state.members[0] = { ...state.members[0], connected: false, reconnectUntil: Date.now() - 1 };
    state.players[1].connected = true;
    state.members[1].connected = true;
    applyRoomStateModels(state);
    await storage.put('state', state);

    expect((await room.fetch(request('/state', 'a', 'GET'))).status).toBe(403);
    const after = await storage.get('state') as any;
    expect(after.owner).toBe('b');
    expect(after.players.map((player: any) => player.id)).toEqual(['b']);
    expect(after.events.some((event: any) => event.type === 'disconnect-grace-expired' && event.playerId === 'a')).toBe(true);
  });

  it('expires an active disconnected member without changing their seat, hand or turn', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.turn = 1;
    state.turnDeadline = Date.now() + 10_000;
    state.hands = { a: [{ value: '5', suit: '♠' }], b: [{ value: '4', suit: '♠' }] };
    state.players[1] = { ...state.players[1], connected: false, reconnectUntil: Date.now() - 1 };
    state.members[1] = { ...state.members[1], connected: false, reconnectUntil: Date.now() - 1 };
    state.matchId = 'fixture-match';
    applyRoomStateModels(state);
    await storage.put('state', state);

    expect((await room.fetch(request('/state', 'b', 'GET'))).status).toBe(403);
    const after = await storage.get('state') as any;
    expect(after.players.map((player: any) => player.id)).toEqual(['a', 'b']);
    expect(after.players[1].forfeited).toBe(true);
    expect(after.hands).toEqual(state.hands);
    expect(after.turn).toBe(1);
  });

  it('processes disconnect grace expiry through the Durable Object alarm', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.players[1] = { ...state.players[1], connected: false, reconnectUntil: Date.now() - 1 };
    state.members[1] = { ...state.members[1], connected: false, reconnectUntil: Date.now() - 1 };
    await storage.put('state', state);

    await room.alarm();

    const after = await storage.get('state') as any;
    expect(after.players.map((player: any) => player.id)).toEqual(['a']);
    expect(after.events.some((event: any) => event.type === 'disconnect-grace-expired' && event.playerId === 'b')).toBe(true);
  });

  it('transfers host after a waiting owner leaves and accepts a duplicate leave', async () => {
    const { room } = makeRoom();
    await createAndJoin(room);
    const first = await read(await room.fetch(request('/leave', 'a', 'POST', {})));
    expect(first.status).toBe(200);
    expect(first.body.owner).toBe('b');
    const second = await read(await room.fetch(request('/leave', 'a', 'POST', {})));
    expect(second.body).toMatchObject({ ok: true, alreadyLeft: true });
  });

  it('allows only the owner to close a waiting room and prevents later joins', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    expect((await room.fetch(request('/close', 'b', 'POST', {}))).status).toBe(409);
    const closed = await read(await room.fetch(request('/close', 'a', 'POST', {})));
    expect(closed.body).toMatchObject({ ok: true, status: 'closed' });
    expect((await storage.get('state') as any).players).toHaveLength(2);
    expect((await room.fetch(request('/join', 'c', 'POST', {}))).status).toBe(409);
    expect((await room.fetch(request('/socket', 'a', 'GET'))).status).toBe(410);
  });

  it('transfers host, removes a waiting member and prevents that member rejoining', async () => {
    const { room, storage, sockets } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.players.find((player: any) => player.id === 'b').connected = true;
    state.members.find((member: any) => member.id === 'b').connected = true;
    await storage.put('state', state);
    const messages: string[] = [];
    let closeCode = 0;
    sockets.push({ deserializeAttachment: () => ({ id: 'a' }), send: (message: string) => messages.push(message), close: (code: number) => { closeCode = code; } });

    const transferred = await read(await room.fetch(request('/transfer-host', 'a', 'POST', { playerId: 'b' })));
    expect(transferred.body.room.owner).toBe('b');
    expect(transferred.body.room.players.map((player: any) => player.id)).toEqual(['a', 'b']);

    const kicked = await read(await room.fetch(request('/kick', 'b', 'POST', { playerId: 'a' })));
    expect(kicked.body.room.players.map((player: any) => player.id)).toEqual(['b']);
    expect((await storage.get('state') as any).memberStates).toMatchObject({ a: 'KICKED' });
    expect(JSON.parse(messages.at(-1)!)).toMatchObject({ type: 'room-removed', reason: 'kicked' });
    expect(closeCode).toBe(4003);
    expect((await room.fetch(request('/join', 'a', 'POST', {}))).status).toBe(403);
  });

  it('expires closed-room state after the retention window', async () => {
    const { room, storage } = makeRoom();
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 4 }));
    const state = await storage.get('state') as any;
    state.status = 'closed';
    state.closedAt = Date.now() - 86_400_001;
    applyRoomStateModels(state);
    await storage.put('state', state);
    await storage.put('r:ROOM01', state);
    await room.alarm();
    expect(await storage.get('state')).toBeUndefined();
    expect(await storage.get('r:ROOM01')).toBeUndefined();
  });

  it('expires an abandoned waiting room, broadcasts closure, then deletes its retained snapshot', async () => {
    const { room, storage } = makeRoom();
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 4 }));
    const state = await storage.get('state') as any;
    state.roomExpiresAt = Date.now() - 1;
    await storage.put('state', state);
    await room.alarm();
    const closed = await storage.get('state') as any;
    expect(closed.status).toBe('closed');
    expect(closed.roomState).toBe('EXPIRED');
    expect(closed.events.at(-1).type).toBe('room-expired');
    closed.closedAt = Date.now() - 86_400_001;
    await storage.put('state', closed);
    await room.alarm();
    expect(await storage.get('state')).toBeUndefined();
  });

  it('closes an expired waiting room before a late join can mutate it', async () => {
    const { room, storage } = makeRoom();
    await room.fetch(request('/r-create', 'a', 'POST', { roomId: 'ROOM01', name: 'Test room', gameType: 'sam', maxPlayers: 4 }));
    const state = await storage.get('state') as any;
    state.roomExpiresAt = Date.now() - 1;
    await storage.put('state', state);
    expect((await room.fetch(request('/join', 'b', 'POST', {}))).status).toBe(410);
    expect((await storage.get('state') as any).status).toBe('closed');
    expect((await storage.get('state') as any).roomState).toBe('EXPIRED');
  });

  it('forfeits an active participant but preserves the match roster and turn', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.turn = 1;
    state.turnDeadline = Date.now() + 10_000;
    state.table = null;
    state.hands = {
      a: [{ value: '5', suit: '♠' }, { value: '6', suit: '♠' }],
      b: [{ value: '3', suit: '♠' }, { value: '4', suit: '♠' }],
    };
    state.matchId = 'fixture-match';
    applyRoomStateModels(state);
    await storage.put('state', state);
    const result = await read(await room.fetch(request('/leave', 'b', 'POST', {})));
    const after = await storage.get('state') as any;
    expect(result.status).toBe(200);
    expect(after.players.map((player: any) => player.id)).toEqual(['a', 'b']);
    expect(after.players[1]).toMatchObject({ forfeited: true, connected: false });
    expect(after.members.map((member: any) => member.id)).toEqual(['a']);
    expect(after.turn).toBe(1);
    expect(after.currentTurnPlayerId).toBe('b');
    expect((await room.fetch(request('/state', 'b', 'GET'))).status).toBe(403);
    expect((await room.fetch(request('/play', 'b', 'POST', { cards: [{ value: '3', suit: '♠' }] }))).status).toBe(403);
    const timeoutPlay = await room.fetch(new Request('https://room/play', { method: 'POST', headers: { 'x-uid': 'b', 'x-timeout-auto': '1', 'content-type': 'application/json' }, body: JSON.stringify({ cards: [{ value: '3', suit: '♠' }] }) }));
    expect(timeoutPlay.status).toBe(200);
    expect((await storage.get('state') as any).turn).toBe(0);
    expect((await storage.get('state') as any).events.some((event: any) => event.type === 'turn-timeout')).toBe(true);
  });

  it('transfers room ownership when the owner forfeits without changing match turn order', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.turn = 1;
    state.players[1].connected = true;
    state.members[1].connected = true;
    state.matchId = 'fixture-match';
    applyRoomStateModels(state);
    await storage.put('state', state);

    const response = await read(await room.fetch(request('/leave', 'a', 'POST', {})));
    const after = await storage.get('state') as any;
    expect(response.body.owner).toBe('b');
    expect(after.players.map((player: any) => player.id)).toEqual(['a', 'b']);
    expect(after.players[0].forfeited).toBe(true);
    expect(after.members.map((member: any) => member.id)).toEqual(['b']);
    expect(after.turn).toBe(1);
    expect(after.currentTurnPlayerId).toBe('b');
  });

  it('assigns stable seats and records a versioned match with its ruleset', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const waiting = await storage.get('state') as any;
    expect(waiting.players.map((player: any) => player.seatIndex)).toEqual([0, 1]);
    expect(waiting.roomVersion).toBeGreaterThan(0);
    for (const player of waiting.players) player.connected = true;
    for (const member of waiting.members) member.connected = true;
    await storage.put('state', waiting);
    await room.fetch(request('/ready', 'a', 'POST', {}));
    await room.fetch(request('/ready', 'b', 'POST', {}));
    const started = await read(await room.fetch(request('/start', 'a', 'POST', {})));
    expect(started.status).toBe(200);
    expect(started.body.room.matchId).toBeTruthy();
    expect(started.body.room.roomState).toBe('IN_GAME');
    expect(started.body.room.matchState).toBe('PLAYING');
    expect(started.body.room.players.map((player: any) => player.memberState)).toEqual(['READY', 'READY']);
    expect(started.body.room.rulesVersion).toBe('tienlen-mien-nam-v1');
    expect(started.body.room.turn).toBe(started.body.room.players.find((player: any) => player.id === started.body.room.turn)?.id);
    const active = await storage.get('state') as any;
    expect(active.currentTurnPlayerId).toBe(started.body.room.turn);
    expect(active.roundId).toBe(active.matchId);
    expect(active.roomState).toBe('IN_GAME');
    expect(active.matchState).toBe('PLAYING');
    expect(active.memberStates).toMatchObject({ a: 'READY', b: 'READY' });
  });

  it('migrates legacy room/match/member models on access without extending room expiry', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const legacy = await storage.get('state') as any;
    const originalExpiry = legacy.roomExpiresAt;
    delete legacy.roomState;
    delete legacy.matchState;
    delete legacy.memberStates;
    for (const player of legacy.players) delete player.memberState;
    for (const member of legacy.members) delete member.memberState;
    await storage.put('state', legacy);

    const view = await read(await room.fetch(request('/state', 'a', 'GET')));
    const migrated = await storage.get('state') as any;
    expect(view.status).toBe(200);
    expect(view.body.room).toMatchObject({ roomState: 'WAITING', matchState: 'CREATED' });
    expect(migrated.memberStates).toMatchObject({ a: 'JOINED', b: 'JOINED' });
    expect(migrated.roomExpiresAt).toBe(originalExpiry);
  });

  it('enforces server turn ownership and advances only after a legal play', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.players.forEach((player: any) => { player.connected = true; player.ready = true; });
    state.hands = {
      a: [{ value: '3', suit: 'â™ ' }, { value: '5', suit: 'â™ ' }],
      b: [{ value: '4', suit: 'â™ ' }, { value: '6', suit: 'â™ ' }],
    };
    state.currentTurnPlayerId = 'a';
    state.players.reverse();
    state.members.reverse();
    state.turn = 0; // stale array offset; the persisted player ID remains authoritative.
    state.turnDeadline = Date.now() + 10_000;
    state.table = null;
    state.pass = 0;
    state.matchId = 'fixture-match';
    applyRoomStateModels(state);
    await storage.put('state', state);

    const roomVersionBeforePlay = (await storage.get('state') as any).roomVersion;
    const wrongTurn = await read(await room.fetch(request('/play', 'b', 'POST', { cards: [{ value: '4', suit: 'â™ ' }] })));
    expect(wrongTurn.status).toBe(409);
    expect((await storage.get('state') as any).currentTurnPlayerId).toBe('a');
    expect((await storage.get('state') as any).turn).toBe(1);

    const notOwned = await read(await room.fetch(request('/play', 'a', 'POST', { cards: [{ value: 'A', suit: 'â™¥' }] })));
    expect(notOwned.status).toBe(400);
    expect((await storage.get('state') as any).hands.a).toHaveLength(2);

    const firstPlay = await read(await room.fetch(request('/play', 'a', 'POST', { cards: [{ value: '3', suit: 'â™ ' }] })));
    expect(firstPlay.status).toBe(200);
    expect(firstPlay.body.room.turn).toBe('b');
    expect((await storage.get('state') as any).currentTurnPlayerId).toBe('b');
    expect((await storage.get('state') as any).roomVersion).toBe(roomVersionBeforePlay);
    expect(firstPlay.body.room.table.cards).toEqual([{ value: '3', suit: 'â™ ' }]);

    const secondPlay = await read(await room.fetch(request('/play', 'b', 'POST', { cards: [{ value: '4', suit: 'â™ ' }] })));
    expect(secondPlay.status).toBe(200);
    expect(secondPlay.body.room.turn).toBe('a');
    expect((await storage.get('state') as any).currentTurnPlayerId).toBe('a');
    expect(secondPlay.body.room.table.cards).toEqual([{ value: '4', suit: 'â™ ' }]);
    expect((await storage.get('state') as any).hands.b).toHaveLength(1);
  });

  it('replays a committed action by request ID without applying it twice', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.players.forEach((player: any) => { player.connected = true; player.ready = true; });
    state.hands = { a: [{ value: '3', suit: '♠' }, { value: '5', suit: '♠' }], b: [{ value: '4', suit: '♠' }] };
    state.currentTurnPlayerId = 'a';
    state.matchId = 'match-replay-1';
    state.turnDeadline = Date.now() + 10_000;
    state.table = null;
    applyRoomStateModels(state);
    await storage.put('state', state);

    const action = () => new Request('https://room/play', { method: 'POST', headers: { 'x-uid': 'a', 'content-type': 'application/json', 'x-action-id': 'action-unique-0001', 'x-match-id': 'match-replay-1' }, body: JSON.stringify({ cards: [{ value: '3', suit: '♠' }] }) });
    const concurrent = await Promise.all([room.fetch(action()), room.fetch(action())]);
    const outcomes = await Promise.all(concurrent.map(read));
    expect(outcomes.map(outcome => outcome.status)).toEqual([200, 200]);
    expect(outcomes.every(outcome => outcome.body.hand.length === 1)).toBe(true);
    const committed = await storage.get('state') as any;
    expect(committed.actionReceipts).toHaveLength(1);

    committed.turnDeadline = Date.now() - 1;
    await storage.put('state', committed);
    const retry = await read(await room.fetch(action()));
    expect(retry.status).toBe(200);
    expect(retry.body.hand).toHaveLength(1);
    expect((await storage.get('state') as any).hands.a).toHaveLength(1);

    const reused = new Request('https://room/play', { method: 'POST', headers: { 'x-uid': 'a', 'content-type': 'application/json', 'x-action-id': 'action-unique-0001', 'x-match-id': 'match-replay-1' }, body: JSON.stringify({ cards: [{ value: '5', suit: '♠' }] }) });
    expect((await room.fetch(reused)).status).toBe(409);
    const outsider = await room.fetch(new Request('https://room/play', { method: 'POST', headers: { 'x-uid': 'outsider', 'content-type': 'application/json', 'x-action-id': 'action-unique-0001', 'x-match-id': 'match-replay-1' }, body: JSON.stringify({ cards: [{ value: '3', suit: '♠' }] }) }));
    expect(outsider.status).toBe(403);
    const nextMatch = await storage.get('state') as any;
    nextMatch.matchId = 'match-replay-2';
    await storage.put('state', nextMatch);
    expect((await room.fetch(action())).status).toBe(409);
    expect((await storage.get('state') as any).hands.a).toHaveLength(1);
  });

  it('does not persist an action receipt when the authoritative state write fails', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.players.forEach((player: any) => { player.connected = true; player.ready = true; });
    state.hands = { a: [{ value: '3', suit: '♠' }, { value: '5', suit: '♠' }], b: [{ value: '4', suit: '♠' }] };
    state.currentTurnPlayerId = 'a';
    state.matchId = 'match-failed-write';
    state.turnDeadline = Date.now() + 10_000;
    applyRoomStateModels(state);
    await storage.put('state', state);
    const action = new Request('https://room/play', { method: 'POST', headers: { 'x-uid': 'a', 'content-type': 'application/json', 'x-action-id': 'action-failed-0001', 'x-match-id': 'match-failed-write' }, body: JSON.stringify({ cards: [{ value: '3', suit: '♠' }] }) });

    storage.failPut = true;
    await expect(room.fetch(action.clone())).rejects.toThrow('simulated DO storage failure');
    storage.failPut = false;
    const unchanged = await storage.get('state') as any;
    expect(unchanged.hands.a).toHaveLength(2);
    expect(unchanged.actionReceipts || []).toHaveLength(0);

    const retried = await read(await room.fetch(action));
    expect(retried.status).toBe(200);
    expect(retried.body.hand).toHaveLength(1);
    expect((await storage.get('state') as any).actionReceipts).toHaveLength(1);
  });

  it('replays a Sâm decision without recording a second or conflicting vote', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.gameType = 'sam';
    state.status = 'sam-check';
    state.matchId = 'match-sam-replay';
    state.currentTurnPlayerId = 'a';
    state.samVotes = {};
    state.samDeadline = Date.now() + 10_000;
    applyRoomStateModels(state);
    await storage.put('state', state);
    const decision = () => new Request('https://room/sam-decision', { method: 'POST', headers: { 'x-uid': 'a', 'content-type': 'application/json', 'x-action-id': 'sam-decision-0001', 'x-match-id': 'match-sam-replay' }, body: JSON.stringify({ choice: 'call' }) });

    expect((await room.fetch(decision())).status).toBe(200);
    const replay = await read(await room.fetch(decision()));
    expect(replay.status).toBe(200);
    expect(replay.body.samDecision).toBe(true);
    expect(replay.body.room.samVoteCount).toBe(1);
    expect(replay.body.room.samPlayerCount).toBe(2);
    const conflicting = new Request('https://room/sam-decision', { method: 'POST', headers: { 'x-uid': 'a', 'content-type': 'application/json', 'x-action-id': 'sam-decision-0001', 'x-match-id': 'match-sam-replay' }, body: JSON.stringify({ choice: 'pass' }) });
    expect((await room.fetch(conflicting)).status).toBe(409);
    const updated = await storage.get('state') as any;
    expect(updated.samVotes.a).toBe(true);
    expect(updated.actionReceipts).toHaveLength(1);
  });
});

describe('RoomLobby Durable Object', () => {
  it('broadcasts a generic refresh signal without exposing room contents or card state', async () => {
    const messages: string[] = [];
    const socket = { send: (message: string) => messages.push(message) };
    const lobby = new RoomLobby({ getWebSockets: () => [socket] } as never);
    const response = await lobby.fetch(new Request('https://lobby/publish', { method: 'POST' }));
    expect(response.status).toBe(200);
    expect(messages).toEqual(['{"type":"rooms-changed"}']);
  });
});
