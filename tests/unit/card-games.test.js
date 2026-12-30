import test from 'node:test';
import assert from 'node:assert/strict';
import '../../public/assets/game-engine.js';

const engine = globalThis.HoiQuanGameEngine;
const c = (value, suit = '♠') => ({ value, suit });

test('Sâm Bắc: nhận diện sảnh thường, A-2-3, A-2-3-4, 2-3-4 và từ chối K-A-2', () => {
  const a23 = engine.classify([c('A'), c('2'), c('3')], 'sam');
  const s234 = engine.classify([c('2'), c('3'), c('4')], 'sam');
  const s345 = engine.classify([c('3'), c('4'), c('5')], 'sam');
  const a234 = engine.classify([c('A'), c('2'), c('3'), c('4')], 'sam');
  const ka2 = engine.classify([c('K'), c('A'), c('2')], 'sam');

  assert.equal(a23?.type, 'straight');
  assert.equal(s234?.type, 'straight');
  assert.equal(a234?.type, 'straight');
  assert.equal(ka2, null);
  assert.equal(engine.beats(s234, a23, 'sam'), true);
  assert.equal(engine.beats(s345, s234, 'sam'), true);
  assert.equal(engine.beats(a23, s234, 'sam'), false);
});

test('Sâm Bắc: 1 tứ quý chặt 1 lá 2, không chặt đôi 2; không phân biệt chất', () => {
  const quad5 = engine.classify([c('5','♠'), c('5','♣'), c('5','♦'), c('5','♥')], 'sam');
  const one2 = engine.classify([c('2','♥')], 'sam');
  const pair2 = engine.classify([c('2','♠'), c('2','♥')], 'sam');
  const kingSpade = engine.classify([c('K','♠')], 'sam');
  const kingHeart = engine.classify([c('K','♥')], 'sam');

  assert.equal(engine.beats(quad5, one2, 'sam'), true);
  assert.equal(engine.beats(quad5, pair2, 'sam'), false);
  assert.equal(engine.beats(kingHeart, kingSpade, 'sam'), false);
});

test('Sâm Bắc: Báo Một bắt buộc đánh lá lớn nhất và tới trắng + tính điểm tiếng Việt', () => {
  const players = [
    { id: 'p1', hand: [c('4','♠'), c('K','♦'), c('7','♣')] },
    { id: 'p2', hand: [c('A','♠')] },
  ];
  assert.equal(engine.checkBaoMot('p1', players, [c('4','♠')]).valid, false);
  assert.equal(engine.checkBaoMot('p1', players, [c('K','♦')]).valid, true);

  const dragon = ['A','2','3','4','5','6','7','8','9','10'].map(v => c(v, '♠'));
  assert.equal(engine.instantWin(dragon, 'sam'), 'dragon');

  const settlement = engine.settle('sam', [
    { id: 'w', hand: [] },
    { id: 'l', hand: [c('2','♠'), c('5','♦')] },
  ], 0);
  assert.equal(settlement.find(r => r.id === 'w').delta, 7);
  assert.ok(settlement.find(r => r.id === 'l').reasons.some(r => r.includes('Thối 1 lá 2')));
});

test('Tiến Lên Miền Nam: chặt hàng chuẩn (3 đôi thông, tứ quý, 4 đôi thông) & so chất', () => {
  const twoBlack = engine.classify([c('2','♠')], 'tienlen');
  const twoRed = engine.classify([c('2','♥')], 'tienlen');
  const pairTwo = engine.classify([c('2','♠'), c('2','♥')], 'tienlen');
  const run3 = engine.classify([c('3','♠'),c('3','♣'),c('4','♠'),c('4','♣'),c('5','♠'),c('5','♣')], 'tienlen');
  const quad6 = engine.classify([c('6','♠'),c('6','♣'),c('6','♦'),c('6','♥')], 'tienlen');
  const run4 = engine.classify([c('7','♠'),c('7','♣'),c('8','♠'),c('8','♣'),c('9','♠'),c('9','♣'),c('10','♠'),c('10','♣')], 'tienlen');

  assert.equal(engine.beats(twoRed, twoBlack, 'tienlen'), true);
  assert.equal(engine.beats(run3, twoRed, 'tienlen'), true);
  assert.equal(engine.beats(run3, pairTwo, 'tienlen'), false);
  assert.equal(engine.beats(quad6, twoRed, 'tienlen'), true);
  assert.equal(engine.beats(quad6, pairTwo, 'tienlen'), true);
  assert.equal(engine.beats(quad6, run3, 'tienlen'), true);
  assert.equal(engine.beats(run4, twoRed, 'tienlen'), true);
  assert.equal(engine.beats(run4, pairTwo, 'tienlen'), true);
  assert.equal(engine.beats(run4, run3, 'tienlen'), true);
  assert.equal(engine.beats(run4, quad6, 'tienlen'), true);
  assert.equal(engine.classify([c('A','♠'), c('2','♣'), c('3','♦')], 'tienlen'), null);
});

test('Tiến Lên Miền Nam: Tới trắng (sảnh rồng, tứ quý 2, 5 đôi thông, 6 đôi) & phạt thối', () => {
  const dragon = ['3','4','5','6','7','8','9','10','J','Q','K','A','3'].map((v, i) => c(v, i === 12 ? '♥' : '♠'));
  assert.equal(engine.instantWin(dragon, 'tienlen'), 'dragon');

  const fourTwos = [c('2','♠'),c('2','♣'),c('2','♦'),c('2','♥'),c('3','♠'),c('4','♠'),c('5','♠'),c('6','♠'),c('7','♠'),c('8','♠'),c('9','♠'),c('10','♠'),c('J','♠')];
  assert.equal(engine.instantWin(fourTwos, 'tienlen'), 'four-twos');

  const settlement = engine.settle('tienlen', [
    { id: 'w', hand: [] },
    { id: 'l', hand: [c('2','♥'), c('2','♠'), c('9','♦')] },
  ], 0);
  // 3 lá + 1 heo đỏ (6) + 1 heo đen (3) = 12
  assert.equal(settlement.find(r => r.id === 'w').delta, 12);
  assert.ok(settlement.find(r => r.id === 'l').reasons.some(r => r.includes('heo đỏ')));
});

test('BotAI Sâm Bắc tuân thủ Báo Một và không kết thúc ván bằng lá 2', () => {
  const move = engine.chooseBot([c('4','♠'), c('A','♦')], 'sam', null, { opponentCounts: [1], nextOpponentHasOne: true });
  assert.equal(move.length, 1);
  assert.equal(move[0].value, 'A');

  const lastTwo = engine.chooseBot([c('2','♥')], 'sam', null, { opponentCounts: [5], nextOpponentHasOne: false });
  assert.equal(lastTwo, null);
});
