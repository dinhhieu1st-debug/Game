import { registerGame, randInt } from '../game-registry.js'

const WORD_PAIRS = [
  ['Cà phê', 'Trà sữa'], ['Bãi biển', 'Hồ bơi'], ['Bác sĩ', 'Y tá'], ['Bóng đá', 'Bóng rổ'],
  ['Máy bay', 'Tàu hỏa'], ['Con mèo', 'Con chó'], ['Hà Nội', 'Đà Nẵng'], ['Bánh mì', 'Bánh bao'],
  ['Phở bò', 'Bún bò'], ['Rạp chiếu phim', 'Nhà hát'], ['Thư viện', 'Hiệu sách'], ['Đàn guitar', 'Đàn piano'],
  ['Mùa xuân', 'Mùa thu'], ['Xe đạp', 'Xe máy'], ['Mặt trời', 'Mặt trăng'],
  ['Đồng hồ', 'La bàn'], ['Áo mưa', 'Chiếc ô'], ['Kính râm', 'Kính cận'], ['Cơm tấm', 'Cơm rang'],
  ['Táo xanh', 'Lê vàng'], ['Bút chì', 'Bút bi'], ['Tủ lạnh', 'Máy giặt'], ['Quạt máy', 'Điều hòa'],
  ['Sông Hồng', 'Sông Hương'], ['Chợ nổi', 'Siêu thị'], ['Bánh chưng', 'Bánh tét'], ['Hoa đào', 'Hoa mai'],
  ['Con hổ', 'Con sư tử'], ['Cá heo', 'Cá voi'], ['Đại học', 'Cấp ba'], ['Bóng bàn', 'Cầu lông'],
  ['Điện thoại', 'Máy tính bảng'], ['Balo', 'Vali'], ['Khách sạn', 'Homestay'], ['Bánh kem', 'Bánh quy'],
  ['Nước cam', 'Nước chanh'], ['Gối ôm', 'Chăn bông'], ['Đèn pin', 'Đèn bàn'], ['Bàn phím', 'Con chuột'],
  ['Cây cầu', 'Đường hầm']
]

