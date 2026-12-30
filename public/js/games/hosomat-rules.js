import { registerGame, shuffleArr } from '../game-registry.js'

const CODENAMES = [
  'Bão','Biển','Cầu','Chìa','Cờ','Đèn','Đỉnh','Gió','Gương','Hồ',
  'Kiếm','Lửa','Mây','Mũi','Ngọc','Nhẫn','Núi','Phố','Rừng','Sao',
  'Sông','Tháp','Thuyền','Trăng','Vàng','Bóng','Cánh','Đất','Hoa','Kính',
  'Lưới','Mưa','Nắng','Sóng','Tàu','Tuyết','Vương','Xương','Yến','Cổng'
]

registerGame('hosomat', {
  name: 'Hồ Sơ Mật',
  min: 3,
  max: 6,
  category: 'party',
  anyTurn: true,
  help: 'Hai đội Đỏ và Xanh tranh tìm toàn bộ mật danh đội mình trên lưới 5 × 5. Đội trưởng (người đầu mỗi đội) thấy bản đồ màu và đưa 1 từ gợi ý + số lượng. Đồng đội đoán ô; trúng Hồ Sơ Đen (Sát thủ) sẽ thua ngay!',
  create(first, n) {
    const words = shuffleArr(CODENAMES).slice(0, 25)
    const key = shuffleArr([
      ...Array(9).fill('red'),
      ...Array(8).fill('blue'),
      ...Array(7).fill('neutral'),
      'assassin'
    ])
    // Assign teams alternating (0=Red, 1=Blue); seat 0 is Red Spymaster, seat 1 is Blue Spymaster
    const teams = Array.from({ length: n }, (_, i) => i % 2)
    return {
      words,
      key,
      revealed: Array(25).fill(false),
      teams,
      spymasters: [0, 1],
      teamTurn: 0, // 0=red, 1=blue
      clue: null,
      guessesLeft: 0,
      lastLog: 'Đội trưởng Đỏ hãy đưa gợi ý (1 từ + số lượng).'
    }
  },
  view(g, p) {
    const { key, ...rest } = g
    const isSpymaster = g.spymasters.includes(p)
    return {
      ...rest,
      myTeam: g.teams[p],
      isSpymaster,
      colors: key.map((c, i) => (isSpymaster || g.revealed[i] || g.result) ? c : 'hidden'),
      redLeft: key.filter((c, i) => c === 'red' && !g.revealed[i]).length,
      blueLeft: key.filter((c, i) => c === 'blue' && !g.revealed[i]).length
    }
  },
  move(g, p, action, check, finish) {
    const myTeam = g.teams[p]
    check(myTeam === g.teamTurn, 'Chưa đến lượt đội bạn')
    const isSpymaster = g.spymasters[myTeam] === p

    if (!g.clue) {
      check(isSpymaster && action.op === 'clue', 'Đang chờ Đội trưởng đưa gợi ý')
      const word = String(action.word || '').trim()
      const count = Number(action.count)
      check(word.length >= 1 && word.length <= 24 && !/\s/.test(word), 'Gợi ý phải là 1 từ duy nhất')
      check(Number.isInteger(count) && count >= 1 && count <= 9, 'Số lượng từ 1 đến 9')
      g.clue = { word, count }
      g.guessesLeft = count + 1
      g.lastLog = `Đội ${myTeam === 0 ? 'Đỏ' : 'Xanh'} gợi ý: "${word}" (${count}).`
      return 'keepTurn'
    }

    // In 3-player mode, Team Blue has only seat 1, so allow spymaster to guess ONLY if no other teammate exists
    const teammates = g.teams.map((t, i) => t === myTeam && i !== g.spymasters[myTeam] ? i : -1).filter(i => i >= 0)
    if (teammates.length > 0) check(!isSpymaster, 'Đội trưởng không được tự đoán khi có đồng đội')

    if (action.op === 'endTurn') {
      g.clue = null
      g.guessesLeft = 0
      g.teamTurn = 1 - g.teamTurn
      g.lastLog = `Chuyển lượt sang Đội ${g.teamTurn === 0 ? 'Đỏ' : 'Xanh'}.`
      return 'keepTurn'
    }

    check(action.op === 'pick', 'Chọn một mật danh hoặc Kết thúc lượt')
    const idx = Number(action.index)
    check(Number.isInteger(idx) && idx >= 0 && idx < 25 && !g.revealed[idx], 'Ô không hợp lệ')
    g.revealed[idx] = true
    const color = g.key[idx]

    const teamPlayers = team => g.teams.map((t, i) => t === team ? i : -1).filter(i => i >= 0)
    if (color === 'assassin') {
      const winTeam = 1 - myTeam
      const winners = teamPlayers(winTeam)
      winners.forEach(i => { g.score[i] = 1 })
      return finish(g, winners, `Trúng Hồ Sơ Đen! Đội ${winTeam === 0 ? 'Đỏ' : 'Xanh'} thắng`)
    }

    const redLeft = g.key.filter((c, i) => c === 'red' && !g.revealed[i]).length
    const blueLeft = g.key.filter((c, i) => c === 'blue' && !g.revealed[i]).length
    if (redLeft === 0) {
      const winners = teamPlayers(0)
      winners.forEach(i => { g.score[i] = 1 })
      return finish(g, winners, 'Đội Đỏ tìm đủ 9 mật danh')
    }
    if (blueLeft === 0) {
      const winners = teamPlayers(1)
      winners.forEach(i => { g.score[i] = 1 })
      return finish(g, winners, 'Đội Xanh tìm đủ 8 mật danh')
    }

    const expected = myTeam === 0 ? 'red' : 'blue'
    if (color === expected) {
      g.score[p] += 1
      g.guessesLeft--
      if (g.guessesLeft <= 0) {
        g.clue = null
        g.teamTurn = 1 - g.teamTurn
      }
    } else {
      g.clue = null
      g.guessesLeft = 0
      g.teamTurn = 1 - g.teamTurn
    }
    return 'keepTurn'
  }
})
