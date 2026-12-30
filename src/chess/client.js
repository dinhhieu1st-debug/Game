import { Chess, game, begin, other, left, play, claim, undo, finish, timeout, presets, pgn } from './rules.js'
import { createBoard } from './board.js'
import { engine, sound } from './engine.js'
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const labels = {
  w: 'Trắng',
  b: 'Đen',
  draw: 'Hòa',
  swap: 'Đổi màu',
  again: 'Tái đấu đổi màu',
  undo: 'Xin đi lại',
}
const defaults = {
  theme: 'Royal Walnut',
  camera: 'match',
  quality: 'auto',
  pieces: 'wood',
  coords: true,
  legal: true,
  last: true,
  shadow: true,
  autoQueen: false,
  speed: 260,
  volume: 45,
  flat: false,
  lock: false,
  reduce: false,
}
const button = (id, title, cls = '') =>
  '<button type="button" data-c="' + id + '" class="' + cls + '">' + esc(title) + '</button>'
const options = (items) =>
  items.map(([id, name]) => '<option value="' + id + '">' + name + '</option>').join('')
const select = (id, label, items) =>
  '<label>' + label + '<select id="' + id + '">' + options(items) + '</select></label>'
const box = (id, label, checked = false) =>
  '<label class="check"><input type="checkbox" id="' +
  id +
  '" ' +
  (checked ? 'checked' : '') +
  '>' +
  label +
  '</label>'
