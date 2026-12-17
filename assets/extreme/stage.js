(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],rad=Math.PI/180,tau=Math.PI*2,clip=v=>Math.max(0,Math.min(1,v)),smooth=v=>(v=clip(v),v*v*(3-2*v)),motion=matchMedia('(prefers-reduced-motion: reduce)');
const globe=$('#planet'),ctx=globe.getContext('2d'),wheel=$('#wheel'),disc=$('#wheel canvas'),w=disc.getContext('2d');
const nums=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
function circle(c,r,fill,line,width=1){c.beginPath();c.arc(0,0,r,0,tau);if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}}
function gradient(c,r,colors){const g=c.createRadialGradient(0,0,0,0,0,r);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
const gold=['#fff8cb','#b37428','#fce3a2','#603315','#ffcc68','#401701','#ffecac'];
/* R5: the 1024² roulette is painted when the casino scene approaches, not at page load. */
let wheelPainted=false;function paintWheel(){if(wheelPainted)return;wheelPainted=true;
w.translate(512,512);
circle(w,510,gradient(w,510,gold),'#f1ca73',4);
circle(w,485,gradient(w,485,['#541300','#8c481c','#33100d','#af592b','#350b02']),'#3e0f06',7);
for(let r=438;r<484;r+=5)circle(w,r,null,'#f3ab5a44',1.4);
w.font='bold 37px Georgia';w.textAlign='center';const a=tau/37;
nums.forEach((n,i)=>{w.beginPath();w.moveTo(0,0);w.arc(0,0,425,-Math.PI/2-a/2,-Math.PI/2+a/2);w.fillStyle=i===0?'#038156':i%2?'#c20927':'#101119';w.fill();w.strokeStyle='#efc778';w.lineWidth=3;w.stroke();w.fillStyle='#fff6d1';w.fillText(n,0,-374);w.rotate(a)});
[427,354,308].forEach(r=>circle(w,r,null,'#f4c568',7));
circle(w,302,gradient(w,302,['#1a0802','#930d16','#440401','#390b01','#9b4718','#230800']),'#271109',12);
for(let i=0;i<8;i++){w.fillStyle='#eeb65f';w.fillRect(-7,-261,14,127);w.rotate(tau/8)}
circle(w,154,gradient(w,154,gold),'#ffd89d',4);circle(w,93,'#1b0c08','#fff0a9',5);circle(w,64,gradient(w,64,gold));
}
const points=(window.vossLand||[]).map(([x,y])=>[x*rad,Math.sin(y*rad),Math.cos(y*rad)]);
ctx.translate(400,400);
const ocean=gradient(ctx,326,['#0b5c3a','#063c25','#032719','#042e1f','#007947']);
/* Extreme 6.0: emerald planet + protected transition phases (k = progress #red→#casino). */
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,f)=>{a=hex(a);b=hex(b);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*f))+')'};
const segs=['#038156'].concat(nums.slice(1).map((n,i)=>i%2?'#101119':'#c20927'));
function planet(t,k=0){
 const lit=smooth((k-.08)/.12),align=smooth((k-.22)/.18),champ=smooth((k-.42)/.13),seg=smooth((k-.58)/.12);
 ctx.clearRect(-400,-400,800,800);ctx.shadowBlur=32+14*champ;ctx.shadowColor=mix('#b8f467','#e7c88c',champ);circle(ctx,320,ocean,mix('#bdf16e','#f3d79a',champ),3);ctx.shadowBlur=0;
 ctx.save();ctx.globalAlpha=.55;circle(ctx,327,null,mix('#b8f467','#e7c88c',champ),6);ctx.restore();
 for(const [x,y,r] of points){const z=r*Math.cos(x+t);if(z<0)continue;const s=1.6+1.9*z+lit*.7;ctx.fillStyle=z>.68?mix('#ffd88a','#fff4d2',lit):mix('#b48f4c','#ffd88a',lit);ctx.fillRect(320*r*Math.sin(x+t),-320*y,s,s)}
 if(seg>0){const a=tau/37;ctx.save();ctx.rotate(t*.8);ctx.globalAlpha=seg*.9;for(let i=0;i<37;i++){ctx.beginPath();ctx.arc(0,0,352,-Math.PI/2-a/2,-Math.PI/2+a/2);ctx.arc(0,0,328,-Math.PI/2+a/2,-Math.PI/2-a/2,true);ctx.closePath();ctx.fillStyle=segs[i];ctx.fill();ctx.strokeStyle='#efc778';ctx.lineWidth=1.5;ctx.stroke();ctx.rotate(a)}ctx.restore()}
 for(let j=0;j<7;j++){
  const ry=(90+15*j)*(1-align)+359*align;
  ctx.save();ctx.rotate((.56*j+t*.3)*(1-align)+t*.3*align);ctx.beginPath();ctx.ellipse(0,0,359,ry,.25*(1-align),-2.4,.97);ctx.strokeStyle='rgba(235,201,129,'+(.32+.22*Math.sin(t*9+j*1.3))+')';ctx.lineWidth=1.5;ctx.stroke();
  ctx.rotate(.25*(1-align));let angle=(t*5+j)%3.3-2.4;ctx.translate(359*Math.cos(angle),ry*Math.sin(angle));ctx.shadowBlur=14;ctx.shadowColor='#ffd88a';circle(ctx,4,'#fff7ce');ctx.restore()
 }
}
/* R5: scenes load their photos (CSS, gated by .sx-near) and canvases only when they come within ~1 screen. */
/*     Nothing below the hero downloads before the hero is ready (voss:hero-ready from signature.js, 6 s cap), unless the visitor is already looking at that scene. */
{const heroReady=new Promise(r=>{if(window.__vossHeroReady)return r();addEventListener('voss:hero-ready',r,{once:true});setTimeout(r,6000)});
const wake=t=>{t.classList.add('sx-near');if(t.id==='orbit'){if(window.requestIdleCallback)requestIdleCallback(paintWheel,{timeout:800});else setTimeout(paintWheel,60)}};
const near=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;near.unobserve(e.target);const b=e.boundingClientRect;if(b.top<innerHeight&&b.bottom>0)wake(e.target);else heroReady.then(()=>wake(e.target))}),{rootMargin:'100% 0px'});['#directorio','#orbit','#libro'].forEach(q=>{const e=$(q);e&&near.observe(e)})}
/* las animaciones CSS en bucle de una escena fuera de pantalla quedan en pausa */
{const idle=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('sx-idle',!e.isIntersecting)),{rootMargin:'20% 0px'});
['.live-hero','#directorio','#orbit','#libro'].forEach(q=>{const e=$(q);e&&idle.observe(e)})}
const pairs=all('.pair'),cards=['A♠','K♥','7♦','2♣'].map((s,i)=>{
 const el=document.createElement('div');el.className='play'+(i===1||i===2?' red':'');let corner='<b>'+s[0]+'<br>'+s[1]+'</b>';const faces=['♠','<span class="royal">♛<i>♛</i></span>','<span class="pips">'+'<i>♦</i>'.repeat(7)+'</span>','<span class="two">♣<i>♣</i></span>'];el.innerHTML=corner+faces[i]+corner;pairs[i>>1].append(el);return el
});
const scenes=all('#chapters a'),tabs=all('.switch a'),sky=$('#sky'),orbit=$('#orbit'),hero=$('.live-hero'),dir=$('#directorio'),book=$('#libro'),cover=$('.volume'),show=$('#show'),games=$('.games'),space=$('.space'),lobby=$('#lobby'),kicker=$('#gameKicker'),note=$('#gameNote');
/* polvo dorado: 38 motas en escritorio, 14 en móvil, ninguna en equipos limitados */
const phoneUI=matchMedia('(max-width:940px)').matches,weakUI=(navigator.deviceMemory&&navigator.deviceMemory<4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4);
for(let i=0,n=phoneUI?(weakUI?0:14):38;i<n;i++){let d=document.createElement('i');const size=1+Math.random()*2;d.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(6+Math.random()*9)+'s';$('.dust').append(d)}
const stacks=['#b51832','#151c34'].map(color=>{const el=document.createElement('div');el.className='stack';el.style.setProperty('--chip',color);show.append(el);return el});
const set=(e,k,v)=>e.style.setProperty('--'+k,v);
const fly=[[-260,-150,58,-210,-70],[-120,210,-74,190,95],[210,-190,66,240,80],[300,130,-50,-160,-110]];
let dirty=true,last=-1,pos=0,old='',frame=0,origin=0;
function update(){
 const h=sky.offsetHeight,y=orbit.getBoundingClientRect().top;
 pos=clip(-y/(4*h))*4;
 const m=motion.matches?0:1,u=motion.matches?Math.round(pos):pos;
 const hall=smooth((u-.12)/.66),bj=smooth((u-1.16)/.65),bac=smooth((u-2.13)/.72);
 const stop=book.getBoundingClientRect().top<h*.48?4:y<h*.48?u>=.54?3:2:(y-h)<h*.48?1:0;
 const game=u<1.49?0:u<2.5?1:u<3.55?2:3;
 /* 04 · Deportes (Stadium Reveal): sp = progress baccarat→deportes (u 3.2→4; the #baccarat anchor lands at ~3.12).
    A 0–.2 desmontaje · B .15–.45 entorno · C .35–.75 estadio · D .65–1 balón (sports.js) */
 const sp=clip((u-3.2)/.8),outA=smooth(sp/.2);
 if(old!==stop+':'+game){
 old=stop+':'+game;
 [scenes,tabs].forEach((row,i)=>row.forEach((el,j)=>j===(i?game:stop)?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current')));
 const sport=game===3;
 games.classList.toggle('is-sport',sport);
 kicker.textContent=sport?'04　/　DEPORTES':'04　/　CASINO ONLINE';
 if(sport)$('#gameName').innerHTML='Apuestas<br><i>deportivas.</i>';else $('#gameName').textContent=tabs[game].textContent;
 $('#gameDescription').textContent=['Un juego de azar en el que una bola determina el número ganador.','El objetivo es acercarse a 21 sin pasarse y superar la mano del crupier.','Se comparan dos manos, jugador y banca. Gana la que se acerca más a 9.','Fútbol, tenis, baloncesto y más.'][game];
 note.hidden=!sport;
 lobby.href=['/casino/','/casino/blackjack/','/casino/#juegos','/casino/#deportes'][game];
 lobby.textContent=['Explorar casino ↗','Ver blackjack ↗','Ver juegos de casino ↗','Explorar deportes ↗'][game];
 }
 set(hero,'zoom',1.03+m*clip(scrollY/h)*.52);
 for(const e of [dir,book]){
 const p=Math.max(-1,Math.min(1,(e===dir?y-h:e.getBoundingClientRect().top)/h))*m;
 set(e,'shift',-p*8+'%');set(e,'tilt',-12+36*p+'deg');set(e,'rise',-p*60+'px');set(e,'open',-6-38*clip(-p*2)+'deg')
 }
 set(sky,'ruby',hall);set(sky,'green',bj);set(sky,'scale',1+(.22*(1-hall)+bj*.18)*m);
 space.style.opacity=clip(1-hall*2);games.style.opacity=clip(hall*2-1);
 for(const e of [space,games])e.inert=+e.style.opacity<.4;
 space.style.transform='translateY('+(-hall*85*m)+'px)';games.style.transform='translateY('+((1-hall)*85*m)+'px)';
 globe.style.opacity=1-hall;globe.style.transform='scale('+(.98+hall*.29+clip(y/h)*m*.7)+')';
 wheel.style.opacity=hall*(1-bj*.88)*(1-outA);wheel.style.transform='translateX('+(-78*bj)+'%) rotateX('+(hall*39)+'deg) rotateZ('+(bj*-60)+'deg) scale('+(.81+hall*.19-bj*.22)+')';
 pairs.forEach((e,i)=>{e.style.transform='translateX('+((i?1:-1)*bac*26)+'%) scale('+(1-bac*.3)+')';e.firstChild.style.opacity=bac*(1-smooth(sp/.12))});
 cards.forEach((e,i)=>{
 const p=smooth((u-(i<2?1.17:2.13)-i%2*.13)/.54),side=i%2?1:-1;
 const o=smooth((sp-[0,.03,.015,.045][i])/.24),f=fly[i];
 e.style.opacity=p*(1-smooth((o-.55)/.45));e.style.transform='translate3d('+f[0]*o+'%,'+f[1]*o+'%,'+o*260+'px) rotateX('+f[2]*o+'deg) rotateY('+f[3]*o+'deg) translate('+((1-p)*160+side*30)+'%,'+((1-p)*-70+side*5)+'%) rotateY('+((1-p)*150)+'deg) rotateZ('+(side*(14-bac*7)+(1-p)*40+f[4]*o)+'deg)'
 });
 stacks.forEach((el,i)=>{let f=smooth((u-1.53-.12*i)/.37);el.style.opacity=f*(1-bac);el.style.transform='translateY('+((1-f)*200)+'%) rotateX(48deg) rotateZ('+((1-f)*135)+'deg)'});
 set(sky,'sweep',((hall+bj+bac+sp)*220-110-(hall>.99?220:0)-(bj>.99?220:0)-(bac>.99?220:0))+'%');
 // Fase B: el paño se vuelve césped, la curva dorada se vuelve línea de luz, el salón se apaga
 set(sky,'turf',smooth((sp-.12)/.22));set(sky,'lines',smooth((sp-.2)/.25));set(sky,'glow',smooth((sp-.14)/.18)*(1-smooth((sp-.5)/.15)));
 set(sky,'expand',smooth((sp-.22)/.3));set(sky,'dim',smooth((sp-.18)/.27));set(sky,'sx',smooth((sp-.3)/.22));
 const hExit=clip(scrollY/hero.offsetHeight)*m;
 hero.style.transform='translateY('+(hExit*190)+'px)';
 hero.style.opacity=1-smooth((hExit-.44)/.56);
 const leaving=clip(-(y-h)/h)*m;
 dir.style.transform='translateY('+(leaving*h*.33)+'px)';dir.style.opacity=1-smooth(leaving);
 const lastTurn=clip(-sky.getBoundingClientRect().top/h)*m;
 show.style.transform='scale('+(1+lastTurn*1.35)+') rotate('+lastTurn*20+'deg)';
 set(sky,'exit',sp>0?lastTurn:0);
 if(window.vossSports)vossSports.set(sp,sp>0?lastTurn:0,y<innerHeight&&y>-orbit.offsetHeight,motion.matches,u);
 else if(u>2.2)window.vossSportsWant=1;
 origin=y;dirty=false
}
cover.onclick=()=>{const open=cover.getAttribute('aria-expanded')!=='true';cover.setAttribute('aria-expanded',open);cover.setAttribute('aria-label',open?'Cerrar el libro':'Abrir el libro')};
function tick(t){
 frame=0;const redraw=dirty;if(dirty)update();
 if(origin<innerHeight&&origin>-orbit.offsetHeight){
 const time=motion.matches?0:t*.0001;
 if(pos<.84&&(redraw||t-last>40)){planet(1.43+time+pos*.9,pos);last=t}
 if(pos>.1)disc.style.transform='rotate('+(time*80+pos*95)+'deg)';
 if(!motion.matches&&pos<1.95)frame=requestAnimationFrame(tick)
 }}
function schedule(){dirty=true;if(!frame)frame=requestAnimationFrame(tick)}
['scroll','resize','pageshow'].forEach(k=>window.addEventListener(k,schedule,{passive:true}));motion.addEventListener('change',schedule);
hero.addEventListener('pointermove',e=>{if(!motion.matches)set(hero,'light',(e.clientX/innerWidth-.5)*12+'px')});
schedule();
})();
