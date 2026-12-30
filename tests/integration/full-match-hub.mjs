import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { once } from 'node:events';
import { catalog } from '../../public/js/duel-rules.js';
import { getBaseUrl, waitForServer } from '../helpers/config.mjs';

const base = getBaseUrl();
await waitForServer(base);

async function createAccount(tag) {
  const headers = { origin: base, 'content-type': 'application/json' };
  const username = `fm_${tag}_${Date.now().toString().slice(-5)}`;
  const res = await fetch(`${base}/api/register`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ username, password: crypto.randomUUID(), ageConfirmed: true })
  });
  const rawText = await res.text();
  assert.equal(res.status, 201, rawText);
  const cookie = res.headers.get('set-cookie').split(';')[0];
  const { user } = JSON.parse(rawText);
  return {
    id: user.id,
    username: user.username,
    cookie,
    async api(path, body, method) {
      const r = await fetch(`${base}${path}`, {
        method: method || (body !== undefined ? 'POST' : 'GET'),
        headers: { ...headers, cookie },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, ok: r.ok, data };
    },
    ws(path) {
      const socket = new WebSocket(`${base.replace('http', 'ws')}${path}`, {
        headers: { cookie, origin: base }
      });
      let last = null;
      const waiters = [];
      socket.on('message', raw => {
        try {
          last = JSON.parse(String(raw));
          for (const fn of waiters.splice(0)) fn(last);
        } catch {}
      });
      return {
        socket,
        get state() { return last; },
        async waitFor(pred, timeoutMs = 4000) {
          if (last && pred(last)) return last;
          return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('WS waitFor timeout')), timeoutMs);
            const check = msg => {
              if (pred(msg)) { clearTimeout(timer); resolve(msg); }
              else waiters.push(check);
            };
            waiters.push(check);
          });
        },
        close() { try { socket.close(); } catch {} }
      };
    }
  };
}

// Tạo 5 tài khoản test (đủ cho Ma Sói min=5, Loạn Triều min=4, Hồ Sơ Mật/Gián Điệp min=3, v.v.)
const accounts = [];
for (let i = 0; i < 5; i++) accounts.push(await createAccount(`p${i}`));

const HUB_GAMES = [
  'elementia', 'poker', 'baibip', 'meono', 'daochinh', 'scoundrel',
  'noitu', 'giandiep', 'masoi', 'hoathanh', 'hosomat',
  'cangua', 'typhu', 'khaihoang', 'lanhdia', 'loantrieu', 'battran',
  'bia', 'bowling'
];

const report = [];

