/*
  VOSS · THE ART OF POKER — chapter controller (home, classic deferred script).
  · stage.js calls window.vossAOP.set(u, inView, reduce) on every scroll frame (u ∈ [0,5]:
    0 online · 1 Hold'em · 2 Omaha · 3 Mathematics · 4 Mind Game · 5 the book);
  · this file weighs copy, backgrounds and tabs on that timeline and wires the real
    interactions (PLO4/PLO5, the two-card combinations, the EV calculator, the panels);
  · the 3D (aop3d.js, one WebGL renderer for every scene) is imported only when the
    chapter comes near and the hero is ready; it never loads during the hero's start.
  Quality: ultra (desktop) · balanced (phones) · lite (≤4 GB / <4 cores / 2G-3G) ·
  static (Save-Data, no WebGL2 or a failed start: pre-rendered stills, same copy and
  controls). QA: ?aop-tier=ultra|balanced|lite|static.
*/
(() => {
  "use strict";
  const sky = document.getElementById("sky"), orbit = document.getElementById("orbit");
  if (!sky || !orbit || !orbit.classList.contains("aop")) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clip = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
  const win = (u, a, b, c, d) => smooth((u - a) / (b - a)) * (1 - smooth((u - c) / (d - c)));
  const phone = matchMedia("(max-width: 940px)");
  const qs = new URLSearchParams(location.search);
  const VERSION = "20261217-v7";

  /* ---------------- quality tier ---------------- */
  function tier() {
    const f = qs.get("aop-tier");
    if (/^(ultra|balanced|lite|static)$/.test(f || "")) return f;
    const c = navigator.connection || {};
    if (c.saveData) return "static";
    const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
    if ((mem && mem < 4) || (cores && cores < 4) || /(^|-)2g|3g/.test(c.effectiveType || "")) return "lite";
    return phone.matches ? "balanced" : "ultra";
  }

  /* ---------------- shared UI state (read by the 3D) ---------------- */
  const CARDS = [["A", "♠"], ["K", "♠"], ["Q", "♥"], ["J", "♥"], ["10", "♣"]];
  const PAIRS = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) PAIRS.push([i, j]);
  const ui = { plo: 5, combo: -1, tour: -1, eq: .30, flop: false, ptr: null, tap: 0 };
  let gl = null, loading = false, live = false, stillTimer = 0;
  let U = 0, VIEW = false, REDUCE = false;

  /* ---------------- copy + backgrounds on the timeline ---------------- */
  const blocks = $$(".aop-w", sky), tabs = $$(".aop-tabs a", sky);
  const last = {};
  const put = (k, v) => { v = Math.round(v * 1000) / 1000; if (last[k] !== v) { last[k] = v; sky.style.setProperty("--" + k, v); } };
  let tabNow = -1;
  function weigh(u) {
    put("b1", win(u, .3, .75, 1.35, 1.75)); put("b2", win(u, 1.3, 1.7, 2.3, 2.65)); put("b3", win(u, 2.3, 2.7, 3.35, 3.7));
    put("b4", win(u, 3.35, 3.75, 4.4, 4.75)); put("b5", smooth((u - 4.45) / .4));
    const tabsW = win(u, .62, .85, 4.3, 4.5); put("tabs", tabsW); sky.classList.toggle("aop-tabs-on", tabsW > .01);
    const cover = smooth((u - 4.8) / .17); put("cover", cover); sky.classList.toggle("aop-cover-on", cover > .01);
    blocks.forEach((b, k) => {
      const i = k + 1, w = i < 5 ? win(u, i - .42, i - .18, i + .18, i + .42) : smooth((u - 4.5) / .3);
      put("w" + i, w);
      const on = w > .01;
      if (b._on !== on) { b._on = on; b.classList.toggle("is-on", on); }
      const usable = w > .55;
      if (b._usable !== usable) { b._usable = usable; b.inert = !usable; if (!usable) closePanels(b); }
      b.style.opacity = w;
      if (!phone.matches) b.style.setProperty("--wy", ((1 - w) * (u < i ? 60 : -60)).toFixed(1) + "px");
    });
    const t = u < .6 ? -1 : Math.min(3, Math.max(0, Math.round(u) - 1));
    if (t !== tabNow) { tabNow = t; tabs.forEach((a, j) => j === t ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")); }
  }

  /* ---------------- interactions ---------------- */
  const sync = () => gl && gl.ui(ui);
  function closePanels(scope) {
    $$(".aop-cta[aria-expanded='true']", scope).forEach((b) => toggle(b, false));
  }
  function toggle(btn, open) {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    btn.setAttribute("aria-expanded", String(open));
    if (panel) panel.hidden = !open;
    if (btn.dataset.aop === "flop") { ui.flop = open; sync(); }
  }
  $$(".aop-cta[aria-controls]", sky).forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    toggle(b, open);
  }));
  addEventListener("keydown", (e) => { if (e.key === "Escape") closePanels(sky); });

  // Omaha: PLO4 | PLO5 and the C(n,2) two-card combinations
  const combos = $(".aop-combos", sky), count = $(".aop-count", sky);
  const label = (i) => `${CARDS[i][0]}<span class="${CARDS[i][1] === "♥" ? "r" : ""}">${CARDS[i][1]}</span>`;
  const comboBtns = PAIRS.map(([a, b], k) => {
    const el = document.createElement("button");
    el.type = "button"; el.innerHTML = label(a) + label(b);
    el.setAttribute("aria-pressed", "false");
    el.setAttribute("aria-label", `${CARDS[a][0]} ${CARDS[a][1]} y ${CARDS[b][0]} ${CARDS[b][1]}`);
    el.addEventListener("click", () => { ui.combo = ui.combo === k ? -1 : k; ui.tour = -1; tourOff = true; paintCombos(); sync(); });
    combos && combos.append(el); return el;
  });
  function paintCombos() {
    comboBtns.forEach((el, k) => {
      const usesTen = PAIRS[k][1] === 4;
      el.hidden = ui.plo === 4 && usesTen;
      el.setAttribute("aria-pressed", String(ui.combo === k));
    });
    if (count) count.textContent = ui.plo === 5 ? "C(5,2) = 10" : "C(4,2) = 6";
    $$(".aop-plo-name", sky).forEach((e) => (e.textContent = "PLO" + ui.plo));
    $$(".aop-plo-word", sky).forEach((e) => (e.textContent = ui.plo === 5 ? "cinco" : "cuatro"));
    $$(".aop-plo-pairs", sky).forEach((e) => (e.textContent = ui.plo === 5 ? "10" : "6"));
  }
  function setPlo(n) {
    ui.plo = n;
    if (n === 4 && ui.combo >= 0 && PAIRS[ui.combo][1] === 4) ui.combo = -1;
    $$(".aop-plo button", sky).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.plo === n)));
    paintCombos(); sync();
  }
  $$(".aop-plo button", sky).forEach((b) => b.addEventListener("click", () => setPlo(+b.dataset.plo)));
  paintCombos();
  // a slow guided tour of the combinations while the visitor has not chosen one
  let tourOff = false, tourK = 0;
  setInterval(() => {
    if (tourOff || !live || REDUCE || document.hidden || ui.combo >= 0 || U < 1.85 || U > 2.25) { if (ui.tour !== -1 && (U < 1.85 || U > 2.25)) { ui.tour = -1; sync(); } return; }
    const n = ui.plo === 5 ? 10 : 6; let k = tourK++ % 10;
    while (ui.plo === 4 && PAIRS[k][1] === 4) k = tourK++ % 10;
    ui.tour = k; sync(); void n;
  }, 1700);

  // Mathematics: EV = equity × 200 − 50 (pot 100, bet 50, call 50, final pot 200)
  const eqIn = $("#aopEq"), eqOut = $(".aop-ev__eq", sky), evOut = $("#aopEvOut"), ev = $(".aop-ev", sky);
  const num = (v) => (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toLocaleString("es-PE");
  function setEq() {
    const p = +eqIn.value, e = p * 2 - 50;           // p% × 200 / 100 − 50, an integer
    ui.eq = p / 100;
    eqOut.textContent = p + "%";
    evOut.innerHTML = `EV = ${(p / 100).toFixed(2).replace(".", ",")} × 200 − 50 = <b>${num(e)}</b>`;
    ev.dataset.sign = e < 0 ? "neg" : e > 0 ? "pos" : "zero";
    sync();
  }
  eqIn && eqIn.addEventListener("input", setEq);
  eqIn && setEq();

  // Mind Game: touch light / pointer for the neural network (never blocks scrolling)
  sky.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { ui.ptr = [e.clientX / innerWidth, e.clientY / innerHeight]; gl && gl.pointer(ui.ptr, false); } }, { passive: true });
  sky.addEventListener("pointerleave", () => { ui.ptr = null; gl && gl.pointer(null, false); }, { passive: true });
  sky.addEventListener("pointerdown", (e) => { if (e.target.closest("a,button,input")) return; gl && gl.pointer([e.clientX / innerWidth, e.clientY / innerHeight], true); }, { passive: true });

  /* ---------------- 3D: lazy, one renderer, stills as the fallback ---------------- */
  function goStatic() {
    sky.classList.add("aop-static", "sx-still");
  }
  function onLayout(L) {
    sky.style.setProperty("--aop-x", L.x + "px"); sky.style.setProperty("--aop-y", L.y + "px");
    sky.style.setProperty("--aop-book-w", L.bookW + "px");
  }
  async function load() {
    if (loading) return; loading = true;
    const t = tier();
    if (t === "static") return goStatic();
    try {
      const m = await import("/assets/extreme/artofpoker/aop3d.js?v=" + VERSION);
      const canvas = document.createElement("canvas");
      canvas.className = "aop-gl"; canvas.setAttribute("aria-hidden", "true");
      sky.insertBefore(canvas, $(".words", sky));
      gl = await m.createAOP(canvas, { tier: t, phone: phone.matches, ui, onLayout, capture: qs.has("aop-capture"),
        onLive: () => { live = true; canvas.classList.add("is-live"); clearTimeout(stillTimer); sky.classList.remove("aop-static", "sx-still"); } });
      if (!gl) { canvas.remove(); console.warn("[VOSS art of poker] no hardware WebGL2, stills kept."); return goStatic(); }
      sky.classList.add("aop-on");
      gl.set(U, VIEW, REDUCE);
      window.__vossAOP = gl;
    } catch (e) {
      console.warn("[VOSS art of poker] 3D unavailable, stills kept.", e);
      goStatic();
    }
  }
  // the build starts once the chapter is near (stage.js waits for the hero) and the main thread is idle
  // and the visitor has actually started moving down the page (true proximity, never during the hero's start)
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(() => load(), { timeout: 2500 }) : setTimeout(load, 600));
  const soon = () => {
    if (scrollY > innerHeight * .35) return idle();
    const on = () => { if (scrollY > innerHeight * .35) { removeEventListener("scroll", on); idle(); } };
    addEventListener("scroll", on, { passive: true });
  };
  addEventListener("voss:orbit-near", soon, { once: true });
  if (orbit.classList.contains("sx-near")) soon();

  window.vossAOP = {
    set(u, view, reduce) {
      U = u; VIEW = view; REDUCE = reduce;
      weigh(u);
      if (gl) gl.set(u, view, reduce);
      else if (view && u > .3) {
        load();
        // the visitor is already inside the chapter and the 3D is not on screen yet: show the stills meanwhile
        if (!stillTimer && u > .6) stillTimer = setTimeout(() => { if (!live) sky.classList.add("aop-static", "sx-still"); }, 1500);
      }
    }
  };
})();
