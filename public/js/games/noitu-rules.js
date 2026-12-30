import { registerGame, randInt } from '../game-registry.js'

const DICT_LIST = [
  'hoa hồng','hồng hào','hào phóng','phóng khoáng','khoáng đạt','đạt chuẩn','chuẩn mực','mực thước','thước đo','đo đạc',
  'hoa sen','sen hồng','hồng nhan','nhan sắc','sắc đẹp','đẹp đẽ','đẽo gọt','gọt giũa','giũa mài','mài giũa',
  'bàn tay','tay chân','chân thật','thật thà','thà rằng','chân thành','thành công','công việc','việc làm','làm việc',
  'nhà cửa','cửa sổ','sổ sách','sách vở','vở kịch','kịch bản','bản đồ','đồ chơi','chơi đùa','đùa giỡn',
  'mặt trời','trời đất','đất nước','nước nhà','nhà trường','trường học','học sinh','sinh viên','viên mãn','mãn nhãn',
  'ánh sáng','sáng tạo','tạo hình','hình ảnh','ảnh hưởng','hưởng ứng','ứng dụng','dụng cụ','cụ thể','thể thao',
  'thao tác','tác phẩm','phẩm chất','chất lượng','lượng giác','giác quan','quan tâm','tâm hồn','hồn nhiên','nhiên liệu',
  'liệu pháp','pháp luật','luật sư','sư phạm','phạm vi','vi tính','tính cách','cách mạng','mạng lưới','lưới điện',
  'điện thoại','thoại kịch','điện ảnh','ảnh viện','viện bảo','bảo vệ','vệ sinh','sinh hoạt','hoạt động','động lực',
  'lực lượng','động vật','vật lý','lý thuyết','thuyết trình','trình bày','bày tỏ','tỏ tình','tình bạn','bạn bè',
  'bè phái','phái đẹp','bạn thân','thân thiện','thiện cảm','cảm giác','cảm ơn','ơn nghĩa','nghĩa vụ','vụ án',
  'án mạng','thân thiết','thiết kế','kế hoạch','hoạch định','định hướng','hướng dẫn','dẫn đầu','đầu tiên','tiên phong',
  'phong cảnh','cảnh đẹp','cảnh sát','sát cánh','cánh đồng','đồng quê','quê hương','hương vị','vị trí','trí tuệ',
  'tuệ nhãn','trí nhớ','nhớ nhung','nhung lụa','lụa là','đồng hồ','hồ nước','nước mắt','mắt biếc','biếc xanh',
  'xanh biếc','xanh lá','lá cây','cây cối','cối xay','xay xát','cây xanh','xanh mướt','mướt mát','mát mẻ',
  'mẻ lưới','mùa xuân','xuân sắc','mùa hè','hè phố','phố phường','phường hội','hội quán','quán ăn','ăn uống',
  'uống nước','nước ngọt','ngọt ngào','ngào ngạt','mùa thu','thu hoạch','mùa đông','đông đúc','đúc kết','kết quả',
  'quả cảm','quả bóng','bóng đá','đá quý','quý giá','giá trị','trị liệu','bóng rổ','bóng bàn','bàn ghế',
  'ghế đá','đá lạnh','lạnh lùng','lùng sục','kết bạn','kết nối','nối tiếp','tiếp theo','theo dõi','dõi theo',
  'tiếp tục','tục lệ','lệ phí','phí phạm','thời gian','gian nan','nan giải','giải quyết','quyết tâm','tâm sự',
  'sự thật','sự kiện','kiện toàn','toàn diện','diện tích','tích cực','cực kỳ','kỳ diệu','diệu kỳ','kỳ tích',
  'tích lũy','lũy thừa','thừa nhận','nhận thức','thức ăn','ăn mặc','mặc cả','cả tin','tin tức','tức giận',
  'giận dỗi','tin tưởng','tưởng tượng','tượng đài','đài truyền','truyền hình','hình học','học tập','tập trung','trung thực',
  'thực tế','tế nhị','nhị phân','phân tích','thực phẩm','thực hành','hành trình','trình độ','độ cao','cao thượng',
  'thượng lưu','lưu ý','ý kiến','kiến trúc','trúc mai','mai mối','ý nghĩa','ý tưởng','kiến thức','thức dậy',
  'dậy sóng','sóng gió','gió mùa','mùa màng','màng nhĩ','sóng biển','biển cả','cả nhà','nhà hàng','hàng hóa',
  'hóa học','hóa đơn','đơn giản','giản dị','dị ứng','đơn vị','vị ngọt','ngọt lịm','máy bay','bay lượn',
  'lượn lờ','máy tính','tàu hỏa','hỏa tiễn','tiễn biệt','biệt thự','thự viện','tàu thủy','thủy thủ','thủ đô',
  'đô thị','thị trường','trường tồn','tồn tại','tại chỗ','chỗ ngồi','ngồi thiền','thiền định','định mệnh','mệnh lệnh',
  'lệnh bài','bài hát','hát hò','hò reo','reo hò','bài thơ','thơ ca','ca nhạc','nhạc sĩ','sĩ quan',
  'quan hệ','hệ thống','thống nhất','nhất trí','nhất định','định kỳ','ca hát','nhạc cụ','nghệ thuật','thuật toán',
  'toán học','nghệ sĩ','văn hóa','văn học','lịch sử','sử sách','địa lý','sinh học','âm nhạc','nhạc trưởng',
  'trưởng thành','thành phố','thành tích','tích góp','góp ý','góp sức','sức khỏe','khỏe mạnh','mạnh mẽ','mẽo mọt',
  'sức mạnh','mạnh dạn','dạn dày','dày đặc','đặc sản','sản phẩm','sản xuất','xuất sắc','sắc bén','bén nhạy',
  'nhạy bén','nhạy cảm','cảm xúc','xúc động','động viên','viên gạch','gạch men','men say','say mê','mê mẩn',
  'say sưa','cảm thông','thông minh','minh bạch','bạch tuộc','thông tin','thông báo','báo chí','chí hướng','hướng nội',
  'nội dung','dung hòa','hòa bình','bình yên','yên tĩnh','tĩnh lặng','lặng lẽ','lẽ phải','phải chăng','bình tĩnh',
  'bình minh','minh họa','họa sĩ','họa tiết','tiết kiệm','kiệm lời','lời nói','nói chuyện','chuyện trò','trò chơi',
  'chơi vơi','lời khuyên','khuyên bảo','bảo tồn','bảo hiểm','hiểm nguy','nguy hiểm','nguy cơ','cơ hội','hội nghị',
  'nghị lực','cơ bản','bản lĩnh','lĩnh vực','vực sâu','sâu sắc','sâu thẳm','thẳm sâu','bản thân','bản sắc',
  'sắc màu','màu sắc','màu mỡ','mỡ màng','tự do','do dự','dự án','dự báo','báo thức','tự tin',
  'tự hào','hào hứng','hứng thú','thú vị','vị tha','tha thứ','thứ tự','tự nhiên','nhiên hậu','tự lập',
  'lập trình','lập trường','trường hợp','hợp tác','tác động','hợp lý','lý do','lý tưởng','tưởng nhớ','nhớ đời',
  'đời sống','sống động','sống còn','còn lại','lại gần','gần gũi','gũi gần','xa xôi','xôi gấc','xa cách',
  'cách biệt','biệt danh','danh dự','dự tiệc','tiệc tùng','danh lam','lam lũ','lũ lụt','lụt lội','danh tiếng',
  'tiếng nói','tiếng cười','cười đùa','tiếng vang','vang vọng','vọng cổ','cổ điển','điển hình','hình thức','cổ tích',
  'cổ vũ','vũ trụ','trụ sở','sở thích','thích thú','thích nghi','nghi ngờ','ngờ vực','nghi lễ','lễ hội',
  'hội tụ','tụ tập','tập thể','thể hiện','hiện đại','đại dương','dương cầm','cầm tay','tay nghề','nghề nghiệp',
  'nghiệp dư','hiện thực','hiện tại','tại sao','sao băng','băng giá','giá lạnh','sao chổi','chổi quét','quét dọn',
  'dọn dẹp','đẹp mắt','mắt sáng','sáng suốt','suốt đời','bầu trời','trời xanh','mây trắng','trắng tinh','tinh tế',
  'tinh thần','thần thoại','thần kỳ','tinh tú','tú tài','tài năng','năng động','năng lượng','tài sản','tài liệu'
]

