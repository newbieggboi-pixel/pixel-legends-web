import {cards,count,stats,targets,legal,cost,preset} from './public/game.js'
import {randomInt} from 'node:crypto'
function take(p){let j=p.y.findLastIndex(i=>cards[i].s===1);return j<0?null:p.y.splice(j,1)[0]}
function draw(p,n=1){while(n--&&p.d.length)p.h.push(p.d.pop())}
function player({name,l,d}){d=[...d];for(let i=d.length-1;i;i--){let j=randomInt(i+1);[d[i],d[j]]=[d[j],d[i]]}
let p={name,l,d,h:[],y:[],b:[null,null,null],g:3,hp:15,t:0}
draw(p,5);if(!p.h.some(i=>i<20)){let j=d.findIndex(i=>i<20);[p.h[0],d[j]]=[d[j],p.h[0]]}return p}
function heal(p,n){p.hp=Math.min(15,p.hp+n)}
function ice(q,strong=false){let slots=[0,1,2].filter(j=>q.b[j]&&!q.b[j].ice);if(strong)slots.sort((a,b)=>stats(q,b)[0]-stats(q,a)[0]);if(slots.length)q.b[slots[0]].ice=true}
function bounce(q,j){if(q.b[j]){q.h.push(q.b[j].i);q.b[j]=null}}
function kill(q,p,j){let u=q.b[j];if(!u)return false
if(u.sh){u.sh=false;return false}
q.b[j]=null;let i=u.i
if(q.l===18&&!q.reborn){q.h.push(i);q.reborn=true}else q.y.push(i)
if(i===1){let x=take(q);if(x!=null)q.h.push(x)}
if(i===13)heal(q,2)
if(i===18)p.hp-=2
return true}
function summon(p,q,j,i){
if(p.b[j])p.y.push(p.b[j].i)
p.b[j]={i,sh:i===3||(j===1&&p.l===3)}
if(p.l===2&&cards[i].s===3)q.hp-=2
if(p.l===7&&!p.bloom&&cards[i].s===1){p.g++;p.bloom=true}
switch(i){
case 0:heal(p,2);break
case 2:case 14:draw(p);break
case 4:ice(q);break
case 7:p.g++;break
case 17:bounce(q,q.b.findIndex(x=>x&&cards[x.i].s===1));break
case 19:[q.b[0],q.b[1]]=[q.b[1],q.b[0]];break
}}
function spell(p,q,i){
if(!p.cast&&p.l===5)q.hp--
p.cast=true
switch(i){
case 20:heal(p,3);break
case 21:{let j=[1,0,2].find(j=>!p.b[j]);if(count(p)<3&&j!=null){let x=take(p);if(x!=null)summon(p,q,j,x)}break}
case 22:q.hp-=2;break
case 23:p.b.forEach(x=>{if(x)x.sh=true});break
case 24:ice(q,true);break
case 25:{let u=p.b.find(u=>u?.done);if(u)u.done=false;break}
case 26:p.hp-=2;draw(p,2);break
case 27:p.g+=2;break
case 28:p.buff=(p.buff||0)+3;break
case 29:q.poison=3;break
case 30:p.hide=true;break
case 31:{let j=[0,1,2].filter(j=>q.b[j]&&stats(q,j)[2]<=4).sort((a,b)=>stats(q,a)[2]-stats(q,b)[2])[0];if(j!=null)kill(q,p,j);break}
case 32:p.pierce=true;break
case 33:heal(p,1);draw(p);break
case 34:draw(p,2);break
case 35:q.g=Math.max(0,q.g-1);p.g+=2;break
case 36:for(let a of [q,p])a.b.forEach((x,j)=>{if(x&&cards[x.i].s===1)kill(a,a===p?q:p,j)});break
case 37:bounce(q,1);break
case 38:q.hp-=p.y.length>=4?3:1;break
case 39:[q.b[1],q.b[2]]=[q.b[2],q.b[1]];draw(p);break
}}
function start(g){
let p=g.p[g.a],q=g.p[1-g.a]
g.until=Date.now()+90000;g.turn++;p.t++
g.p.forEach(x=>x.reborn=false)
Object.assign(p,{cast:false,bloom:false,hide:false,pierce:false,buff:0,extra:0})
p.b.forEach(u=>{if(u){u.done=false;u.used=false}})
if(p.poison){p.hp--;p.poison--;if(p.hp<=0)return}
if(g.turn>1){p.g=Math.min(10,p.g+2);if(!p.d.length){p.hp=0;return}else draw(p)}
switch(p.l){
case 0:if(count(p))heal(p,1);break
case 1:{let x=take(p);if(x!=null)p.h.push(x);break}
case 4:if(!(p.t%2))ice(q);break
case 13:if(p.hp<=6)heal(p,2);break
case 14:if(p.d.length>5)draw(p);break
case 19:if(p.t%2)p.g++;else p.extra=1;break
}}
export function game(a,b){let g={p:[player(a),player(b)],a:randomInt(2),turn:0,v:1,events:[],win:null};start(g);return g}
export function act(g,w,m){
if(g.win!==null)return false
let p=g.p[w],q=g.p[1-w],{op,j,k,h}=m,e={op,w,j,k}
if(op==='quit')g.win=1-w
else if(w!==g.a)return false
else if(op==='end'){
p.b.forEach(x=>{if(x)x.ice=false});g.a=1-w;start(g)
}else if(op==='play'){
if(!Number.isInteger(h)||p.h[h]==null)return false
let i=p.h[h];if(!legal(p,i,j))return false
e.i=i;p.g-=cost(p,i);p.h.splice(h,1)
if(i<20)summon(p,q,j,i);else{spell(p,q,i);p.y.push(i)}
}else if(op==='hit'){
if(!Number.isInteger(j)||j<0||j>2||!targets(p,q,j).includes(k))return false
let u=p.b[j],i=u.i,[a,c]=stats(p,j);e.i=i;e.victim=q.b[k]?.i
u.done=i!==5||!!u.used;u.used=true
if(k===3){
q.hp-=c;e.damage=c;if(i===6||p.l===6)heal(p,1)
if(i===9||p.l===9)q.poison=Math.max(q.poison||0,2)
}else if(a>=stats(q,k)[2]&&kill(q,p,k)){
e.dead=true;if(i===16||p.pierce)q.hp-=2;if(p.l===15)p.g+=2;if(i===15)draw(p)
}
}else return false
for(let x of g.p)x.g=Math.min(10,x.g)
if(p.hp<=0||q.hp<=0)g.win=p.hp<=0?1-w:w
e.v=++g.v;g.events.push(e);if(g.events.length>18)g.events.shift()
return true}
export function bot(g){
let p=g.p[g.a],q=g.p[1-g.a]
for(let h of p.h.keys()){let i=p.h[h]
if(i<20)for(let j of [1,0,2])if(!p.b[j]&&legal(p,i,j))return {op:'play',h,j}}
for(let h of p.h.keys()){let i=p.h[h];if(i>=20&&legal(p,i)&&!(i===26&&p.hp<=3)&&!(i===25&&!p.b.some(x=>x?.done)))return {op:'play',h}}
for(let j of [0,1,2]){let t=targets(p,q,j);if(!t.length)continue
let k=[3,1,0,2].find(k=>t.includes(k)&&(k===3||stats(p,j)[0]>=stats(q,k)[2]))
if(k!=null)return {op:'hit',j,k}}
return {op:'end'}}
