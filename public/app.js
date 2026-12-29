import {leaders as L,cards as C,preset,valid,stats,count,cost,targets,legal} from './game.js'
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal'),ls=localStorage,ss=sessionStorage
let l=+ls.leader||0,custom=JSON.parse(ls.custom||'false'),d=custom?JSON.parse(ls.deck):preset(l),name=ls.name||'',invite=new URLSearchParams(location.search).get('room')||'',ai=-1
let g,auth=JSON.parse(ss.room||'null'),sel=-1,unit=-1,lock=false,last,skew=0,watch=0,filter='all',editing=false
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const B=(a,t,c='',dis=false)=>'<button class="'+c+'" data-a="'+a+'" '+(dis?'disabled':'')+'>'+t+'</button>'
const style=i=>'style="--x:'+((i%4)*100/3)+'%;--y:'+(Math.floor(i%20/4)*25)+'%"'
const art=i=>'<div class="art" '+style(i)+'></div>'
const sprite=i=>'<div class="sprite" '+style(i)+'></div>'
const logo='<div class="logo"><span>✦</span> SOULBOUND</div>'
const statsLine=(a,c,d)=>'<span class="atk">⚔ '+a+'000</span> <b>◆ '+c+'</b> <span class="def">⬟ '+d+'000</span>'
function card(i){let r=C[i];return '<div class="card '+(i>=20?'spell':'')+'">'+art(i)+'<strong>'+(r.s||'✧')+'</strong><em>'+r.k+' ♦</em><div class="caption"><b>'+r.n+'</b><small>'+(r.s?statsLine(r.a,r.c,r.d):'เวทมนตร์')+'</small></div></div>'}
function toast(t){$('#toast').innerText=t;clearTimeout(last);last=setTimeout(()=>$('#toast').innerText='',2800)}
function show(s){modal.innerHTML=B('close','×','close')+s;if(!modal.open)modal.showModal()}
function info(i,extra=''){let r=C[i];show('<div class="info">'+card(i)+'<section><small>SOULBOUND / '+(r.s?'ยูนิต • ขนาด '+r.s:'เวทมนตร์')+'</small><h2>'+r.n+'</h2><b>ค่าร่ายพื้นฐาน '+r.k+' เกจ</b><p>'+r.t+'</p>'+extra+'</section></div>')}
function save(){ls.leader=l;ls.custom=custom;if(custom)ls.deck=JSON.stringify(d)}
function home(){
editing=false;document.body.className='home';root.innerHTML='<header>'+logo+'<div>'+B('help','วิธีเล่น')+B('full','⛶')+'</div></header><div class="hero"><section><small>DECK '+String(l+1).padStart(2,'0')+' / 20　 •　'+(custom?'จัดเอง':'เด็คเริ่มต้น')+'</small><h1>'+L[l][0]+'</h1><p><b>'+L[l][1]+'　</b>'+L[l][2]+'</p><div class="bar"><input id="name" maxlength="16" placeholder="ชื่อผู้เล่น" value="'+esc(name)+'">'+B('edit','จัดเด็ค · '+d.length+'/20')+'</div><div class="bar">'+B('create','สร้างห้อง','primary')+B('join','เข้าห้อง')+B('practice','ฝึกกับบอต')+'</div></section><aside>'+B('prev','‹')+'<div class="stack">'+card((l+1)%20)+card(l+20)+B('info:'+l,card(l))+'</div>'+B('next','›')+'</aside></div><footer><div class="striphead"><b>เลือกเด็คเริ่มต้น</b><small>20 DECKS　 ‹　›</small></div><div class="rail">'+L.map(([n],i)=>B('pick:'+i,art(i)+'<b>'+n+'</b>',i===l&&!custom?'current':'')).join('')+'</div></footer>'
$('#name').oninput=e=>ls.name=name=e.target.value
let el=$('.rail').children[l];$('.rail').scrollLeft=el.offsetLeft-$('.rail').clientWidth/2+el.clientWidth/2
$('.rail').onwheel=e=>{if(e.deltaY){e.preventDefault();$('.rail').scrollLeft+=e.deltaY}}
}
function select(i){if(custom&& !confirm('ใช้เด็คเริ่มต้นแทนเด็คที่กำลังเลือกอยู่? เด็คจัดเองยังเปิดจากหน้าจัดเด็คได้'))return
l=(i+20)%20;custom=false;d=preset(l);save();home()}
let backup
function editor(){
editing=true;let scroll=$('.pool')?.scrollTop||0,y=$('.list')?.scrollTop||0
document.body.className='editor'
root.innerHTML='<header>'+B('back','‹ กลับ')+'<select id="leader">'+L.map(([n],i)=>'<option value="'+i+'" '+(i===l?'selected':'')+'>ผู้นำ · '+n+'</option>').join('')+'</select>'+B('save','บันทึก '+d.length+'/20','primary',!valid(l,d))+'</header><div class="build"><section><div class="filters">'+['ทั้งหมด','ยูนิต','เวท'].map((n,i)=>B('filter:'+i,n,['all','unit','spell'][i]===filter?'current':'')).join('')+'</div><div class="pool">'+C.filter(r=>filter==='all'||(filter==='unit')===!!r.s).map(({i})=>'<div>'+B('info:'+i,card(i),'bare')+B('add:'+i,'+ เพิ่ม　'+d.filter(x=>x===i).length+'/3','wide',d.length>=20||d.filter(x=>x===i).length===3)+'</div>').join('')+'</div></section><section><p>'+L[l][2]+'</p><small>ยูนิต '+d.filter(i=>i<20).length+' / ขั้นต่ำ 8 • ซ้ำได้ 3</small><div class="filters">'+B('clear','ล้าง')+B('reset','ตั้งต้น')+B('load','โหลดที่บันทึก','',!ls.saved)+'</div><div class="list">'+[...new Set(d)].map(i=>B('remove:'+i,C[i].n+' ×'+d.filter(x=>x===i).length+'　−','wide')).join('')+'</div></section></div>'
$('#leader').onchange=e=>{l=+e.target.value;editor()};$('.pool').scrollTop=scroll;$('.list').scrollTop=y
}
async function api(op,data={}){let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,op,...data}),signal:AbortSignal.timeout(23000)});if(!r.ok&&r.status!==400)throw Error('กำลังเชื่อมต่ออีกครั้ง');let x=await r.json();if(x.error)throw Error(x.error);return x}
function leave(){watch++;auth=null;delete ss.room;g=null;sel=unit=-1;modal.close();home()}
async function enter(op){
if(lock)return;lock=true
try{let code=$('#code')?.value.trim().toUpperCase();ai=+($('#ai')?.value??-1)
toast('กำลังเชื่อมต่อ…');let x=await api(op,{code,name,l,d,ai})
auth={token:x.token,code:x.code};ss.room=JSON.stringify(auth);modal.close();history.replaceState({},'','/');invite='';toast('');update(x);poll(++watch)
}catch(e){toast(e.message);if(modal.open)$('#error').innerText=e.message}finally{lock=false}}
async function poll(id){while(auth&&id===watch&&g?.win==null){
try{let x=await api('sync',{v:g?.v??-1});if(id===watch)update(x)}
catch(e){if(id!==watch)return;if(e.message==='ห้องหมดอายุ'){leave();toast(e.message);return}toast('กำลังเชื่อมต่อใหม่…');await new Promise(r=>setTimeout(r,1600))}}}
async function move(op,data={}){if(lock||!g)return;lock=true;let id=watch
try{let x=await api(op,{v:g.v,...data});if(id===watch){if(op==='cancel'&&!x.code)return leave();update(x)}}catch(e){toast(e.message)}finally{lock=false}}
function update(x){
if(g&&x.v<=g.v)return
skew=(x.now||Date.now())-Date.now()
let old=g;g=x;sel=unit=-1
if(g.waiting){document.body.className='waiting';root.innerHTML='<section class="box">'+logo+'<p>รอเพื่อนเข้าห้อง</p><h1>'+g.code+'</h1>'+B('share','คัดลอกลิงก์','primary')+B('cancel','ยกเลิก')+'</section>';return}
if(old&&!old.waiting&&modal.open&&!$('#rules'))modal.close()
battle()
if(old&&!old.waiting)for(let e of x.events.filter(e=>e.v>old.v))animate(e)
}
function face(p,w,can){return B('leader:'+w,art(p.l)+'<div><b>'+esc(p.name)+' · '+L[p.l][0]+'</b><br><strong>♥ '+Math.max(0,p.hp)+'</strong>　<span class="atk">♦ '+p.g+'</span>　▤ '+(Array.isArray(p.h)?p.h.length:p.h)+'　◈ '+p.d+(p.poison?' ☠'+p.poison:'')+'<div class="hp" style="width:'+Math.max(0,p.hp/15*100)+'%"></div></div>','face '+(can?'target':''))}
function row(p,w,opp,can){
return '<div class="row '+(opp?'enemy':'ally')+'">'+(opp?[2,1,0]:[0,1,2]).map(j=>{
let u=p.b[j],go=opp?can.includes(j):sel>=0&&legal(p,p.h[sel],j)
let txt=u?sprite(u.i)+'<div class="numbers">'+statsLine(...stats(p,j))+'</div><div class="badges">'+(u.sh?'⬟':'')+(u.ice?' ❄':'')+(u.done?' ✓':'')+'</div>':'<div class="empty">＋</div>'
return B('slot:'+w+':'+j,'<div class="pad"></div>'+txt,'slot s'+w+j+(go?' target':'')+(!opp&&unit===j?' selected':'')+(u?.done?' tired':''))
}).join('')+'</div>'}
function battle(){
document.body.className='battle'
let {w,a,p,code,turn,win}=g,me=p[w],foe=p[1-w],mine=w===a&&win===null,can=unit<0?[]:targets(me,foe,unit)
let scroll=$('.hand')?.scrollLeft||0
let hint=!mine?'รอคู่ต่อสู้':sel>=0?'เลือกแท่นลง '+C[me.h[sel]].n:unit>=0?'เลือกเป้าหมายสีส้ม':'เลือกการ์ด หรือแตะยูนิตเพื่อโจมตี'
root.innerHTML='<div class="stage">'+face(foe,1-w,can.includes(3))+face(me,w,false)+'<div class="tools">'+B('help','?')+B('full','⛶')+B('quit','ออก')+'</div><div class="turn"><small>'+code+' · TURN '+turn+'</small><br>'+(mine?'ตาคุณ':'ตาคู่แข่ง')+' <span id="clock"></span></div>'+row(foe,1-w,true,can)+row(me,w,false,[])+'<div class="commands">'+B('log','ประวัติ')+B('end','จบเทิร์น','primary',!mine)+'</div><div class="hint">'+hint+'　·　SIZE '+count(me)+'/3</div><div class="hand">'+me.h.map((i,h)=>B('hand:'+h,card(i),'bare '+(h===sel?'selected':'')+(cost(me,i)>me.g?'dim':''))).join('')+'</div></div>'
$('.hand').scrollLeft=scroll;tick()
if(win!==null){modal.close();setTimeout(()=>{if(g?.win!=null)show('<center><small>TURN '+turn+'</small><h1>'+(win===w?'ชัยชนะ':'พ่ายแพ้')+'</h1>'+B('leave','กลับล็อบบี้','primary')+'</center>')},650)}
}
function tick(){if($('#clock')&&g)$('#clock').innerText=Math.max(0,Math.ceil((g.until-Date.now()-skew)/1000))+'s'}
setInterval(tick,500)
function animate(e){
let src=$('.s'+e.w+e.j+' .sprite')
if(e.op==='play'){if(e.i<20)src?.animate([{opacity:0,transform:'translateY(-80px) scale(.2)'},{opacity:1,transform:'none'}],440);toast(C[e.i].n+' · '+C[e.i].t)}
if(e.op!=='hit'||!src)return
let dest=e.k===3?document.querySelectorAll('.face')[e.w===g.w?0:1]:$('.s'+(1-e.w)+e.k)
let a=src.getBoundingClientRect(),b=dest.getBoundingClientRect(),dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height/2-a.y-a.height/2
let clone=src.parentNode.cloneNode(true);clone.className='flight '+(e.w===g.w?'':'reverse');clone.innerHTML=sprite(e.i);document.body.append(clone)
Object.assign(clone.style,{left:a.x+'px',top:a.y+'px',width:a.width+'px',height:a.height+'px'})
src.style.visibility='hidden'
clone.animate(['translate(0,0)','translate('+dx*.38+'px,'+(dy*.5-46)+'px) scale(1.22)','translate('+dx*.88+'px,'+dy*.88+'px) rotate(14deg)','translate(0,0)'].map((transform,i)=>({transform,offset:[0,.24,.48,1][i]})),{duration:610,easing:'ease-in-out'}).finished.then(()=>{clone.remove();src.style.visibility=''})
if(e.dead){dest.insertAdjacentHTML('beforeend',sprite(e.victim));let ghost=dest.lastChild;ghost.animate([{opacity:1},{opacity:1,offset:.45},{opacity:0,filter:'brightness(4)',transform:'translateY(-35%)'}],600).finished.then(()=>ghost.remove())}
setTimeout(()=>{let fx=document.createElement('div');fx.className='impact';fx.textContent=e.damage?'−'+e.damage:e.dead?'BREAK':'BLOCK';fx.style.left=b.x+b.width/2+'px';fx.style.top=b.y+b.height/2+'px';document.body.append(fx);setTimeout(()=>fx.remove(),540)
dest.animate([{translate:'-6px'},{translate:'7px'},{translate:'0px'}],200)},270)}
function join(){show('<h2>เข้าห้องเพื่อน</h2><input id="code" placeholder="รหัส 6 ตัว" maxlength="6" value="'+esc(invite)+'">'+B('go','เข้าร่วม','primary')+'<p id="error"></p>')}
document.addEventListener('click',async ev=>{
let el=ev.target.closest('[data-a]');if(!el)return
let [op,x,y]=el.dataset.a.split(':'),i=+x,j=+y
switch(op){
case 'close':modal.close();if(g?.win!=null)leave();break
case 'full':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('อุปกรณ์นี้ไม่รองรับเต็มจอ')}break
case 'help':show('<section id="rules"><h2>วิธีดวล</h2><p>เริ่ม 15 ชีวิต • 3 เกจ • จั่ว 5 ใบ<br>ต้นเทิร์นถัดไป +2 เกจ (สูงสุด 10) จั่ว 1 ใบ หากเริ่มเทิร์นโดยไม่มีไพ่ให้จั่วจะแพ้</p><p>แตะไพ่แล้วเลือกแท่น ขนาดรวมไม่เกิน 3 ลงทับได้โดยส่งตัวเดิมลงสุสาน เวทมีผลทันทีเมื่อยืนยัน</p><p>แตะยูนิตของเราแล้วเลือกเป้าหมาย หาก ⚔ โจมตี ≥ ⬟ ป้องกัน จะทำลายอีกฝ่าย ถ้าช่องกลางว่าง แตะรูปผู้เล่นเพื่อหักชีวิตตาม ◆ คริ</p><p>โจมตีได้ทันทีเทิร์นละครั้ง เกราะกันการทำลายได้ 1 ครั้ง ❄ งดโจมตี 1 เทิร์น ช่องแรกนับจากซ้ายเจ้าของ</p><p>แตะรูปผู้เล่นเพื่อดูสกิลผู้นำ • เทิร์นละ 90 วินาที หมดเวลา 2 ตาติดกันจะแพ้ • เล่นแนวนอนเพื่อเห็นสนามครบ</p></section>');break
case 'info':info(i);break
case 'pick':select(i);break
case 'next':select(l+1);break
case 'prev':select(l-1);break
case 'edit':backup={l,d:[...d]};editor();break
case 'back':l=backup.l;d=backup.d;home();break
case 'save':if(valid(l,d)){custom=true;save();ls.saved=JSON.stringify({l,d});home()}break
case 'load':({l,d}=JSON.parse(ls.saved));editor();break
case 'reset':d=preset(l);editor();break
case 'clear':d=[];editor();break
case 'filter':filter=['all','unit','spell'][i];editor();break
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
info(r,B('use:'+i,g.a!==g.w?'รอตาคุณ':!ok?'เกจไม่พอ':(r<20?'เลือกแท่น':'ใช้เวท')+' · '+cost(p,r)+' เกจ','primary',!ok));break}
case 'use':modal.close();unit=-1;if(g.p[g.w].h[i]>=20)move('play',{h:i});else{sel=i;battle()}break
case 'slot':{
let p=g.p[g.w],q=g.p[1-g.w],u=g.p[i].b[j]
if(i!==g.w&&unit>=0&&targets(p,q,unit).includes(j)){move('hit',{j:unit,k:j});break}
if(i===g.w&&sel>=0){
if(!legal(p,p.h[sel],j)){toast('ขนาดรวมเกิน 3');break}
if(u&&!confirm('ส่ง '+C[u.i].n+' ลงสุสานเพื่อลงแทน?'))break
move('play',{j,h:sel});break}
if(!u)break
if(i===g.w&&g.w===g.a&&targets(p,q,j).length&&unit!==j){unit=j;sel=-1;battle()}
else{unit=sel=-1;battle();info(u.i,statsLine(...stats(g.p[i],j)))}
break}
case 'leader':if(i!==g.w&&unit>=0&&targets(g.p[g.w],g.p[i],unit).includes(3))move('hit',{j:unit,k:3})
else{let p=g.p[i];show('<h2>'+L[p.l][0]+'</h2><p>'+L[p.l][2]+'</p><b>สุสาน '+p.y.length+' ใบ</b><p>'+p.y.map(i=>C[i].n).join(' • ')+'</p>')}break
case 'log':show('<h2>เหตุการณ์ล่าสุด</h2>'+g.events.slice().reverse().map(e=>'<div>'+(e.w===g.w?'คุณ':'อีกฝ่าย')+' · '+(e.op==='end'?'จบเทิร์น':e.op==='quit'?'ออก':C[e.i].n+(e.op==='hit'?' → '+(e.damage?'ผู้เล่น −'+e.damage:C[e.victim].n+(e.dead?' ถูกทำลาย':' ป้องกันได้')):' ลงสนาม'))+'</div>').join(''));break
case 'quit':if(g.win!=null)leave();else if(confirm('ยอมแพ้และออกจากห้อง?'))move('quit');break
case 'leave':leave();break
case 'end':move('end');break
}})
modal.oncancel=()=>{if(g?.win!=null)leave()}
if(auth&&!invite){root.innerHTML='<h2>กำลังกลับเข้าห้อง…</h2>';poll(++watch)}
else{home();if(invite)join()}
