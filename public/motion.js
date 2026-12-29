import {cards} from './game.js'
import {joints} from './joints.js'
import {special} from './burst.js'
import {rules} from './tactics.js'
const {sin,cos,PI,abs,min,max}=Math,TAU=2*PI
const clamp=x=>min(1,max(0,x)),step=t=>clamp(t)**2*(3-2*clamp(t)),pulse=(t,a,b,c)=>step((t-a)/(b-a))-step((t-b)/(c-b))
// Choreography: style, windup, airborne height, follow-through, strikes, arc angle.
const paths=[
 [1,.21,.15, .23,1,-.5],[0,.19,.28,.32,1,.8],[2,.29,.6,-.13,3,-.9],[0,.18,.1,.28,2,.2],
 [3,.22,.42,-.24,2,.9],[1,.28,.32,.13,1,-.7],[0,.24,.67,.36,1,.54],[2,.26,.34,-.17,4,.2],
 [3,.26,.62,.37,1,.53],[1,.24,.02,-.14,3,-1.1],[0,.15,.31,.22,3,-.7],[2,.21,.12,.07,2,.42],
 [0,.29,.04,.42,1,.1],[2,.22,.46,-.21,3,.86],[1,.19,.21,.11,5,-.54],[3,.24,.18,.26,2,-.15],
 [0,.28,.77,.4,1,1.19],[2,.24,.34,-.28,2,-.9],[3,.27,.74,.28,3,.62],[1,.21,.28,.24,4,-.4],
 [0,.2,.5,.3,2,1.04]]
