(()=>{
const items=[['/','Inicio'],['https://wa.me/573007068986?text=Hola%2C%20quisiera%20informaci%C3%B3n%20sobre%20ONE%20BOARD%20Poker%20Room%20en%20Lima.','ONE BOARD'],['/rooms-lima/','Directorio'],['/online/','Póker online'],['/#estrategia','Estrategia'],['/mindset/','El libro'],['/#coaching-privado','Coaching privado']];
const path=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
const current=path.startsWith('/clubs/')?3:path.startsWith('/coaching-')?6:items.findIndex(([url])=>url==='/'?path==='/':path.startsWith(url));
const host=document.createElement('voss-navigation');
document.body.prepend(host);
const r=host.attachShadow({mode:'open'});
r.innerHTML=`<style>
:host{display:block;position:fixed;inset:var(--vo,0px) 0 auto;z-index:99999;color:#f8f6eb;background:#06170ffb;font:600 14px Arial,sans-serif;letter-spacing:normal;text-transform:none;border-bottom:1px solid #ffffff29}
*{box-sizing:border-box}header,nav,a,button{display:flex;align-items:center}header{margin:auto;max-width:1480px;height:var(--vh-nav);justify-content:space-between;padding:0 4vw}a,button{color:inherit;background:none;border:none;font:inherit;cursor:pointer;text-decoration:none;min-height:44px;white-space:nowrap}a:hover,button:hover,a[aria-current]{color:#bdf16e}a:focus-visible,button:focus-visible{outline:2px solid #cff58e}.logo{font-weight:800;letter-spacing:1px;gap:9px}.logo b{font:700 34px Georgia}.logo i{color:#dfbf7d;font-style:normal}nav{gap:clamp(15px,2vw,36px)}nav a[aria-current]{box-shadow:inset 0 -2px #bdf16e}nav a.private{color:#e2ca93;border:1px solid #e2ca9366;padding:0 12px}nav a.private:hover{color:#bdf16e;border-color:#bdf16e}#toggle{display:none}button{color:#e2ca93}aside{position:absolute;top:100%;right:4vw;background:#0a2118;padding:12px 24px;max-height:65dvh;overflow:auto;border:1px solid #ffffff26}aside a{font-size:13px}[hidden]{display:none!important}
@media(max-width:1080px){#toggle{display:flex}nav{display:none}nav.open{display:block;position:absolute;inset:100% 0 auto;padding:10px 6vw 22px;background:#071b13;max-height:calc(100dvh - 100px);overflow:auto;box-shadow:0 16px 32px #0006}nav a,nav button{width:100%;min-height:48px;border-bottom:1px solid #ffffff19}aside{position:static;border:0;padding:0 14px}nav a[aria-current]{box-shadow:none}nav a[aria-current]:after{content:'●';margin-left:auto;font-size:9px}}
</style><header><a class="logo" href="/" aria-label="VOSS Poker · Inicio"><img width="28" height="34" alt="" src="/rooms-lima/assets/brand/voss-v-96.webp">VOSS POKER</a><button id="toggle" aria-expanded="false" aria-controls="links">Menú ☰</button><nav id="links" aria-label="Navegación principal"></nav></header>`;
const toggle=r.querySelector('button'),nav=r.querySelector('nav');
items.forEach(([url,name],i)=>{const a=document.createElement('a');a.href=url;a.textContent=name;if(url.startsWith('https://wa.me/')){a.target='_blank';a.rel='noopener noreferrer';}if(i===current)a.setAttribute('aria-current','page');if(url==='/#coaching-privado')a.className='private';nav.append(a)});
const more=document.createElement('button'),sections=document.createElement('aside');
more.textContent='En esta página ▾';more.setAttribute('aria-controls','sections');sections.id='sections';
const seen=new Set();
for(const link of document.querySelectorAll('header:not(.topbar) nav a[href^="#"],header .header-cta,header .help')){
 if(!link.matches('.help')&&(!link.hash||!document.getElementById(link.hash.slice(1))))continue;
 if(seen.has(link.href))continue;seen.add(link.href);
 const a=document.createElement('a');a.href=link.getAttribute('href');a.textContent=link.textContent.trim();sections.append(a)
}
if(seen.size)nav.append(more,sections);
function close(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='Menú ☰';more.setAttribute('aria-expanded','false');sections.hidden=true}
close();
toggle.onclick=()=>{if(nav.classList.contains('open'))return close();nav.classList.add('open');toggle.setAttribute('aria-expanded','true');toggle.textContent='Cerrar ×'};
more.onclick=()=>{sections.hidden=!sections.hidden;more.setAttribute('aria-expanded',String(!sections.hidden))};
nav.onclick=e=>{if(e.target.closest('a'))close()};
document.addEventListener('click',e=>{if(!e.composedPath().includes(host))close()});
document.addEventListener('focusin',e=>{if(e.target!==host)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(nav.classList.contains('open')||!sections.hidden)){(nav.classList.contains('open')?toggle:more).focus();close()}});
window.addEventListener('pageshow',close);
})();
