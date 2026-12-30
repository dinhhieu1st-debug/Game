import test from 'node:test'
import assert from 'node:assert/strict'
import { create, view, catalog } from '../../../public/js/duel-rules.js'

test('Private State Audit: No hidden information leaks across all hidden-info DuelRoom games', () => {
  // 1. Domino: no opponent hands
  const dom = create('domino')
  for (const p of [0, 1, -1]) {
    const v = view(dom, p)
    assert.equal(v.hands, undefined)
  }

  // 2. Fleet: no opponent ships
  const fl = create('fleet')
  for (const p of [0, 1, -1]) {
    const v = view(fl, p)
    assert.equal(v.fleets, undefined)
  }

  // 3. Poker: no deck, no opponent hands
  const pk = create('poker', 10, 0, 4)
  for (const p of [0, 1, 2, 3, -1]) {
    const v = view(pk, p)
    assert.equal(v.deck, undefined)
    assert.equal(v.hands, undefined)
    assert.equal(v.revealed, null)
  }

  // 4. Elementia: no deck, no opponent hands, no hadMatch
  const el = create('elementia', 10, 0, 3)
  el.pendingWild4 = { actor: 0, target: 1, hadMatch: true }
  const vEl = view(el, 1)
  assert.equal(vEl.deck, undefined)
  assert.equal(vEl.hands, undefined)
  assert.equal(vEl.pendingWild4.hadMatch, undefined)

  // 5. Bài Bịp: no opponent hands, no pile cards, no lastPlay.cards
  const bb = create('baibip', 10, 0, 3)
  bb.lastPlay = { p: 0, cards: ['A♠'], rank: 'A' }
  const vBb = view(bb, 1)
  assert.equal(vBb.hands, undefined)
  assert.equal(vBb.pile, undefined)
  assert.equal(vBb.lastPlay.cards, undefined)

  // 6. Mèo Nổ: no deck, no opponent hands, peek only for peeker
  const mn = create('meono', 10, 0, 3)
  mn.peek = { p: 0, cards: ['bomb', 'skip', 'attack'] }
  assert.equal(view(mn, 1).deck, undefined)
  assert.equal(view(mn, 1).peek, null)
  assert.deepEqual(view(mn, 0).peek, ['bomb', 'skip', 'attack'])

  // 7. Scoundrel: no undrawn deck
  const sc = create('scoundrel', 10, 0, 2)
  assert.equal(view(sc, 0).run.deck, undefined)
  assert.equal(typeof view(sc, 0).run.deckCount, 'number')

  // 8. Ma Sói: no roles, no nightActions, no wolfChat for villager, no other votes during day
  const ms = create('masoi', 10, 0, 6)
  ms.wolfChat.push({ p: ms.roles.indexOf('wolf'), text: 'secret wolf plan' })
  const vil = ms.roles.indexOf('villager')
  const vVil = view(ms, vil)
  assert.equal(vVil.roles, undefined)
  assert.equal(vVil.nightActions, undefined)
  assert.equal(vVil.wolfChat, null)
  assert.equal(vVil.seerLogs, null)

  // 9. Loạn Triều: no roles array, no deck, no opponent hands
  const lt = create('loantrieu', 10, 0, 5)
  const vLt = view(lt, 0)
  assert.equal(vLt.roles, undefined)
  assert.equal(vLt.deck, undefined)
  assert.equal(vLt.hands, undefined)

  // 10. Đảo Chính: opponent un-lost roles are 'hidden'
  const dc = create('daochinh', 10, 0, 3)
  const vDc = view(dc, 0)
  assert.equal(vDc.deck, undefined)
  assert.ok(vDc.influences[1].every(c => c.role === 'hidden'))
  assert.ok(vDc.influences[0].every(c => c.role !== 'hidden'))

  // 11. Gián Điệp: no civWord/spyWord/spies list
  const gd = create('giandiep', 10, 0, 4)
  const vGd = view(gd, 0)
  assert.equal(vGd.civWord, undefined)
  assert.equal(vGd.spyWord, undefined)
  assert.equal(vGd.spies, undefined)

  // 12. Hồ Sơ Mật: guesser cannot see key or unrevealed colors
  const hs = create('hosomat', 10, 0, 4)
  const vGuesser = view(hs, 2)
  assert.equal(vGuesser.key, undefined)
  assert.equal(vGuesser.isSpymaster, false)
  assert.ok(vGuesser.colors.every(c => c === 'hidden'))

  // 13. Họa Thánh: guesser cannot see secret word
  const ht = create('hoathanh', 10, 0, 3)
  const vHt = view(ht, 1)
  assert.notEqual(vHt.word, ht.word)
  assert.equal(view(ht, 0).word, ht.word)

  // 14. Lãnh Địa: undrawn tile deck hidden
  const ld = create('lanhdia', 10, 0, 2)
  assert.equal(view(ld, 0).deck, undefined)

  // 15. Bát Trận: future block sequence hidden
  const bt = create('battran', 10, 0, 2)
  assert.equal(view(bt, 0).seq, undefined)

  // 16. Xiangqi: internal history hidden
  const xq = create('xiangqi')
  assert.equal(view(xq, 0).history, undefined)

  // Verify all 24 catalog games render safely for spectator (p = -1) without throwing
  for (const kind of Object.keys(catalog)) {
    const g = create(kind, 10, 0, catalog[kind].min)
    assert.doesNotThrow(() => view(g, -1), `Spectator view threw for ${kind}`)
  }
})
