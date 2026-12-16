import {fx} from '../voss-visual-config.js';
import {atmosphere} from './atmosphere.js';

const root=document.documentElement, colors=new Map();
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||fx.quality==='reduced';
function tint(){
  const gallery=document.querySelector('#view-sala:not([hidden]) .carousel--hero');
  const img=gallery?.querySelectorAll('img.photo')[+gallery.dataset.index];
  if(!img?.naturalWidth){root.style.removeProperty('--tint');return}
  const key=img.currentSrc;
  if(!colors.has(key)){
    const sample=document.createElement('canvas');sample.width=sample.height=16;
    const c=sample.getContext('2d');
    try{
      c.drawImage(img,0,0,16,16);
      const a=c.getImageData(0,0,16,16).data, sum=[0,0,0];
      for(let i=0;i<a.length;i+=4){
        const rgb=[a[i],a[i+1],a[i+2]],weight=1+Math.max(...rgb)-Math.min(...rgb);
        rgb.forEach((v,j)=>sum[j]+=v*weight);
      }
      colors.set(key,'rgb('+sum.map(v=>Math.round(180*v/Math.max(1,...sum))).join(' ')+')');
    }catch{colors.set(key,'transparent')}
  }
  root.style.setProperty('--tint',colors.get(key));
}
export function immersive(){
  for(const key of ['velvet','touch','hologram','adaptive'])root.style.setProperty('--'+key,fx[key]);
  root.style.setProperty('--travel',fx.shared+'ms');
  root.classList.toggle('elastic',fx.elastic);
  root.classList.toggle('still',fx.quality==='reduced');
  root.classList.toggle('lens',!!fx.refraction);
  if(fx.adaptive){
    new MutationObserver(tint).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-index','data-route']});
    document.addEventListener('load',e=>{if(e.target.matches?.('.carousel--hero img'))tint()},true);
  }
  if(fx.elastic&&Element.prototype.animate)new MutationObserver(()=>{if(!still())document.querySelector(".tabbar__indicator")?.animate([{scale:"1 1"},{scale:"1.19 .91",offset:.4},{scale:".96 1.04",offset:.8},{scale:"1 1"}],{duration:420,easing:"ease-out"})}).observe(document.body,{attributes:true,attributeFilter:["data-route"]});
  atmosphere();
}
let source='',running;
document.addEventListener('click',e=>{
  const a=e.target.closest('.entry__link,.room-card__link');
  if(a)source=a.hash;
},true);
function mark(){
  const detail=document.body.dataset.route==='sala';
  const card=detail?document.querySelector('#view-sala'):[...document.querySelectorAll('.entry__link,.room-card__link')].find(a=>a.hash===source&&a.offsetWidth);
  const logo=card?.querySelector('.logo'),photo=card?.querySelector(detail?'.carousel--hero .photo':'.room-card__media .photo');
  if(logo)logo.style.viewTransitionName='emblem';
  if(photo&&!source.includes("?fecha="))photo.style.viewTransitionName='cover';
  if(card&&(!photo||source.includes("?fecha=")))(detail?card.querySelector('.detail__media')||card:card).style.viewTransitionName='surface';
  return [logo,photo,card,card?.querySelector('.detail__media')];
}
export function navigate(update){
  const detail=document.body.dataset.route==='sala';
  if(!fx.shared||still()||!document.startViewTransition||detail===location.hash.startsWith('#/sala/'))return update();
  running?.skipTransition();
  const nodes=mark();
  root.classList.add('crossing');
  const transition=running=document.startViewTransition(()=>{
    update();nodes.push(...mark());
  });
  transition.finished.finally(()=>{
    if(transition!==running)return;
    nodes.forEach(n=>n?.style.removeProperty('view-transition-name'));
    root.classList.remove('crossing');running=null;
  });
}
