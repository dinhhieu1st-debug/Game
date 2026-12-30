import { registerGame, randInt } from '../game-registry.js'

const WORDS = [
  'con mèo','ngôi nhà','mặt trời','cây dừa','bông hoa','xe đạp','máy bay','con cá','chiếc nón','cầu vồng',
  'đồng hồ','quyển sách','cây đàn','quả táo','ngọn núi','con thuyền','bánh chưng','đèn lồng','con bướm','bóng đá',
  'cốc trà','kính mắt','đám mây','ngôi sao','con voi','chiếc ô','bàn phím','con rùa','quả chuối','bông tuyết'
]

function maskWord(w) {
  return w.split('').map(ch => ch === ' ' ? '  ' : '_').join(' ')
}

function advanceRound(g, finish) {
  if (g.round >= g.totalRounds) {
    const best = Math.max(...g.score)
    const winners = g.score.map((sc, i) => [sc, i]).filter(([sc]) => sc === best).map(([, i]) => i)
    return finish(g, winners.length === 1 ? winners[0] : winners, `Hoàn thành ${g.totalRounds} lượt vẽ · điểm cao nhất ${best}`)
  }
  g.round++
  g.drawer = (g.drawer + 1) % g.n
  g.word = WORDS[randInt(WORDS.length)]
  g.strokes = []
  g.guessed = []
  g.guesses = []
}

registerGame('hoathanh', {
  name: 'Họa Thánh',
  min: 2,
  max: 12,
  category: 'party',
  anyTurn: true,
  help: 'Một người vẽ từ khóa trên bảng vẽ, những người khác đoán đáp án. Đáp án đúng được giữ bí mật trước khi kết thúc lượt. Đoán càng nhanh điểm càng cao!',
  create(first, n) {
    return {
      drawer: first,
      word: WORDS[randInt(WORDS.length)],
      strokes: [],
      strokeSeq: 0,
      guessed: [],
      guesses: [],
      round: 1,
      totalRounds: n <= 4 ? n * 2 : n
    }
  },
  view(g, p) {
    const { word, ...rest } = g
    const canSee = p === g.drawer || g.guessed.includes(p) || !!g.result
    return {
      ...rest,
      word: canSee ? word : maskWord(word),
      isDrawer: p === g.drawer
    }
  },
  move(g, p, action, check, finish) {
    if (action.op === 'draw') {
      check(p === g.drawer, 'Chỉ người vẽ mới được vẽ')
      check(Array.isArray(action.points) && action.points.length >= 2 && action.points.length <= 120, 'Nét vẽ không hợp lệ')
      const color = /^#[0-9a-fA-F]{6}$/.test(action.color) ? action.color : '#ffffff'
      const width = Math.max(1, Math.min(20, Number(action.width) || 4))
      g.strokeSeq = (g.strokeSeq || 0) + 1
      g.strokes.push({ id: g.strokeSeq, color, width, points: action.points.map(([x, y]) => [Math.round(x), Math.round(y)]) })
      if (g.strokes.length > 200) g.strokes = g.strokes.slice(-200)
      return 'keepTurn'
    }
    if (action.op === 'undo') {
      check(p === g.drawer, 'Chỉ người vẽ mới được hoàn tác')
      g.strokes.pop()
      return 'keepTurn'
    }
    if (action.op === 'clear') {
      check(p === g.drawer, 'Chỉ người vẽ mới được xóa bảng')
      g.strokes = []
      return 'keepTurn'
    }
    if (action.op === 'next') {
      check(p === g.drawer, 'Chỉ người vẽ mới kết thúc lượt')
      advanceRound(g, finish)
      return 'keepTurn'
    }
    if (action.op === 'guess') {
      check(p !== g.drawer && !g.guessed.includes(p), 'Bạn không cần đoán lúc này')
      const text = String(action.text || '').normalize('NFC').trim()
      check(text.length > 0 && text.length <= 60, 'Nhập đáp án hợp lệ')
      if (text.toLowerCase() === g.word.toLowerCase()) {
        const order = g.guessed.length
        const pts = Math.max(5, 15 - order * 3)
        g.score[p] += pts
        g.score[g.drawer] += 5
        g.guessed.push(p)
        g.guesses.push({ p, text: '✓ Đã đoán đúng!', ok: true })
        if (g.guessed.length >= g.n - 1) advanceRound(g, finish)
      } else {
        g.guesses.push({ p, text, ok: false })
        if (g.guesses.length > 30) g.guesses = g.guesses.slice(-30)
      }
      return 'keepTurn'
    }
    check(false, 'Hành động không hợp lệ')
  },
  onTimeout(g, finish) {
    advanceRound(g, finish)
    return true
  }
})
