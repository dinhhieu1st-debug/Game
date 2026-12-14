import { env, exports } from 'cloudflare:workers';
import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { classifyDice, fairDice } from './TaiXiuRoom.js';

function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (cookie) headers.set('cookie', cookie);
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) headers.set('origin', 'https://tx-runtime.test');
  return new Request(`https://tx-runtime.test${path}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}

async function register(name) {
  const response = await exports.default.fetch(request('/api/register', { method: 'POST', body: { username: name, password: 'correct-horse-42', ageConfirmed: true } }), env);
  expect(response.status, await response.clone().text()).toBe(201);
  return response.headers.get('set-cookie').split(';')[0];
}

async function call(path, options) { return exports.default.fetch(request(path, options), env); }

describe('multiplayer Tài Xỉu room with D1 and Durable Objects', () => {
  it('synchronizes one room result, persists bets and settles each bet exactly once', async () => {
    const ownerName = `txowner${crypto.randomUUID().slice(0, 8)}`;
    const guestName = `txguest${crypto.randomUUID().slice(0, 8)}`;
    const ownerCookie = await register(ownerName);
    const guestCookie = await register(guestName);
    const created = await call('/api/tai-xiu/rooms', { method: 'POST', cookie: ownerCookie, body: {} });
    expect(created.status, await created.clone().text()).toBe(200);
    const createdBody = await created.json();
    const roomId = createdBody.room.roomId;
    const roundId = createdBody.snapshot.round.roundId;
    const stub = env.TAIXIU.get(env.TAIXIU.idFromName(roomId));

    await runInDurableObject(stub, async (_instance, state) => {
      const room = await state.storage.get('room');
      room.phase = 'BETTING'; room.phaseStartedAt = Date.now(); room.phaseEndsAt = Date.now() + 20_000;
      await state.storage.put('room', room);
      await env.DB.prepare("UPDATE tai_xiu_rounds SET status='BETTING',phase='BETTING',phase_started_at=?,phase_ends_at=? WHERE id=?")
        .bind(room.phaseStartedAt, room.phaseEndsAt, roundId).run();
    });

    const ownerRequestId = crypto.randomUUID();
    const ownerBet = await call(`/api/tai-xiu/rooms/${roomId}/bet`, { method: 'POST', cookie: ownerCookie, body: { requestId: ownerRequestId, bets: [{ betType: 'TAI', amount: 1000 }] } });
    expect(ownerBet.status, await ownerBet.clone().text()).toBe(200);
    expect((await ownerBet.json()).snapshot.room.playerCount).toBe(1);
    const guestEntered = await call('/api/tai-xiu/rooms', { method: 'POST', cookie: guestCookie, body: {} });
    expect(guestEntered.status, await guestEntered.clone().text()).toBe(200);
    const guestBody = await guestEntered.json();
    expect(guestBody.room.roomId).toBe(roomId);
    expect(guestBody.snapshot.round.roundId).toBe(roundId);
    const guestRequestId = crypto.randomUUID();
    const guestBet = await call(`/api/bets`, { method: 'POST', cookie: guestCookie, body: { roomId, requestId: guestRequestId, bets: [{ betType: 'XIU', amount: 1000 }] } });
    expect(guestBet.status, await guestBet.clone().text()).toBe(200);
    const duplicate = await call(`/api/tai-xiu/rooms/${roomId}/bet`, { method: 'POST', cookie: ownerCookie, body: { requestId: ownerRequestId, bets: [{ betType: 'TAI', amount: 1000 }] } });
    expect((await duplicate.json()).replayed).toBe(true);
    expect((await (await call('/api/wallet', { cookie: ownerCookie })).json()).balance).toBe(0);

    let lockedSeed;
    await runInDurableObject(stub, async (_instance, state) => { lockedSeed = (await state.storage.get('room')).serverSeed; });
    const resultDice = await fairDice(lockedSeed, roundId);
    const { total: resultTotal, outcome: resultOutcome } = classifyDice(resultDice);
    await runInDurableObject(stub, async (_instance, state) => {
      const room = await state.storage.get('room');
      room.phase = 'ROLLING'; room.phaseStartedAt = Date.now() - 4000; room.phaseEndsAt = Date.now() - 1;
      room.dice = resultDice; room.total = resultTotal; room.outcome = resultOutcome;
      await state.storage.put('room', room);
      await env.DB.prepare(`UPDATE tai_xiu_rounds SET status='ROLLING',phase='ROLLING',phase_started_at=?,phase_ends_at=?,
        dice_1=?,dice_2=?,dice_3=?,total=?,outcome=? WHERE id=?`)
        .bind(room.phaseStartedAt, room.phaseEndsAt, ...resultDice, resultTotal, resultOutcome, roundId).run();
      await state.storage.setAlarm(room.phaseEndsAt);
    });
    expect(await runDurableObjectAlarm(stub)).toBe(true);
    const hiddenResult = await call(`/api/tai-xiu/rooms/${roomId}/snapshot`, { cookie: ownerCookie }).then(response => response.json());
    expect(hiddenResult.round.phase).toBe('RESULT');
    expect(hiddenResult.round.dice).toBeNull();
    await env.DB.prepare("INSERT INTO admin_roles(user_id,role) SELECT id,'admin' FROM users WHERE username=?").bind(ownerName).run();
    const adminOpened = await call(`/api/tai-xiu/admin/rooms/${roomId}/open-bowl`, { method: 'POST', cookie: ownerCookie, body: { reason: 'Runtime test admin opens result bowl' } });
    expect(adminOpened.status, await adminOpened.clone().text()).toBe(200);
    expect((await adminOpened.json()).snapshot.round.dice).toEqual(resultDice);
    const playerOpened = await call(`/api/tai-xiu/rooms/${roomId}/open-bowl`, { method: 'POST', cookie: guestCookie, body: {} });
    expect(playerOpened.status, await playerOpened.clone().text()).toBe(200);
    expect((await playerOpened.json()).snapshot.round.bowlOpen).toBe(true);
    await runInDurableObject(stub, async (_instance, state) => {
      const room = await state.storage.get('room'); room.phaseEndsAt = Date.now() - 1;
      await state.storage.put('room', room);
      await env.DB.prepare('UPDATE tai_xiu_rounds SET phase_ends_at=? WHERE id=?').bind(room.phaseEndsAt, roundId).run();
      await state.storage.setAlarm(room.phaseEndsAt);
    });
    expect(await runDurableObjectAlarm(stub)).toBe(true);

    const [ownerState, guestState, fairness, balances, ledger, settlements] = await Promise.all([
      call(`/api/tai-xiu/rooms/${roomId}/snapshot`, { cookie: ownerCookie }).then(response => response.json()),
      call(`/api/tai-xiu/rooms/${roomId}/snapshot`, { cookie: guestCookie }).then(response => response.json()),
      call(`/api/rounds/${roundId}/fairness`, { cookie: ownerCookie }).then(response => response.json()),
      env.DB.prepare('SELECT id,coins FROM users WHERE username LIKE ? OR username LIKE ?').bind('txowner%', 'txguest%').all(),
      env.DB.prepare('SELECT transaction_type,amount,balance_before,balance_after FROM tai_xiu_wallet_transactions ORDER BY created_at,id').all(),
      env.DB.prepare('SELECT COUNT(*) AS count FROM tai_xiu_settlements WHERE round_id=?').bind(roundId).first(),
    ]);
    expect(ownerState.round.dice).toEqual(guestState.round.dice);
    expect(ownerState.round.outcome).toBe(guestState.round.outcome);
    expect(fairness.serverSeed).toBeTruthy();
    expect(fairness.dice).toEqual(ownerState.round.dice);
    expect(settlements.count).toBe(2);
    expect(balances.results.reduce((sum, user) => sum + user.coins, 0)).toBe(ownerState.round.outcome === 'TRIPLE' ? 0 : 2000);
    expect(ledger.results.filter(tx => tx.transaction_type === 'BET_DEBIT')).toHaveLength(2);
    expect(ledger.results.filter(tx => tx.transaction_type === 'WIN_CREDIT').length).toBe(ownerState.round.outcome === 'TRIPLE' ? 0 : 1);
  });
});
