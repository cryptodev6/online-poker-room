import {fx} from '../voss-visual-config.js';

// One optical surface for the whole viewport. Re-sample only the curved rims.
export function atmosphere(){
  const host=document.querySelector('.ambient');
  const screen=host.appendChild(document.createElement('canvas'));
  const scene=document.createElement('canvas');
  const ctx=screen.getContext('2d'), pen=scene.getContext('2d');
  if(!ctx || !pen) return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const levels=['lite','balanced','high','ultra'];
  const auto=fx.quality==='auto';
  let level=auto?2:Math.max(0,levels.indexOf(fx.quality));
  let w,h,dpr,stars,edges=[],logos=[],hero,dirty=true,resize=true,id=0,last=0,time=0,slow=0;
  const reduced=()=>motion.matches||fx.quality==='reduced';
  const rand=Math.random, tau=2*Math.PI;
  function reset(){
    w=host.clientWidth; h=host.clientHeight;
    dpr=Math.min(devicePixelRatio,[.72,1,1.35,1.8][level],Math.sqrt(2300000/(w*h)));
    for(const c of [scene,screen]){
      c.width=Math.ceil(w*dpr); c.height=Math.ceil(h*dpr);
      c.getContext('2d').scale(dpr,dpr);
    }
    stars=Array.from({length:Math.round((w<740?fx.mobile:fx.desktop)*[.45,.76,1,1.15][level])},(_,i)=>({
      x:rand()*w,y:rand()*h,z:[.46,.68,1][i%3],phase:rand()*tau,period:7+rand()*17,drift:rand()*2-1
    }));
    resize=false;dirty=true;
  }
  function measure(){
    const list=[...document.querySelectorAll('.entry__link,.room-card__link,.tabbar,.logo,.sched,.sheet[open] .sheet__panel')];
    edges=[];logos=[];
    for(const el of list){
      const r=el.getBoundingClientRect();
      if(!r.width||r.bottom<0||r.top>h) continue;
      const logo=el.classList.contains('logo');
      if(logo) logos.push([el,r.top]);
      if(fx.refraction && (level>1||el.matches('.tabbar')||level===1&&!logo)){
        edges.push([r,parseFloat(getComputedStyle(el).borderTopLeftRadius)||18]);
      }
    }
    hero=document.querySelector('#view-sala:not([hidden]) .detail__media');
    dirty=false;
  }
  function lights(t){
    pen.clearRect(0,0,w,h);
    if(!fx.aurora)return;
    // Sinuous, overlapping curtains, with a dark valley through the centre.
    pen.save();
    pen.scale(w/400,h/840);
    pen.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++){
      const a=t*tau/[24,37,48][i]+i*2;
      const g=pen.createLinearGradient(0,-110,0,190);
      const rgb=['12,143,93','22,114,86','196,138,63'][i];
      for(const [p,v] of [[0,0],[.23,.13],[.36,.33],[.42,.21],[.7,.08],[1,0]])
        g.addColorStop(p,'rgba('+rgb+','+v+')');
      pen.save();
      pen.translate(200,[138,580,340][i]+70*Math.sin(a));
      pen.rotate([-.45,.57,-.9][i]+.16*Math.cos(a));
      pen.fillStyle=g;pen.globalAlpha=fx.aurora*(i===2?.46:1);
      for(let x=-590;x<590;x+=4){
        const y=48*Math.sin(x*.012+a)+17*Math.cos(x*.023-a*2);
        pen.save();pen.translate(x,y);pen.fillRect(0,-110,4.3,300);pen.restore();
      }
      pen.restore();
    }
    pen.restore();
  }
  function particles(t){
    if(!fx.dust)return;
    for(const p of stars){
      const a=p.phase+t*tau/p.period;
      const x=((p.x+16*Math.sin(a)+p.drift*t*fx.speed*6)%w+w)%w;
      const y=((p.y-t*fx.speed*15*p.z+8*Math.sin(a*.7))%h+h)%h;
      const alpha=fx.dust*(.32+.68*Math.sin(a)**2)*(.55+.45*p.z);
      pen.globalAlpha=alpha;
      const s=p.z*(.9+.54*Math.sin(p.phase)**2);
      const glow=pen.createRadialGradient(x,y,0,x,y,s*5);
      glow.addColorStop(0,'#fff2c6');glow.addColorStop(.18,'#ffd481');glow.addColorStop(.38,'#efa74245');glow.addColorStop(1,'#b7732500');
      pen.fillStyle=glow;pen.fillRect(x-s*5,y-s*5,10*s,10*s);
    }
    pen.globalAlpha=1;
  }
  function lens(r,radius){
    const {left:x,top:y,width:b,height:k}=r;
    const path=new Path2D(), lip=3+fx.thickness*10;
    if(!path.roundRect||b<3||k<3)return;
    // Three annuli, increasing magnification toward the outer wall.
    for(let i=0;i<3;i++){
      const band=new Path2D(),g=i*lip/3,u=g+lip/3;
      if(Math.min(b,k)<=2*u)break;
      for(const n of [g,u])band.roundRect(x+n,y+n,b-2*n,k-2*n,Math.max(1,radius-n));
      const bend=fx.refraction*(3-i)*8;
      ctx.save();ctx.clip(band,'evenodd');
      ctx.clearRect(x,y,b,k);
      const sx=1+bend*2/b,sy=1+bend*1.4/k;
      ctx.translate((x+b/2)*(1-sx),(y+k/2)*(1-sy));ctx.scale(sx,sy);
      ctx.drawImage(scene,0,0,scene.width/dpr,scene.height/dpr);
      ctx.restore();
    }
    path.roundRect(x+.6,y+.6,b-1.2,k-1.2,radius);
    const glint=ctx.createLinearGradient(x,y,x+b,y+k);
    for(const [p,v] of [[0,.94],[.26,.1],[.67,.02],[1,.61]])glint.addColorStop(p,'rgba(207,255,228,'+v+')');
    ctx.strokeStyle=glint;ctx.globalAlpha=fx.reflection;ctx.stroke(path);ctx.globalAlpha=1;
  }
  function frame(now){
    id=0;if(document.hidden)return;
    const still=reduced(),dt=now-last;
    if(!still&&!resize&&!dirty&&dt<[62,40,32,16][level]){wake();return}
    if(auto&&level&&last&&dt>86&&dt<400){if(++slow>14){level--;resize=true;slow=0}}
    else slow=Math.max(0,slow-1);
    if(!still)time+=Math.min(dt,90)/1000;last=now;
    if(resize)reset();
    if(dirty){
      measure();
      for(const [el,top] of logos)el.style.setProperty('--shine',(still?40:12+top/h*86)+'%');
      if(hero)hero.style.setProperty('--offset',(still?0:Math.min(72,Math.max(0,scrollY*fx.parallax)))+'px');
    }
    lights(time);particles(time);
    ctx.clearRect(0,0,w,h);ctx.drawImage(scene,0,0,scene.width/dpr,scene.height/dpr);
    for(const edge of edges)lens(...edge);
    if(fx.debug)screen.dataset.quality=still?'reduced':levels[level];
    if(!still)wake();
  }
  function wake(){if(!id&&!document.hidden)id=requestAnimationFrame(frame)}
  function invalidate(){dirty=true;wake()}
  addEventListener('resize',()=>{resize=true;invalidate()});
  addEventListener('scroll',invalidate,{passive:true,capture:true});
  addEventListener('animationend',invalidate);
  motion.addEventListener('change',invalidate);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(id);id=0}else invalidate()});
  new ResizeObserver(invalidate).observe(document.querySelector('main'));
  new MutationObserver(invalidate).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','data-route']});
  wake();
}
