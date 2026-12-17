/*
  VOSS Sports · THE STADIUM REVEAL (home, 04 / Deportes).
  stage.js owns the casino elements and computes the scroll progress; this file
  owns ONLY the #stadium layers and is driven through window.vossSports.set().
    s: 0..1 baccarat → deportes      e: 0..1 deportes → libro
  Layers (back → front): plate · fog · floodlight rig · athletes (optional) ·
  3D balls (three.js, lazy) · particles (2D canvas) · shade.
*/
(() => {
  "use strict";
  const root = document.getElementById("stadium");
  if (!root) return;
  const sky = document.getElementById("sky");
  const plate = root.querySelector(".st-plate"), fog = root.querySelector(".st-fog"), rig = root.querySelector(".st-rig");
  const crew = root.querySelector(".st-athletes"), gl = root.querySelector(".st-3d"), fx = root.querySelector(".st-fx");
  const clip = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => (v = clip(v), v * v * (3 - 2 * v)), lerp = (a, b, f) => a + (b - a) * f;
  const phone = () => innerWidth <= 940;
  const BASE = "/assets/extreme/sports/", V = "?v=20261216-r4";

  /* Optional photographic athletes (transparent WebP cut-outs). Add an entry
     when the file exists in /assets/extreme/sports/ — nothing is requested
     otherwise. depth = parallax px; x/y/h in % of the scene; enter = start of
     its reveal within s; from = entry offset (vw, vh).
       { src: "football-player.webp", depth: 22, x: 58, y: 18, h: 78, enter: .38, from: [8, 6] },
       { src: "tennis-player.webp",   depth: 15, x: 76, y: 20, h: 58, enter: .46, from: [0, 0], back: true },
       { src: "basketball-player.webp", depth: 10, x: 86, y: 6, h: 46, enter: .52, from: [0, -4], back: true } */
  const ATHLETES = [];

  // floodlight banks: [x%, y%] desktop / mobile, aimed at the pitch
  const RIG = {
    desk: { lamps: [[37, 10], [46, 17], [55, 23], [66, 27], [79, 25], [90, 19], [98, 13]], aim: [70, 74] },
    mob: { lamps: [[6, 46], [22, 50], [40, 52], [60, 52], [78, 50], [94, 46]], aim: [52, 80] }
  };
  let lamps = [], layout = "";
  function buildRig() {
    const k = phone() ? "mob" : "desk";
    if (k === layout) return aimRig();
    layout = k; rig.textContent = "";
    lamps = RIG[k].lamps.map(([x, y], i) => {
      const el = document.createElement("i");
      el.style.left = x + "%"; el.style.top = y + "%";
      el.style.setProperty("--d", (i * .37 % 1.3).toFixed(2) + "s");
      el.innerHTML = "<b></b>";
      rig.append(el); return el;
    });
    aimRig();
  }
  function aimRig() {
    const W = root.clientWidth, H = root.clientHeight, [ax, ay] = RIG[layout].aim;
    lamps.forEach((el) => {
      const x = parseFloat(el.style.left) / 100 * W, y = parseFloat(el.style.top) / 100 * H;
      const dx = ax / 100 * W - x, dy = ay / 100 * H - y;
      el.firstChild.style.height = Math.hypot(dx, dy) * 1.1 + "px";
      el.firstChild.style.transform = "rotate(" + (Math.atan2(dy, dx) * 180 / Math.PI - 90) + "deg)";
    });
  }

  let athletes = [];
  function buildAthletes() {
    athletes = ATHLETES.map((a) => {
      const img = new Image(); img.alt = ""; img.decoding = "async"; img.src = BASE + a.src + V;
      img.className = "st-ath" + (a.back ? " is-back" : "");
      img.style.cssText = `left:${a.x}%;top:${a.y}%;height:${a.h}%`;
      img.onerror = () => img.remove();
      crew.append(img); return { a, img };
    });
  }

  /* ---------- particles: grass fragments, lit dust, champagne glints ---------- */
  const g2 = fx.getContext("2d");
  let P = [], FW = 1, FH = 1, fdpr = 1;
  function sizeFx() {
    fdpr = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.75);
    FW = root.clientWidth; FH = root.clientHeight;
    fx.width = Math.round(FW * fdpr); fx.height = Math.round(FH * fdpr);
    const n = phone() ? 70 : 150;
    P = Array.from({ length: n }, (_, i) => spawn(i % 5 === 0 ? 2 : i % 2 ? 1 : 0, true));
  }
  function spawn(type, any) {
    const mob = phone();
    // grass rises off the pitch around the action; dust anywhere in the beams
    const gx = mob ? [.15, .95] : [.42, 1], gy = mob ? [.62, .95] : [.55, .95];
    const x = type === 1 ? lerp(gx[0], gx[1], Math.random()) : Math.random(), y = type === 1 ? lerp(gy[0], gy[1], Math.random()) : (any ? Math.random() : 1.05);
    return { type, x, y, z: Math.random(), vx: (Math.random() - .35) * .02, vy: -(type === 1 ? .03 + Math.random() * .06 : .006 + Math.random() * .014),
      r: Math.random() * Math.PI * 2, vr: (Math.random() - .5) * 3, life: any ? Math.random() : 0, ttl: 3 + Math.random() * 5 };
  }
  function drawFx(s, e, dt, px, py) {
    g2.setTransform(fdpr, 0, 0, fdpr, 0, 0); g2.clearRect(0, 0, FW, FH);
    const dust = smooth((s - .3) / .3), grass = smooth((s - .45) / .3) * (1 - e), glint = smooth((s - .6) / .3);
    if (dust + grass + glint < .01) return;
    const warm = e; // particles turn champagne on the way to the library
    for (let i = 0; i < P.length; i++) {
      let p = P[i];
      p.life += dt / p.ttl;
      p.x += p.vx * dt * (p.type === 1 ? 1.6 : 1); p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.type === 1) p.vy += .018 * dt;                   // grass falls back
      if (p.life >= 1 || p.y < -.05 || p.y > 1.08) { p = P[i] = spawn(p.type, false); if (p.type !== 1) p.y = 1.02; }
      const fade = Math.sin(Math.PI * clip(p.life));
      const depth = 12 + p.z * 28;                          // up to 40 px of parallax
      const x = p.x * FW + px * depth, y = p.y * FH + py * depth;
      if (p.type === 0) {
        const a = fade * dust * (.25 + p.z * .5);
        if (a < .01) continue;
        g2.fillStyle = `rgba(${lerp(231, 255, warm) | 0},${lerp(214, 210, warm) | 0},${lerp(160, 140, warm) | 0},${a})`;
        g2.beginPath(); g2.arc(x, y, .6 + p.z * 1.6, 0, 6.283); g2.fill();
      } else if (p.type === 1) {
        const a = fade * grass * (.45 + p.z * .5);
        if (a < .01) continue;
        g2.save(); g2.translate(x, y); g2.rotate(p.r);
        g2.fillStyle = p.z > .6 ? `rgba(189,241,110,${a})` : `rgba(28,136,86,${a})`;
        const l = 3 + p.z * 6; g2.fillRect(-.7, -l / 2, 1.4 + p.z, l); g2.restore();
      } else {
        const a = fade * glint * (.35 + .65 * Math.abs(Math.sin(p.r * 2)));
        if (a < .02) continue;
        const l = 2 + p.z * 5;
        g2.strokeStyle = `rgba(255,243,214,${a})`; g2.lineWidth = .8;
        g2.beginPath(); g2.moveTo(x - l, y); g2.lineTo(x + l, y); g2.moveTo(x, y - l); g2.lineTo(x, y + l); g2.stroke();
      }
    }
  }

  /* ---------- 3D (lazy) with a 2D fallback ---------- */
  let balls = null, ball2d = null, loading = false;
  function softwareGL() {
    if (window.__vossNoGL) return true;            // test hook: force the 2D fallback
    try {
      const c = document.createElement("canvas"), x = c.getContext("webgl2") || c.getContext("webgl");
      if (!x) return true;
      const dbg = x.getExtension("WEBGL_debug_renderer_info");
      const ren = dbg ? String(x.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
      const lc = x.getExtension("WEBGL_lose_context"); lc && lc.loseContext();
      return /swiftshader|llvmpipe|software|basic render/i.test(ren) && !window.__vossForceGL;
    } catch (_) { return true; }
  }
  function load3D() {
    if (loading) return; loading = true;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
    if (softwareGL()) {
      idle(() => import(BASE + "balltex.js" + V).then((m) => {
        ball2d = m.footballSprite(phone() ? 260 : 360);
        ball2d.className = "st-ball2d"; root.insertBefore(ball2d, fx); kick();
      }).catch(() => {}));
      return;
    }
    idle(() => import(BASE + "ball3d.js" + V).then((m) => {
      try { balls = m.createBalls(gl, { mobile: phone() }); root.classList.add("has-3d"); kick(); }
      catch (err) { console.warn("[VOSS sports] 3D no disponible:", err); }
    }).catch((err) => console.warn("[VOSS sports] 3D no disponible:", err)));
  }

  /* ---------- state, input, loop ---------- */
  const st = { s: 0, e: 0, view: false, reduce: false, armed: false, tx: 0, ty: 0, px: 0, py: 0, t: 0, touch: 0 };
  function arm() {
    if (st.armed) return; st.armed = true;
    root.classList.add("is-armed");                         // CSS swaps in the stadium plates
    buildRig(); buildAthletes(); sizeFx(); load3D();
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { st.tx = e.clientX / innerWidth - .5; st.ty = e.clientY / innerHeight - .5; }
  }, { passive: true });
  // touch: a light nudge that relaxes back; never blocks the native scroll
  let lastTouch = null;
  addEventListener("touchmove", (e) => {
    const t = e.touches[0]; if (!t || st.s <= 0) return;
    if (lastTouch) { st.tx = clip((st.tx + (t.clientX - lastTouch[0]) / innerWidth * .8) + .5) - .5; st.ty = clip((st.ty + (t.clientY - lastTouch[1]) / innerHeight * .4) + .5) - .5; st.touch = 1; }
    lastTouch = [t.clientX, t.clientY];
  }, { passive: true });
  addEventListener("touchend", () => { lastTouch = null; }, { passive: true });

  let raf = 0, last = 0;
  const live = () => st.s > 0 && st.view && !document.hidden;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (!st.reduce) st.t += dt;
    const mob = phone();
    if (mob) {                                                // no cursor: autonomous camera + touch nudge
      st.touch *= Math.pow(.25, dt);
      const ax = Math.sin(st.t * .21) * .3, ay = Math.cos(st.t * .17) * .2;
      st.px += ((st.touch ? st.tx : ax) - st.px) * .04; st.py += ((st.touch ? st.ty : ay) - st.py) * .04;
    } else { st.px += (st.tx - st.px) * .06; st.py += (st.ty - st.py) * .06; }
    if (st.reduce) st.px = st.py = 0;
    const { s, e, px, py } = st;
    // DOM depth planes (px of travel at full pointer offset)
    plate.style.transform = `translate3d(${-px * 8}px,${-py * 8}px,0) scale(${lerp(1.12, 1.02, smooth((s - .3) / .5)) + e * .06})`;
    fog.style.transform = `translate3d(${-px * 10}px,${-py * 8}px,0)`;
    rig.style.transform = `translate3d(${-px * 14}px,${-py * 12}px,0)`;
    lamps.forEach((el, i) => el.style.setProperty("--on", (smooth((s - .4 - i * .045) / .1) * (1 - e * .8)).toFixed(3)));
    athletes.forEach(({ a, img }) => {
      const f = smooth((s - a.enter) / .28), out = smooth(e);
      img.style.opacity = f * (1 - out * .7);
      img.style.transform = `translate3d(calc(${(1 - f) * a.from[0] + out * (a.back ? 2 : -6)}vw + ${-px * a.depth * 2}px), calc(${(1 - f) * a.from[1] + out * 4}vh + ${-py * a.depth * 2}px), 0) scale(${lerp(.94, 1, f) - out * .08})`;
    });
    if (balls) balls.render({ s, e, t: st.t, px, py });
    if (ball2d) {
      const fd = smooth((s - .62) / .36);
      ball2d.style.opacity = fd;
      ball2d.style.transform = `translate3d(${(1 - fd) * 30 + e * 20 + px * 30}vw,${(1 - fd) * -40 - e * 10 + py * 30}vh,0) scale(${.2 + .8 * fd + e * 1.4}) rotate(${fd * 400 + st.t * 20}deg)`;
    }
    drawFx(s, e, st.reduce ? 0 : dt, -px * 2, -py * 2);
    if (live() && !st.reduce) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && st.armed && (live() || st.s === 0)) { last = 0; raf = requestAnimationFrame(frame); } }

  window.vossSports = {
    set(s, e, view, reduce, u) {
      st.reduce = !!reduce; st.view = !!view;
      if (!st.armed && (u > 2.3 || s > 0)) arm();
      const was = st.s;
      st.s = s; st.e = e;
      root.style.visibility = s > 0 ? "visible" : "hidden";   // nothing paints until the reveal starts
      root.classList.toggle("is-on", s > 0 && st.view);        // its CSS loops only run while it is seen
      if (s > 0 || was > 0) kick();
    }
  };
  addEventListener("resize", () => { if (!st.armed) return; buildRig(); sizeFx(); balls && balls.resize(); kick(); }, { passive: true });
  document.addEventListener("visibilitychange", kick);
  if (location.hash === "#deportes") arm();
  if (window.vossSportsWant) arm();
  dispatchEvent(new Event("scroll"));                         // let stage.js push the current state
})();
