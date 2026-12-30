// Unified Game Catalog — Single source of truth for all 31 games in Hội Quán Bốn Mùa (V2.1).
// User-facing categories only (no internal technical labels like Hub/DuelRoom/GameRoom).

export const CATEGORIES = [
  { id: 'all',        label: 'Tất cả' },
  { id: 'chess-mind', label: 'Cờ & Đấu trí' },
  { id: 'cards',      label: 'Game bài' },
  { id: 'board',      label: 'Board Game' },
  { id: 'deduction',  label: 'Suy luận & Nhập vai' },
  { id: 'sports',     label: 'Thể thao & Đối kháng' },
  { id: 'casual',     label: 'Giải trí & Tuổi thơ' },
  { id: 'adult',      label: 'Khu vực 18+' }
];

export const GAME_CATALOG = [
  // 01. CỜ & ĐẤU TRÍ (5)
  {
    id: 'chess',
    displayName: 'Cờ Vua 3D',
    shortName: 'Cờ Vua',
    description: 'Bàn cờ gỗ 3D tương tác, chuẩn luật FIDE với chế độ online, đấu máy Stockfish và chơi cùng thiết bị.',
    category: 'chess-mind',
    tags: ['chiến thuật', '2 người', 'cờ', 'fide', '3d'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: true, supportsLocal: true, supportsSpectator: true,
    ageRestriction: null, engineType: 'chess'
  },
  {
    id: 'xiangqi',
    displayName: 'Cờ Tướng',
    shortName: 'Cờ Tướng',
    description: 'Bàn cờ 9×10 chuẩn luật WXF: cản chân Mã, cản mắt Tượng, Pháo 1 ngòi, cấm lộ mặt tướng và chiếu dai.',
    category: 'chess-mind',
    tags: ['chiến thuật', '2 người', 'cờ', 'truyền thống'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'caro',
    displayName: 'Cờ Ca Rô',
    shortName: 'Ca Rô',
    description: 'Nối 5 quân X hoặc O liên tiếp ngang, dọc hoặc chéo để chiến thắng. Hỗ trợ chơi online và cùng thiết bị.',
    category: 'chess-mind',
    tags: ['2 người', 'cờ', 'tuổi thơ', 'nhanh'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: true, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel', yardIndex: 1
  },
  {
    id: 'quan',
    displayName: 'Ô Ăn Quan',
    shortName: 'Ô Ăn Quan',
    description: 'Trò chơi dân gian rải sỏi, ăn quân cách ô và thu quan. Hỗ trợ đấu online và chơi trên cùng thiết bị.',
    category: 'chess-mind',
    tags: ['dân gian', 'tuổi thơ', '2 người', 'chiến thuật'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: true, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel', yardIndex: 0
  },
  {
    id: 'domino',
    displayName: 'Domino',
    shortName: 'Domino',
    description: 'Ghép quân cờ chấm trùng ở hai đầu bàn, tính toán nước đi để về hết quân hoặc giữ tổng chấm thấp nhất.',
    category: 'chess-mind',
    tags: ['2 người', 'cổ điển', 'đấu trí'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },

  // 02. GAME BÀI (7)
  {
    id: 'sam',
    displayName: 'Sâm Bắc',
    shortName: 'Sâm Bắc',
    description: 'Bài 10 lá không phân biệt chất, hỗ trợ báo Sâm, báo một, tới trắng và chặt 2 bằng tứ quý. Online & đấu máy.',
    category: 'cards',
    tags: ['bài tây', 'dân gian', '2-5 người', 'sâm lốc'],
    minPlayers: 2, maxPlayers: 5,
    supportsOnline: true, supportsBot: true, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'card'
  },
  {
    id: 'tienlen',
    displayName: 'Tiến Lên Miền Nam',
    shortName: 'Tiến Lên',
    description: 'Bài 13 lá chặt hàng chuẩn (3 đôi thông, tứ quý, 4 đôi thông), tới trắng và xếp bài thông minh. Online & đấu máy.',
    category: 'cards',
    tags: ['bài tây', 'dân gian', '2-4 người', 'tiến lên'],
    minPlayers: 2, maxPlayers: 4,
    supportsOnline: true, supportsBot: true, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'card'
  },
  {
    id: 'poker',
    displayName: 'Poker',
    shortName: 'Poker',
    description: 'Texas Hold’em giải trí với điểm ảo: 2 lá tẩy riêng, 5 lá chung và so bộ bài mạnh nhất.',
    category: 'cards',
    tags: ['bài tây', 'chiến thuật', '2-6 người'],
    minPlayers: 2, maxPlayers: 6,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'elementia',
    displayName: 'Elementia',
    shortName: 'Elementia',
    description: 'Đánh lá cùng màu hoặc ký hiệu, dùng lá đổi màu, đảo chiều và cộng bài để về hết tay trước.',
    category: 'cards',
    tags: ['bài màu', 'nhóm', '2-6 người', 'uno'],
    minPlayers: 2, maxPlayers: 6,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'baibip',
    displayName: 'Bài Bịp',
    shortName: 'Bài Bịp',
    description: 'Đánh úp các lá bài theo tuyên bố và phán đoán đối thủ đang nói thật hay nói dối để tố bịp.',
    category: 'cards',
    tags: ['tâm lý', '2-4 người', 'bài'],
    minPlayers: 2, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'meono',
    displayName: 'Mèo Nổ',
    shortName: 'Mèo Nổ',
    description: 'Rút bài né bom, dùng thẻ gỡ bom, xem trước bộ bài và tráo bài để trở thành người sống sót cuối cùng.',
    category: 'cards',
    tags: ['vui nhộn', 'nhóm', '2-5 người'],
    minPlayers: 2, maxPlayers: 5,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'scoundrel',
    displayName: 'Scoundrel',
    shortName: 'Scoundrel',
    description: 'Khám phá hầm ngục 44 lá bài, chọn vũ khí, bình máu và đối mặt quái vật trong hành trình sinh tồn.',
    category: 'cards',
    tags: ['1 người', 'hầm ngục', 'sinh tồn', 'bài'],
    minPlayers: 1, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },

  // 03. BOARD GAME (5)
  {
    id: 'typhu',
    displayName: 'Cờ Tỷ Phú',
    shortName: 'Tỷ Phú',
    description: 'Tung xúc xắc di chuyển quanh thành phố, mua đất, xây công trình và thu tiền thuê để dẫn đầu tài sản.',
    category: 'board',
    tags: ['kinh tế', 'nhóm', '2-6 người'],
    minPlayers: 2, maxPlayers: 6,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'cangua',
    displayName: 'Cờ Cá Ngựa',
    shortName: 'Cá Ngựa',
    description: 'Tung xúc xắc xuất chuồng, đua 4 quân ngựa quanh bàn, đá quân đối thủ và leo đủ 4 bậc chuồng về đích.',
    category: 'board',
    tags: ['dân gian', 'gia đình', '2-4 người'],
    minPlayers: 2, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'khaihoang',
    displayName: 'Khai Hoang',
    shortName: 'Khai Hoang',
    description: 'Thu thập tài nguyên trên đảo lục giác, xây đường, lập làng và nâng cấp thành phố đạt mốc điểm thắng.',
    category: 'board',
    tags: ['chiến thuật', 'tài nguyên', '2-4 người'],
    minPlayers: 2, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'lanhdia',
    displayName: 'Lãnh Địa',
    shortName: 'Lãnh Địa',
    description: 'Ghép các mảnh bản đồ đường xá, thành trì và đặt quân chiếm lĩnh để ghi điểm khi hoàn thiện vùng đất.',
    category: 'board',
    tags: ['chiến thuật', 'xây dựng', '2-5 người'],
    minPlayers: 2, maxPlayers: 5,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'battran',
    displayName: 'Bát Trận',
    shortName: 'Bát Trận',
    description: 'Xếp khối hình trên lưới 8×8 để xóa hàng và cột liên tục, ghi chuỗi điểm cao hơn đối thủ.',
    category: 'board',
    tags: ['xếp hình', '1 người', 'nhanh', '1-4 người'],
    minPlayers: 1, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },

  // 04. SUY LUẬN & NHẬP VAI (5)
  {
    id: 'masoi',
    displayName: 'Ma Sói',
    shortName: 'Ma Sói',
    description: 'Chu kỳ Đêm hành động kín (Sói, Tiên tri, Bảo vệ) và Ngày thảo luận bỏ phiếu tìm ra phe thắng cuộc.',
    category: 'deduction',
    tags: ['nhóm', 'vai trò ẩn', '5-14 người'],
    minPlayers: 5, maxPlayers: 14,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'loantrieu',
    displayName: 'Loạn Triều',
    shortName: 'Loạn Triều',
    description: 'Nhập vai kín phe triều đình và phản tặc, tính khoảng cách công thủ và sử dụng thẻ kỹ năng chiến đấu.',
    category: 'deduction',
    tags: ['nhóm', 'vai trò ẩn', '4-7 người'],
    minPlayers: 4, maxPlayers: 7,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'daochinh',
    displayName: 'Đảo Chính',
    shortName: 'Đảo Chính',
    description: 'Tuyên bố quyền lực của các nhân vật ẩn, chặn hành động hoặc thách thức đối thủ để giữ lại ảnh hưởng cuối cùng.',
    category: 'deduction',
    tags: ['tâm lý', 'nhóm', '2-6 người'],
    minPlayers: 2, maxPlayers: 6,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'giandiep',
    displayName: 'Gián Điệp',
    shortName: 'Gián Điệp',
    description: 'Mỗi người nhận một từ khóa bí mật, lần lượt mô tả khéo léo và bỏ phiếu tìm ra gián điệp ẩn mình.',
    category: 'deduction',
    tags: ['nhóm', 'từ ngữ', '3-12 người'],
    minPlayers: 3, maxPlayers: 12,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'hosomat',
    displayName: 'Hồ Sơ Mật',
    shortName: 'Hồ Sơ Mật',
    description: 'Đội trưởng đưa gợi ý một từ liên kết các mật mã của đội mình trên lưới từ, tránh chạm phải ô Sát thủ.',
    category: 'deduction',
    tags: ['nhóm', 'đồng đội', '3-6 người'],
    minPlayers: 3, maxPlayers: 6,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },

  // 05. THỂ THAO & ĐỐI KHÁNG (3)
  {
    id: 'bia',
    displayName: 'Bi-a lỗ',
    shortName: 'Bi-a lỗ',
    description: 'Luật 8-Ball chuẩn WPA: ngắm góc, chỉnh lực đánh với mô phỏng vật lý va chạm trực tiếp trên máy chủ.',
    category: 'sports',
    tags: ['vật lý', '2 người', 'thể thao', 'bi-a'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'bowling',
    displayName: 'Bowling',
    shortName: 'Bowling',
    description: 'Thi đấu 10 frame chuẩn tính điểm Strike & Spare, điều chỉnh vị trí, góc ném, lực và độ xoáy bóng.',
    category: 'sports',
    tags: ['vật lý', '1 người', 'thể thao', '1-4 người'],
    minPlayers: 1, maxPlayers: 4,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'fleet',
    displayName: 'Bắn Tàu',
    shortName: 'Bắn Tàu',
    description: 'Xếp đội hình 4 chiến hạm bí mật trên vùng biển 8×8 và luân phiên pháo kích đánh chìm hạm đội đối phương.',
    category: 'sports',
    tags: ['đối kháng', '2 người', 'chiến thuật'],
    minPlayers: 2, maxPlayers: 2,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },

  // 06. GIẢI TRÍ & TUỔI THƠ (5)
  {
    id: 'noitu',
    displayName: 'Nối Từ',
    shortName: 'Nối Từ',
    description: 'Nối âm tiết cuối thành âm tiết đầu của từ tiếng Việt có nghĩa, không lặp từ trước khi hết giờ.',
    category: 'casual',
    tags: ['tiếng việt', 'nhóm', '2-12 người'],
    minPlayers: 2, maxPlayers: 12,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'hoathanh',
    displayName: 'Họa Thánh',
    shortName: 'Họa Thánh',
    description: 'Một người vẽ minh họa từ khóa bí mật trên bảng vẽ trực tuyến, những người còn lại đoán nhanh ghi điểm.',
    category: 'casual',
    tags: ['vẽ', 'nhóm', 'vui nhộn', '2-12 người'],
    minPlayers: 2, maxPlayers: 12,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: false,
    ageRestriction: null, engineType: 'duel'
  },
  {
    id: 'oantuti',
    displayName: 'Oẳn tù tì',
    shortName: 'Oẳn tù tì',
    description: 'Kéo – Búa – Bao đối kháng nhanh với máy, chạm mốc 3 điểm thắng trước. Chơi ngay không dùng xu.',
    category: 'casual',
    tags: ['tuổi thơ', '1 người', 'đấu máy', 'nhanh'],
    minPlayers: 1, maxPlayers: 2,
    supportsOnline: false, supportsBot: true, supportsLocal: true, supportsSpectator: false,
    ageRestriction: null, engineType: 'yard', yardIndex: 2
  },
  {
    id: 'nhayday',
    displayName: 'Nhảy dây',
    shortName: 'Nhảy dây',
    description: 'Canh nhịp chạm màn hình hoặc phím cách đúng lúc dây quét qua để lập kỷ lục chuỗi nhảy liên tiếp.',
    category: 'casual',
    tags: ['tuổi thơ', '1 người', 'phản xạ'],
    minPlayers: 1, maxPlayers: 1,
    supportsOnline: false, supportsBot: false, supportsLocal: true, supportsSpectator: false,
    ageRestriction: null, engineType: 'yard', yardIndex: 3
  },
  {
    id: 'lathinh',
    displayName: 'Lật hình',
    shortName: 'Lật hình',
    description: 'Ghi nhớ vị trí và lật mở tất cả các cặp biểu tượng giống nhau với số lượt ít nhất.',
    category: 'casual',
    tags: ['tuổi thơ', '1 người', 'trí nhớ'],
    minPlayers: 1, maxPlayers: 1,
    supportsOnline: false, supportsBot: false, supportsLocal: true, supportsSpectator: false,
    ageRestriction: null, engineType: 'yard', yardIndex: 4
  },

  // 07. KHU VỰC 18+ (1)
  {
    id: 'taixiu',
    displayName: 'Tài Xỉu',
    shortName: 'Tài Xỉu',
    description: 'Bàn chung toàn máy chủ dùng xu ảo giải trí (không quy đổi), có mã kiểm chứng kết quả công khai. Dành cho người từ 18 tuổi.',
    category: 'adult',
    tags: ['18+', 'xu ảo', 'bàn chung'],
    minPlayers: 1, maxPlayers: 99,
    supportsOnline: true, supportsBot: false, supportsLocal: false, supportsSpectator: true,
    ageRestriction: '18+', engineType: 'taixiu'
  }
];

export const GAME_BY_ID = Object.fromEntries(GAME_CATALOG.map(g => [g.id, g]));

export function normalizeVietnamese(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
