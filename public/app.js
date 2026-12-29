import {mount,perform} from './motion.js'
import {special,specials,limit} from './burst.js'
import {ward,wards} from './counter.js'
import {rules,skills,options} from './tactics.js'
import {leaders as L,cards as C,preset,valid,stats,count,cost,targets,legal} from './game.js'
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal'),ls=localStorage,ss=sessionStorage
let l=+ls.leader||0,custom=JSON.parse(ls.custom||'false'),d=custom?JSON.parse(ls.deck):preset(l),name=ls.name||'',invite=new URLSearchParams(location.search).get('room')||'',ai=-1
let g,auth=JSON.parse(ss.room||'null'),sel=-1,unit=-1,lock=false,last,skew=0,watch=0,filter='all',editing=false
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const B=(a,t,c='',dis=false)=>'<button class="'+c+'" data-a="'+a+'" '+(dis?'disabled':'')+'>'+t+'</button>'
const coords=i=>'--x:'+((i%4)*100/3)+'%;--y:'+(Math.floor(i%20/4)*25)+'%;'
const style=(i,file)=>'style="'+coords(i)+'background-image:url(/'+file+'.webp)"'
const emblem=f=>f<0?'<i class="sigil neutral">✦</i>':'<i class="sigil" '+style(f,'set24')+'></i>'
const panel=(i,actor=false)=>{
 const {sheet,cell}=C[i],row=Math.floor(cell/5)
 const y=row*100/3
 return 'style="--x:'+(cell%5*25)+'%;--y:'+y+'%;--crop:'+((row*88+9)*100/289)+'%;background-image:url(/'+(actor?'a'+sheet.slice(1):sheet)+'.webp)"'
}
const art=i=>'<div class="art" '+panel(i)+'></div>'
const sprite=i=>'<div class="sprite unique" data-unit="'+i+'" '+panel(i,true)+'></div>'
const tint=['#5cdcab','#c191ff','#ff6553','#ffc492','#7ee9ff','#ffde43','#ed5780','#ff97b6','#c6e0ff','#9af26b','#ab95ff','#6be3ea','#fd7954','#f5e5c9','#a799ff','#76e3b1','#deb899','#60d2ff','#ff9647','#f897df']
const suit=f=>f<0?'เวทอิสระ':L[f][0]
const serial=i=>'SB'+String(i+1).padStart(3,'0')
const theme=f=>document.documentElement.style.setProperty('--accent',tint[f]||'#97eaff')
let family=l,query=''

