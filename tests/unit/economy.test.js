import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

test('Economy: Duel rewards idempotency, pair limit, daily cap (5/day), and ineligible forfeit = 0', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('database/schema.sql', 'utf8'))
  db.exec(readFileSync('database/migrations/0012_duels.sql', 'utf8'))
  for (let i = 1; i <= 7; i++) {
    db.prepare('INSERT INTO users(username,password_hash,coins) VALUES(?,?,1000)').run('u' + i, 'hash')
  }
  const insert = db.prepare("INSERT INTO duel_results(match_id,user_id,opponent,game,outcome,points,ended,eligible) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(match_id,user_id) DO NOTHING")
  const now = 1_700_000_000_000

  // 1. Duplicate match_id must NOT double-pay
  insert.run('m1', 1, 2, 'caro', 'win', 1, now, 1)
  insert.run('m1', 1, 2, 'caro', 'win', 1, now, 1)
  assert.equal(db.prepare('SELECT coins FROM users WHERE id=1').get().coins, 1005)

  // 2. Same opponent within 24h must NOT pay again
  insert.run('m2', 1, 2, 'caro', 'win', 1, now + 1000, 1)
  assert.equal(db.prepare('SELECT coins FROM users WHERE id=1').get().coins, 1005)

  // 3. Ineligible (forfeit/short match) must NOT pay
  insert.run('m3', 1, 3, 'caro', 'win', 1, now + 2000, 0)
  assert.equal(db.prepare('SELECT coins FROM users WHERE id=1').get().coins, 1005)

  // 4. Daily cap: max 5 rewards in 24h across distinct opponents
  insert.run('m4', 1, 3, 'caro', 'win', 1, now + 3000, 1) // #2 -> 1010
  insert.run('m5', 1, 4, 'caro', 'win', 1, now + 4000, 1) // #3 -> 1015
  insert.run('m6', 1, 5, 'caro', 'win', 1, now + 5000, 1) // #4 -> 1020
  insert.run('m7', 1, 6, 'caro', 'win', 1, now + 6000, 1) // #5 -> 1025
  insert.run('m8', 1, 7, 'caro', 'win', 1, now + 7000, 1) // #6 -> capped at 1025!
  assert.equal(db.prepare('SELECT coins FROM users WHERE id=1').get().coins, 1025)
  assert.equal(db.prepare('SELECT COUNT(*) AS c FROM duel_rewards WHERE user_id=1').get().c, 5)
  db.close()
})
