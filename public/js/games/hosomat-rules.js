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
  help: 'Lưới 5 × 5 mật danh. 4–6 người: hai đội Đỏ và Xanh tranh tìm hết mật danh đội mình. 3 người: biến thể Hợp tác (1 Đội trưởng gợi ý + 2 Điệp viên cùng tìm đủ 9 mật danh Đỏ trong tối đa 9 lượt). Trúng Hồ Sơ Đen (Sát thủ) sẽ thua ngay!',
  create(first, n) {
    const words = shuffleArr(CODENAMES).slice(0, 25)
    const key = shuffleArr([
      ...Array(9).fill('red'),
      ...Array(8).fill('blue'),
      ...Array(7).fill('neutral'),
      'assassin'
    ])
    const isCoop3 = n === 3
    // 3 players: Cooperative variant (seat 0 = Spymaster, seats 1 & 2 = Field Agents, never spymaster-guesses)
    // 4-6 players: 2 teams (0=Red, 1=Blue); seat 0 = Red Spymaster, seat 1 = Blue Spymaster
    const teams = isCoop3 ? [0, 0, 0] : Array.from({ length: n }, (_, i) => i % 2)
    const spymasters = isCoop3 ? [0] : [0, 1]
    return {
      mode: isCoop3 ? 'coop3' : 'teams',
      words,
      key,
      revealed: Array(25).fill(false),
      teams,
      spymasters,
      teamTurn: 0, // 0=red, 1=blue
      turnsLeft: isCoop3 ? 9 : null,
      clue: null,
      guessesLeft: 0,
      lastLog: isCoop3
        ? 'Chế độ 3 người Hợp tác: Đội trưởng đưa gợi ý để 2 Điệp viên tìm đủ 9 mật danh Đỏ (9 lượt).'
        : 'Đội trưởng Đỏ hãy đưa gợi ý (1 từ + số lượng).'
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
      const word = String(action.word || '').normalize('NFC').trim()
      const count = Number(action.count)
      check(word.length >= 1 && word.length <= 24 && !/\s/.test(word), 'Gợi ý phải là 1 từ duy nhất')
      const lowerClue = word.toLowerCase()
      const forbidden = g.words.some((w, i) => !g.revealed[i] && w.normalize('NFC').toLowerCase() === lowerClue)
      check(!forbidden, 'Không được dùng trực tiếp từ đang hiển thị chưa mở làm gợi ý')
      check(Number.isInteger(count) && count >= 1 && count <= 9, 'Số lượng từ 1 đến 9')
      g.clue = { word, count }
      g.guessesLeft = count + 1
      g.lastLog = g.mode === 'coop3'
        ? `Đội trưởng gợi ý: "${word}" (${count}).`
        : `Đội ${myTeam === 0 ? 'Đỏ' : 'Xanh'} gợi ý: "${word}" (${count}).`
      return 'keepTurn'
    }

    check(!isSpymaster, 'Đội trưởng không được tự đoán mật danh')

    const endTurn = () => {
      g.clue = null
      g.guessesLeft = 0
      if (g.mode === 'coop3') {
        g.turnsLeft--
        if (g.turnsLeft <= 0) {
          return finish(g, null, 'Hết 9 lượt hợp tác — nhiệm vụ thất bại')
        }
        g.lastLog = `Còn ${g.turnsLeft} lượt. Đội trưởng hãy đưa gợi ý mới.`
      } else {
        g.teamTurn = 1 - g.teamTurn
        g.lastLog = `Chuyển lượt sang Đội ${g.teamTurn === 0 ? 'Đỏ' : 'Xanh'}.`
      }
    }

    if (action.op === 'endTurn') {
      endTurn()
      return 'keepTurn'
    }

    check(action.op === 'pick', 'Chọn một mật danh hoặc Kết thúc lượt')
    const idx = Number(action.index)
    check(Number.isInteger(idx) && idx >= 0 && idx < 25 && !g.revealed[idx], 'Ô không hợp lệ')
    g.revealed[idx] = true
    const color = g.key[idx]

    const teamPlayers = team => g.teams.map((t, i) => t === team ? i : -1).filter(i => i >= 0)
    if (color === 'assassin') {
      if (g.mode === 'coop3') {
        return finish(g, null, 'Trúng Hồ Sơ Đen (Sát thủ)! Cả đội thất bại')
      }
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
      return finish(g, winners, g.mode === 'coop3' ? 'Hoàn thành nhiệm vụ! Tìm đủ 9 mật danh Đỏ' : 'Đội Đỏ tìm đủ 9 mật danh')
    }
    if (g.mode !== 'coop3' && blueLeft === 0) {
      const winners = teamPlayers(1)
      winners.forEach(i => { g.score[i] = 1 })
      return finish(g, winners, 'Đội Xanh tìm đủ 8 mật danh')
    }

    const expected = myTeam === 0 ? 'red' : 'blue'
    if (color === expected) {
      g.score[p] += 1
      g.guessesLeft--
      if (g.guessesLeft <= 0) endTurn()
    } else {
      endTurn()
    }
    return 'keepTurn'
  }
})