const logo='<div class="logo"><span>✦</span> SOULBOUND</div>'
const statsLine=(a,c,d)=>'<span class="atk">⚔ '+a+'000</span> <b>◆ '+c+'</b> <span class="def">⬟ '+d+'000</span>'
function card(i){let r=C[i]
return '<div class="card '+(!r.s?'spell':'')+'" style="--tone:'+(tint[r.f]||'#b7eeff')+'">'+art(i)+'<strong>'+(r.s||'✦')+'</strong><em>'+r.k+' ♦</em>'+emblem(r.f)+'<div class="caption"><div class="kind">'+(r.s?'UNIT':'SPELL')+' · '+serial(i)+'</div><b>'+r.n+'</b><small>'+(r.s?statsLine(r.a,r.c,r.d):'เวทมนตร์')+'</small></div></div>'}
function toast(t){$('#toast').innerText=t;clearTimeout(last);last=setTimeout(()=>$('#toast').innerText='',2800)}
function show(s){modal.innerHTML=B('close','×','close')+s;if(!modal.open)modal.showModal()}
function describe(i){
 return C[i].s?'<div class="choices">'+skills(i).map(id=>{let [n,g,,t]=rules[id];return '<p><b>'+n+' · '+g+' ♦</b> '+t+'</p>'}).join('')+'</div>':'<p class=bonus>คว่ำเวท · '+wards[ward(i)].join(' — ')+'</p>'
}
function finish(i){
 let [n,t]=special(i)
 return '<div class="bonus fin"><b>✧ '+n+'</b><br>ใช้ 4 โซลแทนการตีปกติ · โจมตี +3000 คริ +1<br>'+t+'</div>'
}
function demo(i){
 const enemy=40+(C[i].f+1)%20*20
 show('<div class="showcase"><div class="demo">'+
 '<div class="demoUnit">'+sprite(i)+'</div><div class="demoUnit reverse">'+sprite(enemy)+'</div></div>'+
 '<section><b>'+C[i].n+'</b> · '+suit(C[i].f)+'</section><div class="triggers">'+B('try:'+i+':0','ตีปกติ')+B('try:'+i+':1',rules[skills(i)[0]][0])+B('try:'+i+':2',rules[skills(i)[1]][0])+B('try:'+i+':3','ไม้ตาย ✧','primary')+'</div>'+B('info:'+i,'‹ รายละเอียด')+'</div>')
 mount(modal)
}
const pos=['บน','กลาง','ล่าง']
function skillDialog(j){
 let p=g.p[g.w],q=g.p[1-g.w],u=p.b[j]
 if(!u)return
 let i=u.i
 show('<div class="tech"><small>เลือก 1 สกิลต่อเทิร์นทั้งทีม</small><h2>'+C[i].n+' · '+p.g+' ♦</h2>'+skills(i).map(id=>{
 let [n,fee,kind,t]=rules[id],keys=options(p,q,j,id)
 let label=k=>kind==='h'?C[p.h[k]].n:kind==='y'?C[p.y[k]].n:kind==='s'?'ใช้สกิล':pos[k]+' · '+(kind==='o'?C[q.b[k].i].n:p.b[k]?C[p.b[k].i].n:'ช่องว่าง')
 return '<section><b>'+n+' · '+fee+' ♦</b><p>'+t+'</p>'+(keys.length?keys.map(k=>B('skill:'+id+':'+k,label(k),'primary')).join(''):'<small>'+(p.tactic?'ใช้สิทธิ์แล้ว':p.g<fee?'เกจไม่พอ':u.ice?'ถูกแช่แข็ง':'ยังไม่ตรงเงื่อนไขหรือไม่มีเป้าหมาย')+'</small>')+'</section>'
 }).join('')+'</div>')
 skillSource=j
}
let skillSource=-1
function gallery(){
 document.body.className='archive'
 history.replaceState(null,'','?gallery=1')
 root.innerHTML='<header>'+B('returnHome','‹ หน้าหลัก')+'<b>คลังภาพ</b><select id="shelf" aria-label="ชุดภาพ"><option value="-1">20 ผู้นำ</option><option value="-2">เวท 70 ใบ</option>'+L.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select></header><main class="folio"></main>'
 const render=()=>{
  const f=+$('#shelf').value
  theme(f)
  $('.folio').innerHTML=C.filter(c=>f===-1?c.i<20:f===-2?!c.s:c.f===f).map(c=>B('info:'+c.i,card(c.i),'folioCard')).join('')
  $('.folio').scrollTop=0
 }
 $('#shelf').onchange=render;render()
}
function info(i,extra=''){let r=C[i];show('<div class="info">'+card(i).replace('<div class=', '<div data-a="zoom" title="แตะเพื่อซ่อนหรือแสดงกรอบ" class=')+'<section><small>'+serial(i)+'　·　'+suit(r.f)+' / '+(r.s?'ยูนิต • ขนาด '+r.s:'เวทมนตร์')+'</small><h2>'+r.n+'</h2><b>ค่าร่ายพื้นฐาน '+r.k+' เกจ</b><p>'+r.t+'</p>'+(r.bonus?'<div class=bonus><small>พรประจำเผ่า</small><br>'+r.bonus+'</div>':'')+extra+describe(i)+(r.s?finish(i)+(!g?B('demo:'+i,'▶ ดูท่าต่อสู้','watchMoves'):''):'')+'<small class="artHelp">แตะภาพการ์ดเพื่อซ่อนหรือแสดงกรอบ</small>'+'</section></div>')}
function save(){ls.leader=l;ls.custom=custom;if(custom)ls.deck=JSON.stringify(d)}
function home(){
theme(l);editing=false;document.body.className='home';root.innerHTML='<div class=scene></div><header>'+logo+'<div>'+B('gallery','คลังภาพ')+B('help','วิธีเล่น')+B('full','⛶')+'</div></header><div class="hero"><section><small>DECK '+String(l+1).padStart(2,'0')+' / 20　 •　'+(custom?'จัดเอง':'เด็คเริ่มต้น')+'</small><h1>'+emblem(l)+L[l][0]+'</h1><p><b>'+L[l][1]+'　</b>'+L[l][2]+'</p><div class="bar"><input id="name" maxlength="16" placeholder="ชื่อผู้เล่น" value="'+esc(name)+'">'+B('edit','จัดเด็ค · '+d.length+'/20')+'</div><div class="bar">'+B('create','สร้างห้อง','primary')+B('join','เข้าห้อง')+B('practice','ฝึกกับบอต')+'</div></section><aside>'+B('prev','‹')+'<div class="stack">'+card(d.find(i=>C[i].s&&i!==l)??l)+card(d.find(i=>!C[i].s)??d.at(-1))+B('info:'+l,card(l))+'</div>'+B('next','›')+'</aside></div><footer><div class="striphead"><b>เลือกเด็คเริ่มต้น</b><small>20 DECKS　 ‹　›</small></div><div class="rail">'+L.map(([n],i)=>B('pick:'+i,art(i)+emblem(i)+'<b>'+n+'</b>',i===l?'current':'')).join('')+'</div></footer>'
$('#name').oninput=e=>ls.name=name=e.target.value
let el=$('.rail').children[l];$('.rail').scrollLeft=el.offsetLeft-$('.rail').clientWidth/2+el.clientWidth/2
$('.rail').onwheel=e=>{if(e.deltaY){e.preventDefault();$('.rail').scrollLeft+=e.deltaY}}
}
function select(i){if(custom&& !confirm('ใช้เด็คเริ่มต้นแทนเด็คที่กำลังเลือกอยู่? เด็คจัดเองยังเปิดจากหน้าจัดเด็คได้'))return
l=(i+20)%20;custom=false;d=preset(l);save();home()}
let backup
function editor(){
theme(l);editing=true;let scroll=$('.pool')?.scrollTop||0,y=$('.list')?.scrollTop||0
document.body.className='editor'
root.innerHTML='<header>'+B('back','‹ กลับ')+'<select aria-label="เลือกสกิลผู้นำ" id="leader">'+L.map(([n],i)=>'<option value="'+i+'" '+(i===l?'selected':'')+'>ผู้นำ · '+n+'</option>').join('')+'</select>'+B('save','บันทึก '+d.length+'/20','primary',!valid(l,d))+'</header><div class="build"><section><div class="finder"><select aria-label="กรองตามเด็ค" id="family"><option value="-2">ทุกเด็ค · 490</option>'+L.map(([n],f)=>'<option value="'+f+'">'+n+'</option>').join('')+'<option value="-1">เวทอิสระ</option></select><input id="search" placeholder="ชื่อ / สกิล / รหัส" value="'+esc(query)+'"></div><div class="filters">'+['ทั้งหมด','ยูนิต','เวท'].map((n,i)=>B('filter:'+i,n,['all','unit','spell'][i]===filter?'current':'')).join('')+'</div><div class="pool">'+C.filter(r=>(family===-2||family===r.f)&&(filter==='all'||(filter==='unit')===!!r.s)&&[r.n,r.t,r.bonus,serial(r.i)].join(' ').toLowerCase().includes(query.trim().toLowerCase())).map(({i})=>'<div>'+B('info:'+i,card(i),'bare')+B('add:'+i,'+ เพิ่ม　'+d.filter(x=>x===i).length+'/3','wide',d.length>=20||d.filter(x=>x===i).length===3)+'</div>').join('')+'</div></section><section><p>'+L[l][2]+'</p><small>ยูนิต '+d.filter(i=>C[i].s).length+' / ขั้นต่ำ 8 • ซ้ำได้ 3</small><div class="filters">'+B('clear','ล้าง')+B('reset','ตั้งต้น')+B('load','โหลดที่บันทึก','',!ls.saved)+'</div><div class="list">'+[...new Set(d)].map(i=>'<div class="entry">'+B('info:'+i,art(i)+C[i].n+' ×'+d.filter(x=>x===i).length,'deckitem')+B('remove:'+i,'−')+'</div>').join('')+'</div></section></div>'
$('#family').value=family;$('#family').onchange=e=>{family=+e.target.value;$('.pool').scrollTop=0;editor()}
$('#search').oninput=e=>{query=e.target.value;$('.pool').scrollTop=0;editor();$('#search').focus()}
$('#leader').onchange=e=>{family=l=+e.target.value;editor()};$('.pool').scrollTop=scroll;$('.list').scrollTop=y
}
async function api(op,data={}){let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,op,...data}),signal:AbortSignal.timeout(23000)});if(!r.ok&&r.status!==400)throw Error('กำลังเชื่อมต่ออีกครั้ง');let x=await r.json();if(x.error)throw Error(x.error);return x}
function leave(){backlog=[];playing=false;watch++;auth=null;delete ss.room;g=null;sel=unit=-1;modal.close();home()}
async function enter(op){
if(lock)return;lock=true
try{let code=$('#code')?.value.trim().toUpperCase();ai=+($('#ai')?.value??-1)
toast('กำลังเชื่อมต่อ…');let x=await api(op,{code,name,l,d,ai})
auth={token:x.token,code:x.code};ss.room=JSON.stringify(auth);modal.close();history.replaceState({},'','/');invite='';toast('');update(x);poll(++watch)
}catch(e){toast(e.message);if(modal.open)$('#error').innerText=e.message}finally{lock=false}}
async function poll(id){while(auth&&id===watch&&g?.win==null){
try{let x=await api('sync',{v:backlog.at(-1)?.v??g?.v??-1});if(id===watch)update(x)}
catch(e){if(id!==watch)return;if(e.message==='ห้องหมดอายุ'){leave();toast(e.message);return}toast('กำลังเชื่อมต่อใหม่…');await new Promise(r=>setTimeout(r,1600))}}}
async function move(op,data={}){if(lock||!g)return;lock=true;let id=watch
try{let x=await api(op,{v:g.v,...data});if(id===watch){if(op==='cancel'&&!x.code)return leave();update(x)}}catch(e){toast(e.message)}finally{lock=false}}
let playing=false,backlog=[]
function update(x){
 if(g&&x.v<=(backlog.at(-1)?.v??g.v))return
 if(playing){backlog.push(x);return}
 display(x)
}
function display(x){
skew=(x.now||Date.now())-Date.now()
let old=g;g=x;sel=unit=-1
if(g.waiting){document.body.className='waiting';root.innerHTML='<section class="box">'+logo+'<p>รอเพื่อนเข้าห้อง</p><h1>'+g.code+'</h1>'+B('share','คัดลอกลิงก์','primary')+B('cancel','ยกเลิก')+'</section>';return}
if(old&&!old.waiting&&modal.open&&!$('#rules'))modal.close()
const e=old&&!old.waiting?x.events.at(-1):null
let delay=0
if(e&&['skill','hit','ult'].includes(e.op)){
 const src=$('.s'+e.w+e.j+' .sprite')
 const kind=e.op==='skill'?rules[e.id][2]:'o',side=kind==='o'?1-e.w:e.w
 const slot=e.id===16&&e.op==='skill'?1:['o','m','a'].includes(kind)?e.k:e.j
 const target=slot===3?document.querySelectorAll('.face')[side===g.w?1:0]:$('.s'+side+slot)
 if(src&&+src.dataset.unit===e.i&&target)delay=perform($('.stage'),src,target,e)
}
function draw(){
 battle()
 if(e?.op==='play'){
   if(C[e.i].s) $('.s'+e.w+e.j+' .sprite')?.animate([{opacity:0,transform:'translateY(-48px)'},{opacity:1,transform:'none'}],380)
   toast(C[e.i].n+' · '+C[e.i].t)
 }
 if(e?.op==='set')toast('วางเวทคว่ำ 1 ใบ')
 if(e?.counter!=null)toast('ตอบโต้ · '+wards[ward(e.counter)][0])
 playing=false
 if(backlog.length)display(backlog.shift())
}
if(delay){toast('');playing=true;const id=watch;setTimeout(()=>{if(watch===id)draw()},delay+20)}else draw()
}
function face(p,w,can){return B('leader:'+w,art(p.l)+emblem(p.l)+'<div><b>'+esc(p.name)+' · '+L[p.l][0]+'</b><br><strong>♥ '+Math.max(0,p.hp)+'</strong>　<span class="atk">♦ '+p.g+'</span>　▤ '+(Array.isArray(p.h)?p.h.length:p.h)+'　◈ '+p.d+'　<span class=soul>✧ '+(p.soul||0)+'/4</span>'+(p.trap!=null?' ▣':'')+(p.poison?' ☠'+p.poison:'')+'<div class="hp" style="width:'+Math.max(0,p.hp/15*100)+'%"></div></div>','face '+(can?'target':''))}
function row(p,w,opp,can){
return '<div class="row '+(opp?'enemy':'ally')+'">'+[0,1,2].map(j=>{
let u=p.b[j],go=opp?can.includes(j):sel>=0&&legal(p,p.h[sel],j)
let txt=u?sprite(u.i)+'<span class=identity>'+art(u.i)+'<span>'+C[u.i].n+'</span></span><div class="numbers">'+statsLine(...stats(p,j))+'</div><div class="badges">'+(u.sh?'⬟':'')+(u.ice?' ❄':'')+(u.done?' ✓':'')+'</div>':'<div class="empty">＋</div>'
return B('slot:'+w+':'+j,'<div class="pad"></div>'+txt,'slot s'+w+j+(go?' target':'')+(!opp&&unit===j?' selected':'')+(u?.done?' tired':''))
}).join('')+'</div>'}
function battle(){
theme(g.p[g.w].l);document.body.className='battle'
let {w,a,p,code,turn,win}=g,me=p[w],foe=p[1-w],mine=w===a&&win===null,can=unit<0?[]:targets(me,foe,unit)
let scroll=$('.hand')?.scrollLeft||0
let hint=!mine?'รอคู่ต่อสู้':sel>=0?'เลือกแท่นลง '+C[me.h[sel]].n:unit>=0?C[me.b[unit].i].n+' · เลือกเป้าหมายสีส้ม':'เลือกการ์ด หรือแตะยูนิตเพื่อโจมตี'
root.innerHTML='<div class="stage">'+face(foe,1-w,can.includes(3))+face(me,w,false)+'<div class="tools">'+B('help','?')+B('full','⛶')+B('quit','ออก')+'</div><div class="turn"><small>'+code+' · TURN '+turn+'</small><br>'+(mine?'ตาคุณ':'ตาคู่แข่ง')+' <span id="clock"></span></div>'+row(foe,1-w,true,can)+row(me,w,false,[])+'<div class="commands">'+(mine?B('ultimate',me.soul>=4?'ไม้ตาย ✧':'✧ '+(me.soul||0)+'/4',me.soul>=4&&!me.burst?'charged':'')+B('tech',me.tactic?'ใช้สกิลแล้ว':'สกิล ✦','ability',me.tactic||!me.b.some(Boolean)):'')+(sel>=0||unit>=0?B('deselect','ยกเลิก'):B('log','ประวัติ'))+B('end','จบเทิร์น','primary',!mine)+'</div><div class="hint">'+hint+'　·　SIZE '+count(me)+'/3</div><div class="hand">'+me.h.map((i,h)=>B('hand:'+h,card(i),'bare '+(h===sel?'selected':'')+(cost(me,i)>me.g?'dim':''))).join('')+'</div></div>'
mount(root);$('.hand').scrollLeft=scroll;tick()
if(win!==null){modal.close();setTimeout(()=>{if(g?.win!=null)show('<center><small>TURN '+turn+'</small><h1>'+(win===w?'ชัยชนะ':'พ่ายแพ้')+'</h1>'+B('leave','กลับล็อบบี้','primary')+'</center>')},650)}
}
function tick(){if($('#clock')&&g)$('#clock').innerText=Math.max(0,Math.ceil((g.until-Date.now()-skew)/1000))+'s'}
setInterval(tick,500)
function join(){show('<h2>เข้าห้องเพื่อน</h2><input id="code" placeholder="รหัส 6 ตัว" maxlength="6" value="'+esc(invite)+'">'+B('go','เข้าร่วม','primary')+'<p id="error"></p>')}
document.addEventListener('click',async ev=>{
let el=ev.target.closest('[data-a]');if(!el||playing&&g)return
let [op,x,y]=el.dataset.a.split(':'),i=+x,j=+y
switch(op){
case 'close':modal.close();if(g?.win!=null)leave();break
case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('อุปกรณ์นี้ไม่รองรับเต็มจอ')}break
case 'help':show('<section id="rules"><h2>วิธีดวล</h2><p>เริ่ม 15 ชีวิต • 3 เกจ • จั่ว 5 ใบ<br>ต้นเทิร์นถัดไป +2 เกจ (สูงสุด 10) จั่ว 1 ใบ หากเริ่มเทิร์นโดยไม่มีไพ่ให้จั่วจะแพ้</p><p>เลือกเด็คแล้วกดจัดเด็คเพื่อปรับได้ 20 ใบ ยูนิตอย่างน้อย 8 ใบ หน้าจัดเด็คเลือกทุกเด็คเพื่อผสมข้ามเผ่าได้ พรประจำเผ่าติดอยู่กับการ์ดและทำงานได้ทุกเด็ค</p><p>✧ โซลสะสมข้ามตา ได้ 1 จากการตีปกติ การใช้สกิล หรือเมื่อถูกตีจนเสียพลังชีวิตหรือยูนิต ครบ 4 กดไม้ตาย เลือกตัวที่ยังโจมตีได้และเลือกเป้าหมาย ใช้แทนการโจมตีได้เทิร์นละครั้ง</p><p>ปุ่มสกิล ✦ เลือกยูนิต เลือกวิชา แล้วกดชื่อเป้าหมายเพื่อใช้ทันที ทั้งทีมใช้ได้ครั้งเดียวต่อเทิร์น</p><p>เลือกเวทบนมือเพื่อร่ายปกติ หรือจ่าย 1 เกจคว่ำเวทไว้ได้ 1 ใบ จะตอบโต้อัตโนมัติเมื่อเข้าเงื่อนไขแล้วลงสุสาน หากไม่ถูกเปิดจะคืนมือเมื่อถึงตาเราโดยไม่คืนเกจ</p><p>แตะไพ่แล้วเลือกแท่น ขนาดรวมไม่เกิน 3 ลงทับได้โดยส่งตัวเดิมลงสุสาน เวทมีผลทันทีเมื่อยืนยัน</p><p>แตะยูนิตของเราแล้วเลือกเป้าหมาย หาก ⚔ โจมตี ≥ ⬟ ป้องกัน จะทำลายอีกฝ่าย ถ้าช่องกลางว่าง แตะรูปผู้เล่นเพื่อหักชีวิตตาม ◆ คริ</p><p>โจมตีได้ทันทีเทิร์นละครั้ง เกราะกันการทำลายได้ 1 ครั้ง ❄ งดโจมตี 1 เทิร์น ช่องแรกนับจากบนลงล่างทั้งสองฝั่ง</p><p>แตะยูนิตตัวเองซ้ำเพื่ออ่านสกิล • แตะรูปผู้เล่นเพื่อดูสกิลผู้นำ • เทิร์นละ 90 วินาที หมดเวลา 2 ตาติดกันจะแพ้ • เล่นแนวนอนเพื่อเห็นสนามครบ</p></section>');break
case 'demo':demo(i);break
case 'try':{
 let host=$('.demo'),[src,dst]=host.querySelectorAll('.sprite')
 if(host.querySelector('.actionFX'))break
 let id=skills(i)[j-1],kind=rules[id]?.[2],isSkill=j===1||j===2
 perform(host,src,isSkill&&kind!=='o'?src:dst,{i,id,op:j===3?'ult':isSkill?'skill':'hit',damage:j===3?C[i].c+1:C[i].c})
 break}
case 'gallery':gallery();break
case 'returnHome':history.replaceState(null,'',location.pathname);home();break
case 'zoom':el.classList.toggle('clean');break
case 'info':info(i);break
case 'pick':select(i);break
case 'next':select(l+1);break
case 'prev':select(l-1);break
case 'edit':family=l;query='';filter='all';backup={l,d:[...d]};editor();break
case 'back':l=backup.l;d=backup.d;home();break
case 'save':if(valid(l,d)){custom=true;save();ls.saved=JSON.stringify({l,d});home()}break
case 'load':({l,d}=JSON.parse(ls.saved));family=l;editor();break
case 'reset':d=preset(l);editor();break
case 'clear':d=[];editor();break
case 'filter':$('.pool').scrollTop=0;filter=['all','unit','spell'][i];editor();break
case 'remove':d.splice(d.indexOf(i),1);editor();break
case 'add':d.push(i);editor();break
case 'create':enter('create');break
case 'practice':show('<h2>เลือกคู่ฝึก</h2><select id="ai"><option value="-1">สุ่มเด็ค</option>'+L.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select>'+B('bot','เริ่มดวล','primary')+'<p id="error"></p>');break
case 'bot':enter('bot');break
case 'join':join();break
case 'go':enter('join');break
case 'cancel':move('cancel');break
case 'share':{let url=location.origin+'/?room='+g.code;try{await navigator.clipboard.writeText(url);toast('คัดลอกลิงก์แล้ว')}catch{prompt('ลิงก์ห้อง',url)}break}
case 'hand':{let p=g.p[g.w],r=p.h[i],ok=g.a===g.w&&cost(p,r)<=p.g
info(r,B('use:'+i,g.a!==g.w?'รอตาคุณ':!ok?'เกจไม่พอ':(C[r].s?'เลือกแท่น':'ใช้เวท')+' · '+cost(p,r)+' เกจ','primary',!ok)+(!C[r].s&&g.a===g.w?B('set:'+i,'คว่ำเวท · 1 เกจ','',p.trap!=null||p.g<1):''));break}
case 'set':modal.close();move('set',{h:i});break
case 'use':modal.close();unit=-1;if(!C[g.p[g.w].h[i]].s)move('play',{h:i});else{sel=i;battle()}break
case 'slot':{
let p=g.p[g.w],q=g.p[1-g.w],u=g.p[i].b[j]
if(i!==g.w&&unit>=0&&targets(p,q,unit).includes(j)){move('hit',{j:unit,k:j});break}
if(i===g.w&&sel>=0){
if(!legal(p,p.h[sel],j)){toast('ขนาดรวมเกิน 3');sel=-1;battle();break}
if(u&&!confirm('ส่ง '+C[u.i].n+' ลงสุสานเพื่อลงแทน?'))break
move('play',{j,h:sel});break}
if(!u){sel=unit=-1;battle();break}
if(i===g.w&&g.w===g.a&&targets(p,q,j).length&&unit!==j){unit=j;sel=-1;battle()}
else{unit=sel=-1;battle();info(u.i,statsLine(...stats(g.p[i],j)))}
break}
case 'leader':if(i!==g.w&&unit>=0&&targets(g.p[g.w],g.p[i],unit).includes(3))move('hit',{j:unit,k:3})
else{let p=g.p[i];show('<h2>'+L[p.l][0]+'</h2><p>'+L[p.l][2]+'</p>'+(p.trap!=null?'<p>คว่ำเวท · '+(i===g.w?wards[ward(p.trap)].join(' • '):'ยังไม่เปิดเผย')+'</p>':'')+'<b>สุสาน '+p.y.length+' ใบ</b><p>'+p.y.map(i=>C[i].n).join(' • ')+'</p>')}break
case 'ultimate':{
 const p=g.p[g.w],q=g.p[1-g.w]
 show('<div class=tech><h2>ไม้ตาย · '+p.soul+'/4 โซล</h2><p>ได้ 1 โซลเมื่อโจมตีปกติ ใช้สกิล หรือถูกโจมตีจนเสียพลังชีวิตหรือสูญเสียยูนิต ใช้ไม้ตายได้เทิร์นละครั้ง</p>'+p.b.map((u,j)=>{
 if(!u)return ''
 const ks=specials(p,q,j)
 return '<section>'+finish(u.i)+(ks.length?ks.map(k=>B('fire:'+j+':'+k,k===3?'โจมตีผู้เล่น':pos[k]+' · '+C[q.b[k].i].n,'primary')).join(''):'<small>'+(p.burst?'ใช้แล้วในเทิร์นนี้':p.soul<4?'โซลยังไม่เต็ม':'ยูนิตนี้โจมตีไม่ได้')+'</small>')+'</section>'
 }).join('')+'</div>')
 break}
case 'fire':modal.close();move('ult',{j:i,k:j});break
case 'tech':{
let me=g.p[g.w]
if(unit>=0)skillDialog(unit)
else show('<h2>เลือกผู้ใช้สกิล</h2><p>ทั้งทีมใช้ได้ 1 สกิลต่อเทิร์น</p>'+me.b.map((u,j)=>u?B('source:'+j,pos[j]+' · '+C[u.i].n+'　'+skills(u.i).map(id=>rules[id][0]).join(' / '),'wide',u.ice):'').join(''))
break}
case 'source':skillDialog(i);break
case 'skill':modal.close();move('skill',{j:skillSource,h:i,k:j});break
case 'deselect':sel=unit=-1;battle();break
case 'log':show('<h2>เหตุการณ์ล่าสุด</h2>'+g.events.slice().reverse().map(e=>'<div>'+(e.w===g.w?'คุณ':'อีกฝ่าย')+' · '+(e.op==='end'?'จบเทิร์น':e.op==='quit'?'ออก':e.op==='skill'?rules[e.id][0]:e.op==='set'?'คว่ำเวท':(e.counter!=null?'ตอบโต้ '+wards[ward(e.counter)][0]+' • ':'')+C[e.i].n+((e.op==='hit'||e.op==='ult')?(e.op==='ult'?' ✧ ไม้ตาย → ':' → ')+(e.k===3?'ผู้เล่น −'+e.damage:C[e.victim].n+(e.dead?' ถูกทำลาย':' ป้องกันได้')):' ลงสนาม'))+'</div>').join(''));break
case 'quit':if(g.win!=null)leave();else if(confirm('ยอมแพ้และออกจากห้อง?'))move('quit');break
case 'leave':leave();break
case 'end':move('end');break
}})
modal.oncancel=()=>{if(g?.win!=null)leave()}
if(auth&&!invite){root.innerHTML='<h2>กำลังกลับเข้าห้อง…</h2>';poll(++watch)}
else if(!invite&&new URLSearchParams(location.search).has('gallery'))gallery()
else{home();if(invite)join()}
