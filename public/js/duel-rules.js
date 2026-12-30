import {createXiangqi,applyXiangqiMove} from './xiangqi-rules.js'
import {registry,catalog,check,randInt,shuffleArr} from './game-registry.js'
import './games/register-all.js'
export {catalog,check,randInt,shuffleArr}
function random(n) { return randInt(n) }
export function create(kind,size=10,first=0,playerCount=2){
  check(Object.hasOwn(catalog,kind) && [10,12,15].includes(size))
  if(registry[kind]){
    const meta=catalog[kind]
    check(playerCount>=meta.min && playerCount<=meta.max,'Số người chơi không hợp lệ')
    const base={kind,turn:first%playerCount,steps:0,score:Array(playerCount).fill(0),result:null,n:playerCount}
    return {...base,...registry[kind].create(first%playerCount,playerCount,size)}
  }
  const g={kind,turn:first,steps:0,score:[0,0],result:null}
  if(kind==='xiangqi') return {...g,...createXiangqi(first)}
  if(kind==='fleet') return {...g,deploy:true,fleets:[randomFleet(),randomFleet()],shots:[[],[]],placed:[false,false]}
  if(kind==='caro') return {...g,size,first,board:Array(size*size).fill(null)}
  if(kind==='quan') return {...g,board:Array(12).fill(5),stars:[0,6]}
  const deck=[]
  for(let a=0;a<=6;a++) for(let b=a;b<=6;b++) deck.push([a,b])
  for(let i=27;i>0;i--){
    const j=random(i+1)
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return {...g,hands:[deck.slice(0,7),deck.slice(7,14)],line:[],pass:false}
}
export function view(g,p){
  if(registry[g.kind]?.view) return registry[g.kind].view(g,p)
  if(g.kind==='xiangqi'){
    const {history,...state}=g
    return state
  }
  if(g.kind==='fleet'){
    const {fleets,...state}=g
    const myShots=g.shots[p]||[]
    const oppFleet=fleets[1-p]||[]
    return {...state,ships:fleets[p]||[],intel:myShots.map(i=>{
      const ship=oppFleet.find(t=>t.includes(i))
      return !ship?'miss':ship.every(k=>myShots.includes(k))?'sunk':'hit'
    })}
  }
  const {hands,...rest}=g
  return hands ? {...rest,hand:hands[p],counts:hands.map(h=>h.length)} : rest
}
export function finish(g,winner,reason){
  g.result={winner,reason}
}
function caro(g,{index},p){
  const {size:n,board:b}=g
  check(Number.isInteger(index)&&index>=0&&index<n*n&&b[index]===null)
  b[index]=p
  g.last=index
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const line=[index]
    for(const sign of [1,-1]){
      let x=index%n,y=Math.floor(index/n)
      while(true){
        x+=sign*dx; y+=sign*dy
        if(x<0||x>=n||y<0||y>=n||b[y*n+x]!==p) break
        line.push(y*n+x)
      }
    }
    if(line.length>=5){
      g.line=line
      g.score[p]=1
      return finish(g,p,'Nối đủ năm quân')
    }
  }
  if(!b.includes(null)) finish(g,null,'Kín bàn')
}
export const rows=[[11,10,9,8,7],[1,2,3,4,5]]
function quan(g,{index,dir},p){
  const b=g.board
  check(rows[p].includes(index)&&b[index]&&[1,-1].includes(dir))
  let i=index
  const next=()=> (i+dir+12)%12
  while(i%6 && b[i]){
    let n=b[i]
    b[i]=0
    while(n--){i=next();b[i]++}
    i=next()
  }
  while(!b[i] && b[next()]){
    i=next()
    g.score[p]+=b[i]
    g.stars=g.stars.filter(k=>k!==i)
    b[i]=0
    i=next()
  }
  if(!g.stars.length){
    rows.forEach((row,q)=>row.forEach(k=>{g.score[q]+=b[k];b[k]=0}))
    b[0]=b[6]=0
    finish(g,g.score[0]===g.score[1]?null:Number(g.score[1]>g.score[0]),'Hết hai quan')
  } else if(rows[1-p].every(k=>!b[k])){
    g.score[1-p]-=5
    rows[1-p].forEach(k=>b[k]=1)
  }
}
export function fits(line,tile,side){
  return !line.length || tile.includes(side===0?line[0][0]:line.at(-1)[1])
}
function domino(g,{index,side},p){
  const hand=g.hands[p],line=g.line
  if(index===-1){
    check(!hand.some(t=>fits(line,t,0)||fits(line,t,1)),'Bạn vẫn còn quân ghép được')
    if(!g.pass){g.pass=true;return}
  } else {
    check(Number.isInteger(index)&&hand[index]&&[0,1].includes(side)&&fits(line,hand[index],side))
    const [tile]=hand.splice(index,1)
    if(line.length&&tile[1-side]!== (side?line.at(-1)[1]:line[0][0])) tile.reverse()
    if(side) line.push(tile)
    else line.unshift(tile)
    g.pass=false
    if(hand.length) return
  }
  const [a,b]=g.hands.map(h=>h.flat().reduce((sum,x)=>sum+x,0))
  g.score=[Math.max(0,b-a),Math.max(0,a-b)]
  finish(g,a===b?null:Number(a>b), 'Chấm còn lại '+a+' – '+b)
}
export const lengths=[4,3,3,2]
export function shipCells(start,vertical,n){
  check(Number.isInteger(start)&&start>=0&&start<64)
  check(vertical?Math.floor(start/8)+n<=8:start%8+n<=8,'Tàu vượt mép biển')
  return Array.from({length:n},(_,i)=>start+i*(vertical?8:1))
}
export function randomFleet(){
  const ships=[]
  for(const n of lengths){
    const choices=[]
    for(let start=0;start<64;start++) for(const vertical of [true,false]){
      if((vertical?Math.floor(start/8):start%8)+n>8) continue
      const cells=shipCells(start,vertical,n)
      if(!cells.some(i=>ships.flat().includes(i))) choices.push(cells)
    }
    ships.push(choices[random(choices.length)])
  }
  return ships
}
export function deploy(g,p,ships){
  check(g.deploy&&!g.result&&!g.placed[p]&&Array.isArray(ships)&&ships.length===4)
  const layout=lengths.map((n,i)=>{
    const t=ships[i]
    check(Array.isArray(t)&&t.length===n)
    const cells=shipCells(t[0],t[1]-t[0]===8,n)
    check(cells.every((k,j)=>t[j]===k))
    return cells
  })
  check(new Set(layout.flat()).size===12,'Có tàu chồng lên nhau')
  g.fleets[p]=layout
  g.placed[p]=true
  if(g.placed.every(Boolean)) g.deploy=false
}
function fleet(g,{index},p){
  check(!g.deploy&&Number.isInteger(index)&&index>=0&&index<64&&!g.shots[p].includes(index))
  g.shots[p].push(index)
  if(g.fleets[1-p].flat().includes(index)) g.score[p]++
  if(g.score[p]===12) finish(g,p,'Đánh chìm cả hạm đội')
}
function xiangqi(g,action,p){
  applyXiangqiMove(g,action,p,check,finish)
}
export function onTimeout(g){
  return registry[g.kind]?.onTimeout ? !!registry[g.kind].onTimeout(g,finish) : false
}
export function onResign(g,p){
  return registry[g.kind]?.onResign ? !!registry[g.kind].onResign(g,p,finish) : false
}
export function move(g,p,action){
  if(registry[g.kind]){
    check(!g.result,'Ván đã kết thúc')
    if(!catalog[g.kind].anyTurn) check(g.turn===p,'Chưa đến lượt bạn')
    const res=registry[g.kind].move(g,p,action,check,finish)
    g.steps++
    if(res!=='keepTurn' && !catalog[g.kind].anyTurn && !g.result) g.turn=(g.turn+1)%g.n
    return
  }
  check(!g.result&&g.turn===p,'Chưa đến lượt bạn')
  ;({caro,quan,domino,fleet,xiangqi})[g.kind](g,action,p)
  g.steps++
  g.turn=1-p
}
