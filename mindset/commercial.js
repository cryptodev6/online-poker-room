(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const cfg = window.vossConfig || {};
  const data = window.dataLayer = window.dataLayer || [];
  const track = (event, fields = {}) => {
    data.push({event, ...fields});
    // First-party integration point. Does not assume GA, Meta Pixel or a sale.
    window.dispatchEvent(new CustomEvent('voss:analytics', { detail:{event, ...fields} }));
  };
  const params = new URLSearchParams(window.location.search);
  const attribution = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = params.get(key);
    if (value) attribution[key] = value.slice(0, 160);
  }
  const validNumber = /^\d{8,15}$/.test(cfg.whatsappNumber || '');
  document.querySelectorAll('[data-purchase]').forEach(link => {
    const origin = link.dataset.purchase;
    const message = cfg.messages?.[origin];
    if (validNumber && message) {
      link.href = 'https://wa.me/' + cfg.whatsappNumber + '?text=' + encodeURIComponent(message);
    }
    link.addEventListener('click', () => track('purchase_inquiry', {
      origin,
      destination: 'whatsapp',
      variant: cfg.campaign,
      price_usd: cfg.priceUsd,
      price_pen: cfg.pricePen,
      regular_price_usd: cfg.regularPriceUsd,
      ...attribution
    }));
  });
  document.querySelectorAll('[data-track]').forEach(el => {
    el.addEventListener('click', () => track(el.dataset.track, {href:el.getAttribute('href')}));
  });
  document.querySelectorAll('.part__trigger').forEach((el,i) => {
    el.addEventListener('click', () => track('chapter_part_toggle', { part:i+1, will_open: el.getAttribute('aria-expanded') === 'true' }));
  });
  document.querySelectorAll('.faq details').forEach((details,i) => {
    details.addEventListener('toggle', () => {if (details.open) track('faq_open', {number:i+1});});
  });
  const range = $('#bluff-range'), value = $('#bluff-value'), ev = $('#ev-value'), advice=$('#ev-advice'), bar=$('#ev-bar');
  if(range && value && ev && advice && bar) {
    const update = () => {
      const bluff = Number(range.value);
      const result = bluff / 100 * 500 - (1 - bluff / 100) * 200;
      const signed = Math.abs(result) < .0001 ? '0' : `${result>0?'+':'−'}${Math.abs(result).toLocaleString('es-PE',{maximumFractionDigits:1})}`;
      value.textContent=`${bluff} %`;
      ev.textContent=signed;
      ev.classList.toggle('negative',result<0);
      advice.textContent=result>0.001?'Call':result < -.001?'Fold':'Indiferente';
      bar.style.width=`${bluff/60*100}%`;
      range.setAttribute('aria-valuetext',`${bluff} por ciento de faroles; EV de pagar ${signed}`);
    };
    range.addEventListener('input',update);
    range.addEventListener('change', () => track('ev_scenario_changed',{ bluff_pct:Number(range.value), call_ev:Number((Number(range.value)/100*700-200).toFixed(1)) }));
    update();
  }
  const dock = $('#mobile-purchase');
  const heroLink = $('[data-purchase="hero"]');
  const header = $('.site-header');
  const footer = $('.site-footer');
  if (!dock || !heroLink || !header || !footer) return;
  const mobile = window.matchMedia('(max-width: 760px)');
  const menu = $('.menu-toggle');
  const inlineLinks = [...document.querySelectorAll('main [data-purchase]')].filter(link => link !== heroLink);
  let scheduled = false;

  function updateDock() {
    scheduled = false;
    if (!mobile.matches || menu?.getAttribute('aria-expanded') === 'true' ||
        document.activeElement?.matches('textarea, select, input:not([type="range"]), [contenteditable="true"]')) {
      dock.hidden = true;
      return;
    }
    const top = header.getBoundingClientRect().bottom;
    const bottom = window.innerHeight;
    const heroPassed = heroLink.getBoundingClientRect().bottom <= top;
    const footerVisible = footer.getBoundingClientRect().top < bottom;
    const inlineVisible = inlineLinks.some(link => {
      const box = link.getBoundingClientRect();
      return Math.min(box.bottom, bottom) - Math.max(box.top, top) >= 28;
    });
    dock.hidden = !heroPassed || footerVisible || inlineVisible;
  }
  function scheduleDock() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateDock);
    }
  }
  window.addEventListener('scroll', scheduleDock, { passive: true });
  window.addEventListener('resize', scheduleDock);
  window.addEventListener('pageshow', scheduleDock);
  document.addEventListener('focusin', scheduleDock);
  document.addEventListener('focusout', scheduleDock);
  document.addEventListener('click', scheduleDock);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') scheduleDock(); });
  document.addEventListener('toggle', scheduleDock, true);
  updateDock();
})();
