/*
  VOSS Extreme 6.1 · ONE BOARD — hero controller (home only).
  Owns everything that touches the page: the bridge towards #directorio,
  deep-anchor entry, input (scroll, pointer, visibility, reduced motion) and
  the choice of host for the 3D set (set.js):
    1. set-worker.js with OffscreenCanvas → WebGL off the main thread;
    2. the main thread, where WebGL in workers is not available;
    3. the static still (oneboard/still-*.webp) without a hardware GPU.
  The set reports where the lamp ring is on screen; the bridge uses it.
  Decorative only: the canvas is aria-hidden + pointer-events:none, and any
  failure leaves the still image in place without blocking the page.
  QA: ?sig-main forces host 2; window.__vossSig.at(ms) / .render() replay the intro.
*/
const hero = document.querySelector("body.home .live-hero");
const stage = hero && hero.querySelector(".sig-stage");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const SEEN = "voss-sig-intro-v61";
let lampPx = null; // lamp ring on screen, in stage px: {x, y, r, ry} (from the 3D set)

const clip = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
const ease = (v) => 1 - Math.pow(1 - clip(v), 3);
const back = (v, s = 1.25) => { v = clip(v) - 1; return 1 + v * v * ((s + 1) * v + s); };
const lerp = (a, b, f) => a + (b - a) * f;


/* ---------------- Bridge: lamp ring → radar wave, lights → city ---------------- */
function initBridge() {
  const dir = document.getElementById("directorio");
  const radar = dir && dir.querySelector(".radar");
  if (!dir || !radar) return () => {};
  const el = document.createElement("div");
  el.className = "sig-bridge";
  el.setAttribute("aria-hidden", "true");
  const N = 14;
  el.innerHTML = `<span class="sig-bridge__ring"></span>${Array.from({ length: N }, () => '<i class="sig-bridge__dot"></i>').join("")}`;
  document.body.append(el);
  const ring = el.firstElementChild, dots = [...el.querySelectorAll("i")];
  // deterministic city-light targets in the lower-left of the coast photo
  const targets = dots.map((_, i) => [0.08 + ((i * 37) % 100) / 100 * 0.5, 0.58 + ((i * 53) % 100) / 100 * 0.3]);
  const champ = [231, 200, 140], radarC = [36, 232, 139];

  return function bridge() {
    const vh = innerHeight;
    const d = dir.getBoundingClientRect();
    dir.style.setProperty("--sig-out", clip(-d.top / (d.height || vh) * 1.6).toFixed(3));
    if (reduce.matches) { el.style.opacity = 0; return; }
    const q = clip(1 - d.top / vh); // 0: directory below the fold → 1: at top
    if (q <= 0 || q >= 1) { el.style.opacity = 0; return; }
    const m = stage.getBoundingClientRect();
    const L = lampPx || { x: m.width * .53, y: m.height * .14, r: Math.min(m.width * .2, 300), ry: Math.min(m.width * .2, 300) * .22 };
    const lx = m.left + L.x, ly = m.top + L.y, lr = Math.max(20, L.r), sq = clip((L.ry || lr * .24) / lr);
    const r = radar.getBoundingClientRect();
    const rx = r.left + r.width / 2, ry = r.top + r.height / 2, rr = r.width / 2;
    const f = smooth(q);
    const x = lerp(lx, rx, f), y = lerp(ly, ry, f), rad = lerp(lr, rr, f);
    const col = champ.map((c, i) => Math.round(lerp(c, radarC[i], smooth((q - .25) / .6))));
    // softer on phones, where the ring crosses the band while it travels
    el.style.opacity = Math.min(smooth(q / .18), 1 - smooth((q - .8) / .2)) * (innerWidth <= 940 ? .55 : 1);
    ring.style.cssText = `width:${rad * 2}px;height:${rad * 2 * lerp(sq, 1, f)}px;transform:translate(${x - rad}px,${y - rad * lerp(sq, 1, f)}px);border-color:rgb(${col});box-shadow:0 0 ${18 + 30 * f}px rgba(${col},.55),inset 0 0 22px rgba(${col},.3)`;
    dots.forEach((dot, i) => {
      const a = i / N * Math.PI * 2;
      const sx = lx + Math.cos(a) * lr, sy = ly + Math.sin(a) * lr * sq;
      const tx = d.left + targets[i][0] * d.width, ty = d.top + targets[i][1] * d.height;
      const g = smooth((q - .1 - (i % 5) * .03) / .75);
      dot.style.transform = `translate(${lerp(sx, tx, g)}px,${lerp(sy, ty, g)}px) scale(${lerp(1.4, .7, g)})`;
      dot.style.background = g > .6 ? (i % 3 ? "#ffcf7a" : "#bdf16e") : "#ffe2a6";
    });
  };
}

