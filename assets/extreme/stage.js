(()=>{
/* VOSS · home scroll stage (v6 · THE ART OF POKER).
   #orbit = 600svh with a sticky #sky: six states on one normalised timeline
   u = 0 póker online (planet) · 1 Texas Hold'em · 2 Pot Limit Omaha · 3 The Mathematics · 4 The Mind Game · 5 the book.
   This file owns the planet (2D canvas), chapter navigation, the hero / directory parallax, scene gating
   and the gold dust; artofpoker/aop.js owns the four poker scenes and their 3D (window.vossAOP.set). */
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],rad=Math.PI/180,tau=Math.PI*2,clip=v=>Math.max(0,Math.min(1,v)),smooth=v=>(v=clip(v),v*v*(3-2*v)),motion=matchMedia('(prefers-reduced-motion: reduce)');
const globe=$('#planet'),ctx=globe.getContext('2d');
const STATES=5;
function circle(c,r,fill,line,width=1){c.beginPath();c.arc(0,0,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}}
function gradient(c,r,colors){const g=c.createRadialGradient(0,0,0,0,0,r);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
const points=(window.vossLand||[]).map(([x,y])=>[x*rad,Math.sin(y*rad),Math.cos(y*rad)]);
ctx.translate(400,400);
const ocean=gradient(ctx,326,['#0b5c3a','#063c25','#032719','#042e1f','#007947']);
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,f)=>{a=hex(a);b=hex(b);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*f))+')'};
/* Emerald planet. k = progress online → Hold'em: the luminous orbits light up, contract towards the core
   and stretch into motion lines while the globe dims (the 3D cards take over from there). */
