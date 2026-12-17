/*
  VOSS · THE ART OF POKER — 3D (ES module, imported lazily by aop.js).
  One WebGL2 renderer and one scene for the whole chapter; everything is a pure function
  of the scroll position u ∈ [0,5] (smoothed with a critically damped follower for weight),
  so the choreography plays identically forwards and backwards.
    1 Texas Hold'em · A♠ K♠ arrive from depth on different paths, turn, a table and a flop.
    2 Pot Limit Omaha · the same two cards open into a five-card fan; C(5,2)=10 arcs.
    3 The Mathematics · the arcs close into orbits, the cards become particles, the rings
      of an instrument (equity, pot odds, EV, variance, combinatorics) lock into place.
    4 The Mind Game · rings break into points, the points wire themselves into a brain.
    5 The book · the network becomes the gold outline of "El juego detrás del juego".
  Three.js r170 is shared with the hero (same URL, already cached). Every texture is drawn
  procedurally on a canvas: no extra downloads.
*/
const THREE_URL = "/assets/extreme/signature/vendor/three.module.min.js";

const clip = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
const ramp = (u, a, b) => smooth((u - a) / (b - a));
const win = (u, a, b, c, d) => ramp(u, a, b) * (1 - ramp(u, c, d));
const lerp = (a, b, t) => a + (b - a) * t;
const outCubic = (t) => 1 - Math.pow(1 - clip(t), 3);
const outBack = (t) => { t = clip(t); const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// per-scene framing on phones (anchor height as a fraction of the viewport, camera distance factor)
const PHY = [.67, .595, .645, .69, .765], PHD = [1, 1.14, 1.22, 1.14, 1.1];
const scn = (arr, u) => { const x = Math.max(0, Math.min(4, u - 1)), i = Math.floor(Math.min(3, x)); return lerp(arr[i], arr[i + 1], smooth(x - i)); };
const breathe = () => new Promise((r) => (globalThis.scheduler && scheduler.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));

/* ---------------- suits as Path2D in a [-1,1] box (canvas y down) ---------------- */
function suitPath(s) {
  const p = new Path2D();
  if (s === "♥") {
    p.moveTo(0, -.42); p.bezierCurveTo(-.22, -1.02, -1.04, -.95, -1, -.3); p.bezierCurveTo(-.96, .24, -.36, .56, 0, 1);
    p.bezierCurveTo(.36, .56, .96, .24, 1, -.3); p.bezierCurveTo(1.04, -.95, .22, -1.02, 0, -.42); p.closePath();
  } else if (s === "♠") {
    p.moveTo(0, -1); p.bezierCurveTo(.38, -.52, 1.02, -.22, 1, .24); p.bezierCurveTo(.98, .72, .42, .82, .1, .46);
    p.bezierCurveTo(.13, .74, .28, .94, .46, 1); p.lineTo(-.46, 1); p.bezierCurveTo(-.28, .94, -.13, .74, -.1, .46);
    p.bezierCurveTo(-.42, .82, -.98, .72, -1, .24); p.bezierCurveTo(-1.02, -.22, -.38, -.52, 0, -1); p.closePath();
  } else if (s === "♦") {
    p.moveTo(0, -1); p.quadraticCurveTo(.32, -.42, .76, 0); p.quadraticCurveTo(.32, .42, 0, 1);
    p.quadraticCurveTo(-.32, .42, -.76, 0); p.quadraticCurveTo(-.32, -.42, 0, -1); p.closePath();
  } else {
    for (const [x, y] of [[0, -.5], [-.5, .08], [.5, .08]]) { p.moveTo(x + .44, y); p.arc(x, y, .44, 0, Math.PI * 2); }
    p.moveTo(-.2, 0); p.lineTo(.2, 0); p.lineTo(.08, .3); p.bezierCurveTo(.14, .74, .3, .94, .44, 1); p.lineTo(-.44, 1);
    p.bezierCurveTo(-.3, .94, -.14, .74, -.08, .3); p.closePath();
    p.moveTo(.22, -.08); p.arc(0, -.08, .22, 0, Math.PI * 2);
  }
  return p;
}
const RED = "#b3162f", INK = "#15120f", GOLD = "#c9a45c";

/* ---------------- card faces and the VOSS back ---------------- */
function paper(ctx, w, h, seed) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#fbf7ee"); g.addColorStop(.55, "#f3ecdd"); g.addColorStop(1, "#e8dfca");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(seed); ctx.globalAlpha = .05;
  for (let i = 0; i < 1400; i++) { ctx.fillStyle = r() < .5 ? "#7a6a4a" : "#fff"; ctx.fillRect(r() * w, r() * h, 1.4, 1.4); }
  ctx.globalAlpha = 1;
}
function pip(ctx, s, x, y, size, flip) {
  ctx.save(); ctx.translate(x, y); if (flip) ctx.rotate(Math.PI); ctx.scale(size, size);
  ctx.fill(suitPath(s)); ctx.restore();
}
function cardFace(rank, s, W) {
  const H = Math.round(W * 1.4), c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d"), col = s === "♥" || s === "♦" ? RED : INK, k = W / 512;
  paper(ctx, W, H, rank.charCodeAt(0) * 7 + s.charCodeAt(0));
  ctx.strokeStyle = "rgba(160,128,70,.55)"; ctx.lineWidth = 2 * k; ctx.strokeRect(22 * k, 22 * k, W - 44 * k, H - 44 * k);
  // indices
  ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  const idx = (flip) => {
    ctx.save(); if (flip) { ctx.translate(W, H); ctx.rotate(Math.PI); }
    ctx.font = `700 ${rank.length > 1 ? 66 : 78}px Georgia, 'Times New Roman', serif`.replace(/\d+px/, (m) => Math.round(parseInt(m) * k) + "px");
    ctx.fillText(rank, 62 * k, 108 * k); pip(ctx, s, 62 * k, 150 * k, 26 * k); ctx.restore();
  };
  idx(false); idx(true);
  const cx = W / 2, cy = H / 2;
  if (rank === "A") {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(150 * k, 150 * k); ctx.fill(suitPath(s));
    ctx.lineWidth = 2.2 / 150; ctx.strokeStyle = GOLD; ctx.translate(0, 0); ctx.scale(1.12, 1.12); ctx.stroke(suitPath(s)); ctx.restore();
    ctx.fillStyle = "rgba(150,120,64,.85)"; ctx.font = `600 ${Math.round(15 * k)}px Georgia, serif`; ctx.fillText("V O S S", cx, H - 70 * k);
  } else if (rank === "K" || rank === "Q" || rank === "J") {
    // typographic court: a framed panel, mirrored monogram and pips
    const px = 92 * k, py = 120 * k, pw = W - 184 * k, ph = H - 240 * k;
    const g = ctx.createLinearGradient(0, py, 0, py + ph);
    g.addColorStop(0, s === "♥" ? "#f6e3df" : "#ece6da"); g.addColorStop(.5, "#fbf6ea"); g.addColorStop(1, s === "♥" ? "#f6e3df" : "#ece6da");
    ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3 * k; ctx.strokeRect(px, py, pw, ph);
    ctx.lineWidth = 1.2 * k; ctx.strokeRect(px + 9 * k, py + 9 * k, pw - 18 * k, ph - 18 * k);
    ctx.beginPath(); ctx.moveTo(px + 9 * k, cy); ctx.lineTo(px + pw - 9 * k, cy); ctx.stroke();
    for (const flip of [false, true]) {
      ctx.save(); if (flip) { ctx.translate(W, H); ctx.rotate(Math.PI); }
      ctx.fillStyle = col; ctx.font = `italic 400 ${Math.round(150 * k)}px Georgia, 'Times New Roman', serif`;
      ctx.fillText(rank, cx, cy - 46 * k);
      pip(ctx, s, cx, cy - 32 * k - 150 * k - 34 * k, 22 * k);
      ctx.strokeStyle = "rgba(201,164,92,.9)"; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.arc(cx, cy - 98 * k, 108 * k, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore();
    }
  } else {
    const n = rank === "10" ? 10 : +rank, L = 150 * k, R = W - 150 * k, T = 140 * k, B = H - 140 * k, M = (T + B) / 2;
    const at = { 4: [[L, T], [R, T], [L, B], [R, B]],
      10: [[L, T], [R, T], [L, T + (B - T) / 3], [R, T + (B - T) / 3], [L, B - (B - T) / 3], [R, B - (B - T) / 3], [L, B], [R, B], [cx, T + (B - T) / 6], [cx, B - (B - T) / 6]] }[n] || [[cx, M]];
    ctx.fillStyle = col; for (const [x, y] of at) pip(ctx, s, x, y, 44 * k, y > M + 1);
  }
  return c;
}
function cardBack(W) {
  const H = Math.round(W * 1.4), c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d"), k = W / 512;
  const g = ctx.createRadialGradient(W * .5, H * .42, 10, W * .5, H * .5, H * .7);
  g.addColorStop(0, "#14523a"); g.addColorStop(.6, "#0a2f21"); g.addColorStop(1, "#041810");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(40 * k, 40 * k, W - 80 * k, H - 80 * k); ctx.clip();
  ctx.strokeStyle = "rgba(214,178,104,.22)"; ctx.lineWidth = 1.2 * k;
  const s = 34 * k;
  for (let x = -H; x < W + H; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = "#d4b06a"; ctx.lineWidth = 3 * k; ctx.strokeRect(28 * k, 28 * k, W - 56 * k, H - 56 * k);
  ctx.lineWidth = 1.2 * k; ctx.strokeRect(40 * k, 40 * k, W - 80 * k, H - 80 * k);
  const cx = W / 2, cy = H / 2;
  const m = ctx.createRadialGradient(cx, cy, 0, cx, cy, 130 * k); m.addColorStop(0, "#0d3a29"); m.addColorStop(1, "#06231a");
  ctx.fillStyle = m; ctx.beginPath(); ctx.arc(cx, cy, 128 * k, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#d4b06a"; ctx.lineWidth = 3 * k; ctx.stroke();
  ctx.lineWidth = 1 * k; ctx.beginPath(); ctx.arc(cx, cy, 114 * k, 0, Math.PI * 2); ctx.stroke();
  const gg = ctx.createLinearGradient(0, cy - 80 * k, 0, cy + 60 * k); gg.addColorStop(0, "#f7e2a8"); gg.addColorStop(.5, "#d0a656"); gg.addColorStop(1, "#9c7533");
  ctx.fillStyle = gg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `400 ${Math.round(150 * k)}px Georgia, 'Times New Roman', serif`; ctx.fillText("V", cx, cy - 8 * k);
  ctx.font = `700 ${Math.round(20 * k)}px Georgia, serif`; ctx.fillStyle = "#e3c27c";
  ctx.fillText("V  O  S  S", cx, cy + 186 * k); ctx.font = `600 ${Math.round(11 * k)}px Georgia, serif`; ctx.fillText("P O K E R", cx, cy + 212 * k);
  return c;
}
function feltTex(W) {
  const H = W / 2, c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d");
  ctx.save(); ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * .48, H * .46, 0, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * .5);
  g.addColorStop(0, "#17663d"); g.addColorStop(.6, "#0d4329"); g.addColorStop(1, "#06261a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(9); ctx.globalAlpha = .06; for (let i = 0; i < 5000; i++) { ctx.fillStyle = r() < .5 ? "#000" : "#5fbf86"; ctx.fillRect(r() * W, r() * H, 1.5, 1.5); }
  ctx.globalAlpha = 1; ctx.restore();
  ctx.strokeStyle = "#c9a45c"; ctx.lineWidth = W / 300; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * .48, H * .46, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(201,164,92,.45)"; ctx.lineWidth = W / 900; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * .4, H * .36, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.globalCompositeOperation = "destination-in"; ctx.translate(W / 2, H / 2); ctx.scale(1, H / W);
  const fm = ctx.createRadialGradient(0, 0, 0, 0, 0, W * .5); fm.addColorStop(0, "#000"); fm.addColorStop(.62, "#000"); fm.addColorStop(.97, "rgba(0,0,0,0)");
  ctx.fillStyle = fm; ctx.fillRect(-W / 2, -W / 2, W, W); ctx.restore();
  ctx.fillStyle = "rgba(220,190,120,.13)"; ctx.font = `400 ${Math.round(W / 14)}px Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("V O S S", W / 2, H * .7);
  return c;
}
function radialTex(size, stops) {
  const c = document.createElement("canvas"); c.width = c.height = size; const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size); return c;
}

/* ---------------- the instrument's engravings (one polar texture for all rings) ---------------- */
const RINGS = [0, 1, 2, 3, 4].map((k) => ({ r0: 1.0 + k * .38, r1: 1.0 + k * .38 + .17 }));
const RMAX = 2.62;
const EV_MIN = -50, EV_MAX = 150, EV_SPAN = 270 * Math.PI / 180, EV_START = -EV_SPAN / 2;
const evAngle = (v) => EV_START + EV_SPAN * (v - EV_MIN) / (EV_MAX - EV_MIN);
function engraving(S) {
  const c = document.createElement("canvas"); c.width = c.height = S; const ctx = c.getContext("2d");
  const ppu = S / (2 * RMAX), C = S / 2;
  const P = (r, a) => [C + r * ppu * Math.sin(a), C - r * ppu * Math.cos(a)];
  const tick = (r0, r1, a, w) => { const [x0, y0] = P(r0, a), [x1, y1] = P(r1, a); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  const arcText = (text, r, mid, size, inward) => {
    ctx.font = `600 ${size}px Georgia, 'Times New Roman', serif`;
    const chars = [...text], ws = chars.map((ch) => ctx.measureText(ch).width + size * .12), tot = ws.reduce((a, b) => a + b, 0);
    let a = mid + (inward ? 1 : -1) * tot / 2 / (r * ppu);
    chars.forEach((ch, i) => {
      const da = ws[i] / (r * ppu); a += (inward ? -1 : 1) * da / 2;
      const [x, y] = P(r, a); ctx.save(); ctx.translate(x, y); ctx.rotate(a + (inward ? Math.PI : 0));
      ctx.fillText(ch, 0, 0); ctx.restore(); a += (inward ? -1 : 1) * da / 2;
    });
  };
  ctx.strokeStyle = ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  RINGS.forEach(({ r0, r1 }, k) => {
    const w = r1 - r0, mid = (r0 + r1) / 2, fs = Math.max(9, Math.round(w * ppu * .3));
    ctx.globalAlpha = .9; ctx.lineWidth = Math.max(1, ppu * .006);
    ctx.beginPath(); ctx.arc(C, C, (r1 - w * .06) * ppu, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(C, C, (r0 + w * .06) * ppu, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = .55;
    if (k === 0) { // EQUITY · 0–100 % clockwise from the top
      for (let i = 0; i < 100; i++) tick(r1 - w * .06, r1 - w * (i % 25 === 0 ? .42 : i % 5 === 0 ? .28 : .16), i / 100 * Math.PI * 2, i % 25 === 0 ? 2 : 1);
      ctx.globalAlpha = .95; for (const v of [0, 25, 50, 75]) arcText(v + "%", r0 + w * .32, v / 100 * Math.PI * 2 + .12, Math.round(fs * .8), false);
      arcText("EQUITY", r0 + w * .32, Math.PI * .5 + .33, fs, false);
    } else if (k === 1) {
      for (let i = 0; i < 72; i++) tick(r1 - w * .06, r1 - w * (i % 6 ? .18 : .34), i / 72 * Math.PI * 2, 1);
      ctx.globalAlpha = .95; arcText("POT ODDS", mid - w * .06, 0, fs, false); arcText("50 ⁄ 200 = 25%", mid - w * .06, Math.PI, fs, true);
    } else if (k === 2) { // EXPECTED VALUE · −50 … +150 over 270°
      for (let v = EV_MIN; v <= EV_MAX; v += 5) tick(r1 - w * .06, r1 - w * (v % 50 === 0 ? .44 : v % 25 === 0 ? .3 : .16), evAngle(v), v % 50 === 0 ? 2 : 1);
      ctx.globalAlpha = .95; for (let v = EV_MIN; v <= EV_MAX; v += 50) arcText((v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v), r0 + w * .3, evAngle(v), Math.round(fs * .85), false);
      arcText("EXPECTED VALUE", mid - w * .04, Math.PI, Math.round(fs * .9), true);
    } else if (k === 3) {
      ctx.lineWidth = Math.max(1, ppu * .005); ctx.beginPath();
      for (let i = 0; i <= 720; i++) { const a = i / 720 * Math.PI * 2, rr = mid + w * .22 * Math.sin(a * 18) * Math.exp(-Math.pow(Math.sin(a * 1.5), 2) * 1.5); const [x, y] = P(rr, a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.globalAlpha = .95; arcText("VARIANCE · σ", r1 - w * .3, Math.PI * .25, fs, false); arcText("σ² = E[(X − μ)²]", r1 - w * .3, Math.PI * 1.25, Math.round(fs * .9), true);
    } else {
      for (let i = 0; i < 52; i++) tick(r1 - w * .06, r1 - w * .3, i / 52 * Math.PI * 2, 1.4);
      ctx.globalAlpha = .95; arcText("COMBINATORICS", r0 + w * .36, 0, fs, false);
      arcText("C(52,2) = 1.326", r0 + w * .36, Math.PI * .62, Math.round(fs * .85), false);
      arcText("C(52,4) = 270.725", r0 + w * .36, Math.PI * 1.0, Math.round(fs * .85), true);
      arcText("C(52,5) = 2.598.960", r0 + w * .36, Math.PI * 1.42, Math.round(fs * .85), false);
    }
  });
  return c;
}

/* ---------------- a recognizable brain, sampled as points (anatomical X lateral, Y up, Z anterior) ---------------- */
function noise3(x, y, z) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}
function hemi(side, dx, dy, dz, out) { // a point on one hemisphere for a unit direction
  let x = dx * (dx * side < 0 ? .7 : .8), y = dy * (dy < 0 ? .72 : 1.08), z = dz * 1.82;
  if (z > .6) y *= 1 - .14 * smooth((z - .6) / 1.2);                         // lower frontal pole
  if (z < -1.0) { x *= 1 - .18 * smooth((-z - 1.0) / .8); y *= 1 - .1 * smooth((-z - 1) / .8); } // occipital taper
  const temporal = Math.exp(-Math.pow((z - .2) / .62, 2)) * smooth((-dy - .05) / .5) * smooth((dx * side - .2) / .5);
  y -= .3 * temporal; x += side * .08 * temporal;                             // temporal lobe
  out[0] = x + side * .8 * (dx * side < 0 ? .93 : 1); out[1] = y; out[2] = z;
  return out;
}
function sampleBrain(n, r) {
  const P = new Float32Array(n * 3), lat = new Float32Array(n), inner = new Float32Array(n), surf = new Uint8Array(n);
  const tmp = [0, 0, 0]; let i = 0, guard = 0;
  const nCb = Math.round(n * .11), nSt = Math.round(n * .045), nIn = Math.round(n * .12), nCx = n - nCb - nSt - nIn;
  const put = (x, y, z, isIn, isSurf) => { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; lat[i] = x / 1.6; inner[i] = isIn; surf[i] = isSurf; i++; };
  const dir = () => { let x, y, z, d; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; d = x * x + y * y + z * z; } while (d > 1 || d < .01); d = Math.sqrt(d); return [x / d, y / d, z / d]; };
  while (i < nCx && guard++ < n * 40) {           // cerebral cortex: density follows the gyri
    const side = r() < .5 ? -1 : 1, [dx, dy, dz] = dir();
    if (dx * side < -.2 && r() < .55) continue;    // fewer points on the hidden medial faces
    hemi(side, dx, dy, dz, tmp);
    const [x, y, z] = tmp;
    const sylv = Math.abs(y - (-.1 - .28 * (z - .55))) ;                       // lateral (Sylvian) fissure
    if (Math.abs(x) > .95 && z > -.55 && z < 1.25 && y < .35 && sylv < .07) continue;
    const cen = Math.abs(z - (-.05 + .32 * (1 - y)));                           // central sulcus
    if (y > .15 && cen < .045 && Math.abs(x) > .3) continue;
    const f = noise3(x * 1.7 + 3, y * 1.7, z * 1.7) * 2.4 + noise3(x * 3.4, y * 3.4 + 7, z * 3.4) * .8;
    const g = 1 - Math.abs(Math.sin(f * Math.PI * 2.2));                         // 1 on a gyrus crest, 0 in a sulcus
    if (r() > .18 + .82 * Math.pow(g, 1.6)) continue;
    const k = 1 - .055 * (1 - g);
    put(x * k, y * k, z * k, 0, 1);
  }
  while (i < nCx + nCb && guard++ < n * 60) {     // cerebellum with its folia
    const [dx, dy, dz] = dir(); const x = dx * 1.05 * (1 - .12 * Math.exp(-dx * dx * 30)), y = -.78 + dy * .46, z = -1.32 + dz * .62;
    if (dy > .35 && dz > -.2) continue;
    if (Math.abs(Math.sin(y * 34 + dz * 3)) < .38) continue;
    put(x, y, z, 0, 1);
  }
  while (i < nCx + nCb + nSt) {                    // brainstem
    const t = r(), a = r() * Math.PI * 2, rad = .27 - .08 * t;
    put(Math.cos(a) * rad, -.7 - t * 1.15, -.5 - t * .3 + Math.sin(a) * rad * .8, 0, 1);
  }
  while (i < n) {                                  // interior: faint depth
    const side = r() < .5 ? -1 : 1, [dx, dy, dz] = dir(); hemi(side, dx, dy, dz, tmp); const s = .25 + .6 * Math.cbrt(r());
    put(tmp[0] * s + side * .3 * (1 - s), tmp[1] * s, tmp[2] * s, 1, 0);
  }
  return { P, lat, inner, surf };
}

/* ======================================================================================= */
export async function createAOP(canvas, opts) {
  const TIER = opts.tier, ULTRA = TIER === "ultra", LITE = TIER === "lite";
  const ctxAttr = { alpha: true, antialias: !LITE, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: !window.__vossForceGL, preserveDrawingBuffer: !!opts.capture };
  const glc = canvas.getContext("webgl2", ctxAttr);
  if (!glc) return null;
  const T = await import(THREE_URL);
  await breathe();

  const renderer = new T.WebGLRenderer({ canvas, context: glc, alpha: true, antialias: !LITE });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const DPR_MAX = Math.min(devicePixelRatio || 1, ULTRA ? 2 : LITE ? 1.25 : 1.6), DPR_MIN = LITE ? .75 : opts.phone ? .9 : 1;
  let dpr = DPR_MAX;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 120);
  const FOVT = Math.tan(30 * Math.PI / 360);
  const disposables = [];
  const keep = (x) => (disposables.push(x), x);
  const tex = (c, srgb = true) => { const t = keep(new T.CanvasTexture(c)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(ULTRA ? 8 : 4, renderer.capabilities.getMaxAnisotropy()); return t; };

  await breathe();
  /* ---- environment for reflections: a small studio baked once by PMREM ---- */
  {
    const env = new T.Scene(), box = new T.BoxGeometry(10, 10, 10);
    env.add(new T.Mesh(box, new T.MeshBasicMaterial({ color: 0x0a0d0b, side: T.BackSide })));
    const panel = (w, h, col, k, x, y, z, rx, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m); };
    panel(7, 2.4, 0xfff1dc, 5, 0, 4.9, 0, Math.PI / 2, 0);
    panel(2, 7, 0x2fd08a, 2.2, -4.9, 0, 0, 0, Math.PI / 2);
    panel(2, 7, 0xffc76a, 3.4, 4.9, .5, -1, 0, -Math.PI / 2);
    panel(6, 1.4, 0xffffff, 1.4, 0, 1, 4.9, 0, Math.PI);
    const pm = new T.PMREMGenerator(renderer);
    const rt = pm.fromScene(env, .035); scene.environment = rt.texture; disposables.push(rt); pm.dispose();
    env.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
  }
  await breathe();
  const hemiL = new T.HemisphereLight(0xfff4e0, 0x0b1a12, .55), key = new T.DirectionalLight(0xfff3df, 2.3), rim = new T.DirectionalLight(0x3cff9a, 1.6);
  key.position.set(3.5, 5, 6.5); rim.position.set(-5, 2.5, -4.5); scene.add(hemiL, key, rim);

  /* ---- cards ---- */
  const CW = 1.5, CH = 2.1, CT = .03, TW = ULTRA ? 512 : LITE ? 320 : 400;
  const shape = new T.Shape(); { const w = CW / 2, h = CH / 2, r = .12;
    shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r); shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r); shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h); }
  const faceGeo = keep(new T.ShapeGeometry(shape, 6)), backGeo = keep(new T.ShapeGeometry(shape, 6));
  for (const [g, flip] of [[faceGeo, false], [backGeo, true]]) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + CW / 2) / CW; uv.setXY(i, flip ? 1 - u : u, (p.getY(i) + CH / 2) / CH); }
  }
  const bodyGeo = keep(new T.ExtrudeGeometry(shape, { depth: CT, bevelEnabled: false, curveSegments: 6 })); bodyGeo.translate(0, 0, -CT / 2);
  const edgeMat = keep(new T.MeshStandardMaterial({ color: 0xd8bf86, metalness: .55, roughness: .38, transparent: true }));
  const FaceMat = ULTRA ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
  const faceProps = (map) => ULTRA ? { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .28, roughness: .42, metalness: 0, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: .9, transparent: true }
    : { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .3, roughness: .4, metalness: 0, envMapIntensity: .9, transparent: true };
  await breathe();
  const backTex = tex(cardBack(TW));
  const backMat = keep(new FaceMat({ ...faceProps(backTex), ...(ULTRA ? { sheen: .4, sheenColor: new T.Color(0xd4b06a) } : {}) }));
  function makeCard(rank, s) {
    const g = new T.Group(), faceMat = keep(new FaceMat(faceProps(tex(cardFace(rank, s, TW)))));
    const eM = keep(edgeMat.clone()), bM = keep(backMat.clone());
    const body = new T.Mesh(bodyGeo, eM), face = new T.Mesh(faceGeo, faceMat), back = new T.Mesh(backGeo, bM);
    face.position.z = CT / 2 + .0006; back.position.z = -CT / 2 - .0006; back.rotation.y = Math.PI;
    g.add(body, face, back); g.userData.mats = [faceMat, eM, bM]; return g;
  }
  const HAND = [["A", "♠"], ["K", "♠"], ["Q", "♥"], ["J", "♥"], ["10", "♣"]];
  const cards = [];
  for (const [rk, s] of HAND) { cards.push(makeCard(rk, s)); scene.add(cards[cards.length - 1]); await breathe(); }
  const flop = [["Q", "♠"], ["J", "♠"], ["4", "♦"]].map(([rk, s]) => { const c = makeCard(rk, s); c.scale.setScalar(.9); scene.add(c); return c; });
  await breathe();

  /* ---- the table (Hold'em) and soft contact shadows ---- */
  const felt = feltTex(LITE ? 1024 : 2048); await breathe();
  const tableMat = keep(new T.MeshStandardMaterial({ map: tex(felt), transparent: true, roughness: .9, metalness: 0, depthWrite: false }));
  const table = new T.Mesh(keep(new T.PlaneGeometry(16, 8)), tableMat); table.rotation.x = -Math.PI / 2; table.position.set(0, -2.05, -3.4); scene.add(table);
  const shadowTex = tex(radialTex(128, [[0, "rgba(0,0,0,.9)"], [.5, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]));
  const shadows = [0, 1].map(() => { const m = new T.Mesh(keep(new T.PlaneGeometry(1, 1)), keep(new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }))); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
  const haloTex = tex(radialTex(256, [[0, "rgba(255,255,255,1)"], [.35, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]));
  const halo = new T.Mesh(keep(new T.PlaneGeometry(1, 1)), keep(new T.MeshBasicMaterial({ map: haloTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false })));
  halo.position.z = -4.5; halo.renderOrder = -1; scene.add(halo);

  await breathe();
  /* ---- motion lines (the planet's connections become a flight into the room) ---- */
  const NST = LITE ? 70 : 150, stR = rng(3), stSeed = new Float32Array(NST * 2 * 4), stEnd = new Float32Array(NST * 2);
  for (let i = 0; i < NST; i++) { const a = stR() * Math.PI * 2, rad = 1.2 + stR() * 7, sp = .6 + stR(), ph = stR();
    for (let e = 0; e < 2; e++) { stSeed.set([Math.cos(a) * rad, Math.sin(a) * rad * .7, sp, ph], (i * 2 + e) * 4); stEnd[i * 2 + e] = e; } }
  const stGeo = keep(new T.BufferGeometry()); stGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(NST * 6), 3));
  stGeo.setAttribute("aSeed", new T.BufferAttribute(stSeed, 4)); stGeo.setAttribute("aEnd", new T.BufferAttribute(stEnd, 1));
  const stMat = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    uniforms: { uFlow: { value: 0 }, uA: { value: 0 }, uPull: { value: 0 } },
    vertexShader: `attribute vec4 aSeed; attribute float aEnd; uniform float uFlow, uPull; varying float vA;
      void main(){ float f=fract(aSeed.w+uFlow*aSeed.z); float z=-34.+f*40.; vec2 xy=aSeed.xy*mix(1.,.35,uPull)*(1.+f*.6);
        vec3 p=vec3(xy, z-aEnd*(1.2+2.6*aSeed.z)); vA=(1.-aEnd)*smoothstep(0.,.25,f)*(1.-smoothstep(.75,1.,f));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(vec3(.96,.82,.52)*1.1, vA*uA*.75);} ` }));
  const streaks = new T.LineSegments(stGeo, stMat); streaks.frustumCulled = false; streaks.renderOrder = 2; scene.add(streaks);

  /* ---- Lima bokeh behind the Omaha fan ---- */
  const NB = LITE ? 18 : 34, bR = rng(5), bPos = new Float32Array(NB * 3), bCol = new Float32Array(NB * 3), bSz = new Float32Array(NB);
  for (let i = 0; i < NB; i++) { bPos.set([(bR() - .5) * 18, (bR() - .5) * 9, -7 - bR() * 9], i * 3); const ruby = bR() < .62; bCol.set(ruby ? [.95, .22, .3] : [1, .78, .42], i * 3); bSz[i] = .5 + bR() * 1.3; }
  const bGeo = keep(new T.BufferGeometry()); bGeo.setAttribute("position", new T.BufferAttribute(bPos, 3)); bGeo.setAttribute("aCol", new T.BufferAttribute(bCol, 3)); bGeo.setAttribute("aSz", new T.BufferAttribute(bSz, 1));
  const bMat = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    uniforms: { uA: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aCol; attribute float aSz; uniform float uT, uPx; varying vec3 vC;
      void main(){ vec3 p=position; p.x+=sin(uT*.13+p.y)*.4; p.y+=cos(uT*.11+p.x*.3)*.25; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSz*uPx/-mv.z; vC=aCol;}`,
    fragmentShader: `uniform float uA; varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; if(r>1.)discard; float a=(1.-smoothstep(.82,1.,r))*(.55+.45*r*r); gl_FragColor=vec4(vC, a*uA*.22);} ` }));
  const bokeh = new T.Points(bGeo, bMat); bokeh.frustumCulled = false; bokeh.renderOrder = -1; scene.add(bokeh);

  await breathe();
  /* ---- the C(n,2) combinations: screen-width ribbons that later close into orbits ---- */
  const SEG = ULTRA ? 64 : 40, NV = 10 * (SEG + 1) * 2;
  const rbT = new Float32Array(NV), rbS = new Float32Array(NV), rbI = new Float32Array(NV), rbIdx = [];
  for (let a = 0, v = 0; a < 10; a++) for (let s = 0; s <= SEG; s++) for (const side of [-1, 1]) { rbT[v] = s / SEG; rbS[v] = side; rbI[v] = a; v++; }
  for (let a = 0; a < 10; a++) for (let s = 0; s < SEG; s++) { const b = (a * (SEG + 1) + s) * 2; rbIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const rbGeo = keep(new T.BufferGeometry()); rbGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(NV * 3), 3));
  rbGeo.setAttribute("aT", new T.BufferAttribute(rbT, 1)); rbGeo.setAttribute("aSide", new T.BufferAttribute(rbS, 1)); rbGeo.setAttribute("aArc", new T.BufferAttribute(rbI, 1)); rbGeo.setIndex(rbIdx);
  const PAIRS = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) PAIRS.push([i, j]);
  const rbU = { uA: { value: PAIRS.map(() => new T.Vector3()) }, uB: { value: PAIRS.map(() => new T.Vector3()) }, uLift: { value: new Float32Array(10) },
    uHi: { value: new Float32Array(10) }, uVis: { value: new Float32Array(10) }, uR: { value: new Float32Array(RINGS.map((g) => (g.r0 + g.r1) / 2)) },
    uRing: { value: new T.Matrix4() }, uMorph: { value: 0 }, uDraw: { value: 0 }, uAlpha: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uW: { value: 1.6 }, uT: { value: 0 } };
  const rbMat = keep(new T.ShaderMaterial({ uniforms: rbU, side: T.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float aT, aSide, aArc; uniform vec3 uA[10]; uniform vec3 uB[10]; uniform float uLift[10]; uniform float uHi[10]; uniform float uVis[10]; uniform float uR[5];
      uniform mat4 uRing; uniform float uMorph, uW; uniform vec2 uRes; varying float vT, vHi, vSide, vVis;
      vec3 P(int i, float t){ vec3 a=uA[i], b=uB[i]; vec3 m=(a+b)*.5+vec3(0., uLift[i], .35*uLift[i]); float s=1.-t; vec3 arc=s*s*a+2.*s*t*m+t*t*b;
        int k=i/2; float h=float(i-k*2); float ang=3.14159265*(h+t)+1.5707963; vec3 ring=(uRing*vec4(cos(ang)*uR[k], sin(ang)*uR[k], 0., 1.)).xyz;
        float e=smoothstep(0.,1.,clamp(uMorph*1.25-float(i)*.025,0.,1.)); return mix(arc, ring, e); }
      void main(){ int i=int(aArc+.5); float t=aT; mat4 pv=projectionMatrix*viewMatrix;
        vec4 c=pv*vec4(P(i,t),1.), c1=pv*vec4(P(i,min(t+.01,1.)),1.), c0=pv*vec4(P(i,max(t-.01,0.)),1.);
        vec2 d=(c1.xy/c1.w-c0.xy/c0.w)*uRes; d=length(d)>1e-5?normalize(d):vec2(1.,0.); vec2 n=vec2(-d.y,d.x);
        float w=uW*(1.+uHi[i]*1.3); c.xy+=n*aSide*w*2./uRes*c.w; gl_Position=c; vT=t; vHi=uHi[i]; vSide=aSide; vVis=uVis[i]; }`,
    fragmentShader: `uniform float uDraw, uAlpha, uMorph; uniform float uT; varying float vT, vHi, vSide, vVis;
      void main(){ float edge=1.-vSide*vSide; float draw=1.-smoothstep(uDraw-.06, uDraw, vT); float ends=smoothstep(0.,.05,vT)*(1.-smoothstep(.95,1.,vT));
        float flow=.75+.25*sin(vT*26.-uT*3.);
        vec3 col=mix(vec3(.93,.74,.42), vec3(1.,.93,.76), vHi);
        float a=uAlpha*vVis*edge*mix(draw, 1., uMorph)*mix(ends,1.,uMorph)*mix(.5,1.25,vHi)*flow;
        gl_FragColor=vec4(col, a);} ` }));
  const ribbons = new T.Mesh(rbGeo, rbMat); ribbons.frustumCulled = false; ribbons.renderOrder = 3; scene.add(ribbons);

  /* ---- the mathematics: an instrument of five rings ---- */
  await breathe();
  const INST = [-.52, .3, 0], inst = new T.Group(); inst.rotation.set(...INST); scene.add(inst);
  const engTex = tex(engraving(LITE ? 1024 : opts.phone ? 1536 : 2048), false);
  await breathe();
  const ringMeshes = [], ringMats = [];
  const RINGMAT = [
    { color: 0x9aa4aa, metalness: 1, roughness: .32, emissive: 0xffd28a, ei: .9 },   // titanium
    { color: 0xc9a45c, metalness: 1, roughness: .26, emissive: 0xfff1cc, ei: .75 },  // brushed gold
    { color: 0xdfe8e4, metalness: 0, roughness: .06, emissive: 0xffe3a6, ei: 1.1, glass: true },
    { color: 0x8f989e, metalness: 1, roughness: .38, emissive: 0xffd28a, ei: .9 },
    { color: 0xb8924c, metalness: 1, roughness: .3, emissive: 0xfff1cc, ei: .75 }];
  const ringEdge = keep(new T.MeshStandardMaterial({ color: 0xe9c98c, metalness: 1, roughness: .2, emissive: 0xc9973f, emissiveIntensity: .35, transparent: true }));
  for (let k = 0; k < RINGS.length; k++) { const { r0, r1 } = RINGS[k];
    const s = new T.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); const h = new T.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h);
    const g = keep(new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 2, curveSegments: ULTRA ? 128 : 84 }));
    g.translate(0, 0, -.035);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * RMAX) + .5, p.getY(i) / (2 * RMAX) + .5);
    const d = RINGMAT[k], M = d.glass ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    const m = keep(new M({ color: d.color, metalness: d.metalness, roughness: d.roughness, emissive: d.emissive, emissiveMap: engTex, emissiveIntensity: d.ei,
      transparent: true, envMapIntensity: d.glass ? 1.6 : 1.15, ...(d.glass ? { clearcoat: 1, clearcoatRoughness: .05, opacity: .5 } : {}) }));
    m.userData.base = d.glass ? .5 : 1;
    const mesh = new T.Mesh(g, [m, ringEdge]); inst.add(mesh); ringMeshes.push(mesh); ringMats.push(m);
    await breathe();
  }
  const eqU = { uEq: { value: .3 }, uA: { value: 0 }, uCol: { value: new T.Color() } };
  const eqArc = new T.Mesh(keep(new T.RingGeometry(RINGS[0].r0 - .12, RINGS[0].r0 - .02, 128, 1)), keep(new T.ShaderMaterial({ uniforms: eqU, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uEq, uA; uniform vec3 uCol; varying vec2 vP;
      void main(){ float a=atan(vP.x, vP.y)/6.2831853; a=a<0.?a+1.:a; float fill=step(a,uEq);
        float need=1.-smoothstep(.0,.0035,abs(a-.25)); vec3 c=uCol*fill*1.2+vec3(1.,.93,.75)*need*1.4+vec3(.35,.3,.2)*(1.-fill)*.25;
        gl_FragColor=vec4(c, uA*(fill*.85+need+.12));}` })));
  eqArc.position.z = .045; inst.add(eqArc);
  const pointer = new T.Mesh(keep(new T.ConeGeometry(.075, .16, 3)), keep(new T.MeshStandardMaterial({ color: 0xf2d38f, metalness: 1, roughness: .2, emissive: 0xc9973f, emissiveIntensity: .6, transparent: true })));
  pointer.rotation.z = Math.PI; pointer.position.set(0, RINGS[2].r1 + .13, .04); inst.add(pointer);
  const coreMat = keep(new T.MeshPhysicalMaterial({ color: 0x1b2a24, metalness: 0, roughness: .08, clearcoat: 1, emissive: 0x2a9a63, emissiveIntensity: 1.2, transparent: true }));
  const core = new T.Mesh(keep(new T.SphereGeometry(.34, 40, 24)), coreMat); inst.add(core);
  await breathe();

  /* ---- particles: cards → orbits → brain → book (one buffer, four keyframes) ---- */
  const N = ULTRA ? 9000 : LITE ? 2400 : 4800;
  const R = rng(17), K0 = new Float32Array(N * 3), K1 = new Float32Array(N * 3), K2 = new Float32Array(N * 3), K3 = new Float32Array(N * 3), AR = new Float32Array(N * 4);
  const brain = sampleBrain(N, R);
  await breathe();
  const BS = 1.22, brainM = new T.Matrix4().makeRotationFromEuler(new T.Euler(.16, -.38, 0, "YXZ")).multiply(new T.Matrix4().makeScale(BS, BS, BS));
  const v3 = new T.Vector3();
  const fanPoseM = (i) => { const a = (i - 2) * .19, m = new T.Matrix4(); m.compose(new T.Vector3(4.6 * Math.sin(a), 4.6 * Math.cos(a) - 4.6 - .62, .02 * i), new T.Quaternion().setFromEuler(new T.Euler(-.05, 0, -a)), new T.Vector3(1, 1, 1)); return m; };
  const fanMs = [0, 1, 2, 3, 4].map(fanPoseM);
  const instM = new T.Matrix4().makeRotationFromEuler(new T.Euler(...INST));
  const ringLen = RINGS.map((g) => (g.r0 + g.r1) / 2), ringSum = ringLen.reduce((a, b) => a + b, 0);
  // book outline (world, cover centred at the origin, facing the camera)
  const BW = 3.1, BH = BW * 464 / 419;
  const bx = BW / 2, by = BH / 2;
  const sx = -bx + BW * .235;
  const lines = [
    [[-bx, -by, 0], [bx, -by, 0]], [[bx, -by, 0], [bx, by, 0]], [[bx, by, 0], [-bx, by, 0]], [[-bx, by, 0], [-bx, -by, 0]],
    [[sx, by * .97, 0], [sx, -by * .97, 0]], [[-bx + BW * .03, by * .9, 0], [-bx + BW * .03, -by * .9, 0]],
    [[sx + BW * .04, by * .86, 0], [bx - BW * .04, by * .86, 0]], [[sx + BW * .04, -by * .9, 0], [bx - BW * .04, -by * .9, 0]],
    [[sx + BW * .04, by * .86, 0], [sx + BW * .04, -by * .9, 0]], [[bx - BW * .04, by * .86, 0], [bx - BW * .04, -by * .9, 0]]];
  const lineLen = lines.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), lineSum = lineLen.reduce((a, b) => a + b, 0);
  const onBook = (s, out) => { s = ((s % 1) + 1) % 1 * lineSum; let k = 0; while (k < lines.length - 1 && s > lineLen[k]) s -= lineLen[k++]; const [a, b] = lines[k], t = s / lineLen[k];
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };
  const tmp3 = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const r = R();
    // K0: on one of the five cards (fan pose), a third of them on the edges
    const c = Math.floor(R() * 5); let x, y;
    if (R() < .3) { const e = R() * 2 * (CW + CH); x = e < CW ? e - CW / 2 : e < CW + CH ? CW / 2 : e < 2 * CW + CH ? CW / 2 - (e - CW - CH) : -CW / 2; y = e < CW ? -CH / 2 : e < CW + CH ? e - CW - CH / 2 : e < 2 * CW + CH ? CH / 2 : CH / 2 - (e - 2 * CW - CH); }
    else { x = (R() - .5) * CW; y = (R() - .5) * CH; }
    v3.set(x, y, (R() - .5) * CT).applyMatrix4(fanMs[c]); K0.set([v3.x, v3.y, v3.z], i * 3);
    // K1: on a ring of the aligned instrument
    let q = R() * ringSum, k = 0; while (k < 4 && q > ringLen[k]) q -= ringLen[k++];
    const a = R() * Math.PI * 2, rr = lerp(RINGS[k].r0, RINGS[k].r1, R());
    v3.set(Math.cos(a) * rr, Math.sin(a) * rr, (R() - .5) * .08).applyMatrix4(instM); K1.set([v3.x, v3.y, v3.z], i * 3);
    // K2: brain (anatomical → world: lateral view, anterior to the right)
    const bxA = brain.P[i * 3], byA = brain.P[i * 3 + 1], bzA = brain.P[i * 3 + 2];
    v3.set(bzA, byA + .12, -bxA).applyMatrix4(brainM); K2.set([v3.x, v3.y, v3.z], i * 3);
    // K3: the book's gold outline
    onBook(R(), tmp3); K3.set([tmp3[0] + (R() - .5) * .025, tmp3[1] + (R() - .5) * .025, tmp3[2]], i * 3);
    AR.set([r, brain.lat[i], brain.inner[i], .6 + R() * .8], i * 4);
    if ((i & 1023) === 1023) await breathe();
  }
  const COMMON = `uniform float uK, uTime, uBreath, uPtrOn, uTapT, uMind; uniform mat3 uSway; uniform vec3 uPtr, uTapP;
    attribute vec3 aK0, aK1, aK2, aK3; attribute vec4 aR;
    vec3 stageP(out float seg, out float f){
      float s=.4; seg=clamp(floor(uK),0.,2.); f=clamp((uK-seg)*(1.+s)-aR.x*s,0.,1.); float e=f*f*(3.-2.*f);
      vec3 b2=uSway*aK2*uBreath; vec3 A=seg<.5?aK0:seg<1.5?aK1:b2; vec3 B=seg<.5?aK1:seg<1.5?b2:aK3;
      vec3 p=mix(A,B,e); float sw=sin(3.14159*e)*(.45+aR.x*.9)*(seg<.5?1.:seg<1.5?.7:-.6);
      float c=cos(sw), sn=sin(sw); p.xz=mat2(c,-sn,sn,c)*p.xz; p.y+=sin(3.14159*e)*(aR.x-.5)*.9;
      vec3 d=p-uPtr; p+=normalize(d+1e-4)*uPtrOn*uMind*.22*exp(-dot(d,d)*1.6);
      return p; }`;
  const ptU = { uK: { value: 0 }, uTime: { value: 0 }, uBreath: { value: 1 }, uPtrOn: { value: 0 }, uPtr: { value: new T.Vector3(0, 0, 99) }, uTapT: { value: -9 }, uTapP: { value: new T.Vector3(0, 0, 99) },
    uSway: { value: new T.Matrix3() }, uMind: { value: 0 }, uWave: { value: -9 }, uA: { value: 0 }, uPx: { value: 1 }, uSize: { value: ULTRA ? .034 : .04 }, uEdge: { value: 0 }, uBook: { value: 0 } };
  const pGeo = keep(new T.BufferGeometry());
  pGeo.setAttribute("position", new T.BufferAttribute(K2, 3)); pGeo.setAttribute("aK0", new T.BufferAttribute(K0, 3)); pGeo.setAttribute("aK1", new T.BufferAttribute(K1, 3));
  pGeo.setAttribute("aK2", new T.BufferAttribute(K2, 3)); pGeo.setAttribute("aK3", new T.BufferAttribute(K3, 3)); pGeo.setAttribute("aR", new T.BufferAttribute(AR, 4));
  const glow = `float glow(vec3 p){ float g=0.; vec3 d=p-uPtr; g+=uPtrOn*1.4*exp(-dot(d,d)*1.8); float tt=uTime-uTapT; vec3 e=p-uTapP; g+=1.6*exp(-pow(length(e)-tt*2.6,2.)*14.)*exp(-tt*1.3)*step(0.,tt);
      g+=1.8*exp(-pow((aR.y-uWave)*3.2,2.)); g+=.35*uMind*(.5+.5*sin(uTime*1.6+aR.x*40.+aK2.x*3.)); return g; }`;
  const pMat = keep(new T.ShaderMaterial({ uniforms: ptU, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `${COMMON} uniform float uWave, uPx, uSize, uBook; varying vec3 vC; varying float vA; ${glow}
      void main(){ float seg, f; vec3 p=stageP(seg, f); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float k=seg+f; float g=glow(p)*smoothstep(1.4,2.,k)*(1.-smoothstep(2.6,3.,k));
        vec3 cream=vec3(1.,.95,.84), gold=vec3(.98,.76,.4), neural=mix(vec3(.98,.78,.42), vec3(.55,.95,.55), aR.z*.7);
        vC=k<1.?mix(cream,gold,k):k<2.?mix(gold,neural,k-1.):mix(neural,gold,k-2.); vC+=vec3(1.,.86,.55)*g;
        float st=k<1.?mix(1.,.55,k):k<2.?mix(.55,.3,k-1.):mix(.3,.26,k-2.); st*=1.-.45*sin(3.14159*clamp(k-1.,0.,1.))-.4*sin(3.14159*clamp(k-2.,0.,1.));
        vA=mix(1.,.45,aR.z)*(1.+g*.8)*st*(1.-uBook*.7);
        gl_PointSize=uSize*aR.w*uPx/-mv.z*(1.+g*.6)*(1.+sin(3.14159*f)*.5)*(k>1.5?.85:1.); }`,
    fragmentShader: `uniform float uA; varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d)*4.; if(r>1.)discard; float a=1.-r; gl_FragColor=vec4(vC, a*a*vA*uA);} ` }));
  const points = new T.Points(pGeo, pMat); points.frustumCulled = false; points.renderOrder = 5; scene.add(points);
  await breathe();

  // synapses: nearest neighbours in the brain (spatial hash), carried through every keyframe
  const MAXE = ULTRA ? 9000 : LITE ? 1800 : 4200, cell = .24 * BS, grid = new Map(), keyOf = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < N; i++) if (brain.surf[i]) { const kk = keyOf(K2[i * 3], K2[i * 3 + 1], K2[i * 3 + 2]); (grid.get(kk) || grid.set(kk, []).get(kk)).push(i); }
  const edges = [], seen = new Set(), md2 = (cell * 1.05) ** 2;
  for (let i = 0; i < N && edges.length < MAXE; i++) {
    if (!brain.surf[i] || R() > (ULTRA ? .75 : .7)) continue;
    const x = K2[i * 3], y = K2[i * 3 + 1], z = K2[i * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let b1 = -1, b2 = -1, d1 = md2, d2 = md2;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const L = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!L) continue;
      for (const j of L) { if (j === i) continue; const dx = K2[j * 3] - x, dy = K2[j * 3 + 1] - y, dz = K2[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = j; } else if (d < d2) { d2 = d; b2 = j; } }
    }
    for (const j of [b1, b2]) { if (j < 0) continue; const id = i < j ? i * N + j : j * N + i; if (!seen.has(id)) { seen.add(id); edges.push(i, j); } }
    if ((i & 511) === 511) await breathe();
  }
  const NE = edges.length / 2, eA = {};
  for (const nm of ["aK0", "aK1", "aK2", "aK3"]) eA[nm] = new Float32Array(NE * 6);
  const eR = new Float32Array(NE * 8), src = { aK0: K0, aK1: K1, aK2: K2 };
  for (let e = 0; e < NE; e++) {
    const s0 = R(), len = .018 + R() * .03;
    for (let h = 0; h < 2; h++) {
      const i = edges[e * 2 + h], o = (e * 2 + h) * 3;
      for (const nm of ["aK0", "aK1", "aK2"]) eA[nm].set(src[nm].subarray(i * 3, i * 3 + 3), o);
      onBook(s0 + h * len, tmp3); eA.aK3.set(tmp3, o);
      eR.set([AR[edges[e * 2] * 4], AR[i * 4 + 1], 0, 1], (e * 2 + h) * 4);
    }
  }
  const eGeo = keep(new T.BufferGeometry()); eGeo.setAttribute("position", new T.BufferAttribute(eA.aK2, 3));
  for (const nm of ["aK0", "aK1", "aK2", "aK3"]) eGeo.setAttribute(nm, new T.BufferAttribute(eA[nm], 3)); eGeo.setAttribute("aR", new T.BufferAttribute(eR, 4));
  const eMat = keep(new T.ShaderMaterial({ uniforms: ptU, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `${COMMON} uniform float uWave; varying float vG; ${glow} void main(){ float seg, f; vec3 p=stageP(seg, f); vG=glow(p); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uEdge, uBook; varying float vG; void main(){ vec3 c=mix(vec3(.92,.72,.4), vec3(1.,.9,.62), uBook); gl_FragColor=vec4(c*(1.+vG), uEdge*(.14+uBook*.5+vG*.3));}` }));
  const synapses = new T.LineSegments(eGeo, eMat); synapses.frustumCulled = false; synapses.renderOrder = 4; scene.add(synapses);
  // travelling impulses along random synapses
  const NS = ULTRA ? 520 : LITE ? 110 : 260, sA = new Float32Array(NS * 3), sB = new Float32Array(NS * 3), sP = new Float32Array(NS * 2);
  for (let s = 0; s < NS; s++) { const e = Math.floor(R() * NE); sA.set(eA.aK2.subarray(e * 6, e * 6 + 3), s * 3); sB.set(eA.aK2.subarray(e * 6 + 3, e * 6 + 6), s * 3); sP.set([R(), .35 + R() * .9], s * 2); }
  const sGeo = keep(new T.BufferGeometry()); sGeo.setAttribute("position", new T.BufferAttribute(sA, 3)); sGeo.setAttribute("aB", new T.BufferAttribute(sB, 3)); sGeo.setAttribute("aP", new T.BufferAttribute(sP, 2));
  const sMat = keep(new T.ShaderMaterial({ uniforms: ptU, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float uTime, uPx, uBreath; uniform mat3 uSway; attribute vec3 aB; attribute vec2 aP; varying float vA;
      void main(){ float f=fract(aP.x+uTime*aP.y*.6); vec3 p=uSway*mix(position, aB, f)*uBreath; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=sin(3.14159*f); gl_PointSize=.09*uPx/-mv.z;}`,
    fragmentShader: `uniform float uMind; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d)*4.; if(r>1.)discard; gl_FragColor=vec4(1.,.86,.5, (1.-r)*vA*uMind);} ` }));
  const sparks = new T.Points(sGeo, sMat); sparks.frustumCulled = false; sparks.renderOrder = 6; scene.add(sparks);
  await breathe();

  /* ---- layout: the world origin projects onto the art anchor of the page ---- */
  let W = 1, H = 1, PH = opts.phone, base = 20, ax = 0, ay = -1, uNow = 0;
  const anchorY = (u) => PH ? H * scn(PHY, u) : H * .52;
  function aim(u) { const y = anchorY(u); if (Math.abs(y - ay) > .5) { ay = y; camera.setViewOffset(W, H, W / 2 - ax, H / 2 - ay, W, H); camera.updateProjectionMatrix(); } }
  function layout() {
    W = Math.max(1, canvas.clientWidth); H = Math.max(1, canvas.clientHeight);
    PH = matchMedia("(max-width: 940px)").matches;
    ax = PH ? W * .5 : W * .7;
    const S = PH ? Math.min(W * .9, H * .4) : Math.min(W * .45, H * .8);   // pixels spanned by 6 world units
    base = 3 * H / (S * FOVT);
    camera.aspect = W / H; ay = -1; aim(uNow);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    const px = H / (2 * FOVT);
    ptU.uPx.value = px * dpr; bMat.uniforms.uPx.value = px * dpr; rbU.uRes.value.set(W, H); rbU.uW.value = (PH ? 1.4 : 1.9);
    opts.onLayout && opts.onLayout({ x: Math.round(ax), y: Math.round(anchorY(5)), bookW: Math.round(BW * px / (base * (PH ? PHD[4] : 1))) });
  }
  const ro = new ResizeObserver(() => { layout(); kick(); }); ro.observe(canvas);
  layout();

  /* ---- choreography ---- */
  const CAM = [ // u, azimuth, elevation, distance factor
    [0, 0, .12, 1.06], [1, 0, .13, 1], [1.25, 0, .13, 1], [1.9, -.13, .17, .87], [2.2, -.13, .17, .87], [2.75, .5, .2, 1.0], [3.0, .2, .1, 1.0],
    [3.3, .2, .1, 1.0], [3.8, .12, .07, 1.02], [4.15, .22, .05, .86], [4.35, .22, .05, .86], [4.9, 0, 0, 1.0], [5, 0, 0, 1.0]];
  const camAt = (u, o) => { let k = 0; while (k < CAM.length - 2 && u > CAM[k + 1][0]) k++; const A = CAM[k], B = CAM[k + 1], t = smooth((u - A[0]) / (B[0] - A[0])); for (let j = 1; j < 4; j++) o[j - 1] = lerp(A[j], B[j], t); return o; };
  const COL = { key: [0xfff3df, 0xffd9cf, 0xffe9c4, 0xe6ffd8, 0xffe6b8], rim: [0x3cff9a, 0xff2a4a, 0xffc46a, 0x9dff6a, 0xffcf7a], rimI: [1.6, 2.6, 1.4, 1.2, 1.3],
    halo: [0x0f7a44, 0x8a0f26, 0x8a6420, 0x2d7a1a, 0x8a6a2a], haloA: [.5, .75, .45, .5, .42] };
  const cA = new T.Color(), cB = new T.Color();
  const mixCol = (arr, u, out) => { const x = Math.max(0, Math.min(4, u - 1)), i = Math.floor(Math.min(3, x)); cA.set(arr[i]); cB.set(arr[i + 1]); return out.copy(cA).lerp(cB, smooth(x - i)); };
  const mixNum = (arr, u) => { const x = Math.max(0, Math.min(4, u - 1)), i = Math.floor(Math.min(3, x)); return lerp(arr[i], arr[i + 1], smooth(x - i)); };

  const ui = { plo: 5, combo: -1, tour: -1, eq: .3, flop: false };
  const S = { u: 0, nS: 5, v4: 1, eq: .3, ev: 10, flop: 0, hi: new Float32Array(10), lift: new Float32Array(5), ptr: new T.Vector3(0, 0, 99), ptrOn: 0, par: [0, 0] };
  let U = 0, VIEW = false, REDUCE = false, raf = 0, last = 0, time = 0, alive = true, liveSent = false, ptrNdc = null;
  const cam = [0, 0, 1], poseP = new T.Vector3(), poseR = new T.Euler(), tmpV = new T.Vector3(), up = new T.Vector3();
  const HOLD = [{ p: [-.9, .12, 0], r: [-.06, .22, .14], s: [-2.4, 1.6, -38], c: [-5.6, -1.4, -10], r0: [2.4, 2.9, 1.3] },
    { p: [.82, -.04, .34], r: [-.04, -.18, -.12], s: [3.2, -3.6, -30], c: [6.0, 2.8, -8], r0: [-1.9, -2.6, -1.1] }];
  const ENTRY = [null, null, { s: [-1.8, 3.4, -24], r0: [1.6, 3.6, .9] }, { s: [0, 4.2, -26], r0: [-1.4, 3.1, -1.2] }, { s: [2.2, 3.2, -24], r0: [2.1, 2.7, 1.4] }];
  const qb = (a, c, b, t, j) => (1 - t) * (1 - t) * a[j] + 2 * (1 - t) * t * c[j] + t * t * b[j];

  function holdPose(i, u, P, Rr) {
    const h = HOLD[i], t = outCubic((u - (i ? .5 : .4)) / .45), tr = outBack((u - (i ? .5 : .4)) / .45), flip = smooth((u - .78 - i * .04) / .22);
    P.set(qb(h.s, h.c, h.p, t, 0), qb(h.s, h.c, h.p, t, 1), qb(h.s, h.c, h.p, t, 2));
    Rr.set(lerp(h.r0[0], h.r[0], tr), lerp(h.r0[1] + Math.PI, h.r[1] + Math.PI, tr) - Math.PI * flip, lerp(h.r0[2], h.r[2], tr));
    return t;
  }
  function fanPose(i, P, Rr) {
    const n = S.nS, a = (i - (n - 1) / 2) * .19 * (i === 4 ? 1 : 1);
    P.set(4.6 * Math.sin(a), 4.6 * Math.cos(a) - 4.6 - .62, .02 * i); Rr.set(-.05, 0, -a);
    const l = S.lift[i]; if (l > .001) { P.x += Math.sin(a) * .32 * l; P.y += Math.cos(a) * .32 * l; P.z += .12 * l; }
    if (i === 4) P.y -= (1 - S.v4) * 3.2;
  }
  const P1 = new T.Vector3(), R1 = new T.Euler(), P2 = new T.Vector3(), R2 = new T.Euler();
  function placeCard(card, P, Rr, s, op) {
    card.position.copy(P); card.rotation.copy(Rr); card.scale.setScalar(s);
    card.visible = op > .003; if (!card.visible) return;
    for (const m of card.userData.mats) m.opacity = op;
  }

  function frame(dt) {
    const reduce = REDUCE;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 5.2);
    S.u += (U - S.u) * k; if (Math.abs(U - S.u) < 1e-4) S.u = U;
    const u = S.u, t = time; uNow = u; aim(u);
    const dk = reduce ? 1 : 1 - Math.exp(-dt * 7);
    S.nS += (ui.plo - S.nS) * dk; S.v4 += ((ui.plo === 5 ? 1 : 0) - S.v4) * dk;
    const sel = ui.combo >= 0 ? ui.combo : ui.tour;
    for (let a = 0; a < 10; a++) S.hi[a] += ((a === sel ? 1 : 0) - S.hi[a]) * dk;
    for (let i = 0; i < 5; i++) S.lift[i] += ((sel >= 0 && (PAIRS[sel][0] === i || PAIRS[sel][1] === i) ? 1 : 0) - S.lift[i]) * dk;
    S.eq += (ui.eq - S.eq) * dk; S.flop += ((ui.flop ? 1 : 0) - S.flop) * (reduce ? 1 : 1 - Math.exp(-dt * 4));
    S.ptrOn += ((ptrNdc ? 1 : 0) - S.ptrOn) * (1 - Math.exp(-dt * 4));
    if (ptrNdc) { S.par[0] += (ptrNdc[0] - S.par[0]) * (1 - Math.exp(-dt * 3)); S.par[1] += (ptrNdc[1] - S.par[1]) * (1 - Math.exp(-dt * 3)); }

    /* camera */
    camAt(u, cam); const az = cam[0] + S.par[0] * .05 + (reduce ? 0 : Math.sin(t * .17) * .02), el = cam[1] - S.par[1] * .03 + (reduce ? 0 : Math.sin(t * .13) * .012), d = base * cam[2] * (PH ? scn(PHD, u) : 1);
    camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    /* light and aura */
    mixCol(COL.key, u, key.color); mixCol(COL.rim, u, rim.color); rim.intensity = mixNum(COL.rimI, u);
    mixCol(COL.halo, u, halo.material.color); halo.material.opacity = mixNum(COL.haloA, u) * ramp(u, .45, .9);
    halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(base * .55); halo.position.set(0, 0, 0).addScaledVector(tmpV.set(0, 0, -1).applyQuaternion(camera.quaternion), 6);

    /* 1 · Hold'em */
    const pull = win(u, .12, .45, .55, .8);
    stMat.uniforms.uA.value = win(u, .14, .32, .5, .78); stMat.uniforms.uFlow.value = u * 1.6 + (reduce ? 0 : t * .05); stMat.uniforms.uPull.value = pull;
    streaks.visible = stMat.uniforms.uA.value > .002;
    const omaha = ramp(u, 1.25, 1.85), gone = 1 - ramp(u, 2.22, 2.4), spread = ramp(u, 2.2, 2.35);
    for (let i = 0; i < 5; i++) {
      let op;
      if (i < 2) {
        const arr = holdPose(i, u, P1, R1); op = clip(arr * 6);
        if (!reduce) { P1.y += Math.sin(t * .8 + i * 2) * .035 * (1 - omaha); R1.z += Math.sin(t * .6 + i) * .015 * (1 - omaha); }
        if (omaha > 0) { fanPose(i, P2, R2); P1.lerp(P2, omaha); R1.set(lerp(R1.x, R2.x, omaha), lerp(R1.y, R2.y, omaha), lerp(R1.z, R2.z, omaha)); }
      } else {
        const e = ENTRY[i], st = 1.35 + (i - 2) * .1, tt = outCubic((u - st) / .38), tr = outBack((u - st) / .38);
        fanPose(i, P2, R2);
        P1.set(lerp(e.s[0], P2.x, tt), lerp(e.s[1], P2.y, tt), lerp(e.s[2], P2.z, tt)); R1.set(lerp(e.r0[0], R2.x, tr), lerp(e.r0[1], R2.y, tr), lerp(e.r0[2], R2.z, tr));
        op = clip(tt * 5) * (i === 4 ? S.v4 : 1);
      }
      if (spread > 0) { P1.x *= 1 + spread * .25; P1.z += spread * (i - 2) * .1; }
      if (!reduce && u > 1.9 && u < 2.3) { P1.y += Math.sin(t * .9 + i * 1.3) * .02; }
      placeCard(cards[i], P1, R1, lerp(1.18, 1, omaha), op * gone);
    }
    // table, flop and soft shadows
    const tb = win(u, .68, 1.0, 1.25, 1.5); table.visible = tb > .003; tableMat.opacity = tb * .72;
    const fl = win(u, .85, 1.12, 1.28, 1.48);
    flop.forEach((c, j) => {
      const f = clip(S.flop * 1.4 - j * .2), ease = smooth(f);
      P1.set((j - 1) * 1.5, -2.03 + Math.sin(Math.PI * ease) * .45, -3.1 - Math.abs(j - 1) * .1); R1.set(Math.PI / 2 - Math.PI * ease, 0, (j - 1) * .04);
      placeCard(c, P1, R1, .9, fl);
    });
    shadows.forEach((m, i) => { const c = cards[i]; m.visible = tb > .003 && c.visible; if (!m.visible) return; const hgt = c.position.y + 2.05;
      m.position.set(c.position.x + .25, -2.04, c.position.z - .3); m.scale.set(1.9 + hgt * .35, 1.1 + hgt * .25, 1); m.material.opacity = tb * .55 / (1 + hgt * .5); });

    /* 2 · Omaha bokeh and arcs */
    bMat.uniforms.uA.value = win(u, 1.2, 1.6, 2.2, 2.5); bokeh.visible = bMat.uniforms.uA.value > .003; bMat.uniforms.uT.value = t;
    const draw = ramp(u, 1.72, 2.0), morph = ramp(u, 2.25, 2.5), arcsA = ramp(u, 1.72, 1.8) * (1 - ramp(u, 2.5, 2.66));
    ribbons.visible = arcsA > .003;
    if (ribbons.visible) {
      for (const c of cards) c.updateMatrixWorld();
      for (let a = 0; a < 10; a++) {
        const [i, j] = PAIRS[a];
        rbU.uA.value[a].set(0, CH / 2, 0).applyMatrix4(cards[i].matrixWorld); rbU.uB.value[a].set(0, CH / 2, 0).applyMatrix4(cards[j].matrixWorld);
        rbU.uLift.value[a] = .5 + .32 * (j - i); rbU.uHi.value[a] = S.hi[a] * (1 - morph); rbU.uVis.value[a] = j === 4 ? S.v4 : 1;
      }
      inst.updateMatrixWorld();
      rbU.uRing.value.copy(inst.matrixWorld); rbU.uMorph.value = morph; rbU.uDraw.value = draw * 1.08; rbU.uAlpha.value = arcsA; rbU.uT.value = t;
    }

    /* 3 · the instrument */
    const rIn = ramp(u, 2.5, 2.66) * (1 - ramp(u, 3.3, 3.46)), tum = clip((u - 2.6) / .35), amp = Math.sin(Math.PI * tum) * (1 - ramp(u, 2.95, 3.0) * 0);
    inst.visible = rIn > .003;
    if (inst.visible) {
      const frag = ramp(u, 3.3, 3.46);
      inst.scale.setScalar(lerp(.9, 1, ramp(u, 2.5, 2.7)) * (1 + frag * .08));
      const ev = S.eq * 200 - 50; S.ev = ev;
      ringMeshes.forEach((m, k) => {
        const turns = [1, -1, 2, -1, 1][k];
        m.rotation.x = amp * [.9, -1.2, .7, -.8, 1.1][k]; m.rotation.y = amp * [-.6, .8, -1.0, .9, -.5][k];
        const idle = reduce ? 0 : t * [.05, -.035, 0, .028, -.02][k];
        m.rotation.z = (k === 2 ? evAngle(Math.max(EV_MIN, Math.min(EV_MAX, ev))) : idle) + turns * Math.PI * 2 * smooth(tum);
        ringMats[k].opacity = rIn * ringMats[k].userData.base;
      });
      ringEdge.opacity = rIn; pointer.material.opacity = rIn; coreMat.opacity = rIn * .95;
      eqU.uEq.value = S.eq; eqU.uA.value = rIn * (1 - amp * .7); eqU.uCol.value.set(S.eq >= .25 ? 0x35d98a : 0xff4a5e);
      coreMat.emissive.set(ev < -.5 ? 0xb3162f : ev > .5 ? 0x24b06a : 0xd4b06a); coreMat.emissiveIntensity = .9 + (reduce ? 0 : .35 * Math.sin(t * 2.2)) + Math.min(1, Math.abs(ev) / 80) * .6;
      pointer.position.y = RINGS[2].r1 + .13 + (reduce ? 0 : Math.sin(t * 2) * .01);
    }

    /* particles, synapses, impulses */
    const uK = ramp(u, 2.3, 2.6) + ramp(u, 3.55, 3.9) + ramp(u, 4.35, 4.85);
    const pA = ramp(u, 2.22, 2.34) * lerp(1, .035, ramp(u, 2.55, 2.7) * (1 - ramp(u, 3.3, 3.45)));
    points.visible = pA > .003; ptU.uA.value = pA; ptU.uK.value = uK;
    ptU.uEdge.value = ramp(u, 3.68, 3.9) * (1 - .6 * win(u, 4.35, 4.48, 4.7, 4.85)) * (ramp(u, 4.82, 4.98) * .6 + 1);
    synapses.visible = ptU.uEdge.value > .003;
    const mind = win(u, 3.75, 3.95, 4.3, 4.55); ptU.uMind.value = mind; sparks.visible = mind > .003 && !reduce;
    const wv = clip((u - 3.85) / .2); ptU.uWave.value = wv > 0 && wv < 1 ? lerp(-1.6, 1.6, wv) : -9;
    ptU.uBook.value = ramp(u, 4.82, 4.98);
    ptU.uTime.value = t; ptU.uBreath.value = reduce ? 1 : 1 + .014 * Math.sin(t * 1.1);
    if (!reduce) { const sw = Math.sin(t * .21) * .14; ptU.uSway.value.set(Math.cos(sw), 0, Math.sin(sw), 0, 1, 0, -Math.sin(sw), 0, Math.cos(sw)); }
    if (ptrNdc && mind > .01) {
      tmpV.set(ptrNdc[0], ptrNdc[1], .5).unproject(camera).sub(camera.position).normalize(); up.set(0, 0, -1).applyQuaternion(camera.quaternion);
      const tt = -camera.position.dot(up) / tmpV.dot(up); S.ptr.copy(camera.position).addScaledVector(tmpV, tt);
    }
    ptU.uPtr.value.copy(S.ptr); ptU.uPtrOn.value = S.ptrOn * mind;
  }

  /* ---- loop: only while the chapter is on screen; adaptive resolution ---- */
  let acc = 0, nAcc = 0, calm = 0, skip = false;
  function adapt(ms) {
    acc += ms; nAcc++;
    if (nAcc < 45) return;
    const avg = acc / nAcc; acc = nAcc = 0;
    if (avg > (LITE ? 40 : 22) && dpr > DPR_MIN) { dpr = Math.max(DPR_MIN, +(dpr - .2).toFixed(2)); layout(); calm = 0; }
    else if (avg < 17.5 && dpr < DPR_MAX && ++calm > 4) { dpr = Math.min(DPR_MAX, +(dpr + .1).toFixed(2)); layout(); calm = 0; }
  }
  function loop(now) {
    raf = 0; if (!alive || !VIEW || !onScreen || U < .1) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; if (last) adapt(now - last); last = now;
    if (!REDUCE) time += dt;
    if (LITE && (skip = !skip) && Math.abs(U - S.u) < .002) { raf = requestAnimationFrame(loop); return; } // 30 fps when settled
    frame(dt); renderer.render(scene, camera);
    if (!liveSent) { liveSent = true; opts.onLive && opts.onLive(); }
    if (REDUCE && Math.abs(U - S.u) < 1e-4 && !dirty) return;   // reduced motion: render on change only
    dirty = false;
    raf = requestAnimationFrame(loop);
  }
  let dirty = true;
  function kick() { dirty = true; if (!raf && alive && VIEW && onScreen && U >= .1) raf = requestAnimationFrame(loop); }
  // the loop never runs while the chapter is off screen, whatever the scroll handler last reported
  let onScreen = true;
  const screenIO = new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) kick(); });
  screenIO.observe(canvas);

  /* ---- warm-up: compile every program before the first visible frame ---- */
  await breathe(); frame(1 / 60);
  const all = [cards[0], ...flop, table, halo, streaks, bokeh, ribbons, inst, points, synapses, sparks];
  const vis = all.map((o) => o.visible); all.forEach((o) => (o.visible = true)); flop.forEach((c) => (c.visible = true));
  try {
    if (renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
    else for (const o of all) { await breathe(); renderer.compile(o, camera, scene); }
  } catch (e) { /* compiled lazily on the first frame */ }
  all.forEach((o, i) => (o.visible = vis[i]));
  for (const t of disposables) if (t.isTexture) { renderer.initTexture(t); await breathe(); }

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); alive = false; cancelAnimationFrame(raf); raf = 0; canvas.classList.remove("is-live");
    const sky = canvas.closest("#sky"); sky && sky.classList.add("aop-static", "sx-still"); }, false);
  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect(); screenIO.disconnect();
    for (const d of disposables) d.dispose && d.dispose();
    scene.environment = null; renderer.dispose();
  }
  addEventListener("pagehide", (e) => { if (!e.persisted) dispose(); });

  return {
    set(u, view, reduce) { const ch = u !== U || view !== VIEW || reduce !== REDUCE; U = u; VIEW = view; REDUCE = reduce; if (reduce) U = Math.round(u * 4) / 4; if (ch) kick(); },
    ui(next) { Object.assign(ui, { plo: next.plo, combo: next.combo, tour: next.tour, eq: next.eq, flop: next.flop }); kick(); },
    pointer(p, tap) {
      ptrNdc = p ? [p[0] * 2 - 1, -(p[1] * 2 - 1)] : null;
      if (tap && p) { frame(0); ptU.uTapT.value = time; ptU.uTapP.value.copy(S.ptr); }
      kick();
    },
    snap(u) { U = S.u = u; time = 3; frame(1 / 60); renderer.render(scene, camera); return canvas.toDataURL("image/png"); },
    stats() { return { tier: TIER, dpr, frames: renderer.info.render.frame, points: N, synapses: NE, impulses: NS, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length }; },
    dispose
  };
}
