import {randomFleet,shipCells,lengths} from './duel-rules.js'
let draft
function element(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function sea(parent,title,cell){
  const section=element(parent,'section','')
  element(section,'b',title)
  const grid=element(section,'div','','sea')
  for(let i=0;i<64;i++){
    const {text,cls,click}=cell(i)
    const node=element(grid,click?'button':'span',text,cls)
    node.setAttribute('aria-label','ABCDEFGH'[Math.floor(i/8)]+(i%8+1)+' '+cls)
    if(click)node.onclick=click
  }
}
export function fleetBoard(stage,s,act){
  const {g,seat:p}=s
  const ready=g.placed[p]
  const off=!!g.result||g.turn!==p
  if(!draft||draft.match!==s.match)draft={match:s.match,ships:g.ships,selected:0,vertical:false}
  const own=()=>sea(stage,'Vịnh của bạn',i=>{
    const ship=g.ships.flat().includes(i), shot=g.shots[1-p].includes(i)
    return {text:shot?(ship?'×':'·'):'',cls:shot&&ship?'hit':ship?'ship':''}
  })
  if(g.deploy&&!g.result){
    if(ready){
      element(stage,'p','Đã chốt đội hình. Đang chờ đối thủ.')
      return own()
    }
    function render(){
      stage.replaceChildren()
      const picks=element(stage,'div','','duel-actions')
      const action=(label,run,cls='')=>{
        element(picks,'button',label,cls).onclick=run
      }
      lengths.forEach((n,i)=>action('Tàu '+(i+1)+' · '+n,()=>{
        draft.selected=i
        render()
      },i===draft.selected?'primary':''))
      action(draft.vertical?'Dọc ↕':'Ngang ↔',()=>{draft.vertical=!draft.vertical;render()})
      action('Ngẫu nhiên',()=>{draft.ships=randomFleet();render()})
      const hint=element(stage,'small','Chọn tàu và hướng, rồi chạm ô đầu tàu.')
      sea(stage,'Xếp đội hình',i=>{
        const k=draft.ships.findIndex(t=>t.includes(i))
        return {text:k<0?'':String(k+1),cls:k<0?'':k===draft.selected?'aim':'ship',click:()=>{
          try{
            const cells=shipCells(i,draft.vertical,lengths[draft.selected])
            if(cells.some(x=>draft.ships.some((t,j)=>j!==draft.selected&&t.includes(x))))throw Error('Có tàu chồng lên nhau')
            draft.ships[draft.selected]=cells
            render()
          }catch(e){hint.textContent=e.message}
        }}
      })
      element(stage,'button','Chốt đội hình','primary').onclick=()=>act('deploy',{ships:draft.ships})
    }
    return render()
  }
  draft=null
  const hint=element(stage,'small','× Trúng · ◆ Chìm · • Trượt')
  let chosen
  sea(stage,'Vùng biển đối thủ',i=>{
    const mark=g.intel[g.shots[p].indexOf(i)]
    return {text:({miss:'•',hit:'×',sunk:'◆'})[mark]||'',cls:mark||'',click:off||mark?null:()=>{
      stage.querySelector('.aim')?.classList.remove('aim')
      stage.querySelector('.sea').children[i].classList.add('aim')
      chosen=i
      fire.disabled=false
      hint.textContent='Mục tiêu '+'ABCDEFGH'[Math.floor(i/8)]+(i%8+1)
    }}
  })
  const fire=element(stage,'button','Khai hỏa','primary')
  fire.disabled=true
  fire.hidden=off
  fire.onclick=()=>act('move',{index:chosen})
  own()
}
