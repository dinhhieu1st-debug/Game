import { env, exports } from 'cloudflare:workers';
import { abortAllDurableObjects, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';

function request(path, { method = 'GET', body, cookie, websocket = false } = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (cookie) headers.set('cookie', cookie);
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) headers.set('origin', 'https://runtime.test');
  if (websocket) headers.set('upgrade', 'websocket');
  return new Request(`https://runtime.test${path}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}

async function register(username) {
  const response = await exports.default.fetch(request('/api/register', {
    method: 'POST',
    body: { username, password: 'correct-horse-42', ageConfirmed: true },
  }), env);
  expect(response.status, await response.clone().text()).toBe(201);
  return response.headers.get('set-cookie').split(';')[0];
}

describe('production Worker modules in local workerd with D1 and Durable Objects', () => {
  it('registers accounts, syncs real DO WebSockets, recovers storage, and enforces an alarm timeout', async () => {
    const ownerCookie = await register(`runtimeowner${crypto.randomUUID().slice(0, 6)}`);
    const guestCookie = await register(`runtimeguest${crypto.randomUUID().slice(0, 6)}`);
    const outsiderCookie = await register(`runtimeother${crypto.randomUUID().slice(0, 6)}`);

    const created = await exports.default.fetch(request('/api/rooms', {
      method: 'POST', cookie: ownerCookie, body: { gameType: 'tienlen', maxPlayers: 2 },
    }), env);
    expect(created.status, await created.clone().text()).toBe(200);
    const roomId = (await created.json()).room.roomId;
    const directoryRow = await env.DB.prepare('SELECT room_id AS roomId,status FROM rooms WHERE room_id=?').bind(roomId).first();
    expect(directoryRow).toMatchObject({ roomId, status: 'waiting' });

    const joined = await exports.default.fetch(request(`/api/rooms/${roomId}/join`, {
      method: 'POST', cookie: guestCookie, body: {},
    }), env);
    expect(joined.status, await joined.clone().text()).toBe(200);

    for (const cookie of [ownerCookie, guestCookie]) {
      const socket = await exports.default.fetch(request(`/api/rooms/${roomId}/socket`, { cookie, websocket: true }), env);
      expect(socket.status).toBe(101);
    }
    for (const cookie of [ownerCookie, guestCookie]) {
      const ready = await exports.default.fetch(request(`/api/rooms/${roomId}/ready`, {
        method: 'POST', cookie, body: {},
      }), env);
      expect(ready.status, await ready.clone().text()).toBe(200);
    }

    const start = await exports.default.fetch(request(`/api/rooms/${roomId}/start`, {
      method: 'POST', cookie: ownerCookie, body: {},
    }), env);
    expect(start.status, await start.clone().text()).toBe(200);
    const started = await start.json();
    expect(started.room).toMatchObject({ status: 'playing', rulesVersion: 'tienlen-mien-nam-v1' });
    expect(started.hand).toHaveLength(13);

    await abortAllDurableObjects();
    const recovered = await exports.default.fetch(request(`/api/rooms/${roomId}/state`, { cookie: ownerCookie }), env);
    expect(recovered.status, await recovered.clone().text()).toBe(200);
    const recoveredView = await recovered.json();
    expect(recoveredView.room.matchId).toBe(started.room.matchId);
    expect(recoveredView.hand).toEqual(started.hand);

    const roomStub = env.ROOMS.get(env.ROOMS.idFromName(roomId));
    await runInDurableObject(roomStub, async (_instance, state) => {
      const snapshot = await state.storage.get('state');
      snapshot.turnDeadline = Date.now() - 1;
      await state.storage.put({ state: snapshot });
      await state.storage.setAlarm(snapshot.turnDeadline);
    });
    expect(await runDurableObjectAlarm(roomStub)).toBe(true);
    const afterTimeout = await exports.default.fetch(request(`/api/rooms/${roomId}/state`, { cookie: ownerCookie }), env);
    expect(afterTimeout.status).toBe(200);
    expect((await afterTimeout.json()).room.turn).not.toBe(started.room.turn);

    const forbidden = await exports.default.fetch(request(`/api/rooms/${roomId}/state`, {
      cookie: outsiderCookie,
    }), env);
    expect(forbidden.status).toBe(403);

    const health = await exports.default.fetch(new Request('https://runtime.test/api/health'), env);
    expect(health.status).toBe(200);
  });
});
