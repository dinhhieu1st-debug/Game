import { calculateSettlement, canBeat, getCombinationType, type Card, type Suit } from './SamLocEngine';
import { choosePracticePlay } from './BotAI';
import { calculateTienLenPoints, canTienLenBeat, getTienLenCombination } from './TienLenEngine';

const suitMap:Record<string,Suit>={'♣':'clubs','♦':'diamonds','♥':'hearts','♠':'spades'};
const toEngine=(cards:{value:string;suit:string}[]):Card[]=>cards.map(card=>({rank:card.value as Card['rank'],suit:suitMap[card.suit],id:`${card.value}-${card.suit}`}));
const fromEngine=(cards:Card[])=>cards.map(card=>({value:card.rank,suit:Object.keys(suitMap).find(key=>suitMap[key]===card.suit)!}));

function classify(cards:{value:string;suit:string}[], gameType:'sam'|'tienlen') {
  const combo=gameType==='tienlen'?getTienLenCombination(toEngine(cards)):getCombinationType(toEngine(cards));
  if(!combo)return null;
  const labels:Record<string,string>={single:'bài lẻ',pair:'đôi',triple:'sám',quad:'tứ quý',straight:'sảnh','pair-run':'đôi thông'};
  return {type:combo.type,n:combo.high,high:combo.high,len:combo.length,length:combo.length,highSuit:'highSuit' in combo?combo.highSuit:0,label:labels[combo.type],cards};
}
function beats(next:any, previous:any, gameType:'sam'|'tienlen') {
  const toCombo=(value:any,cards:{value:string;suit:string}[])=>classify(cards,gameType);
  const nextCombo=toCombo(next,next.cards), previousCombo=toCombo(previous,previous.cards);
  if(!nextCombo||!previousCombo)return false;
  const n=toEngine(next.cards),p=toEngine(previous.cards);
  return gameType==='tienlen'?canTienLenBeat(getTienLenCombination(n)!,getTienLenCombination(p)!):canBeat(getCombinationType(n)!,getCombinationType(p)!);
}
function chooseBot(hand:{value:string;suit:string}[], gameType:'sam'|'tienlen', table:any) {
  const previous=table?.cards?(gameType==='tienlen'?getTienLenCombination(toEngine(table.cards)):getCombinationType(toEngine(table.cards))):null;
  const picked=choosePracticePlay(toEngine(hand),gameType,previous);
  return picked?fromEngine(picked):null;
}
function settle(gameType:'sam'|'tienlen', players:{id:string;hand:{value:string;suit:string}[]}[], winnerIndex:number) {
  if(gameType==='tienlen')return calculateTienLenPoints(players[winnerIndex].id,Object.fromEntries(players.map(player=>[player.id,toEngine(player.hand)]))).map(result=>({...result,reasons:[result.id===players[winnerIndex].id?'Về nhất':`Còn ${result.cardsLeft} lá`]}));
  return calculateSettlement(players.map((player,index)=>({id:player.id,remaining:toEngine(player.hand),winner:index===winnerIndex}))).map(result=>({...result,reasons:result.reasons.map(reason=>reason==='Cong'?'Có 10 lá':reason==='Thang trang'?'Thắng trắng':reason==='Van chua co nguoi thang'?'Ván chưa có người thắng':reason)}));
}

(globalThis as any).HoiQuanGameEngine={classify,beats,chooseBot,settle};
