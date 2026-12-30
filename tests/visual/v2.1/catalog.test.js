import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, GAME_CATALOG, GAME_BY_ID, normalizeVietnamese } from '../../../public/js/game-catalog.js';
import { hasGameArtwork, gameArtworkSvg } from '../../../public/js/game-artwork.js';

const FORBIDDEN_TECH_WORDS = ['duelroom', 'gameroom', 'hub games', 'legacy game', 'local module'];

test('V2.1 Catalog: đủ 31 trò chơi duy nhất thuộc 7 danh mục chuẩn, không nhãn kỹ thuật', () => {
  assert.equal(GAME_CATALOG.length, 31, `Phải có đúng 31 game, hiện có ${GAME_CATALOG.length}`);
  assert.equal(Object.keys(GAME_BY_ID).length, 31, 'Game IDs không được trùng lặp');
  assert.equal(CATEGORIES.length, 8, 'Gồm Tất cả + 7 danh mục chuẩn');

  const validCats = new Set(CATEGORIES.filter(c => c.id !== 'all').map(c => c.id));
  const counts = {};
  for (const g of GAME_CATALOG) {
    assert.ok(g.id && g.displayName && g.description, `Thiếu thông tin cơ bản cho ${g.id}`);
    assert.ok(validCats.has(g.category), `Danh mục không hợp lệ cho ${g.id}: ${g.category}`);
    assert.ok(g.minPlayers >= 1 && g.maxPlayers >= g.minPlayers, `Số người không hợp lệ: ${g.id}`);
    assert.ok(g.supportsOnline || g.supportsBot || g.supportsLocal, `${g.id} phải có ít nhất 1 chế độ chơi thật`);
    assert.equal(hasGameArtwork(g.id), true, `Thiếu artwork nguyên bản cho ${g.id}`);
    assert.ok(gameArtworkSvg(g.id).includes('<svg'), `Artwork SVG không hợp lệ cho ${g.id}`);
    const lowerText = `${g.displayName} ${g.description} ${(g.tags || []).join(' ')}`.toLowerCase();
    for (const bad of FORBIDDEN_TECH_WORDS) {
      assert.equal(lowerText.includes(bad), false, `${g.id} chứa từ kỹ thuật "${bad}"`);
    }
    counts[g.category] = (counts[g.category] || 0) + 1;
  }

  assert.equal(counts['chess-mind'], 5);
  assert.equal(counts['cards'], 7);
  assert.equal(counts['board'], 5);
  assert.equal(counts['deduction'], 5);
  assert.equal(counts['sports'], 3);
  assert.equal(counts['casual'], 5);
  assert.equal(counts['adult'], 1);
  assert.equal(GAME_BY_ID.taixiu.ageRestriction, '18+');
});

test('V2.1 Search normalization: chuẩn hóa tiếng Việt có dấu / không dấu', () => {
  assert.equal(normalizeVietnamese('Cờ Vua 3D'), 'co vua 3d');
  assert.equal(normalizeVietnamese('Tiến Lên Miền Nam'), 'tien len mien nam');
  assert.equal(normalizeVietnamese('  Đảo   Chính '), 'dao chinh');
});
