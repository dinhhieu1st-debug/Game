import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {create,move,view,rows} from '../../public/js/duel-rules.js'
import {DuelRoom} from '../../src/server/duels.js'

test('Caro: biên, lượt và cấm đè quân',()=>{
  const g=create('caro')
  move(g,0,{index:9})
  assert.throws(()=>move(g,0,{index:10}))
  assert.throws(()=>move(g,1,{index:9}))
  for(const index of [50,10,52,11,54,12,56,13])move(g,g.turn,{index})
  assert.equal(g.result,null)
})
test('Caro: bốn hướng thắng, đổi người khai cuộc, khóa ván',()=>{
  for(const step of [1,15,16,14]){
    const g=create('caro',15,1)
    for(let i=0;i<5;i++){
      move(g,1,{index:5+step*i})
      if(i<4)move(g,0,{index:210+i})
    }
    assert.equal(g.result.winner,1)
    assert.throws(()=>move(g,0,{index:160}))
  }
})
test('Ô ăn quan: không bốc quan, sai hàng, hướng và bảo toàn điểm',()=>{
  const g=create('quan')
  for(const index of [0,1,6,12]) assert.throws(()=>move(g,0,{index,dir:1}))
  assert.throws(()=>move(g,0,{index:8,dir:0}))
  while(!g.result&&g.steps<100){
    move(g,g.turn,{index:rows[g.turn].find(i=>g.board[i]),dir:1})
    if(!g.result)assert.equal([...g.board,...g.score].reduce((a,b)=>a+b),60)
  }
  assert(g.result)
})
test('Domino: riêng tư, hai đầu, bắt buộc đánh khi có thể',()=>{
  const g=create('domino')
  assert.equal(new Set(g.hands.flat().map(String)).size,14)
  assert.equal(view(g,0).hands,undefined)
  g.hands=[[[0,2],[1,5]],[[0,3],[6,6]]]
  assert.throws(()=>move(g,0,{index:-1}))
  move(g,0,{index:0,side:0})
  assert.throws(()=>move(g,1,{index:0,side:1}))
  move(g,1,{index:0,side:0})
  assert.deepEqual(g.line,[[3,0],[0,2]])
  move(g,0,{index:-1})
  move(g,1,{index:-1})
  assert.equal(g.result.winner,0)
  assert.deepEqual(g.score,[6,0])
})
test('Domino: hết quân, bằng điểm khi bị khóa',()=>{
  const g=create('domino')
  g.hands=[[[1,2]],[[1,3]]]
  move(g,0,{index:0,side:1})
  assert.equal(g.result.winner,0)
  const tie=create('domino')
  tie.line=[[6,6]]
  tie.hands=[[[0,4]],[[1,3]]]
  move(tie,0,{index:-1})
  move(tie,1,{index:-1})
  assert.equal(tie.result.winner,null)
})
test('Hết giờ kết thúc ván và đưa vào hàng ghi kết quả',async()=>{
  const s={g:create('caro'),deadline:Date.now()-1,rev:4}
  const storage={get:async()=>s,transaction:async fn=>fn({put:async()=>{},setAlarm:async()=>{}})}
  const room=new DuelRoom({storage,getWebSockets:()=>[]},{})
  await room.alarm()
  assert.equal(s.g.result.winner,1)
  assert(s.pending&&s.forfeit)
})
test('Migration lặp lại, ghi thưởng đúng một lần và giới hạn theo cặp',()=>{
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync('database/schema.sql','utf8'))
  db.exec(readFileSync('database/migrations/0012_duels.sql','utf8'))
  db.exec("INSERT INTO users(username,password_hash) VALUES('a','x'),('b','y')")
  const save=db.prepare("INSERT INTO duel_results VALUES(?,1,2,'caro','win',1,?,?) ON CONFLICT DO NOTHING")
  save.run('one',100,1)
  save.run('one',100,1)
  save.run('two',101,1)
  save.run('three',90000000,0)
  assert.equal(db.prepare('SELECT coins FROM users WHERE id=1').get().coins,1005)
  assert.equal(db.prepare('SELECT games_played FROM player_profiles WHERE user_id=1').get().games_played,3)
  assert.equal(db.prepare('SELECT count(*) AS n FROM duel_rewards').get().n,1)
  db.close()
})
test('Bắn Tàu: xếp sai, giữ bí mật, cấm bắn lặp, kết thúc',async()=>{
  const {deploy}=await import('../../public/js/duel-rules.js')
  const g=create('fleet')
  const layout=[[0,1,2,3],[8,9,10],[16,17,18],[24,25]]
  assert.throws(()=>deploy(g,0,[...layout.slice(0,3),[0,1]]))
  assert.throws(()=>deploy(g,0,[...layout.slice(0,3),[31,32]]))
  deploy(g,0,layout)
  assert.throws(()=>move(g,0,{index:3}))
  deploy(g,1,layout)
  assert.equal(view(g,0).fleets,undefined)
  assert.equal(view(g,1).fleets,undefined)
  for(const [j,index] of layout.flat().entries()){
    move(g,0,{index})
    if(g.result)break
    move(g,1,{index:j+40})
    assert.throws(()=>move(g,0,{index}))
  }
  assert.equal(g.result.winner,0)
  assert(view(g,0).intel.every(x=>x==='sunk'))
  assert.deepEqual(g.score,[12,0])
})