function planet(t,k=0){
 const lit=smooth(k/.25),pull=smooth((k-.18)/.62),dim=smooth((k-.35)/.5);
 ctx.clearRect(-400,-400,800,800);
 ctx.save();ctx.globalAlpha=1-dim;ctx.shadowBlur=32;ctx.shadowColor='#b8f467';circle(ctx,320,ocean,'#bdf16e',3);ctx.shadowBlur=0;
 ctx.globalAlpha=(1-dim)*.55;circle(ctx,327,null,'#b8f467',6);ctx.globalAlpha=1-dim;
 for(const [x,y,r] of points){const z=r*Math.cos(x+t);if(z<0)continue;const s=1.6+1.9*z+lit*.7;ctx.fillStyle=z>.68?mix('#ffd88a','#fff4d2',lit):mix('#b48f4c','#ffd88a',lit);ctx.fillRect(320*r*Math.sin(x+t),-320*y,s,s)}
 ctx.restore();
 for(let j=0;j<7;j++){
  const sc=1-pull*.86,ry=(90+15*j)*sc,rx=359*sc,spin=(.56*j+t*.3)+pull*(2.4+j*.35);
  ctx.save();ctx.rotate(spin);ctx.beginPath();ctx.ellipse(0,0,rx,ry,.25,-2.4,.97+pull*1.6);
  ctx.strokeStyle='rgba(235,201,129,'+((.32+.22*Math.sin(t*9+j*1.3))*(1-smooth((k-.75)/.25))+lit*.25)+')';ctx.lineWidth=1.5+pull*1.5;ctx.stroke();
  ctx.rotate(.25);let angle=(t*5+j)%3.3-2.4;ctx.translate(rx*Math.cos(angle),ry*Math.sin(angle));ctx.shadowBlur=14;ctx.shadowColor='#ffd88a';circle(ctx,4,'#fff7ce');ctx.restore()
 }
}
/* R5: scenes load their photos and canvases only when they come within ~1 screen; nothing below the hero
   downloads before the hero is ready (voss:hero-ready from signature.js, 6 s cap) unless it is already on screen. */
{const heroReady=new Promise(r=>{if(window.__vossHeroReady)return r();addEventListener('voss:hero-ready',r,{once:true});setTimeout(r,6000)});
const wake=t=>{t.classList.add('sx-near');if(t.id==='orbit')dispatchEvent(new Event('voss:orbit-near'))};
const near=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;near.unobserve(e.target);const b=e.boundingClientRect;if(b.top<innerHeight&&b.bottom>0)wake(e.target);else heroReady.then(()=>wake(e.target))}),{rootMargin:'100% 0px'});['#directorio','#orbit'].forEach(q=>{const e=$(q);e&&near.observe(e)})}
/* CSS loops of a scene that is off screen are paused */
{const idle=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('sx-idle',!e.isIntersecting)),{rootMargin:'20% 0px'});
['.live-hero','#directorio','#orbit'].forEach(q=>{const e=$(q);e&&idle.observe(e)})}
const scenes=all('#chapters a'),sky=$('#sky'),orbit=$('#orbit'),hero=$('.live-hero'),dir=$('#directorio'),show=$('#show'),space=$('.space');
/* gold dust: 38 motes on desktop, 14 on phones, none on limited devices */
const phoneUI=matchMedia('(max-width:940px)').matches,weakUI=(navigator.deviceMemory&&navigator.deviceMemory<4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4);
for(let i=0,n=phoneUI?(weakUI?0:14):38;i<n;i++){let d=document.createElement('i');const size=1+Math.random()*2;d.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(6+Math.random()*9)+'s';$('.dust').append(d)}
const set=(e,k,v)=>e.style.setProperty('--'+k,v);
let dirty=true,last=-1,pos=0,old='',frame=0,origin=0,inView=false;
function update(){
 const h=sky.offsetHeight,y=orbit.getBoundingClientRect().top;
 pos=clip(-y/(STATES*h))*STATES;
 const m=motion.matches?0:1,u=motion.matches?Math.round(pos):pos;
 inView=y<innerHeight&&y>-orbit.offsetHeight;
 /* chapters: 0 ONE BOARD · 1 directorio · 2 póker online · 3 estrategia · 4 libro */
 const stop=y-h*.48>0?((y-h)<h*.48?1:0):u<.5?2:u<4.5?3:4;
 if(old!==String(stop)){old=String(stop);scenes.forEach((el,j)=>j===stop?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current'))}
 set(hero,'zoom',1.03+m*clip(scrollY/h)*.52);
 {const p=Math.max(-1,Math.min(1,(y-h)/h))*m;set(dir,'shift',-p*8+'%');set(dir,'tilt',-12+36*p+'deg');set(dir,'rise',-p*60+'px')}
 /* online → Hold'em: the planet contracts and hands over to the cards */
 const k=clip((u-.08)/.62),out=smooth((u-.12)/.33);
 set(sky,'ruby',smooth((u-.3)/.5));                       /* fades the emerald nebula (signature.css) */
 space.style.opacity=1-out;space.inert=out>.6;space.style.transform='translateY('+(-out*85*m)+'px)';
 globe.style.opacity=1-smooth((u-.45)/.4);globe.style.transform='scale('+(.98+k*.12+clip(y/h)*m*.7)+')';
 const hExit=clip(scrollY/hero.offsetHeight)*m;
 hero.style.transform='translateY('+(hExit*190)+'px)';
 hero.style.opacity=1-smooth((hExit-.44)/.56);
 const leaving=clip(-(y-h)/h)*m;
 dir.style.transform='translateY('+(leaving*h*.33)+'px)';dir.style.opacity=1-smooth(leaving);
 if(window.vossAOP)vossAOP.set(u,inView,motion.matches,h);
 origin=y;dirty=false
}
function tick(t){
 frame=0;const redraw=dirty;if(dirty)update();
 if(inView){
 const time=motion.matches?0:t*.0001;
 if(pos<.95&&(redraw||t-last>40)){planet(1.43+time+pos*.9,clip((pos-.08)/.62));last=t}
 if(!motion.matches&&pos<.95)frame=requestAnimationFrame(tick)
 }}
function schedule(){dirty=true;if(!frame)frame=requestAnimationFrame(tick)}
['scroll','resize','pageshow'].forEach(k=>window.addEventListener(k,schedule,{passive:true}));motion.addEventListener('change',schedule);
hero.addEventListener('pointermove',e=>{if(!motion.matches)set(hero,'light',(e.clientX/innerWidth-.5)*12+'px')});
schedule();
})();