/* Deep-anchor entry (/#red, /#casino…): the first jump is instant, so a busy
   main thread can never cut a smooth fragment scroll short. In-page clicks
   keep the site’s smooth behaviour afterwards. */
if (location.hash && location.hash !== "#juego-privado") {
  const root = document.documentElement;
  root.style.scrollBehavior = "auto";
  const restore = () => setTimeout(() => root.style.removeProperty("scroll-behavior"), 1500);
  if (document.readyState === "complete") restore(); else addEventListener("load", restore, { once: true });
}

/* ---------------- Boot ---------------- */
function pageState() {
  const r = stage.getBoundingClientRect();
  const phone = innerWidth <= 940;
  return { W: r.width, H: r.height, vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio || 1,
    scrollY, heroH: hero.offsetHeight, stageTop: 0, exitSpan: phone ? r.height * .9 : hero.offsetHeight,
    mem: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0,
    reduce: reduce.matches, hidden: document.hidden };
}

function newCanvas() {
  const c = document.createElement("canvas");
  c.className = "sig-canvas";
  c.setAttribute("aria-hidden", "true");
  stage.append(c);
  return c;
}

// Host 1: worker. Resolves "worker" once the first frame is drawn, "main" if
// this browser cannot run WebGL in a worker, "still" without a hardware GPU.
function startWorker(canvas, st, skipIntro, api) {
  return new Promise((res) => {
    let worker;
    try { worker = new Worker(new URL("./set-worker.js", import.meta.url), { type: "module" }); }
    catch (_) { res("main"); return; }
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; if (v !== "worker") worker.terminate(); res(v); } };
    worker.onerror = () => done("main");           // e.g. module workers unsupported
    worker.onmessage = ({ data }) => {
      if (data.type === "live") { stage.classList.add("is-live"); done("worker"); }
      else if (data.type === "lamp") { lampPx = data.lamp; api.onLamp(); }
      else if (data.type === "fallback") done(data.why === "software" ? "still" : "main");
      else if (data.type === "error") { console.warn("[VOSS signature] worker:", data.message); done("still"); }
    };
    const off = canvas.transferControlToOffscreen();
    worker.postMessage({ type: "init", canvas: off, st, skipIntro }, [off]);
    api.send = () => worker.postMessage({ type: "state", st });
    api.resize = () => worker.postMessage({ type: "state", st, resize: true });
    api.endIntro = () => worker.postMessage({ type: "endIntro" });
    api.at = (ms) => worker.postMessage({ type: "at", ms });
    api.render = () => new Promise((r) => {
      const h = (e) => { if (e.data.type === "rendered") { worker.removeEventListener("message", h); r(); } };
      worker.addEventListener("message", h);
      worker.postMessage({ type: "render" });
    });
    api.stop = () => worker.terminate();
  });
}

// Host 2: main thread.
async function startMain(canvas, st, skipIntro, api) {
  const S = await import("./set.js");
  const gl = S.gpuContext(canvas);
  if (!gl) return "still";
  const [THREE, T] = await Promise.all([import("./vendor/three.module.min.js"), import("./textures.js")]);
  const set = await S.createSet(THREE, T, canvas, gl, { st, skipIntro, raf: (f) => requestAnimationFrame(f), onLive: () => stage.classList.add("is-live"), onLamp: (l) => { lampPx = l; api.onLamp(); } });
  Object.assign(api, { send: set.kick, resize: set.resize, endIntro: set.endIntro, at: set.at, render: async () => set.render(), stop: set.dispose });
  return "main";
}

