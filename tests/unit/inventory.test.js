import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { catalog } from '../../public/js/duel-rules.js';
import '../../public/assets/game-engine.js';

// 24 trò trong DuelRoom catalog + 4 trò chính (chess, sam, tienlen, taixiu) + 3 trò Sân trường riêng (oantuti, nhayday, lathinh) = 31 trò độc lập.
const REQUIRED_DUEL_GAMES = [
  'xiangqi', 'fleet', 'caro', 'quan', 'domino',
  'typhu', 'cangua', 'khaihoang', 'lanhdia', 'masoi',
  'loantrieu', 'poker', 'elementia', 'baibip', 'meono',
  'daochinh', 'scoundrel', 'bia', 'bowling', 'noitu',
  'giandiep', 'hosomat', 'hoathanh', 'battran'
];

test('Inventory: giữ nguyên đầy đủ 31 trò chơi bắt buộc với ID duy nhất và hướng dẫn luật', () => {
  const duelIds = Object.keys(catalog);
  assert.equal(new Set(duelIds).size, duelIds.length, 'Game IDs trong catalog phải duy nhất');
  assert.ok(duelIds.length >= 24, `Cần ít nhất 24 trò trong DuelRoom catalog, hiện có ${duelIds.length}`);

  for (const id of REQUIRED_DUEL_GAMES) {
    assert.ok(Object.hasOwn(catalog, id), `Thiếu game bắt buộc trong catalog: ${id}`);
    const meta = catalog[id];
    assert.ok(meta.name && meta.name.trim().length > 0, `Thiếu tên hiển thị cho ${id}`);
    assert.ok(meta.help && meta.help.trim().length >= 20, `Thiếu hướng dẫn luật cho ${id}`);
    assert.ok(meta.min >= 1 && meta.max >= meta.min, `Số người chơi không hợp lệ cho ${id}`);
  }

  // Xác minh 4 trò chính tồn tại đầy đủ engine + UI
  assert.ok(fs.existsSync('src/chess/rules.js') && fs.existsSync('public/chess/client.js'), 'Thiếu Cờ Vua 3D');
  assert.ok(fs.existsSync('src/game/SamLocEngine.ts') && typeof globalThis.HoiQuanGameEngine?.classify === 'function', 'Thiếu Sâm Bắc');
  assert.ok(fs.existsSync('src/game/TienLenEngine.ts'), 'Thiếu Tiến Lên Miền Nam');
  assert.ok(fs.existsSync('src/server/TaiXiuRoom.js') && fs.existsSync('public/js/taixiu.js'), 'Thiếu Tài Xỉu');

  // Xác minh 3 trò Sân trường riêng trong yard.js
  const yardSrc = fs.readFileSync('public/js/yard.js', 'utf8');
  for (const label of ['Oẳn tù tì', 'Nhảy dây', 'Lật hình']) {
    assert.ok(yardSrc.includes(label), `Thiếu trò Sân trường: ${label}`);
  }

  // Tổng số game độc lập >= 31
  const totalUniqueGames = duelIds.length + 4 + 3;
  assert.ok(totalUniqueGames >= 31, `Tổng số game phải >= 31, hiện có ${totalUniqueGames}`);
});