const storage = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const when = (n) => new Date(n).toLocaleString('vi-VN')
const names = [
  'Nhập môn',
  'Dễ',
  'Tập sự',
  'Trung bình',
  'Khá',
  'Nâng cao',
  'Khó',
  'Chuyên gia',
  'Cao thủ',
  'Thách đấu',
]
const tabs = [
  ['quick', 'Chơi nhanh'],
  ['create', 'Tạo phòng'],
  ['join', 'Vào phòng'],
  ['ai', 'Đấu máy'],
  ['local', 'Cùng thiết bị'],
  ['watch', 'Xem trực tiếp'],
  ['history', 'Lịch sử'],
  ['ranking', 'Xếp hạng'],
  ['guide', 'Luật chơi'],
]
export function mount(root, user, navigate) {
  const $ = (id) => root.querySelector('#' + id)
  const config = { ...defaults, ...storage('chess.options', {}) },
    audio = sound(config),
    ai = engine()
  const localKey = 'chess.local.' + user.id,
    activeKey = 'chess.active.' + user.id
  let state,
    board,
    mode = 'quick',
    selected,
    flip = false,
    hint,
    ply = null,
    socket,
    retry,
    pulse,
    poll,
    attempt = 0,
    offset = 0,
    dead = false,
    epoch = 0,
    searching = false,
    autoPlay,
    warning = false,
    revision = 0,
    claimNext = false
  const abort = new AbortController()
  const listen = (el, event, fn) => el.addEventListener(event, fn, { signal: abort.signal })
  root.innerHTML =
    '<div class="cx-head">' +
    button('home', '← Sảnh chính') +
    '<strong>Cờ Vua 3D</strong><span id="cxNet"></span>' +

    '</div><div id="cxMessage" role="status"></div><div id="cxBody"></div><dialog id="cxDialog"></dialog>'
  const tools = GameUI.toolbar(root.querySelector('.cx-head'), () =>
    'Chọn quân rồi chọn ô đích hoặc kéo quân. Chiếu hết vua đối phương để thắng. Xem lịch sử ở Nước đi. Vào Cài đặt để đổi góc nhìn, chất liệu và chế độ 3D.', settings)
  const {trigger:chatShortcut, bind:bindChat} = GameUI.chatControl({
    messages:'#cxChat',input:'#cxText',
    open:()=>root.querySelector('[data-c="panel:chat"]')?.click(),
    close:()=>root.querySelector('[data-c="panel:moves"]')?.click(),
  })
  tools.prepend(chatShortcut)
  chatShortcut.hidden = true
  const body = $('cxBody'),
    dialog = $('cxDialog')
  function message(text) {
    $('cxMessage').textContent = text
  }
  async function api(path, data) {
    const res = await fetch('/api/chess/' + path, {
      method: data ? 'POST' : 'GET',
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(12000),
    })
    const json = await res.json()
    if (!res.ok) throw Error(json.error || 'Không kết nối được máy chủ')
    return json
  }
  function run(fn) {
    Promise.resolve()
      .then(fn)
      .catch((e) => {
        if (!dead) message(e.message || 'Có lỗi xảy ra')
      })
  }
  function cleanup() {
    if (dialog.open) dialog.close()
    root.classList.remove('cinema')
    epoch++
    clearTimeout(retry)
    clearInterval(pulse)
    clearInterval(poll)
    clearInterval(autoPlay)
    autoPlay = null
    socket?.close()
    socket = null
    ai.stop()
    searching = false
    board?.dispose()
    board = null
    state = null
    ply = selected = hint = null
    flip = false
    claimNext = false
    offset = 0
    root.classList.remove('in-match')
    $('cxNet').textContent = ''
    message('')
  }
  function promptIfLocked(id) {
    return root.querySelector('[data-c$=":' + id + '"]')?.parentElement.textContent.includes('Có mật khẩu')
      ? prompt('Mật khẩu phòng') || ''
      : undefined
  }
  function lobby(tab = 'quick') {
    chatShortcut.hidden = true
    cleanup()
    mode = tab
    history.replaceState(null, '', '#/chess')
    const nav = tabs.map(([id, name]) => button('tab:' + id, name, tab === id ? 'accent' : '')).join('')
    body.innerHTML =
      '<div class="cx-hero"><div><small>HỘI QUÁN BỐN MÙA</small><h2>Cờ Vua 3D</h2><p>Chọn đối thủ, nhịp chơi và màu quân.</p></div><img src="/chess/preview.webp" alt="Bộ cờ gỗ óc chó"></div><div class="cx-tools">' +
      nav +
      '</div><div id="cxLobby"></div>'
    const area = $('cxLobby')
    body.insertAdjacentHTML(
      'beforeend',
      '<footer class="cx-credits">Stockfish.js 17.1 · <a href="/chess/stockfish-LICENSE.txt">GPL v3</a> · <a href="/chess/stockfish-source.tar.gz" download>Mã nguồn</a></footer>',
    )
    const controls =
      select(
        'cxTime',
        'Thời gian',
        presets
          .map((t) => [
            t,
            t + ' · ' + (+t.split('+')[0] < 3 ? 'Bullet' : +t.split('+')[0] < 10 ? 'Blitz' : 'Rapid'),
          ])
          .concat(
            tab === 'quick'
              ? []
              : [
                  ['0+0', 'Không giới hạn'],
                  ['custom', 'Tùy chỉnh'],
                ],
          ),
      ) +
      '<div id="cxCustom" hidden><label>Phút<input id="cxMinutes" type="number" value="12" min="1" max="180"></label><label>Giây cộng<input id="cxExtra" type="number" value="3" min="0" max="60"></label></div>'
    const color = select('cxColor', 'Màu quân', [
      ['w', 'Trắng'],
      ['b', 'Đen'],
      ['random', 'Ngẫu nhiên'],
    ])
    const password =
      '<label>Mật khẩu phòng<input id="cxPass" type="password" maxlength="64" autocomplete="off" placeholder="Nếu có"></label>'
    const fields = {
      quick: controls + box('cxRated', 'Xếp hạng'),
      create:
        '<label>Tên phòng<input id="cxName" maxlength="48" value="Bàn cờ của ' +
        esc(user.username) +
        '"></label>' +
        password +
        color +
        controls +
        box('cxPrivate', 'Chỉ qua mã mời') +
        box('cxWatch', 'Cho xem', true) +
        box('cxUndo', 'Cho xin đi lại') +
        box('cxRated', 'Xếp hạng'),
      join: '<label>Mã mời<input id="cxCode" maxlength="12" autocomplete="off"></label>' + password + button('watchCode', 'Vào xem'),
      ai:
        select(
          'cxLevel',
          'Trình độ',
          names.map((n, i) => [i + 1, i + 1 + ' · ' + n]),
        ) +
        color +
        controls,
      local: controls,
    }
    if (fields[tab]) {
      area.innerHTML =
        '<div class="cx-form">' +
        fields[tab] +
        button(
          'launch',
          { quick: 'Tìm đối thủ', create: 'Tạo bàn', join: 'Tham gia', ai: 'Bắt đầu', local: 'Bắt đầu' }[tab],
          'accent',
        ) +
        '</div>'
      if ($('cxTime')) $('cxTime').value = '5+3'
      if (['local', 'ai'].includes(tab) && storage(activeKey, null))
        area.insertAdjacentHTML('beforeend', button('resume', 'Tiếp tục ván trên máy'))
    }
    if (['quick', 'watch', 'join', 'create'].includes(tab)) {
      area.insertAdjacentHTML(
        'beforeend',
        '<div class="cx-section"><h3>' +
          (tab === 'watch' ? 'Đang thi đấu' : 'Phòng cờ') +
          '</h3>' +
          button('refresh', 'Làm mới') +
          '</div><div id="cxList"></div>',
      )
      run(rooms)
      poll = setInterval(() => run(rooms), 9000)
    }
    if (tab === 'ranking')
      run(async () => {
        const records = await api('ranking')
        area.innerHTML =
          records
            .map(
              (r, i) =>
                '<div class="cx-row"><b>' +
                (i + 1) +
                '. ' +
                esc(r.username) +
                '</b><span>' +
                r.wins +
                ' thắng · ' +
                r.draws +
                ' hòa · ' +
                r.losses +
                ' thua</span><strong>' +
                r.rating +
                ' Elo</strong></div>',
            )
            .join('') || 'Chưa có ván xếp hạng nào.'
      })
    if (tab === 'history') {
      area.innerHTML =
        select('cxFilter', 'Loại ván', [
          ['all', 'Online'],
          ['rated', 'Xếp hạng'],
          ['casual', 'Giao hữu'],
          ['device', 'Trên máy'],
        ]) + '<div id="cxList"></div>'
      run(() => records(0))
    }
    if (tab === 'guide')
      area.innerHTML =
        '<h3>Chiếu hết vua đối phương để thắng</h3><p>Trắng đi trước. Xe đi thẳng, tượng đi chéo, hậu đi cả hai cách. Mã đi hình chữ L và nhảy qua quân khác. Vua đi một ô an toàn. Tốt tiến một ô, được đi hai ô từ vị trí đầu nếu đường trống, ăn chéo và phong cấp ở hàng cuối.</p><p>Nhập thành bằng cách đi vua hai ô về phía xe khi cả hai chưa di chuyển, đường trống và vua không bị chiếu, đi qua hoặc đến ô bị tấn công. Bắt tốt qua đường ngay sau khi tốt đối phương đi hai ô đến cạnh tốt mình.</p><p>Yêu cầu hòa khi lặp ba lần hoặc sau 50 nước mỗi bên không đi tốt hay ăn quân. Nếu cần, chọn nước dự định sau khi nhấn Yêu cầu hòa. Ván tự hòa khi lặp năm lần, sau 75 nước hoặc hết nước mà không bị chiếu.</p><p>5+3 nghĩa là mỗi bên có 5 phút và được cộng 3 giây mỗi nước. Ván xếp hạng tính Elo từ hai lượt đi. Đồng hồ vẫn chạy khi mất mạng.</p>'
  }
  async function rooms() {
    const list = $('cxList'),
      rows = await api('rooms')
    if (!list || list !== $('cxList')) return
    list.innerHTML =
      rows
        .map((r) => {
          const mine = [r.owner, r.guest].includes(user.id)
          if (
            mode === 'watch'
              ? r.status !== 'playing' || !r.spectators
              : !mine && (r.status !== 'waiting' || r.guest || r.quick)
          )
            return ''
          return (
            '<div class="cx-row"><b>' +
            esc(r.name) +
            '</b><span>' +
            r.time +
            (r.rated ? ' · Elo' : ' · Giao hữu') +
            (r.locked ? ' · Có mật khẩu' : '') +
            ' · ' +
            (r.status === 'playing'
              ? 'Đang đấu'
              : r.status === 'finished'
                ? 'Đã xong'
                : r.guest
                  ? 'Đủ người'
                  : 'Đang chờ') +
            '</span>' +
            button(
              (mine ? 'return:' : mode === 'watch' ? 'watch:' : 'join:') + r.id,
              mine ? 'Trở lại' : mode === 'watch' ? 'Xem' : 'Vào bàn',
            ) +
            '</div>'
          )
        })
        .join('') || '<p>Chưa có phòng phù hợp.</p>'
  }
  let recordList = []
  async function records(page) {
    const list = $('cxList'),
      filter = $('cxFilter').value
    const data =
      filter === 'device'
        ? storage(localKey, []).slice(page * 10, page * 10 + 11)
        : await api('history?page=' + page + '&filter=' + filter)
    if (list !== $('cxList')) return
    recordList = data.map((r) =>
      r.record ? { ...JSON.parse(r.record), before: r.before, delta: r.delta } : r,
    )
    list.innerHTML =
      recordList
        .slice(0, 10)
        .map(
          ({ players: p, g, delta }, i) =>
            '<div class="cx-row"><b>' +
            esc(p.w.name) +
            ' – ' +
            esc(p.b.name) +
            '</b><span>' +
            when(g.start) +
            ' · ' +
            g.result.score +
            ' · ' +
            g.result.reason +
            (delta == null ? '' : ' · ' + (delta > 0 ? '+' : '') + delta + ' Elo') +
            '</span>' +
            button('review:' + i, 'Xem lại') +
            '</div>',
        )
        .join('') || '<p>Chưa có ván đã lưu.</p>'
    list.insertAdjacentHTML(
      'beforeend',
      (page ? button('page:' + (page - 1), 'Trang trước') : '') +
        (data.length > 10 ? button('page:' + (page + 1), 'Trang sau') : ''),
    )
  }
  async function launch() {
    let time = $('cxTime')?.value
    if (time === 'custom') time = $('cxMinutes').value + '+' + $('cxExtra').value
    const color = $('cxColor')?.value,
      level = +$('cxLevel')?.value || 1,
      password = $('cxPass')?.value
    if (mode === 'ai' || mode === 'local') {
      const seat = mode === 'local' ? 'w' : color === 'random' ? (Math.random() < 0.5 ? 'b' : 'w') : color
      local(mode, time, seat, level)
      return
    }
    if (mode === 'join') return enter($('cxCode').value.trim().toUpperCase(), 'join', password)
    const rated = !!$('cxRated')?.checked
    if (rated && !presets.includes(time)) throw Error('Chọn mốc thời gian tiêu chuẩn để tính Elo.')
    const token = epoch
    const data = await api(mode, {
      name: $('cxName')?.value,
      password,
      time,
      color,
      rated,
      private: $('cxPrivate')?.checked,
      watch: $('cxWatch')?.checked,
      undo: $('cxUndo')?.checked,
    })
    if (epoch === token) await enter(data.id)
  }
  function local(type, time, seat, level) {
    const g = game(time)
    begin(g, Date.now())
    open({
      gameType: 'chess',
      maxPlayers: 2,
      type,
      time,
      seat,
      level,
      players: {
        [seat]: { name: user.username },
        [other(seat)]: { name: type === 'ai' ? 'Stockfish · ' + names[level - 1] : 'Người chơi 2' },
      },
      status: 'playing',
      g,
    })
    begin(g, Date.now())
    persist()
  }
  async function enter(id, action, password) {
    if (!/^[A-F0-9]{12}$/.test(id)) throw Error('Mã phòng cần 12 ký tự.')
    const token = epoch
    try {
      const data = await api(id, action ? { action, password } : undefined)
      if (epoch === token) open(data)
    } catch (e) {
      if (epoch === token) {
        lobby('join')
        $('cxCode').value = id
        message(e.message)
      }
    }
  }
  function open(next) {
    cleanup()
    state = next
    flip = state.seat === 'b'
    history.replaceState(null, '', '#/chess' + (state.id ? '/' + state.id : ''))
    if (state.id) {
      offset = state.now - Date.now()
      connect()
      poll = setInterval(() => {
        socket?.readyState === 1 && socket.send('ping')
        run(sync)
      }, 15000)
    }
    render(true)
  }
  function connect() {
    const token = epoch,
      id = state.id
    const ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/chess/' + id)
    socket = ws
    $('cxNet').textContent = 'Đang kết nối…'
    ws.onopen = () => {
      if (epoch !== token) return
      attempt = 0
      $('cxNet').textContent = '● Trực tuyến'
      run(sync)
    }
    ws.onmessage = (e) => {
      if (epoch === token && e.data === 'sync') run(sync)
    }
    ws.onclose = () => {
      if (epoch !== token) return
      $('cxNet').textContent = 'Mất kết nối · đang thử lại'
      retry = setTimeout(connect, Math.min(20000, 700 * 2 ** attempt++))
    }
  }
  async function sync() {
    const token = epoch
    if (!state?.id) return
    try {
      const data = await api(state.id)
      if (token === epoch) accept(data)
    } catch (e) {
      if (token !== epoch) return
      if (/đóng|không tồn tại|đăng nhập|tham gia phòng/.test(e.message)) lobby()
      message(e.message)
    }
  }
  function accept(data) {
    if (data.version < state.version || (data.version === state.version && data.now < state.now)) return
    offset = data.now - Date.now()
    if (data.version === state.version && String(data.connected) === String(state.connected)) return
    const rebuild = data.status !== state.status || data.matchId !== state.matchId
    if (data.g.moves.length !== state.g.moves.length) {
      selected = null
      hint = null
      audio.play(data.g.result ? 820 : 294)
      if (ply !== null) message('Có nước mới. Nhấn Cuối để về bàn.')
    }
    if (data.offer && !state.offer) audio.play(720)
    if (data.connected.length > state.connected.length) audio.play(540)
    state = data
    if (rebuild) {
      ply = null
      flip = data.seat === 'b'
    }
    render(rebuild)
  }
  async function send(action, extra = {}) {
    const token = epoch
    try {
      const data = await api(state.id, { action, version: state.version, matchId: state.matchId, ...extra })
      if (token !== epoch) return
      if (action === 'leave') {
        lobby()
        return
      }
      accept(data)
    } catch (e) {
      if (token === epoch) {
        message(e.message)
        await sync()
      }
    }
  }
  function persist() {
    if (state.id || state.type === 'review') return
    if (state.g.result) {
      state.status = 'finished'
      localStorage.removeItem(activeKey)
      localStorage.setItem(localKey, JSON.stringify([state, ...storage(localKey, [])].slice(0, 40)))
    } else localStorage.setItem(activeKey, JSON.stringify(state))
  }
  function offer() {
    const o = state.offer
    return (o && !state.g.result) || o?.kind === 'again'
      ? '<div class="cx-offer">' +
          labels[o.kind] +
          (o.from === user.id ? ' · Đang chờ' : button('yes', 'Đồng ý') + button('no', 'Từ chối')) +
          '</div>'
      : ''
  }
  function chat() {
    return '<div id="cxChat"></div><form id="cxSend"><input id="cxText" maxlength="280" placeholder="Tin nhắn" aria-label="Tin nhắn"><button>Gửi</button></form>'
  }
  function render(rebuild) {
    const draft = $('cxText')?.value,
      focused = document.activeElement === $('cxText')
    const s = state
    if (s.status === 'waiting') {
      clearInterval(pulse)
      board?.dispose()
      board = null
      root.classList.remove('in-match')
      body.innerHTML =
        '<div class="cx-section"><h2>' +
        esc(s.name) +
        '</h2>' +
        button('leave', s.quick && !s.players[other(s.seat)] ? 'Hủy tìm trận' : 'Rời phòng') +
        '</div><p>' +
        s.time +
        (s.rated ? ' · Xếp hạng' : ' · Giao hữu') +
        ' · Mã ' +
        s.id +
        '</p><div class="cx-tools">' +
        button('code', 'Chép mã') +
        button('invite', 'Chép liên kết mời') +
        '</div>' +
        ['w', 'b']
          .map(
            (c) =>
              '<div class="cx-row">' +
              player(c) +
              '<span>' +
              (!s.players[c] ? 'Đang chờ' : s.players[c].ready ? 'Sẵn sàng' : 'Chưa sẵn sàng') +
              '</span></div>',
          )
          .join('') +
        offer() +
        '<div class="cx-tools">' +
        (s.seat
          ? button('ready', s.players[s.seat].ready ? 'Hủy sẵn sàng' : 'Sẵn sàng', 'accent') +
            (s.players[other(s.seat)] ? button('offer:swap', 'Đổi màu') : '') +
            (s.owner === user.id && s.players.w?.ready && s.players.b?.ready
              ? button('start', 'Bắt đầu', 'accent')
              : '')
          : '') +
        '</div>' +
        (s.seat ? chat() : '')
    } else {
      if (rebuild) {
        clearInterval(pulse)
        board?.dispose()
        root.classList.add('in-match')
        body.innerHTML =
          '<div class="cx-table"><div id="cxTop"></div><div id="cxBoard"></div><div id="cxBottom"></div></div><aside class="cx-side"><div id="cxStatus"></div><div class="cx-tools">' +
          button('flip', 'Xoay 180°') +
          button('reset', 'Đặt lại góc') +
          button('screen', 'Toàn màn hình') +
          '</div><div id="cxActions" class="cx-tools"></div><div class="cx-tools">' +
          button('panel:moves', 'Nước đi') +
          (s.id && s.seat ? button('panel:chat', 'Trò chuyện') : '') +
          button('panel:info', 'Thông tin') +
          '</div><section id="moves"><div id="cxMoves"></div><div class="cx-tools">' +
          button('first', 'Đầu') +
          button('prev', '←') +
          button('next', '→') +
          button('end', 'Cuối') +
          '</div></section><section id="chat" hidden>' +
          (s.id && s.seat ? chat() : '') +
          '</section><section id="info" hidden></section><div id="analysis"></div></aside>'
        makeBoard()
        pulse = setInterval(tick, 100)
      }
      paint()
      tick()
    }
    bindChat()
    chatShortcut.hidden = !$('cxChat')
    if ($('cxChat')) {
      if (draft) $('cxText').value = draft
      if (focused) $('cxText').focus()
      $('cxChat').innerHTML = s.chat
        .map((m) => '<p><b>' + esc(m.name) + '</b> ' + esc(m.message) + '</p>')
        .join('')
      $('cxChat').scrollTop = $('cxChat').scrollHeight
    }
  }
  function player(c) {
    const p = state.players[c]
    if (!p) return '<b>' + labels[c] + '</b>'
    return (
      '<span class="cx-avatar">' +
      esc(p.name[0].toUpperCase()) +
      '</span><b>' +
      esc(p.name) +
      '</b><small>' +
      labels[c] +
      (p.elo ? ' · ' + p.elo + ' Elo' : '') +
      (state.id ? (state.connected.includes(p.id) ? ' · Online' : ' · Ngoại tuyến') : '') +
      '</small>'
    )
  }
  function makeBoard() {
    board?.dispose()
    const fallback = () => {
      config.flat = true
      message('Đang dùng bàn 2D. Có thể thử lại 3D trong Cài đặt.')
      queueMicrotask(() => {
        if (!dead && $('cxBoard')) {
          makeBoard()
          paint()
        }
      })
    }
    try {
      board = createBoard($('cxBoard'), config, (from, to) => run(() => choose(from, to)), fallback)
    } catch (e) {
      if (config.flat) throw e
      fallback()
    }
  }

  function position() {
    const g = state.g
    return ply === null ? g.fen : ply === 0 ? g.initial : g.moves[ply - 1]?.fen || g.fen
  }
  function paint() {
    const s = state,
      g = s.g,
      r = g.result,
      fen = position(),
      c = new Chess(fen)
    const last = g.moves[(ply ?? g.moves.length) - 1]
    const points = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
    const balance = c
      .board()
      .flat()
      .reduce((a, p) => a + (p ? (p.color === 'w' ? 1 : -1) * points[p.type] : 0), 0)
    for (const color of ['w', 'b']) {
      const lead = balance * (color === 'w' ? 1 : -1)
      const captured =
        g.moves
          .slice(0, ply ?? g.moves.length)
          .filter((m, i) => i % 2 === (color === 'w' ? 0 : 1) && m.captured)
          .map((m) => ({ p: 'T', r: 'X', b: 'Tg', n: 'M', q: 'H' })[m.captured])
          .join(' ') || '—'
      $('cx' + ((color === 'w') === flip ? 'Top' : 'Bottom')).innerHTML =
        '<div class="cx-player ' +
        (color === g.turn && !r ? 'turn' : '') +
        '">' +
        player(color) +
        '<small>Ăn ' +
        captured +
        (lead > 0 ? ' · +' + lead : '') +
        '</small><strong id="clock' +
        color +
        '"></strong></div>'
    }
    board?.update(
      fen,
      flip,
      selected,
      selected ? c.moves({ square: selected, verbose: true }).map((m) => m.to) : [],
      last,
      hint,
    )
    const check = c.inCheck()
      ? c.attackers(c.findPiece({ type: 'k', color: c.turn() })[0], other(c.turn())).length > 1
        ? ' · Chiếu đôi'
        : ' · Chiếu'
      : ''
    const status = r
      ? (r.winner ? labels[r.winner] + ' thắng' : 'Hòa') + ' · ' + r.reason
      : searching
        ? 'Máy đang nghĩ…'
        : (s.id && !s.seat ? 'Đang xem · ' : '') + 'Lượt ' + labels[g.turn] + check
    GameUI.status($('cxStatus'),undefined,Boolean(r))
    $('cxStatus').innerHTML =
      '<b>' +
      esc(status) +
      '</b>' +
      (r
        ? '<p>' +
          r.score +
          ' · ' +
          g.moves.length +
          ' lượt · ' +
          Math.round((r.at - g.start) / 1000) +
          ' giây</p>' +
          ['w', 'b']
            .map((k) =>
              s.players[k].delta != null
                ? labels[k] + ': ' + s.players[k].elo + ' → ' + (s.players[k].elo + s.players[k].delta)
                : '',
            )
            .join(' ')
        : '') +
      offer()
    let actions = button('back', 'Sảnh cờ') + (s.id && !s.seat ? button('leave', 'Rời ghế xem') : '')
    if (r) {
      actions +=
        button('analyse', 'Phân tích nước') +
        button('chart', 'Biểu đồ cả ván') +
        button('auto', autoPlay ? 'Dừng phát' : 'Phát lại') +
        select('cxRate', 'Tốc độ', [
          [1200, '1×'],
          [600, '2×'],
          [2400, '0,5×'],
        ])
      if (s.type !== 'review' && s.seat)
        actions += s.id
          ? button('offer:again', 'Tái đấu đổi màu')
          : button('again', 'Chơi lại') + button('reverse', 'Đổi bên')
    } else if (s.seat) {
      actions += button('resign', 'Đầu hàng') + button('claim', 'Yêu cầu hòa')
      if (s.id)
        actions += button('offer:draw', 'Đề nghị hòa') + (s.undo ? button('offer:undo', 'Xin đi lại') : '')
      else
        actions +=
          button('undo', 'Đi lại') +
          button('suggest', 'Gợi ý') +
          (s.type === 'local' ? button('draw', 'Hòa') : '')
    }
    const rate = $('cxRate')?.value
    $('cxActions').innerHTML = actions
    if (rate && $('cxRate')) $('cxRate').value = rate
    $('cxMoves').innerHTML =
      g.moves
        .map(
          (m, i) =>
            (i % 2 ? '' : '<small>' + (i / 2 + 1) + '.</small>') +
            button('ply:' + (i + 1), m.san, i + 1 === (ply ?? g.moves.length) ? 'active' : ''),
        )
        .join('') || '<span>Chưa có nước đi</span>'
    if (ply === null) $('cxMoves').scrollTop = $('cxMoves').scrollHeight
    $('info').innerHTML =
      '<p>' +
      s.time +
      ' · ' +
      (s.rated ? 'Xếp hạng' : 'Giao hữu') +
      (s.id ? ' · ' + s.watchers + ' người xem' : '') +
      '</p><code>' +
      esc(fen) +
      '</code>' +
      button('copy', 'Chép PGN') +
      button('download', 'Tải PGN')
    tick()
  }
  function tick() {
    if (!state || !$('clockw')) return
    const s = state,
      g = s.g,
      now = Date.now() + offset
    for (const color of ['w', 'b']) {
      const ms = left(g, color, now),
        el = $('clock' + color)
      el.textContent = !g.base
        ? '∞'
        : Math.floor(ms / 60000) +
          ':' +
          String(Math.floor(ms / 1000) % 60).padStart(2, '0') +
          (ms < 10000 ? '.' + (Math.floor(ms / 100) % 10) : '')
      el.classList.toggle('urgent', ms < 30000)
    }
    if (g.result) return
    if (left(g, g.turn, now) < 10000) {
      if (!warning) audio.play(890)
      warning = true
    } else warning = false
    if (!s.id && timeout(g, now)) {
      ai.stop()
      searching = false
      persist()
      paint()
      return
    }
    if (s.type === 'ai' && s.seat !== g.turn && !searching && !dead) run(() => think(false))
  }
  async function think(suggest) {
    if (searching || !state || state.id || state.g.result) return
    const s = state,
      fen = s.g.fen,
      token = ++revision
    searching = true
    paint()
    const result = await ai.search(fen, suggest ? 10 : s.level)
    if (token !== revision || s !== state || s.g.fen !== fen || s.g.result) return
    searching = false
    if (!result || result.error) {
      message('Stockfish chưa phản hồi. Đang dùng gợi ý dự phòng.')
      const m = new Chess(fen)
        .moves({ verbose: true })
        .sort((a, b) => Number(!!b.captured) - Number(!!a.captured))[0]
      if (suggest) {
        hint = m.lan
        paint()
      } else apply(m)
    } else if (suggest) {
      hint = result.uci
      message('Gợi ý: ' + result.san)
      paint()
    } else apply({ from: result.uci.slice(0, 2), to: result.uci.slice(2, 4), promotion: result.uci[4] })
  }
  function apply(input) {
    const g = state.g,
      m = play(g, input, Date.now())
    audio.play(
      g.result
        ? 830
        : m?.promotion
          ? 680
          : m?.san.includes('+')
            ? 515
            : m?.captured
              ? 177
              : m?.san.startsWith('O')
                ? 394
                : 285,
    )
    persist()
    paint()
  }
  async function choose(from, to) {
    const s = state,
      g = s.g
    if (
      g.result ||
      ply !== null ||
      searching ||
      !s.seat ||
      (s.type !== 'local' && s.seat !== g.turn) ||
      Date.now() + offset < g.since
    )
      return
    const c = new Chess(g.fen)
    if (to === null) {
      selected = null
      paint()
      return
    }
    if (!to && c.get(from)?.color === g.turn) {
      selected = selected === from ? null : from
      hint = null
      audio.play(460)
      paint()
      return
    }
    if (!to) {
      to = from
      from = selected
    }
    selected = hint = null
    const moves = from ? c.moves({ square: from, verbose: true }).filter((m) => m.to === to) : []
    if (!moves.length) {
      paint()
      return
    }
    let promotion
    if (moves[0].promotion) {
      promotion = 'q'
      if (!config.autoQueen) {
        dialog.innerHTML =
          '<h3>Phong cấp</h3><form method="dialog">' +
          [
            ['q', 'Hậu'],
            ['r', 'Xe'],
            ['b', 'Tượng'],
            ['n', 'Mã'],
          ]
            .map(([v, n]) => '<button value="' + v + '">' + n + '</button>')
            .join('') +
          '</form>'
        dialog.returnValue = ''
        dialog.showModal()
        await new Promise((resolve) => (dialog.onclose = resolve))
        promotion = dialog.returnValue
        if (!promotion || s !== state) return
      }
    }
    const input = { from, to, promotion }
    if (claimNext) {
      claimNext = false
      return requestDraw(input)
    }
    if (s.id) return send('move', { ...input, moveId: crypto.randomUUID() })
    apply(input)
  }
  function requestDraw(intended) {
    const g = state.g,
      reason = claim(g, intended)
    if (!reason) {
      claimNext = !intended
      message(
        intended
          ? 'Nước này không đủ điều kiện yêu cầu hòa.'
          : 'Chọn nước dự định để xét hòa, hoặc nhấn Yêu cầu hòa lần nữa để hủy.',
      )
      return
    }
    if (state.id) return send('claim', { intended })
    finish(g, null, reason, Date.now())
    persist()
    paint()
  }
  function settings() {
    dialog.innerHTML =
      '<h3>Cài đặt bàn cờ</h3><div class="cx-form">' +
      select('theme', 'Chất liệu', [
        ['Royal Walnut', 'Gỗ óc chó'],
        ['Marble Classic', 'Cẩm thạch'],
        ['Emerald Luxury', 'Ngọc lục bảo'],
      ]) +
      select('pieces', 'Quân cờ', [
        ['wood', 'Ngà và gỗ mun'],
        ['stone', 'Đá trắng và lam'],
      ]) +
      select('camera', 'Góc nhìn', [
        ['match', 'Thi đấu'],
        ['top', 'Từ trên cao'],
        ['cinema', 'Điện ảnh'],
        ['free', 'Tự do'],
      ]) +
      select('quality', 'Đồ họa', [
        ['auto', 'Tự động'],
        ['low', 'Nhẹ'],
        ['high', 'Cao'],
      ]) +
      select('speed', 'Chuyển động', [
        [130, 'Nhanh'],
        [260, 'Vừa'],
        [470, 'Chậm'],
      ]) +
      '<label>Âm lượng<input id="volume" type="range" min="0" max="100"></label>' +
      Object.entries({
        coords: 'Tọa độ',
        legal: 'Nước hợp lệ',
        last: 'Nước cuối',
        shadow: 'Bóng đổ',
        autoQueen: 'Tự phong hậu',
        lock: 'Khóa góc nhìn',
        reduce: 'Giảm chuyển động',
        flat: 'Dùng bàn 2D',
      })
        .map(([k, v]) => box(k, v))
        .join('') +
      '</div><div class="cx-tools">' +
      button('defaults', 'Mặc định') +
      button('dismiss', 'Hủy') +
      button('save', 'Áp dụng', 'accent') +
      '</div>'
    for (const key in defaults) $(key)[typeof defaults[key] === 'boolean' ? 'checked' : 'value'] = config[key]
    dialog.showModal()
  }
  function jump(i) {
    ply = Math.max(0, Math.min(i, state.g.moves.length))
    if (ply === state.g.moves.length) ply = null
    selected = hint = null
    paint()
  }
  async function chart() {
    if (!state.g.result) return
    const s = state,
      g = s.g,
      token = ++revision,
      el = $('analysis')
    ai.stop()
    clearInterval(autoPlay)
    autoPlay = null
    el.innerHTML =
      '<p id="chartProgress"></p><div id="cxChart"></div><div id="cxMistakes"></div>' +
      button('stop', 'Dừng phân tích')
    let previous
    for (let i = 0; i <= g.moves.length; i++) {
      const fen = i ? g.moves[i - 1].fen : g.initial
      const score =
        i === g.moves.length && g.result.reason === 'Chiếu hết'
          ? { score: g.result.winner === 'w' ? 100 : -100, depth: 0, ms: 0 }
          : await ai.search(fen, 7)
      if (token !== revision || s !== state || !score || dead) return
      if (score.error) {
        $('chartProgress').textContent = 'Không thể đánh giá vị trí này.'
        break
      }
      $('chartProgress').textContent =
        'Lượt ' + i + '/' + g.moves.length + ' · Độ sâu ' + score.depth + ' · ' + score.ms + ' ms'
      const point = document.createElement('button')
      point.dataset.c = 'ply:' + i
      point.title = 'Lượt ' + i + ' · ' + score.score
      point.setAttribute('aria-label', point.title)
      point.style.setProperty('--adv', Math.min(95, Math.max(5, 50 + score.score * 7)) + '%')
      $('cxChart').append(point)
      if (i && previous.san && (previous.score - score.score) * (i % 2 ? 1 : -1) > 1.6) {
        $('cxMistakes').insertAdjacentHTML(
          'beforeend',
          button('ply:' + (i - 1), i + '. ' + g.moves[i - 1].san + ' → ' + previous.san),
        )
      }
      previous = score
    }
    el.querySelector('[data-c=stop]')?.remove()
  }
  async function analyse() {
    if (!state.g.result) return
    const s = state,
      token = ++revision,
      g = s.g
    clearInterval(autoPlay)
    autoPlay = null
    ai.stop()
    const i = ply ?? Math.max(0, g.moves.length - 1),
      m = g.moves[i]
    if (!m) return message('Không có nước đi để phân tích.')
    const el = $('analysis')
    el.textContent = 'Stockfish đang phân tích…'
    const result = await ai.search(i ? g.moves[i - 1].fen : g.initial, 10, true)
    if (dead || state !== s || revision !== token || !result) return
    if (result.error) {
      el.textContent = 'Không tải được Stockfish.'
      return
    }
    const after = new Chess(m.fen)
    const actual = after.isCheckmate()
      ? { score: after.turn() === 'w' ? -100 : 100 }
      : after.isDraw()
        ? { score: 0 }
        : await ai.search(m.fen, 10, true)
    if (!actual || revision !== token || state !== s) return
    if (actual.error) {
      el.textContent = 'Không thể phân tích vị trí này.'
      return
    }
    const loss = (result.score - actual.score) * (i % 2 ? -1 : 1)
    hint = result.uci
    jump(i)
    hint = result.uci
    paint()
    el.innerHTML =
      '<p>Nước ' +
      (i + 1) +
      ' · ' +
      m.san +
      ' → ' +
      result.san +
      (loss >= 2 ? ' · Sai lầm' : '') +
      '</p><meter min="-6" max="6" value="' +
      result.score +
      '"></meter><p>Trắng: ' +
      result.score +
      ' · Độ sâu ' +
      result.depth +
      ' · ' +
      result.ms +
      ' ms</p>'
  }
  async function handle(id) {
    const [a, b] = id.split(':'),
      s = state,
      g = s?.g
    message('')
    if (
      ['home', 'back'].includes(a) &&
      s?.id &&
      s.seat &&
      s.status === 'playing' &&
      !confirm('Đồng hồ vẫn chạy khi rời màn hình. Tiếp tục?')
    )
      return
    if (a === 'home' && s?.quick && s.status === 'waiting') {
      await send('leave')
      return navigate('rooms')
    }
    if (a === 'home') {
      if (s?.id && !s.seat) await send('leave')
      return navigate('rooms')
    }
    if (a === 'back' && s?.id && !s.seat) return send('leave')
    if (a === 'tab' || a === 'back') return lobby(b)
    if (a === 'launch') return launch()
    if (a === 'watchCode') return enter($('cxCode').value.trim().toUpperCase(), 'watch', $('cxPass').value)
    if (a === 'refresh') return rooms()
    if (a === 'page') return records(+b)
    if (a === 'resume') return open(storage(activeKey, null))
    if (a === 'review') return open({ ...recordList[b], type: 'review', status: 'finished', seat: null })
    if (a === 'watch' || a === 'join' || a === 'return')
      return enter(b, a === 'return' ? undefined : a, $('cxPass')?.value || promptIfLocked(b))
    if (a === 'settings') return settings()
    if (a === 'dismiss') return dialog.close()
    if (a === 'save' || a === 'defaults') {
      for (const [key, value] of Object.entries(defaults))
        config[key] =
          a === 'defaults'
            ? value
            : typeof value === 'boolean'
              ? $(key).checked
              : typeof value === 'number'
                ? +$(key).value
                : $(key).value
      localStorage.setItem('chess.options', JSON.stringify(config))
      dialog.close()
      if (board) {
        makeBoard()
        paint()
      }
      return
    }
    if (a === 'leave' || a === 'ready' || a === 'start') return send(a)
    if (a === 'offer') return send(a, { kind: b })
    if (a === 'yes' || a === 'no') return send('response', { yes: a === 'yes' })
    if (a === 'panel') {
      for (const tab of ['moves', 'chat', 'info']) $(tab).hidden = b !== tab
      return
    }
    if (a === 'reset') return board.reset()
    if (a === 'screen') {
      if (!document.fullscreenEnabled) {
        root.classList.toggle('cinema')
        return
      }
      return document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()
    }
    if (a === 'flip') {
      flip = !flip
      paint()
      return
    }
    if (a === 'suggest') {
      if (ply !== null) jump(g.moves.length)
      return think(true)
    }
    if (a === 'chart') return chart()
    if (a === 'stop') {
      revision++
      ai.stop()
      $('analysis').querySelector('[data-c=stop]')?.remove()
      return
    }
    if (a === 'analyse') return analyse()
    if (a === 'auto') {
      if (autoPlay) {
        clearInterval(autoPlay)
        autoPlay = null
        paint()
        return
      }
      if (ply === null) jump(0)
      autoPlay = setInterval(() => {
        if (ply === null) {
          clearInterval(autoPlay)
          autoPlay = null
          paint()
        } else jump(ply + 1)
      }, +$('cxRate').value)
      paint()
      return
    }
    if (['first', 'prev', 'next', 'end', 'ply'].includes(a)) {
      const i = ply ?? g.moves.length
      jump({ first: 0, prev: i - 1, next: i + 1, end: g.moves.length, ply: +b }[a])
      return
    }
    if (a === 'claim') {
      if (claimNext) {
        claimNext = false
        return
      }
      return requestDraw()
    }
    if (a === 'resign' || a === 'draw') {
      if (!confirm(a === 'draw' ? 'Hai bên đồng ý hòa?' : 'Bạn muốn đầu hàng?')) return
      if (s.id) return send('resign')
      ai.stop()
      searching = false
      revision++
      finish(
        g,
        a === 'draw' ? null : other(s.type === 'ai' ? s.seat : g.turn),
        a === 'draw' ? 'Thỏa thuận hòa' : 'Đầu hàng',
        Date.now(),
      )
      persist()
      paint()
      return
    }
    if (a === 'undo') {
      const n = s.type === 'ai' && g.turn === s.seat ? 2 : 1
      if (g.moves.length < n) return
      revision++
      ai.stop()
      searching = false
      undo(g, n, Date.now())
      ply = selected = hint = null
      persist()
      paint()
      return
    }
    if (a === 'again' || a === 'reverse')
      return local(s.type, s.time, a === 'again' ? s.seat : other(s.seat), s.level)
    if (['code', 'invite', 'copy'].includes(a)) {
      await navigator.clipboard.writeText(
        a === 'code' ? s.id : a === 'invite' ? location.href : pgn(g, s.players),
      )
      message('Đã sao chép')
      return
    }
    if (a === 'download') {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([pgn(g, s.players)], { type: 'application/x-chess-pgn' }))
      link.download = 'hoi-quan-' + g.start + '.pgn'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
  }
  listen(root, 'click', (e) => {
    const btn = e.target.closest('[data-c]')
    if (!btn || btn.disabled) return
    btn.disabled = true
    run(async () => {
      try {
        await handle(btn.dataset.c)
      } finally {
        btn.disabled = false
      }
    })
  })
  listen(root, 'submit', (e) => {
    if (e.target.id !== 'cxSend') return
    e.preventDefault()
    const text = $('cxText').value.trim()
    if (text) {
      $('cxText').value = ''
      run(() => send('chat', { message: text }))
    }
  })
  listen(root, 'change', (e) => {
    if (e.target.id === 'cxFilter') run(() => records(0))
    if (e.target.id === 'cxTime') $('cxCustom').hidden = e.target.value !== 'custom'
  })
  const id = location.hash.split('/')[2]
  lobby()
  if (id) run(() => enter(id))
  return () => {
    dead = true
    cleanup()
    audio.close()
    abort.abort()
    root.replaceChildren()
  }
}