async function boot() {
  if (!hero || !stage) return;
  const bridge = initBridge();
  let tick = 0;
  const onScroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; bridge(); }); };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll, { passive: true });
  onScroll();

  // Entered on a deeper anchor (#directorio, #red, #casino…): keep the main
  // thread free for the fragment scroll; build the set when the hero shows.
  const deep = location.hash && location.hash !== "#juego-privado" && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (deep) {
    let userMoved = false;
    const mark = () => { userMoved = true; };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, mark, { passive: true, once: true }));
    // let the fragment scroll finish (scrollend where supported), then one correction
    await new Promise((res) => {
      let done = false, idle = 0;
      const fin = () => { if (!done) { done = true; removeEventListener("scroll", bump); res(); } };
      const bump = () => { clearTimeout(idle); idle = setTimeout(fin, 450); };
      addEventListener("scroll", bump, { passive: true });
      addEventListener("scrollend", () => setTimeout(fin, 60), { passive: true, once: true });
      bump(); setTimeout(fin, 2500);
    });
    if (!userMoved && Math.abs(deep.getBoundingClientRect().top) > 8) deep.scrollIntoView({ behavior: "instant", block: "start" });
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
    await new Promise((res) => {
      const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); res(); } });
      io.observe(hero);
    });
  }

  // Intro bookkeeping lives here (storage and input are main-thread things).
  let seen = false;
  try { seen = sessionStorage.getItem(SEEN) === "1"; } catch (_) {}
  const skipIntro = reduce.matches || seen || scrollY > 20 || (!!location.hash && location.hash !== "#juego-privado");
  try { sessionStorage.setItem(SEEN, "1"); } catch (_) {}

  const st = { ...pageState(), visible: true, ptx: 0, pty: 0 };
  const api = { send() {}, resize() {}, endIntro() {}, at() {}, render: async () => {}, stop() {}, onLamp: onScroll };

  addEventListener("scroll", () => { st.scrollY = scrollY; api.send(); }, { passive: true });
  addEventListener("resize", () => { Object.assign(st, pageState()); api.resize(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { st.hidden = document.hidden; api.send(); });
  reduce.addEventListener("change", () => { st.reduce = reduce.matches; api.send(); });
  new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; api.send(); }).observe(hero);
  if (matchMedia("(pointer: fine)").matches) {
    const card = hero.querySelector(".hero-panel");
    const tilt = () => { if (!card || reduce.matches) return; card.style.setProperty("--ob-tx", (st.ptx * 5).toFixed(2) + "deg"); card.style.setProperty("--ob-ty", (-st.pty * 4).toFixed(2) + "deg"); };
    hero.addEventListener("pointermove", (e) => { st.ptx = e.clientX / innerWidth - .5; st.pty = e.clientY / innerHeight - .5; api.send(); tilt(); }, { passive: true });
    hero.addEventListener("pointerleave", () => { st.ptx = st.pty = 0; api.send(); tilt(); }, { passive: true });
  }
  // scrolling or keyboard during the intro hands control over at once
  const endIntro = () => api.endIntro();
  addEventListener("wheel", endIntro, { passive: true, once: true });
  addEventListener("touchmove", endIntro, { passive: true, once: true });
  addEventListener("keydown", (e) => { if (["ArrowDown", "PageDown", " ", "End"].includes(e.key)) endIntro(); });

  let canvas = newCanvas(), mode = "main";
  const forceMain = new URLSearchParams(location.search).has("sig-main");
  try {
    if (!forceMain && typeof OffscreenCanvas !== "undefined" && "transferControlToOffscreen" in canvas) {
      mode = await startWorker(canvas, st, skipIntro, api);
      if (mode === "main") { canvas.remove(); canvas = newCanvas(); }
    }
    if (mode === "main") mode = await startMain(canvas, st, skipIntro, api);
  } catch (err) {
    console.warn("[VOSS signature] 3D unavailable, static still kept.", err);
    mode = "still";
  }
  if (mode === "still") { canvas.remove(); stage.classList.add("is-fallback"); hero.classList.add("is-still"); return; }
  addEventListener("pagehide", (e) => { if (!e.persisted) api.stop(); });
  window.__vossSig = { mode, at: (ms) => api.at(ms), render: () => api.render() };
}

// Let the photo and text paint first; then build the set.
if (document.readyState === "complete") boot();
else addEventListener("load", boot, { once: true });
