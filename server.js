import http from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {randomBytes,randomInt} from 'node:crypto'
import {game,act,bot} from './engine.js'
import {valid,preset} from './public/game.js'
const rooms=new Map(),rate=new Map(),files=new Map()
for(let f of readdirSync('public'))files.set('/'+f,readFileSync('public/'+f))
const key=()=>randomBytes(24).toString('hex')
function state(r,w){
let g=r.g
if(!g)return {code:r.code,w,waiting:true,v:0}
return {...g,code:r.code,w,bot:r.bot,now:Date.now(),p:g.p.map((x,i)=>({...x,trap:i===w?x.trap:x.trap==null?null:true,d:x.d.length,h:i===w?x.h:x.h.length}))}
}
function send(res,x,status=200){if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(x))}}
function notify(r){for(let cb of [...r.pending])cb()}
function step(r,w,m){if(!act(r.g,w,m))return false
r.next=Date.now()+(m.op==='ult'?1780:990);notify(r);return true}
setInterval(()=>{let now=Date.now()
for(let [code,r] of rooms){
if(now-r.seen>1200000){rooms.delete(code);continue}
let g=r.g;if(!g||g.win!==null)continue
if(g.until<=now){let w=g.a;step(r,w,{op:++r.idle[w]>=2?'quit':'end'})}
else if(r.bot&&g.a===1&&now>=r.next)step(r,1,bot(g))
}},250).unref()
setInterval(()=>rate.clear(),60000).unref()
http.createServer(async(req,res)=>{
try{
let url=req.url.split('?')[0]
if(url==='/healthz')return send(res,{ok:true})
if(url!=='/api'){
if(url==='/')url='/index.html'
if(!files.has(url))return send(res,{},404)
res.setHeader('Content-Type',{'webp':'image/webp','js':'text/javascript','html':'text/html','css':'text/css'}[url.split('.').pop()])
res.setHeader('Cache-Control',url.endsWith('webp')?'public,max-age=86400':'no-cache')
return res.end(files.get(url))}
if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return send(res,{},400)
let raw='';req.setEncoding('utf8');for await(let s of req){raw+=s;if(raw.length>4096)return send(res,{},413)}
let {op,code,token,name,l,d,v,h,j,k,ai}=JSON.parse(raw)
let fail=error=>send(res,{error},400),r=rooms.get(code)
if(['create','bot','join'].includes(op)){
let ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1)
rate.set(ip,(rate.get(ip)||0)+1)
if(rate.get(ip)>50||rooms.size>=1500&&op!=='join')return fail('ลองใหม่อีกสักครู่')
if(!valid(l,d))return fail('เด็คไม่ถูกต้อง')
let p={l,d,name:String(name||'Duelist').replace(/[^a-zA-Z0-9 ก-๙_-]/gu,'').trim().slice(0,16)||'Duelist'}
if(op==='join'){
if(!r||r.g)return fail('ไม่พบห้องว่างตามรหัสนี้')
r.tokens.push(key());r.g=game(r.host,p);notify(r)
}else{
do{code=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')}while(rooms.has(code))
r={code,host:p,tokens:[key()],bot:op==='bot',idle:[0,0],pending:new Set(),next:Date.now()+1300,seen:Date.now()}
if(r.bot){let b=Number.isInteger(ai)&&ai>=0&&ai<20?ai:randomInt(20);r.g=game(p,{l:b,d:preset(b),name:'CPU'})}
rooms.set(code,r)}
let w=op==='join'?1:0
return send(res,{...state(r,w),token:r.tokens[w]})}
let w=r?.tokens.indexOf(token)
if(w==null||w<0)return fail('ห้องหมดอายุ')
r.seen=Date.now()
if(op==='cancel'&&!r.g){rooms.delete(code);return send(res,{})}
if(op==='sync'){
if(v===(r.g?.v||0)&&r.pending.size<6){
let cb=()=>{clearTimeout(t);r.pending.delete(cb);send(res,state(r,w))},t=setTimeout(cb,15000)
r.pending.add(cb);res.on('close',()=>{clearTimeout(t);r.pending.delete(cb)});return}
}else if(r.g&&(v===r.g.v||op==='quit')){
if(step(r,w,{op,h,j,k}))r.idle[w]=0
}
return send(res,state(r,w))
}catch{send(res,{error:'คำขอไม่ถูกต้อง'},400)}
}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Soulbound ready'))
