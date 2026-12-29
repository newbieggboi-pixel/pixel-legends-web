import {game,act,bot} from './engine.js'
import {valid,preset,count,leaders} from './public/game.js'
import assert from 'node:assert/strict'
let make=l=>({l,d:preset(l),name:'test'})
assert(!valid(1,Array(20).fill(0)))
for(let i=0;i<20;i++){
assert(valid(i,preset(i)))
for(let j=0;j<20;j++){
let g=game(make(i),make(j))
assert(!act(g,1-g.a,{op:'end'}))
while(g.win===null&&g.v<500){
assert(act(g,g.a,bot(g)))
for(let p of g.p){
assert(count(p)<=3)
assert.equal(p.b.filter(Boolean).length+p.h.length+p.d.length+p.y.length+Number(p.trap!=null),20)
}}
assert.notEqual(g.win,null)
}}
console.log('400 matchups passed')
import {cards,stats,targets,cost} from './public/game.js'
assert.equal(cards.length,490)
assert.equal(cards.filter(c=>c.s).length,420)
assert.equal(new Set(cards.map(c=>c.sheet+'-'+c.cell)).size,490)
for(let f=0;f<20;f++)assert.equal(cards.filter(c=>c.s&&c.f===f).length,21)
for(let c of cards){
 let g=game(make(0),make(1)),w=g.a,p=g.p[w],q=g.p[1-w]
 p.h=[c.i];p.g=10;p.b=[null,null,null];p.y=[0,1,7];q.b=[{i:0},{i:3},null]
 assert(act(g,w,{op:'play',h:0,j:1}))
 assert(!act(g,1-w,{op:'hit',j:1,k:1}))
 if(c.s){
 assert.equal(p.b[1].i,c.i)
 assert(stats(p,1).every(Number.isFinite))
 assert(act(g,w,{op:'hit',j:1,k:1}))
 }
 assert(Number.isFinite(p.g+q.g+p.hp+q.hp))
}
console.log('490 card executions passed')
assert.equal(new Set(cards.map(c=>c.n)).size,490)
assert(cards.every(c=>c.n&&c.t&&c.cell>=0&&c.cell<20))
for (let i=0;i<20;i++){
 const deck=preset(i)
 assert(deck.filter(x=>x>=40&&x<440).every(x=>cards[x].f===i))
}
import {skills,options,rules} from './public/tactics.js'
let covered=new Set()
for(let i of cards.filter(x=>x.s).map(x=>x.i)){
for(let id of skills(i)){
let g=game({l:0,d:preset(0)},{l:1,d:preset(1)}),w=g.a,[p,q]=[g.p[w],g.p[1-w]]
let j=1
p.g=8;p.h=[0,40,20];p.y=[40,60,1,20,22];p.hp=6;p.cast=true;p.b=[null,{i,sh:true,done:[3,5,18].includes(id)},null]
if([2,7,8,28,36].includes(id))p.b[0]={i:0}
q.b=[{i:1},{i:0},{i:10}]
if(id===8)q.b[0]={i:15}
let k=options(p,q,j,id)[0]
if(k===undefined)continue
assert(!act(g,1-w,{op:'skill',h:id,j,k}))
assert(!act(g,w,{op:'skill',h:id,j,k:-1}))
assert(act(g,w,{op:'skill',h:id,j,k}))
assert(!act(g,w,{op:'skill',h:id,j,k}))
covered.add(id)
}}
console.log('tested',covered.size,'missing',rules.filter((r,id)=>!covered.has(id)))
assert.equal(covered.size,40)
import {ward} from './public/counter.js'
for(let t=0;t<5;t++){
 let i=cards.find(c=>!c.s&&ward(c.i)===t).i
 for(let fire of [false,true]){
  let g=game(make(3),make(3)),w=g.a,p=g.p[w],q=g.p[1-w]
  p.h=[0,i,i];p.g=2
  assert(!act(g,w,{op:'set',h:0}))
  assert(act(g,w,{op:'set',h:1}))
  assert.equal(p.g,1)
  assert(!act(g,w,{op:'set',h:1}))
  assert(act(g,w,{op:'end'}))
  if(fire){
   q.b[0]={i:16}
   if(t===1)p.b[1]={i:0}
   let hp=p.hp,attacker=q.hp
   assert(act(g,1-w,{op:'hit',j:0,k:t===1?1:3}))
   assert.equal(p.y.at(-1),i)
   assert.equal(g.events.at(-1).counter,i)
   if(t===0)assert.equal(p.hp,hp-1)
   if(t===1)assert.equal(p.b[1].i,0)
   if(t===2)assert.equal(q.hp,attacker-2)
   if(t===3)assert(q.b[0].nextIce)
   if(t===4)assert.equal(p.h.length,3)
  }
  assert(act(g,1-w,{op:'end'}))
  assert(p.trap==null)
  if(!fire)assert.equal(p.h[2],i)
 }
}
console.log('5 counter types and unused card return passed')
for(let {i} of cards.filter(c=>c.s)){
 let g=game(make(3),make(3)),w=g.a,p=g.p[w],q=g.p[1-w]
 p.b[0]={i};p.soul=3
 let m={op:'ult',j:0,k:3}
 assert(!act(g,w,m));p.soul=4
 assert(!act(g,w,{...m,k:2}))
 assert(act(g,w,m))
 assert.equal(p.soul,0)
 assert(g.events.at(-1).damage>=2)
 p.soul=4;p.b[0].done=false
 assert(!act(g,w,m))
}
console.log('420 ultimates and timing restrictions passed')