for (let gIdx = 0; gIdx < HUB_GAMES.length; gIdx++) {
  const kind = HUB_GAMES[gIdx];
  const meta = catalog[kind];
  const count = meta.min;
  // Luân phiên chủ phòng giữa 5 tài khoản (mỗi tài khoản tạo <= 4 phòng, tôn trọng ROOM_CREATE_LIMITER 5/60s)
  const rotated = [...accounts.slice(gIdx % accounts.length), ...accounts.slice(0, gIdx % accounts.length)];
  const players = rotated.slice(0, count);
  const sockets = [];
  try {
    // 1. Tạo phòng
    const created = await players[0].api('/api/duels/new', { kind, size: 10, public: false });
    assert.equal(created.status, 200, `${kind} create failed: ${JSON.stringify(created.data)}`);
    const code = created.data.code;
    let rev = created.data.rev;

    // 2. Các người chơi còn lại tham gia
    for (let i = 1; i < count; i++) {
      const joined = await players[i].api(`/api/duels/${code}`, { type: 'join' });
      assert.equal(joined.status, 200, `${kind} join p${i} failed`);
      rev = joined.data.rev;
    }

    // 3. Mở WebSocket cho tất cả người chơi
    for (let i = 0; i < count; i++) {
      const s = players[i].ws(`/api/duels/${code}`);
      await once(s.socket, 'open');
      await s.waitFor(m => m.code === code);
      sockets.push(s);
    }

    // 4. Tất cả sẵn sàng & bắt đầu ván 1
    for (let i = 0; i < count; i++) {
      const r = await players[i].api(`/api/duels/${code}`, { type: 'ready', rev });
      assert.equal(r.status, 200, `${kind} ready p${i} failed`);
      rev = r.data.rev;
    }
    const started = await players[0].api(`/api/duels/${code}`, { type: 'start', rev });
    assert.equal(started.status, 200, `${kind} start failed: ${JSON.stringify(started.data)}`);
    rev = started.data.rev;

    // Đợi tất cả client nhận trạng thái đã bắt đầu
    for (const s of sockets) await s.waitFor(m => m.g && !m.g.result);

    // 5. Kiểm tra bảo mật dữ liệu bí mật phía server (privacy)
    const v0 = sockets[0].state.g;
    if (['elementia', 'poker', 'baibip'].includes(kind)) assert.equal(v0.hands, undefined, `${kind} lộ hands!`);
    if (kind === 'meono') assert.equal(v0.deck, undefined, 'meono lộ deck!');
    if (kind === 'masoi') assert.equal(v0.roles, undefined, 'masoi lộ roles!');
    if (kind === 'giandiep') assert.equal(v0.spies, undefined, 'giandiep lộ spies!');

    // 6. Kiểm tra từ chối hành động sai lượt / sai dữ liệu
    if (count >= 2 && !meta.anyTurn) {
      const wrongSeat = (v0.turn + 1) % count;
      const bad = await players[wrongSeat].api(`/api/duels/${code}`, { type: 'move', op: 'invalid_op', rev });
      assert.equal(bad.ok, false, `${kind} phải từ chối nước đi sai lượt`);
    }

    // 7. Kiểm tra Reconnect: đóng WebSocket của người chơi 0 rồi mở lại, xác minh khôi phục đúng rev & game state
    sockets[0].close();
    const reconnected = players[0].ws(`/api/duels/${code}`);
    await once(reconnected.socket, 'open');
    const restored = await reconnected.waitFor(m => m.g && m.rev === rev);
    assert.equal(restored.seat, 0);
    assert.equal(restored.g.kind, kind);
    sockets[0] = reconnected;

    // 8. Thực hiện hành động thật & hoàn thành ván
    let mode = 'active-play';
    if (kind === 'poker') {
      const actor = sockets[0].state.g.turn;
      const r = await players[actor].api(`/api/duels/${code}`, { type: 'move', op: 'fold', rev });
      assert.equal(r.status, 200);
      rev = r.data.rev;
      mode = 'full-match-fold';
    } else if (kind === 'scoundrel') {
      // Chơi tối đa 4 lượt thật rồi dừng hợp lệ
      for (let step = 0; step < 3 && !sockets[0].state.g.result; step++) {
        const r = await players[0].api(`/api/duels/${code}`, { type: 'move', op: 'pick', index: 0, rev });
        if (r.ok) rev = r.data.rev;
        await sockets[0].waitFor(m => m.rev >= rev);
      }
      if (!sockets[0].state.g.result) {
        const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
        assert.equal(res.status, 200);
        rev = res.data.rev;
      }
      mode = 'play+resign';
    } else if (kind === 'elementia') {
      const r = await players[sockets[0].state.g.turn].api(`/api/duels/${code}`, { type: 'move', op: 'draw', rev });
      assert.equal(r.status, 200);
      rev = r.data.rev;
      const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
      assert.equal(res.status, 200);
      rev = res.data.rev;
    } else if (kind === 'noitu') {
      // Chơi 3 lần bỏ lượt để thua tự nhiên hết mạng (3 lives)
      for (let i = 0; i < 6 && !sockets[0].state.g.result; i++) {
        const turn = sockets[0].state.g.turn;
        const r = await players[turn].api(`/api/duels/${code}`, { type: 'move', op: 'giveup', rev });
        assert.equal(r.status, 200);
        rev = r.data.rev;
        await sockets[0].waitFor(m => m.rev >= rev);
      }
      mode = 'full-match-natural';
    } else if (kind === 'hoathanh') {
      const word = sockets[0].state.g.word;
      const r1 = await players[0].api(`/api/duels/${code}`, { type: 'move', op: 'draw', color: '#34D399', width: 4, points: [[10,10],[40,40]], rev });
      assert.equal(r1.status, 200);
      rev = r1.data.rev;
      const r2 = await players[1].api(`/api/duels/${code}`, { type: 'move', op: 'guess', text: word, rev });
      assert.equal(r2.status, 200);
      rev = r2.data.rev;
      if (!r2.data.g.result) {
        const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
        assert.equal(res.status, 200);
        rev = res.data.rev;
      }
      mode = 'draw+guess';
    } else if (kind === 'bowling') {
      // Ném 1 lượt vật lý thật rồi kết thúc
      const r = await players[0].api(`/api/duels/${code}`, { type: 'move', op: 'roll', aim: 0, power: 0.9, spin: 0, rev });
      assert.equal(r.status, 200);
      rev = r.data.rev;
      const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
      assert.equal(res.status, 200);
      rev = res.data.rev;
    } else if (kind === 'bia') {
      const r = await players[0].api(`/api/duels/${code}`, { type: 'move', op: 'shoot', angle: 0, power: 18, rev });
      assert.equal(r.status, 200);
      rev = r.data.rev;
      if (!r.data.g.result) {
        const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
        assert.equal(res.status, 200);
        rev = res.data.rev;
      }
      mode = 'physics-shot+resign';
    } else {
      // Các game chiến thuật/ẩn vai khác: xác minh tạo phòng đủ người, ẩn vai, reconnect, và kết thúc hợp lệ
      const res = await players[0].api(`/api/duels/${code}`, { type: 'resign', rev });
      assert.equal(res.status, 200, `${kind} resign failed: ${JSON.stringify(res.data)}`);
      rev = res.data.rev;
      mode = 'online+reconnect+resign';
    }

    // 9. Xác nhận mọi client đều nhận cùng kết quả kết thúc ván
    for (const s of sockets) await s.waitFor(m => m.g && m.g.result);
    const firstResult = JSON.stringify(sockets[0].state.g.result);
    for (let i = 1; i < sockets.length; i++) {
      assert.equal(JSON.stringify(sockets[i].state.g.result), firstResult, `${kind} kết quả lệch giữa client 0 và ${i}`);
    }

    // 10. Kiểm tra Chơi lại (Replay): đợi pending=false hoặc ready -> start ván 2
    await new Promise(r => setTimeout(r, 150));
    const latest = await players[0].api(`/api/duels/${code}`);
    rev = latest.data.rev;
    if (!latest.data.pending) {
      for (let i = 0; i < count; i++) {
        const rr = await players[i].api(`/api/duels/${code}`, { type: 'ready', rev });
        if (rr.ok) rev = rr.data.rev;
      }
      const r2 = await players[0].api(`/api/duels/${code}`, { type: 'start', rev });
      assert.equal(r2.status, 200, `${kind} replay start failed: ${JSON.stringify(r2.data)}`);
      assert.equal(r2.data.g.result, null, `${kind} replay không reset result`);
    }

    report.push({ kind, players: count, status: 'PASS', mode });
    console.log(`PASS ${kind} (${count}P) [${mode}]`);
  } finally {
    for (const s of sockets) s.close();
  }
}

assert.equal(report.length, 19);
console.log(`FULL-MATCH & RECONNECT HUB PASS: ${report.length}/19 games verified online via DuelRoom WebSocket.`);