const hues=[155,270,12,33,191,52,343,327,213,93,246,175,356,44,252,161,24,198,18,304]
const ranged=new Set([0,1,2,4,7,9,14,17,18,19])
export function profile(i){
 const c=cards[i],f=c.f,k=i<20?20:c.cell,j=joints[(i<20?20:f)*20+c.cell]
 let [style,wind,arc,lean,hits,angle]=paths[(k+f*3)%21]
 if(k===20)style=ranged.has(f)?1:0
 if(f===0&&[0,1,6,8].includes(k))style=1
 if([5,10,12].includes(f)&&k%3!==2)style=0
 return {i,f,k,j,style,wind,arc,lean,hits,angle,phase:i*2.39996,cycle:2.4+((i*37)%107)/88,tone:'hsl('+ (hues[f]+((k*9)%19)-9)+' 98% 68%)',tempo:1+(c.s-2)*.066+sin(i*1.7)*.063}
}
const images=new Map(),rigs=new Map()
let running=false
export function mount(parent=document){
 for(const el of parent.querySelectorAll('.sprite[data-unit]')){
  if(rigs.has(el))continue
  let i=+el.dataset.unit,p=profile(i),c=cards[i],url='/a'+c.sheet.slice(1)+'.webp'
  let img=images.get(url)
  if(!img){img=new Image();img.src=url;images.set(url,img)}
  const canvas=document.createElement('canvas')
  canvas.width=305;canvas.height=310;el.append(canvas)
  rigs.set(el,{p,img,ctx:canvas.getContext('2d'),x:c.cell%5*189,y:Math.floor(c.cell/5)*264})
 }
 if(!running&&rigs.size){running=true;requestAnimationFrame(loop)}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function loop(now){
 for(const [el,r] of rigs){
  if(!el.isConnected||el.closest('dialog:not([open])')){rigs.delete(el);continue}
  if(!r.img.naturalWidth)continue
  if(r.ready&&!r.anim&&(reduced.matches||now-r.last<15))continue
  if(!r.ready){r.ready=true;el.style.backgroundImage='none'}
  paint(r,now);r.last=now
 }
 if(rigs.size)requestAnimationFrame(loop);else running=false
}
// Each tether is a short articulated chain. Waves propagate from the root to the free end.
function streamer(ctx,x,y,length,width,root,clock,shade,tone,gust,hair){
 const n=10,L=[],R=[]
 let a=root
 for(let z=0;z<=n;z++){
  const t=z/n,rad=width*(hair?1-t*.98:1-.73*t)
  a=root+sin(clock-t*5.2)*(.11+t*.31)+cos(2*clock-t*7)*.1+t*(.25-gust*.8)
  L.push([x+sin(a)*rad,y+cos(a)*rad])
  R.push([x-sin(a)*rad,y-cos(a)*rad])
  x-=cos(a)*length/n;y+=sin(a)*length/n
 }
 ctx.beginPath();ctx.moveTo(...L[0]);for(let v of L)ctx.lineTo(...v)
 for(let v of R.reverse())ctx.lineTo(...v)
 ctx.closePath();ctx.fillStyle=shade;ctx.fill()
 ctx.lineWidth=1.65;ctx.strokeStyle='#10203966';ctx.stroke()
 ctx.beginPath();ctx.moveTo(...R[0]);for(let v of R)ctx.lineTo(...v)
 ctx.strokeStyle=hair?'#ffffff87':tone;ctx.lineWidth=hair?1.2:2;ctx.stroke()
}
function paint(r,now){
 const {ctx:g,p,img,x,y,anim}=r,[top,h,head,shoulder,hip,hair,fabric,animal,left,right]=p.j
 const t=anim?clamp((now-anim.start)/anim.duration):0,clock=now*.001,cycle=clock*TAU/p.cycle+p.phase
 const breath=sin(cycle)*.78+.22*sin(cycle*2-.7),wind=p.wind
 const gather=pulse(t,0,wind,.47),cast=pulse(t,wind,.48,.86),gust=cast+.43*gather
 let lean=sin(cycle+.4)*.017-gather*.125+cast*(anim?.ranged?.087:.168)+cast*sin(t*TAU*p.hits)*.048
 const rise=h*(.011*breath-.038*gather+.014*cast),waist=top+h*(animal?.61:.54)
 const neck=top+.195*h
 g.resetTransform();g.clearRect(0,0,305,310);g.translate(72,36)
 // Anchored feet and separate pelvis, chest and head elements share overlapping seams.
 function piece(a,b){a=max(0,a);b=min(264,b);if(b>a)g.drawImage(img,x,y+a,189,b-a,0,a,189,b-a)}
 const flow=clock*(3.4+(p.k%4)*.28)+p.phase
 g.save()
 g.translate(hip,waist-rise);g.rotate(lean*(animal?.44:1));g.translate(-hip,-waist)
 if(!animal){
  let back=shoulder-.045*h
  for(let z=0;z<2;z++)streamer(g,back,top+h*.26,h*(.42+.12*(p.i%3)-z*.13),h*(.039-z*.013),.87-.32*z,flow+z*.94,fabric,p.tone,gust,false)
  g.save();g.translate(head,neck);g.rotate(-lean*.65+.021*cos(cycle));g.translate(-head,-neck)
  if(p.f!==3||p.k%3!==2)for(let z=0;z<5;z++)streamer(g,head-.02*h,top+.106*h,h*(.2+.045*(p.i%4)+.055*sin(z)),h*.018,.19+.1*z,flow*1.26+z*.34,hair,p.tone,gust,true)
  piece(0,neck+5);g.restore()
  piece(neck-2,waist+min(18,h*.066))
 }else{
  streamer(g,hip,top+.43*h,.44*h,.033*h,.08,flow,fabric,p.tone,gust,false)
  piece(0,waist+11)
 }
 g.restore()
 piece(waist,264)
 if(anim&&t>=1)r.anim=null
}
function mark(g,f,x,y,s,a,tone){
 g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
 g.fillStyle=tone;g.strokeStyle='#fff';g.lineWidth=.105
 g.beginPath()
 switch(f){
 case 0:case 7:case 9:
  g.moveTo(-1,0);g.bezierCurveTo(-.4,-.9,.6,-.49,1,0);g.quadraticCurveTo(0,.94,-1,0);g.lineTo(.5,0);break
 case 1:case 6:case 10:
  g.arc(0,0,1,.65,5.64);g.bezierCurveTo(-.85,-.8,-.85,.8,.8,.59);break
 case 2:case 18:
  g.moveTo(-1.8,0);g.bezierCurveTo(-.38,.1,-.38,1.4,1,0);g.quadraticCurveTo(.1,-.88,-.6,-.53);g.lineTo(-.17,-.11);break
 case 5:case 3:case 15:
  g.moveTo(-1.9,.32);g.lineTo(.22,-.62);g.lineTo(.05,-.12);g.lineTo(1.6,-.21);g.lineTo(-.4,.52);g.lineTo(-.2,.08);break
 case 8:case 12:
  for(let j=-1;j<=1;j++){g.moveTo(-1,j*.46);g.quadraticCurveTo(0,j*.4-.45,1.5,j*.46);g.quadraticCurveTo(-.1,j*.46-.08,-1,j*.46)}break
 case 11:case 17:
  g.arc(0,0,1,0,TAU);g.moveTo(.6,0);g.arc(0,0,.6,0,PI,true);break
 case 4:case 16:case 19:
  g.moveTo(-1.3,0);g.lineTo(0,-.66);g.lineTo(1.3,0);g.lineTo(0,.66);break
 default:
  for(let l=0;l<10;l++){let r=l%2?.42:1.18;g.lineTo(cos(l*PI/5)*r,sin(l*PI/5)*r)}
 }
 g.closePath();g.fill();g.stroke();g.restore()
}
function light(g,x,y,r,color,alpha=1){
 if(r<1)return
 let glow=g.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,'white');glow.addColorStop(.23,color);glow.addColorStop(1,'transparent')
 g.save();g.globalAlpha*=clamp(alpha);g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
}
function ring(g,x,y,r,a,n,color){
 g.save();g.translate(x,y);g.rotate(a);g.strokeStyle=color;g.lineWidth=1.6
 for(let l=0;l<2;l++){g.beginPath();g.arc(0,0,r*(l?.8:1),0,TAU);g.stroke()}
 g.beginPath()
 for(let j=0;j<=n;j++){let theta=TAU*j*2/n;g.lineTo(r*cos(theta),r*sin(theta))}
 g.stroke();g.restore()
}
export function perform(host,el,dest,e){
 const rig=rigs.get(el)
 if(!rig||!dest)return 0
 const p=rig.p,{f,tone,angle,style,arc,wind,phase,hits}=p
 let a=el.getBoundingClientRect(),b=dest.getBoundingClientRect(),bounds=host.getBoundingClientRect()
 let fin=e.op==='ult',skill=e.op==='skill',far=skill||style===1||style===2
 let W=bounds.width,H=bounds.height,D=min(2,devicePixelRatio,1400/W),x=a.left+a.width/2-bounds.x,y=a.top+a.height*.51-bounds.y
 let X=b.left+b.width/2-bounds.x,Y=b.top+b.height*.52-bounds.y,dx=X-x,dy=Y-y,s=a.height,dir=dx<0?-1:1
 if(reduced.matches){dest.animate([{opacity:.6},{opacity:1}],180);return 180}
 const duration=Math.round((fin?1550:skill?840:685)*p.tempo)
 const layer=document.createElement('canvas')
 layer.width=W*D;layer.height=H*D;layer.className='actionFX';host.append(layer)
 const g=layer.getContext('2d'),start=performance.now()
 rig.anim={start,duration,ranged:far}
 const strikes=fin?min(8,hits+3):skill?2+e.id%3:hits
 let title,cut
 if(fin){
  cut=document.createElement('div');cut.className='cutin'
  let card=cards[e.i],cell=card.cell
  cut.style.cssText='--t:'+tone+';--x:'+cell%5*25+'%;--y:'+Math.floor(cell/5)*100/3+'%;--pic:url(/'+card.sheet+'.webp)'
  cut.innerHTML='<i></i>'
  host.append(cut)
  cut.animate([{opacity:0,translate:(dir*-26)+'% 0'},{opacity:1,translate:'0 0',offset:.26},{opacity:1,translate:(dir*4)+'% 0',offset:.74},{opacity:0,translate:(dir*38)+'% 0'}],{duration:duration*.405,fill:'forwards'})
 }
 if(fin||skill){
  title=document.createElement('div');title.className=fin?'techName burstName':'techName';title.style.setProperty('--t',tone)
  title.textContent=fin?special(e.i)[0]:rules[e.id][0]+' · '+cards[e.i].n;host.append(title)
  title.animate([{opacity:0,translate:'-68% 0'},{opacity:1,translate:'-50% 0',offset:.19},{opacity:1,translate:'-50% 0',offset:.7},{opacity:0,translate:'-39% 0'}],{duration,fill:'forwards'})
 }
 const center=.515
 const motion=(time,tx,ty,r)=>({offset:time,translate:'calc(-50% + '+tx+'px) '+ty+'px',rotate:r+'rad'})
 let reach=far?dir*s*.11:dx-dir*min(s*.39,abs(dx)*.18)
 el.style.zIndex='8'
 const flight=el.animate([
 motion(0,0,0,0),motion(wind,-dir*s*.12,s*.036,-.09*dir),
 motion(.38,reach*(style===3?.69:.43),(far?0:dy*.43)-s*arc*(skill?.48:fin?1.04:.71),p.lean*dir*.64),
 motion(center,reach,far?-s*.035:dy,p.lean*dir*.36),motion(.62,reach*.97,far?0:dy,0),
 motion(.80,reach*.34,(far?0:dy*.34)-s*.14,-.1*dir),motion(1,0,0,0)
 ].map((v,j)=>({...v,easing:['ease-in-out','ease-out','ease-in','ease-out','ease-out','ease-in-out','linear'][j]})),{duration})
 const impact=dest.querySelector('.sprite')||dest
 let struck=false
 function frame(now){
  if(!layer.isConnected||!el.isConnected){layer.remove();title?.remove();cut?.remove();return}
  const t=clamp((now-start)/duration),charge=pulse(t,0,wind,.51),blast=pulse(t,.475,.55,.98),spin=t*TAU+phase
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H)
  if(fin){
   g.fillStyle='rgba(4,6,24,'+.56*pulse(t,0,.18,1)+')';g.fillRect(0,0,W,H)
   g.strokeStyle=tone;g.lineWidth=1.3
   for(let z=0;z<37;z++){
    let a=z*2.4+phase,l=(1-(t*2+z*.38)%1)*W
    g.globalAlpha=.44*charge;g.beginPath();g.moveTo(X+l*cos(a),Y+l*sin(a));g.lineTo(X+l*.74*cos(a),Y+l*.74*sin(a));g.stroke()
   }
   g.globalAlpha=1
  }
  g.globalCompositeOperation='lighter'
  if(charge>0){
   g.globalAlpha=charge
   if(fin||skill)ring(g,x,y,s*(.28+.45*charge),spin,5+(p.k%4),tone)
   light(g,x,y,s*.48,tone,.52)
   for(let j=0;j<(fin?16:7);j++){
    let a=j*2.4+spin,l=s*(1.05-.81*charge)*(1+j%3*.1)
    mark(g,f,x+l*cos(a),y+l*sin(a),s*.05,a,tone)
   }
  }
  for(let j=0;j<strikes;j++){
   let q=clamp((t-wind-.14*j/strikes)/(.51-wind))
   if(q<=0||q>=1)continue
   let sign=j%2?-1:1,bend=(arc*.77+(j%3)*.22)*s*sign
   function point(v){
    if(fin){
     const delay=sin(PI*v),spiral=TAU*v+TAU*j/strikes,swirl=s*delay,az=j*2.399+phase
     switch(f){
     case 0:case 13:return [X+dir*(v-1)*s*(1+j*.4),Y-(1-v)*H*.68-bend*delay*.36]
     case 1:case 16:return [X+s*cos(az)*(1-v)*1.35,Y+(1-v)*H*.58]
     case 2:case 18:return [x+dx*v,y+dy*v+swirl*cos(spiral)*1.1]
     case 3:case 15:return [x+dx*v,y+dy*v-bend*delay*1.55]
     case 4:case 14:return [X+(1-v)*s*2*cos(az),Y*v-H*.09*(1-v)]
     case 5:return [X+s*(sin(PI*36*v+az)*.23+cos(az)*.65)*(1-v),Y*v]
     case 6:case 19:return [X+cos(spiral)*s*2.18*(1-v),Y+sin(spiral)*s*1.35*(1-v)]
     case 7:case 9:return [x+dx*v+swirl*.53*cos(spiral),y+dy*v+swirl*sin(spiral)]
     case 8:case 10:case 12:return [X+s*cos(az)*3.6*(1-v),Y+s*sin(az)*2*(1-v)]
     case 11:case 17:return [x+dx*v,y+dy*v+swirl*sin(spiral*2)*.57-swirl*.34]
     }
    }
    if(skill){
     let a=TAU*j/strikes+v*PI*(1+e.id%3),d=sin(v*PI)*(e.id%2?.78:.56)*s
     return [x+dx*v+cos(a)*d,y+dy*v+sin(a)*d]
    }
    let loft=sin(v*PI),r=style===3?loft*sin(TAU*v)*.35:0
    let wave=style===2||skill?sin(v*TAU+phase)*.24*s*loft:0
    return [x+dx*v+wave*dir,y+dy*v-bend*loft+s*r+(f===5?sin(v*54)*loft*s*.08:0)]
   }
   let [u,v]=point(q),[m,n]=point(max(0,q-.02))
   g.globalAlpha=1;g.lineCap='round'
   for(let l=0;l<2;l++){
    g.beginPath()
    for(let z=0;z<=14;z++)g.lineTo(...point(max(0,q-(14-z)*.018)))
    g.strokeStyle=l?'white':tone;g.lineWidth=(l?1.2:fin?8:4);g.globalAlpha=l?.95:.66;g.stroke()
   }
   light(g,u,v,s*(fin?.24:.14),tone);mark(g,f,u,v,s*(fin?.15:.083),Math.atan2(v-n,u-m),tone)
  }
  if(t>=.51&&!struck){
   struck=true
   if(impact!==el)impact.animate([{transform:'none'},{transform:'translate('+dir*s*.12+'px,-2px)',filter:'brightness(2)'},{transform:'translate(-2px,0)'},{transform:'none'}],270)
   if(e.dead)impact.animate([{opacity:1},{opacity:0,filter:'brightness(3)',translate:'-50% -22px'}],{duration:duration*.4,fill:'forwards'})
  }
  if(blast>0){
   const q=clamp((t-.48)/.51),radius=s*(fin?1.3:.75)
   g.globalAlpha=blast
   light(g,X,Y,radius*(1-q),tone,.77)
   if(skill||fin)ring(g,X,Y,radius*(.41+q),-spin,5+f%4,tone)
   for(let j=0;j<(fin?45:17);j++){
    const a=j*2.4+phase,l=(.38+.6*abs(sin(j*23+phase)))*radius*(1-(1-q)**3)
    mark(g,f,X+l*cos(a),Y+l*sin(a)+s*q*q*.37,s*(.028+j%3*.021),a+q*2,tone)
   }
   if(!skill)for(let j=0;j<min(strikes,4);j++){
    g.save();g.translate(X,Y);g.rotate(angle+j*2.1+q*.38)
    g.fillStyle=j%2?tone:'white';g.beginPath();g.moveTo(-radius,0)
    g.quadraticCurveTo(0,-radius*.3,radius,0);g.quadraticCurveTo(0,-radius*.16,-radius,0);g.fill();g.restore()
   }
   g.globalCompositeOperation='source-over'
   if(!skill){
    let label=e.damage?'−'+e.damage:e.dead?'BREAK':'BLOCK'
    g.font='italic 900 '+min(42,max(17,s*.34))+'px system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#091127';g.fillStyle='white'
    const ty=max(32,Y-s*(q*.55+.19))
    g.strokeText(label,X,ty);g.fillText(label,X,ty)
   }
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
  if(t<1)requestAnimationFrame(frame)
  else{flight.cancel();el.style.zIndex='';layer.remove();title?.remove();cut?.remove()}
 }
 requestAnimationFrame(frame);return duration
}