registerGame('giandiep', {
  name: 'Gián Điệp',
  min: 3,
  max: 12,
  category: 'party',
  anyTurn: true,
  help: 'Mỗi người nhận một từ bí mật: Dân thường có từ giống nhau, Gián điệp có từ gần giống. Lần lượt mô tả ngắn không nói thẳng từ khóa, rồi bỏ phiếu loại kẻ khả nghi. Gián điệp có thể đoán từ của dân để thắng ngược!',
  create(first, n) {
    const [civWord, spyWord] = WORD_PAIRS[randInt(WORD_PAIRS.length)]
    const spyCount = n >= 7 ? 2 : 1
    const spies = []
    while (spies.length < spyCount) {
      const idx = randInt(n)
      if (!spies.includes(idx)) spies.push(idx)
    }
    return {
      civWord,
      spyWord,
      spies,
      alive: Array(n).fill(true),
      phase: 'describe',
      round: 1,
      tieStreak: 0,
      clues: {},
      votes: {},
      lastLog: 'Vòng 1: Mỗi người nhập 1 mô tả ngắn về từ khóa của mình.'
    }
  },
  view(g, p) {
    const { civWord, spyWord, spies, votes, ...rest } = g
    const isSpy = spies.includes(p)
    const safeVotes = g.phase === 'vote' && !g.result
      ? (votes[p] !== undefined ? { [p]: votes[p] } : {})
      : votes
    return {
      ...rest,
      votes: safeVotes,
      votedCount: Object.keys(votes || {}).length,
      myWord: isSpy ? spyWord : civWord,
      myRole: g.result ? (isSpy ? 'Gián điệp' : 'Dân thường') : 'Bí mật',
      revealed: g.result ? { civWord, spyWord, spies } : null
    }
  },
  move(g, p, action, check, finish) {
    check(g.alive[p], 'Bạn đã bị loại')
    const aliveIds = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0)

    if (action.op === 'guess') {
      check(g.spies.includes(p), 'Chỉ Gián điệp mới được đoán từ khóa dân thường')
      const guess = String(action.text || '').trim().toLowerCase()
      check(guess.length >= 2, 'Nhập từ đoán hợp lệ')
      if (guess === g.civWord.toLowerCase()) {
        g.spies.forEach(i => { g.score[i] = 2 })
        return finish(g, g.spies, `Gián điệp đoán trúng từ "${g.civWord}"`)
      }
      g.alive[p] = false
      g.lastLog = 'Gián điệp đoán sai và bị loại!'
      const remSpies = g.spies.filter(i => g.alive[i])
      if (!remSpies.length) {
        const civs = g.alive.map((_, i) => i).filter(i => !g.spies.includes(i))
        civs.forEach(i => { g.score[i] = 1 })
        return finish(g, civs, 'Toàn bộ Gián điệp đã bị loại')
      }
      return 'keepTurn'
    }

    if (g.phase === 'describe') {
      check(action.op === 'clue' && !g.clues[p], 'Bạn đã gửi mô tả vòng này')
      const text = String(action.text || '').trim()
      check(text.length >= 2 && text.length <= 80, 'Mô tả dài từ 2–80 ký tự')
      g.clues[p] = text
      if (aliveIds.every(i => g.clues[i])) {
        g.phase = 'vote'
        g.votes = {}
        g.lastLog = `Vòng ${g.round}: Tất cả đã mô tả. Hãy bỏ phiếu loại Gián điệp!`
      }
      return 'keepTurn'
    }

    check(g.phase === 'vote' && action.op === 'vote', 'Đang ở giai đoạn bỏ phiếu')
    check(g.votes[p] === undefined, 'Bạn đã bỏ phiếu vòng này')
    const target = Number(action.target)
    check(Number.isInteger(target) && target !== p && g.alive[target], 'Chọn người chơi hợp lệ')
    g.votes[p] = target

    if (aliveIds.every(i => g.votes[i] !== undefined)) {
      const tally = new Map()
      for (const t of Object.values(g.votes)) tally.set(t, (tally.get(t) || 0) + 1)
      const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1])
      if (sorted.length > 1 && sorted[0][1] === sorted[1][1]) {
        g.tieStreak = (g.tieStreak || 0) + 1
        g.lastLog = 'Hòa phiếu! Không ai bị loại.'
        if (g.tieStreak >= 3) {
          return finish(g, null, 'Hòa phiếu 3 vòng liên tiếp')
        }
      } else {
        g.tieStreak = 0
        const out = sorted[0][0]
        g.alive[out] = false
        g.lastLog = `Người chơi #${out + 1} bị loại (${g.spies.includes(out) ? 'Gián điệp' : 'Dân thường'})!`
      }
      const remSpies = g.spies.filter(i => g.alive[i])
      const remCivs = g.alive.map((a, i) => a && !g.spies.includes(i) ? i : -1).filter(i => i >= 0)
      if (!remSpies.length) {
        const civs = g.alive.map((_, i) => i).filter(i => !g.spies.includes(i))
        civs.forEach(i => { g.score[i] = 1 })
        return finish(g, civs, 'Dân thường tìm ra toàn bộ Gián điệp')
      }
      if (remSpies.length >= remCivs.length) {
        g.spies.forEach(i => { g.score[i] = 1 })
        return finish(g, g.spies, 'Gián điệp sống sót đến cuối')
      }
      g.round++
      g.phase = 'describe'
      g.clues = {}
      g.votes = {}
    }
    return 'keepTurn'
  },
  onTimeout(g, finish) {
    if (g.phase === 'describe') {
      g.phase = 'vote'
      g.votes = {}
      g.lastLog = `Hết giờ mô tả Vòng ${g.round} — chuyển sang bỏ phiếu!`
      return true
    }
    if (g.phase === 'vote') {
      const tally = new Map()
      for (const t of Object.values(g.votes)) tally.set(t, (tally.get(t) || 0) + 1)
      const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1])
      if (!sorted.length || (sorted.length > 1 && sorted[0][1] === sorted[1][1])) {
        g.tieStreak = (g.tieStreak || 0) + 1
        g.lastLog = 'Hết giờ bỏ phiếu (hòa) — không ai bị loại.'
        if (g.tieStreak >= 3) { finish(g, null, 'Hòa phiếu 3 vòng liên tiếp'); return true }
      } else {
        g.tieStreak = 0
        const out = sorted[0][0]
        g.alive[out] = false
        g.lastLog = `Hết giờ bỏ phiếu — loại #${out + 1}.`
      }
      const remSpies = g.spies.filter(i => g.alive[i])
      const remCivs = g.alive.map((a, i) => a && !g.spies.includes(i) ? i : -1).filter(i => i >= 0)
      if (!remSpies.length) {
        const civs = g.alive.map((_, i) => i).filter(i => !g.spies.includes(i))
        civs.forEach(i => { g.score[i] = 1 })
        finish(g, civs, 'Dân thường tìm ra toàn bộ Gián điệp')
        return true
      }
      if (remSpies.length >= remCivs.length) {
        g.spies.forEach(i => { g.score[i] = 1 })
        finish(g, g.spies, 'Gián điệp sống sót đến cuối')
        return true
      }
      g.round++
      g.phase = 'describe'
      g.clues = {}
      g.votes = {}
      return true
    }
    return false
  }
})
