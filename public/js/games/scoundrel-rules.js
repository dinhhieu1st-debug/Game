import { registerGame, shuffleArr } from '../game-registry.js'

function buildDungeon() {
  const deck = []
  for (const s of ['♠', '♣']) {
    for (let v = 2; v <= 14; v++) deck.push({ s, v, t: 'monster' })
  }
  for (let v = 2; v <= 10; v++) {
    deck.push({ s: '♦', v, t: 'weapon' })
    deck.push({ s: '♥', v, t: 'potion' })
  }
  return shuffleArr(deck)
}

function makeRun(templateDeck) {
  const deck = templateDeck.map(c => ({ ...c }))
  const room = deck.splice(0, 4)
  return {
    deck,
    room,
    hp: 20,
    weapon: null,
    lastSlain: null,
    healedThisRoom: false,
    fledLast: false,
    done: false,
    score: 0,
    log: 'Bước vào hầm ngục (20 HP).'
  }
}

function computeEndScore(run) {
  if (run.hp > 0) return run.hp
  const rem = [...run.deck, ...run.room].filter(c => c.t === 'monster').reduce((s, c) => s + c.v, 0)
  return run.hp - rem
}

registerGame('scoundrel', {
  name: 'Scoundrel',
  min: 1,
  max: 4,
  category: 'card',
  anyTurn: true,
  help: 'Hầm ngục 44 lá bài (1–4 người thi đấu cùng bộ bài seed). Mỗi phòng mở 4 lá: giải quyết 3 lá (Bích/Chuồn: Quái vật, Rô: Vũ khí, Cơ: Hồi máu tối đa 1 lần/phòng) hoặc Bỏ chạy (không chạy 2 phòng liên tiếp). Vũ khí chỉ chém được quái có giá trị ≤ quái vừa chém.',
  create(first, n) {
    const template = buildDungeon()
    const runs = Array.from({ length: n }, () => makeRun(template))
    return { runs }
  },
  view(g, p) {
    const myRun = g.runs[p]
    const safeRun = myRun ? (() => {
      const { deck, ...rest } = myRun
      return { ...rest, deckCount: deck.length }
    })() : null
    return {
      run: safeRun,
      summary: g.runs.map(r => ({ hp: r.hp, left: r.deck.length + r.room.length, done: r.done, score: r.score })),
      score: g.score,
      result: g.result,
      kind: g.kind,
      turn: g.turn,
      n: g.n
    }
  },
  move(g, p, action, check, finish) {
    const run = g.runs[p]
    check(!run.done, 'Bạn đã hoàn thành hầm ngục')

    if (action.op === 'flee') {
      check(!run.fledLast && run.room.length === 4, 'Không thể bỏ chạy lúc này')
      run.deck.push(...run.room)
      run.room = run.deck.splice(0, Math.min(4, run.deck.length))
      run.fledLast = true
      run.healedThisRoom = false
      run.log = 'Đã bỏ chạy sang phòng mới.'
      return 'keepTurn'
    }

    check(action.op === 'pick', 'Hành động không hợp lệ')
    const idx = action.index
    check(Number.isInteger(idx) && idx >= 0 && idx < run.room.length, 'Lá bài không hợp lệ')
    const [card] = run.room.splice(idx, 1)

    if (card.t === 'weapon') {
      run.weapon = card.v
      run.lastSlain = null
      run.log = `Trang bị vũ khí ♦${card.v}.`
    } else if (card.t === 'potion') {
      if (!run.healedThisRoom) {
        run.hp = Math.min(20, run.hp + card.v)
        run.healedThisRoom = true
        run.log = `Uống bình hồi máu ♥${card.v} → ${run.hp} HP.`
      } else {
        run.log = `Bỏ qua ♥${card.v} (đã hồi máu phòng này).`
      }
    } else {
      const canUseWeapon = run.weapon !== null && (run.lastSlain === null || card.v <= run.lastSlain)
      const useWeapon = action.barehand ? false : canUseWeapon
      if (useWeapon) {
        const dmg = Math.max(0, card.v - run.weapon)
        run.hp -= dmg
        run.lastSlain = card.v
        run.log = `Chém quái ${card.s}${card.v} bằng vũ khí ${run.weapon} (-${dmg} HP).`
      } else {
        run.hp -= card.v
        run.log = `Đánh tay không quái ${card.s}${card.v} (-${card.v} HP).`
      }
    }

    if (run.hp <= 0) {
      run.done = true
      run.score = computeEndScore(run)
      g.score[p] = run.score
      run.log = `Gục ngã trong hầm ngục! Điểm: ${run.score}.`
    } else if (run.room.length <= 1 && run.deck.length > 0) {
      while (run.room.length < 4 && run.deck.length > 0) run.room.push(run.deck.shift())
      run.fledLast = false
      run.healedThisRoom = false
    } else if (run.room.length === 0 && run.deck.length === 0) {
      run.done = true
      run.score = computeEndScore(run)
      g.score[p] = run.score
      run.log = `Vượt qua hầm ngục! Điểm: ${run.score}.`
    }

    if (g.runs.every(r => r.done)) {
      const best = Math.max(...g.runs.map(r => r.score))
      const winners = g.runs.map((r, i) => [r.score, i]).filter(([sc]) => sc === best).map(([, i]) => i)
      if (g.n === 1) return finish(g, run.hp > 0 ? 0 : null, run.hp > 0 ? 'Vượt qua hầm ngục' : 'Thất bại trong hầm ngục')
      return finish(g, winners.length === 1 ? winners[0] : winners, 'Hoàn thành hầm ngục · điểm cao nhất ' + best)
    }
    return 'keepTurn'
  }
})
