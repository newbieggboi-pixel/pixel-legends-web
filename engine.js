import {limit,specials} from './public/burst.js'
import {ward} from './public/counter.js'
import {options,rules,skills} from "./public/tactics.js"
import {cards,count,stats,targets,legal,cost,preset} from './public/game.js'
import {randomInt} from 'node:crypto'
function take(p){let j=p.y.findLastIndex(i=>cards[i].s===1);return j<0?null:p.y.splice(j,1)[0]}
function draw(p,n=1){while(n--&&p.d.length)p.h.push(p.d.pop())}
function player({name,l,d}){d=[...d];for(let i=d.length-1;i;i--){let j=randomInt(i+1);[d[i],d[j]]=[d[j],d[i]]}
let p={name,l,d,h:[],y:[],b:[null,null,null],g:3,soul:0,hp:15,t:0}
draw(p,5);if(!p.h.some(i=>cards[i].s)){let j=d.findIndex(i=>cards[i].s);[p.h[0],d[j]]=[d[j],p.h[0]]}return p}
function heal(p,n){p.hp=Math.min(15,p.hp+n)}
function ice(q,strong=false){let slots=[0,1,2].filter(j=>q.b[j]&&!q.b[j].ice);if(strong)slots.sort((a,b)=>stats(q,b)[0]-stats(q,a)[0]);if(slots.length)q.b[slots[0]].ice=true}
function bounce(q,j){if(q.b[j]){q.h.push(q.b[j].i);q.b[j]=null}}
function kill(q,p,j){let u=q.b[j];if(!u)return false
if(u.sh){u.sh=false;return false}
q.b[j]=null;let i=u.i
if(i>=40){if(cards[i].fx===1)q.g++;if(cards[i].f===18)q.g++}
if(q.l===18&&!q.reborn){q.h.push(i);q.reborn=true}else q.y.push(i)
if(cards[i].fx===1&&i<40){let x=take(q);if(x!=null)q.h.push(x)}
if(cards[i].fx===13)heal(q,2)
if(cards[i].fx===18)p.hp-=2
return true}
function summon(p,q,j,i){
if(p.b[j])p.y.push(p.b[j].i)
p.b[j]={i,sh:cards[i].fx===3||(j===1&&p.l===3)}
if(i>=40&&cards[i].f===2&&p.g>=2)q.hp--
if(p.l===2&&cards[i].s===3)q.hp-=2
if(p.l===7&&!p.bloom&&cards[i].s===1){p.g++;p.bloom=true}
if(i>=40){if(cards[i].fx===2){q.hp--;return}i=cards[i].fx}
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
p.cast=true;if(cards[i].ops)return resolve(p,q,cards[i].ops)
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
if(p.trap!=null){p.h.push(p.trap);delete p.trap}
g.until=Date.now()+90000;g.turn++;p.t++
g.p.forEach(x=>x.reborn=false)
Object.assign(p,{burst:false,tactic:false,cast:false,bloom:false,hide:false,pierce:false,buff:0,extra:0})
p.b.forEach(u=>{if(u){if(u.nextIce){u.ice=true;delete u.nextIce}u.done=false;u.used=false;u.shield=0;u.reflect=false;u.expose=0}})
if(p.poison){p.hp--;p.poison--;if(p.hp<=0)return}
if(g.turn>1){p.g=Math.min(10,p.g+2);if(!p.d.length){p.hp=0;return}else draw(p)}
switch(p.l){
case 0:if(count(p))heal(p,1);break
case 1:{let x=take(p);if(x!=null)p.h.push(x);break}
case 4:if(!(p.t%2))ice(q);break
case 13:if(p.hp<=6)heal(p,2);break
case 14:if(p.h.length<4&&p.d.length>6)draw(p);p.g++;break
case 15:p.g++;break
case 19:if(p.t%2)p.g++;break
}}
export function game(a,b){let g={p:[player(a),player(b)],a:randomInt(2),turn:0,v:1,events:[],win:null};start(g);return g}
export function act(g,w,m){
if(g.win!==null)return false
let p=g.p[w],q=g.p[1-w],{op,j,k,h}=m,e={op,w,j,k}
if(op==='quit')g.win=1-w
else if(w!==g.a)return false
else if(op==='set'){if(!Number.isInteger(h)||p.trap!=null||p.h[h]==null||cards[p.h[h]].s||p.g<1)return false;p.trap=p.h.splice(h,1)[0];p.g--}
else if(op==='end'){
p.b.forEach(x=>{if(x)Object.assign(x,{ice:false,power:0,crit:0,weaken:0,sneak:false,light:false,mirror:false,puncture:false})});g.a=1-w;start(g)
}else if(op==="skill"){
 const source=Number.isInteger(j)?p.b[j]:null
 if(!source||!tactic(p,q,j,h,k))return false
 e.i=source.i;p.soul=Math.min(limit,p.soul+1)
 e.id=h;if(['h','y'].includes(rules[h][2]))delete e.k
}else if(op==="play"){
if(!Number.isInteger(h)||p.h[h]==null)return false
let i=p.h[h];if(!legal(p,i,j))return false
e.i=i;p.g-=cost(p,i);p.h.splice(h,1)
if(cards[i].s)summon(p,q,j,i);else{spell(p,q,i);p.y.push(i)}
}else if(op==='hit'||op==='ult'){
if(op==='ult'&&(!Number.isInteger(j)||!specials(p,q,j).includes(k)))return false
if(!Number.isInteger(j)||j<0||j>2||!targets(p,q,j).includes(k))return false
let u=p.b[j],i=u.i,[a,c]=stats(p,j);e.i=i;e.victim=q.b[k]?.i
u.done=i!==5||!!u.used;u.used=true
if(op==='ult'){p.soul=0;p.burst=true;a+=3;c++}
else p.soul=Math.min(limit,p.soul+1)
let wardType=q.trap==null?-1:ward(q.trap)
if(wardType===0&&k!==3||wardType===1&&(k===3||q.b[k].sh||a<stats(q,k)[2]))wardType=-1
if(wardType>=0){e.counter=q.trap;q.y.push(q.trap);delete q.trap}
switch(wardType){
case 0:c=Math.max(0,c-2);break
case 1:q.b[k].sh=true;break
case 2:p.hp-=2;break
case 3:u.nextIce=true;break
case 4:draw(q);q.g++;break
}
if(k===3){
q.hp-=c;e.damage=c;if(c>0&&(cards[i].fx===6||p.l===6))heal(p,1)
if(c>0&&(cards[i].fx===9||p.l===9))q.poison=Math.max(q.poison||0,cards[i].fx===9?2:1)
}else{if(q.b[k].reflect){p.hp-=2;q.b[k].reflect=false}
if(a>=stats(q,k)[2]&&kill(q,p,k)){
if(u.puncture)q.hp--;e.dead=true;}if(cards[i].fx===16||p.pierce)q.hp-=2;if(p.l===15)q.hp--;if(cards[i].fx===15)draw(p);if(i>=40&&cards[i].f===15)p.g++
}
if(e.damage>0||e.dead)q.soul=Math.min(limit,q.soul+1)
if(op==='ult'){
 switch(cards[i].f){
 case 0:heal(p,2);break
 case 1:{let v=take(p);if(v!=null)p.h.push(v);break}
 case 2:q.hp--;break
 case 3:u.sh=true;break
 case 4:ice(q,true);break
 case 5:p.g+=2;break
 case 6:heal(p,2);q.hp--;break
 case 7:heal(p,1);p.g++;break
 case 8:p.b.forEach(v=>{if(v&&v!==u)v.power=(v.power||0)+2});break
 case 9:q.poison=Math.max(2,q.poison||0);break
 case 10:p.hide=true;break
 case 11:if(p.b[1])p.b[1].sh=true;break
 case 12:if(p.b.filter(Boolean).length===1){draw(p);p.g++}break
 case 13:p.poison=0;heal(p,2);break
 case 14:draw(p);break
 case 15:if(q.g){q.g--;p.g++}break
 case 16:u.shield=(u.shield||0)+4;break
 case 17:bounce(q,q.b.findIndex(v=>v&&cards[v.i].s===1));break
 case 18:p.g++;u.sh=true;break
 case 19:[q.b[0],q.b[2]]=[q.b[2],q.b[0]];draw(p);break
 }
}
}else return false
p.poisonedEnemy=!!q.poison;q.poisonedEnemy=!!p.poison
p.frozenEnemy=q.b.some(u=>u?.ice);q.frozenEnemy=p.b.some(u=>u?.ice)
for(let x of g.p)x.g=Math.min(10,x.g)
if(p.hp<=0||q.hp<=0)g.win=p.hp<=0?1-w:w
e.v=++g.v;g.events.push(e);if(g.events.length>18)g.events.shift()
return true}
export function bot(g){
let p=g.p[g.a],q=g.p[1-g.a]
for(let h of p.h.keys()){let i=p.h[h]
if(cards[i].s)for(let j of [1,0,2])if(!p.b[j]&&legal(p,i,j))return {op:'play',h,j}}
for(let h of p.h.keys()){let i=p.h[h];if(!cards[i].s&&legal(p,i)&&!(i===26&&p.hp<=3)&&!(i===25&&!p.b.some(x=>x?.done)))return {op:'play',h}}
if(!p.tactic)for(let j of [1,0,2])if(p.b[j])for(let h of skills(p.b[j].i)){if([2,7,10,12,14,16,18,25,26,28,30,33,35,36,37].includes(h))continue;let k=options(p,q,j,h)[0];if(k!=null)return {op:"skill",j,k,h}}
for(let j of [0,1,2]){let t=targets(p,q,j);if(!t.length)continue
if(specials(p,q,j).length)return {op:'ult',j,k:[3,1,0,2].find(k=>t.includes(k))}
let k=[3,1,0,2].find(k=>t.includes(k)&&(k===3||stats(p,j)[0]>=stats(q,k)[2]))
if(k!=null)return {op:'hit',j,k}}
if(p.g&&p.trap==null){let h=p.h.findIndex(i=>!cards[i].s);if(h>=0)return {op:'set',h}}
return {op:'end'}}
function resolve(p,q,ops){
for(const [op,n] of ops)switch(op){
case 'heal':heal(p,n);break
case 'draw':draw(p,n);break
case 'recover':{let x=take(p);if(x!=null)p.h.push(x);break}
case 'gauge':p.g+=n;break
case 'burn':q.hp-=n;break
case 'boost':p.buff+=n;break
case 'guard':if(p.b[1])p.b[1].sh=true;break
case 'ice':for(let j=0;j<n;j++)ice(q,true);break
case 'ready':{let u=p.b.find(x=>x?.done);if(u)u.done=false;break}
case 'pay':p.hp-=n;break
case 'pack':if(p.b.every(Boolean))p.extra++;break
case 'toxin':q.poison=Math.max(n,q.poison||0);break
case 'hide':p.hide=true;break
case 'pierce':p.pierce=true;break
case 'cleanse':p.poison=0;p.b.forEach(u=>{if(u)u.ice=false});break
case 'break':{let j=[0,1,2].filter(j=>q.b[j]&&stats(q,j)[2]<=n).sort((a,b)=>stats(q,a)[2]-stats(q,b)[2])[0];if(j!=null)kill(q,p,j);break}
case 'steal':if(q.g>0){q.g--;p.g++}break
case 'bounce':bounce(q,1);break
case 'revive':{let j=[1,0,2].find(k=>!p.b[k]);if(j!=null&&count(p)<3){let x=take(p);if(x!=null)summon(p,q,j,x)}break}
case 'swap':[q.b[1],q.b[2]]=[q.b[2],q.b[1]];break
case 'mill':for(let j=0;j<n&&p.d.length;j++)p.y.push(p.d.pop());break
case 'wall':p.b.forEach(u=>{if(u)u.sh=true});break
case 'grave':q.hp-=p.y.length>=4?3:1;break
default:throw Error(op)
}}
function tactic(p,q,j,id,k){
 if(!Number.isInteger(j)||j<0||j>2||!Number.isInteger(id)||!options(p,q,j,id).includes(k))return false
 let u=p.b[j],a=p.b[k],o=q.b[k]
 p.tactic=true;p.g-=rules[id][1]
 function swap(b,x,y){[b[x],b[y]]=[b[y],b[x]]}
 function sacrifice(slot){p.b[slot].sh=false;kill(p,q,slot)}
 switch(id){
 case 0:heal(p,1);a.power=2;if(p.hp===15)a.sh=true;break
 case 1:summon(p,q,[1,0,2].find(x=>!p.b[x]),p.y.splice(k,1)[0]);break
 case 2:u.power=cards[a.i].a;q.hp-=cards[a.i].s;sacrifice(k);break
 case 3:a.sh=false;a.done=false;a.power=-2;break
 case 4:if(o.ice)kill(q,p,k);else o.ice=true;break
 case 5:u.done=false;u.light=true;break
 case 6:p.hp-=3;u.crit=1;u.sneak=true;break
 case 7:p.g+=cards[a.i].s;heal(p,1);bounce(p,k);break
 case 8:kill(q,p,k);break
 case 9:if(q.poison){q.poison=0;kill(q,p,k)}else q.poison=2;break
 case 10:case 30:swap(p.b,j,k);if(id===10)u.sneak=true;else if(j===1)u.sh=true;break
 case 11:a.sh=true;a.reflect=true;break
 case 12:u.done=true;if(stats(p,j)[0]>=stats(q,k)[0]){kill(q,p,k);draw(p)}else kill(p,q,j);break
 case 13:p.poison=0;a.sh=true;a.ice=false;break
 case 14:p.d.unshift(p.h.splice(k,1)[0]);draw(p);p.g++;break
 case 15:{let n=Math.min(q.g,o.sh?2:1);p.g+=n;q.g-=n;o.sh=false;break}
 case 16:swap(p.b,j,1);u.shield=4;u.done=true;break
 case 17:bounce(q,k);break
 case 18:sacrifice(j);draw(p);heal(p,2);break
 case 19:swap(q.b,k,1);o.expose=2;break
 case 20:if(o.sh)o.sh=false;else o.expose=3;break
 case 21:p.hp--;p.h.push(p.y.splice(k,1)[0]);break
 case 22:{let x=p.d.pop();p.y.push(x);if(!cards[x].s)q.hp-=2;else p.g++;break}
 case 23:if(a.sh)a.shield=2;else a.sh=true;break
 case 24:if(k===1)p.g--;o.ice=true;break
 case 25:u.done=true;p.g+=2;break
 case 26:case 35:{let x=p.h.splice(k,1)[0];p.y.push(x);if(id===26)heal(p,cards[x].k+1);else{draw(p);if(!cards[x].s)p.g++}break}
 case 27:o.weaken=3;break
 case 28:u.done=true;a.power=3;a.crit=1;break
 case 29:if(q.poison)draw(p);q.poison=Math.min(4,(q.poison||0)+1);break
 case 31:u.mirror=true;break
 case 32:u.puncture=true;break
 case 33:u.done=true;heal(p,2);p.poison=0;break
 case 34:{let pos=p.d.findLastIndex((x,t)=>t>=p.d.length-3&&!cards[x].s);if(pos<0)p.g++;else p.h.push(p.d.splice(pos,1)[0]);break}
 case 36:p.g+=cards[a.i].s;sacrifice(k);u.sh=true;break
 case 37:if(cards[a.i].s>=2)draw(p);bounce(p,k);break
 case 38:p.hp--;q.hp-=p.y.length>=5?2:1;break
 case 39:swap(q.b,0,k===1?1:2);draw(p);break
 }
 return true
}
