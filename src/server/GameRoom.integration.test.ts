import { describe, expect, it } from 'vitest';
import { checkRateLimit, GameRoom } from '../../worker';

class MemoryStorage {
  values = new Map<string, unknown>();
  async get(key: string) { const value = this.values.get(key); return value === undefined ? undefined : structuredClone(value); }
  async put(key: string, value: unknown) { this.values.set(key, structuredClone(value)); }
  async setAlarm(_time: number) {}
  async deleteAlarm() {}
}

function makeRoom() {
  const storage = new MemoryStorage();
  const ctx = { storage, getWebSockets: () => [], acceptWebSocket: () => undefined };
  return { room: new GameRoom(ctx as never, {}), storage };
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

  it('keeps join idempotent and enforces ready before start', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    await room.fetch(request('/join', 'b', 'POST', {}));
    const before = await storage.get('state') as any;
    expect(before.players.map((player: any) => player.id)).toEqual(['a', 'b']);

    for (const player of before.players) player.connected = true;
    await storage.put('state', before);
    const denied = await read(await room.fetch(request('/start', 'a', 'POST', {})));
    expect(denied.status).toBe(409);

    await room.fetch(request('/ready', 'a', 'POST', {}));
    await room.fetch(request('/ready', 'b', 'POST', {}));
    const started = await read(await room.fetch(request('/start', 'a', 'POST', {})));
    expect(started.status).toBe(200);
    expect(started.body.room.status).toBe('playing');
    expect((await room.fetch(request('/start', 'a', 'POST', {}))).status).toBe(409);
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

  it('rejects active-match leave without changing seats or current turn', async () => {
    const { room, storage } = makeRoom();
    await createAndJoin(room);
    const state = await storage.get('state') as any;
    state.status = 'playing';
    state.turn = 1;
    await storage.put('state', state);
    const result = await read(await room.fetch(request('/leave', 'b', 'POST', {})));
    const after = await storage.get('state') as any;
    expect(result.status).toBe(409);
    expect(after.players.map((player: any) => player.id)).toEqual(['a', 'b']);
    expect(after.turn).toBe(1);
  });
});
