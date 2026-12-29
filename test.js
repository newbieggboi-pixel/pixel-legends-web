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
assert.equal(p.b.filter(Boolean).length+p.h.length+p.d.length+p.y.length,20)
}}
assert.notEqual(g.win,null)
}}
console.log('400 matchups passed')
