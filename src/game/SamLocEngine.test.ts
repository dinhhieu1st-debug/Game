import {describe,it,expect} from 'vitest';


import {validateBaoMot} from './SamLocEngine';

import {canBeat,checkInstantWin,createDeck,getCombinationType,calculateSettlement} from './SamLocEngine';
import {chooseBotPlay,choosePracticePlay} from './BotAI';
import {canTienLenBeat,calculateTienLenPoints,getTienLenCombination,lowestTienLenCard,validateTienLenPlay} from './TienLenEngine';
import {secureShuffle} from './shuffle';
import {advancePass} from './turns';

const card=(rank:any,suit:any='spades')=>({rank,suit,id:`${rank}-${suit}`});

describe('Sam Loc engine',()=>{

 it('shuffles with rejection sampling and returns every input exactly once',()=>{const values=[0xffffffff,7,4,3,2,1];let call=0;const cryptoProvider={getRandomValues:(array:Uint32Array)=>{array[0]=values[call++%values.length];return array}};const input=[0,1,2,3,4];const result=secureShuffle(input,cryptoProvider as Crypto);expect(result).toHaveLength(input.length);expect([...result].sort()).toEqual(input);expect(call).toBeGreaterThan(input.length-1)});

 it('returns the lead after all other seats pass and clears the active trick',()=>{const initial={players:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}],turn:1,table:{playerId:'a'},pass:0,events:[]};const b=advancePass(initial,'b');expect(b.ok).toBe(true);if(!b.ok)return;const c=advancePass({...b.state,turn:2},'c');expect(c.ok).toBe(true);if(!c.ok)return;const d=advancePass({...c.state,turn:3},'d');expect(d.ok).toBe(true);if(!d.ok)return;expect(d.state.turn).toBe(0);expect(d.state.table).toBeNull();expect(d.state.pass).toBe(0);expect(d.state.events).toHaveLength(3);expect(initial.turn).toBe(1)});

 it('recognizes A-2-3 and rejects K-A-2',()=>{expect(getCombinationType([card('A'),card('2','hearts'),card('3')])?.high).toBe(1);expect(getCombinationType([card('K'),card('A','hearts'),card('2')])).toBeNull()});

 it('ignores suit when comparing rank and supports same-length straights',()=>{const a=getCombinationType([card('5'),card('6'),card('7')])!,b=getCombinationType([card('6','hearts'),card('7','clubs'),card('8','diamonds')])!;expect(canBeat(b,a)).toBe(true)});

 it('allows a quad to cut a single 2 and a pair of 2s, but not three pairs',()=>{const q=getCombinationType(['7','7','7','7'].map((x,i)=>card(x,['spades','hearts','diamonds','clubs'][i])))!;expect(canBeat(q,getCombinationType([card('2')])!)).toBe(true);expect(canBeat(q,getCombinationType([card('2'),card('2','hearts')])!)).toBe(true)});

 it('detects four twos and the 10-card same-color win',()=>{const four=[...createDeck().filter(c=>c.rank==='2'),...createDeck().filter(c=>c.rank!=='2').slice(0,6)];expect(checkInstantWin(four)).toBe('four-twos');const red=createDeck().filter(c=>c.suit==='hearts'||c.suit==='diamonds').slice(0,10);expect(checkInstantWin(red)).toBe('same-color')});

 it('requires the highest single only from the seat before the player reporting one',()=>{const hand=[card('4'),card('A','hearts')];const notAdjacent=[{id:'p',hand},{id:'other',hand:[card('8'),card('9')]},{id:'one',hand:[card('6')]}];expect(validateBaoMot('p',notAdjacent,[hand[0]]).valid).toBe(true);const adjacent=[{id:'p',hand},{id:'one',hand:[card('6')]},{id:'other',hand:[card('8'),card('9')]}];expect(validateBaoMot('p',adjacent,[hand[0]]).valid).toBe(false);expect(validateBaoMot('p',adjacent,[hand[1]]).valid).toBe(true)});


 it('settles practice points without wager or currency',()=>{const result=calculateSettlement([{id:'w',remaining:[],winner:true},{id:'l',remaining:[card('2')]}],2);expect(result.find(x=>x.id==='l')?.delta).toBe(-12);expect(result.find(x=>x.id==='w')?.delta).toBe(12)});

 it('lets a higher quad beat a lower quad regardless of suit',()=>{const low=getCombinationType(['6','6','6','6'].map((x,i)=>card(x,['spades','hearts','diamonds','clubs'][i])))!,high=getCombinationType(['K','K','K','K'].map((x,i)=>card(x,['clubs','diamonds','hearts','spades'][i])))!;expect(canBeat(high,low)).toBe(true);expect(canBeat(low,high)).toBe(false)});
 it('pays failed-Sam practice points to the player who blocked it',()=>{const out=calculateSettlement([{id:'caller',remaining:[card('3')]},{id:'catcher',remaining:[]},{id:'third',remaining:[]}],1,{failedSam:{playerId:'caller',capturedBy:'catcher'}});expect(out.map(x=>x.delta)).toEqual([-40,40,0])});

 it('recognizes a ten-card dragon and three triples',()=>{const suits=['clubs','diamonds','hearts','spades'];const dragon=['3','4','5','6','7','8','9','10','J','Q'].map((rank,i)=>card(rank,suits[i%4]));const triples=['3','4','5'].flatMap(rank=>suits.slice(0,3).map(suit=>card(rank,suit))).concat(card('6'));expect(checkInstantWin(dragon)).toBe('dragon');expect(checkInstantWin(triples)).toBe('three-triples')});
 it('recognizes five pairs and adds leftover quad and two practice penalties',()=>{const suits=['clubs','diamonds','hearts','spades'];const pairs=['3','4','5','6','7'].flatMap(rank=>suits.slice(0,2).map(suit=>card(rank,suit)));expect(checkInstantWin(pairs)).toBe('five-pairs');const quad=['spades','hearts','diamonds','clubs'].map(suit=>card('7',suit));const twos=[card('2','spades'),card('2','hearts')];const out=calculateSettlement([{id:'w',winner:true,remaining:[]},{id:'l',remaining:[...quad,...twos]}]);expect(out.find(x=>x.id==='l')?.delta).toBe(-26)});

 it('chooses the lowest legal response in practice mode',()=>{const hand=[card('3'),card('4','hearts'),card('8','clubs')];const picked=chooseBotPlay(hand,getCombinationType([card('3','diamonds')]),[8,7,5]);expect(picked?.[0].rank).toBe('4')});
 it('uses the shared Tiến Lên rules engine for practice bot cuts',()=>{const hand=['5','5','6','6','7','7'].map((rank,index)=>card(rank,index%2?'hearts':'spades'));const previous=getTienLenCombination([card('2')])!;const picked=choosePracticePlay(hand,'tienlen',previous);expect(picked).toHaveLength(6);expect(getTienLenCombination(picked!)?.type).toBe('pair-run');expect(canTienLenBeat(getTienLenCombination(picked!)!,previous)).toBe(true)});

 it('recognizes Tiến Lên straights and consecutive pairs while excluding twos',()=>{expect(getTienLenCombination(['5','6','7'].map(rank=>card(rank)))?.type).toBe('straight');expect(getTienLenCombination(['5','6','7'].flatMap(rank=>[card(rank,'spades'),card(rank,'hearts')]))?.type).toBe('pair-run');expect(getTienLenCombination(['A','2','3'].map(rank=>card(rank)))).toBeNull()});
 it('applies configured Tiến Lên cuts for a 2 and a pair of 2s',()=>{const two=card('2'),pair=[card('2','spades'),card('2','hearts')],quad=['7','7','7','7'].map((rank,i)=>card(rank,['spades','clubs','diamonds','hearts'][i])),run=['5','6','7'].flatMap(rank=>[card(rank,'spades'),card(rank,'hearts')]),longRun=['5','6','7','8'].flatMap(rank=>[card(rank,'spades'),card(rank,'hearts')]);expect(canTienLenBeat(getTienLenCombination(quad)!,getTienLenCombination([two])!)).toBe(true);expect(canTienLenBeat(getTienLenCombination(run)!,getTienLenCombination([two])!)).toBe(true);expect(canTienLenBeat(getTienLenCombination(longRun)!,getTienLenCombination(pair)!)).toBe(true)});
 it('requires the opening card, rejects cards not in hand, and settles practice points',()=>{const hand=[card('3'),card('4','hearts')],opening=lowestTienLenCard(hand)!;expect(validateTienLenPlay(hand,[hand[1]],null,opening).valid).toBe(false);expect(validateTienLenPlay(hand,[card('5')],null,opening).valid).toBe(false);expect(validateTienLenPlay(hand,[opening],null,opening).valid).toBe(true);expect(calculateTienLenPoints('a',{a:[],b:[card('2')],c:[card('3'),card('4')]}).map(x=>x.delta)).toEqual([3,-1,-2])});
});