export const NOITU_DICT_VERSION = '2.2.0'
export const NOITU_DICT = new Set(DICT_LIST.map(w => w.normalize('NFC').toLowerCase()))
export const NOITU_DICT_SIZE = NOITU_DICT.size

export function normalizeWord(raw) {
  return String(raw || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ')
}

function nextAlive(g, from) {
  for (let i = 1; i <= g.n; i++) {
    const idx = (from + i) % g.n
    if (g.lives[idx] > 0) return idx
  }
  return from
}

registerGame('noitu', {
  name: 'Nối Từ',
  min: 2,
  max: 12,
  category: 'party',
  help: 'Nối từ tiếng Việt 2 tiếng: tiếng đầu của từ mới phải trùng tiếng cuối của từ trước, không lặp từ đã dùng. Mỗi người có 3 mạng; bí từ hoặc bỏ lượt mất 1 mạng. Người còn mạng cuối cùng thắng!',
  create(first, n) {
    const starters = DICT_LIST.filter(w => {
      const last = w.split(' ')[1]
      return DICT_LIST.some(other => other !== w && other.startsWith(last + ' '))
    })
    const seed = starters[randInt(starters.length)] || 'hoa hồng'
    return {
      chain: [seed],
      lives: Array(n).fill(3),
      turn: first,
      lastLog: `Từ mở đầu: "${seed}"`
    }
  },
  view(g) {
    const lastWord = g.chain.at(-1)
    return {
      ...g,
      requiredStart: lastWord.split(' ').at(-1),
      recent: g.chain.slice(-12)
    }
  },
  move(g, p, action, check, finish) {
    check(g.lives[p] > 0, 'Bạn đã hết mạng')
    if (action.op === 'giveup') {
      g.lives[p]--
      g.lastLog = 'Bỏ lượt (-1 mạng).'
      const alive = g.lives.map((l, i) => l > 0 ? i : -1).filter(i => i >= 0)
      if (alive.length === 1) {
        g.score[alive[0]] += 10
        return finish(g, alive[0], 'Sống sót cuối cùng')
      }
      g.turn = nextAlive(g, p)
      return 'keepTurn'
    }

    const word = normalizeWord(action.word)
    const parts = word.split(' ')
    check(parts.length === 2, 'Hãy nhập từ ghép 2 tiếng tiếng Việt')
    const need = g.chain.at(-1).split(' ').at(-1)
    check(parts[0] === need, `Từ phải bắt đầu bằng tiếng "${need}"`)
    check(!g.chain.includes(word), 'Từ này đã được dùng trong ván')
    check(NOITU_DICT.has(word), 'Từ không có trong từ điển Nối Từ')

    g.chain.push(word)
    g.score[p] += 1
    g.lastLog = `Nối thành công: "${word}"`
    const nextStart = parts[1]
    const hasContinuation = DICT_LIST.some(w => !g.chain.includes(w) && w.startsWith(nextStart + ' '))
    if (!hasContinuation) {
      g.score[p] += 5
      return finish(g, p, `Từ kết liễu "${word}" — không còn từ nối tiếp`)
    }
    g.turn = nextAlive(g, p)
    return 'keepTurn'
  },
  onTimeout(g, finish) {
    const p = g.turn
    if (g.lives[p] > 0) g.lives[p]--
    g.lastLog = `Hết giờ lượt của người chơi #${p + 1} (-1 mạng).`
    const alive = g.lives.map((l, i) => l > 0 ? i : -1).filter(i => i >= 0)
    if (alive.length === 1) {
      g.score[alive[0]] += 10
      finish(g, alive[0], 'Sống sót cuối cùng')
      return true
    }
    if (alive.length === 0) {
      finish(g, null, 'Tất cả đã hết mạng')
      return true
    }
    g.turn = nextAlive(g, p)
    return true
  }
})
