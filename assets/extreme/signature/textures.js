/*
  VOSS Extreme 6.0 · Procedural textures (Canvas 2D), all original artwork.
  Suits are drawn as vector paths (no emoji, no glyph fonts for suits).
*/
const IVORY = "#f7efdc", INK = "#15130f", GOLD = "#c9a35a", GOLD_HI = "#f3d79a", BOTTLE = "#0b3a26";

// Works on the main thread and inside the worker (OffscreenCanvas).
function canvas(w, h) {
  const c = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(w, h);
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

/* Seeded PRNG so textures are identical on every load. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Spade centred at (x, y), height s. */
export function spade(g, x, y, s, fill = INK) {
  g.save();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  g.beginPath();
  g.moveTo(0, -50);
  g.bezierCurveTo(14, -30, 46, -14, 46, 10);
  g.bezierCurveTo(46, 30, 24, 38, 8, 24);
  g.bezierCurveTo(10, 36, 16, 44, 24, 50);
  g.lineTo(-24, 50);
  g.bezierCurveTo(-16, 44, -10, 36, -8, 24);
  g.bezierCurveTo(-24, 38, -46, 30, -46, 10);
  g.bezierCurveTo(-46, -14, -14, -30, 0, -50);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.restore();
}

/** VOSS isotype-like V: pointed base, angular arms, double edge (two tones). */
export function vMark(g, x, y, h, light = GOLD_HI, dark = "#9c7433") {
  const s = h / 100;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  // left arm (lit facet)
  g.beginPath(); g.moveTo(-46, -50); g.lineTo(-28, -50); g.lineTo(0, 26); g.lineTo(0, 52); g.closePath();
  g.fillStyle = light; g.fill();
  // right arm (shaded facet)
  g.beginPath(); g.moveTo(46, -50); g.lineTo(28, -50); g.lineTo(0, 26); g.lineTo(0, 52); g.closePath();
  g.fillStyle = dark; g.fill();
  // ridge lines = double edge
  g.strokeStyle = "rgba(255,248,220,.75)"; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(-37, -50); g.lineTo(0, 46); g.lineTo(37, -50); g.stroke();
  g.restore();
}

function paper(g, w, h, seed) {
  const r = rng(seed);
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#fbf5e6"); grad.addColorStop(1, "#efe3c8");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  // fibre noise
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() < .5 ? "90,70,40" : "255,255,255"},${.025 + r() * .04})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
  }
}

function index(g, w, h, rank, color = INK) {
  const draw = () => {
    g.fillStyle = color;
    g.font = `700 ${rank === "10" ? 58 : 66}px Georgia, "Times New Roman", serif`;
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillText(rank, 50, 86);
    spade(g, 50, 122, 46, color);
  };
  draw();
  g.save(); g.translate(w, h); g.rotate(Math.PI); draw(); g.restore();
}

/* ---------- Court figures: original geometric illustrations ---------- */
function courtHalf(g, w, h, kind) {
  // drawn in the top half of the inner frame, mirrored by the caller
  const cx = w / 2;
  const robe = { K: BOTTLE, Q: "#5a1020", J: "#14151b" }[kind];
  const trim = GOLD;
  // shoulders / robe
  g.beginPath();
  g.moveTo(cx - 120, h * .5); g.lineTo(cx - 98, h * .33); g.quadraticCurveTo(cx, h * .27, cx + 98, h * .33); g.lineTo(cx + 120, h * .5); g.closePath();
  g.fillStyle = robe; g.fill();
  g.strokeStyle = trim; g.lineWidth = 5; g.stroke();
  // robe pattern
  g.save(); g.clip();
  g.strokeStyle = "rgba(243,215,154,.35)"; g.lineWidth = 2;
  for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(cx + i * 24, h * .3); g.lineTo(cx + i * 24 + 40, h * .5); g.stroke(); }
  g.restore();
  // collar
  g.beginPath(); g.moveTo(cx - 44, h * .31); g.lineTo(cx, h * .37); g.lineTo(cx + 44, h * .31); g.lineTo(cx, h * .345); g.closePath();
  g.fillStyle = IVORY; g.fill(); g.strokeStyle = trim; g.lineWidth = 3; g.stroke();
  // face
  g.beginPath(); g.ellipse(cx, h * .235, 38, 46, 0, 0, Math.PI * 2);
  g.fillStyle = "#ecd2ad"; g.fill(); g.strokeStyle = "#5c4126"; g.lineWidth = 3; g.stroke();
  // eyes / mouth
  g.fillStyle = "#2a1d12";
  g.beginPath(); g.ellipse(cx - 14, h * .228, 4, 3, 0, 0, Math.PI * 2); g.ellipse(cx + 14, h * .228, 4, 3, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#7a3a2a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 9, h * .262); g.quadraticCurveTo(cx, h * .27, cx + 9, h * .262); g.stroke();

  if (kind === "K") {
    // beard
    g.beginPath(); g.moveTo(cx - 36, h * .245); g.quadraticCurveTo(cx, h * .33, cx + 36, h * .245); g.quadraticCurveTo(cx, h * .3, cx - 36, h * .245);
    g.fillStyle = "#3b2a1a"; g.fill();
    // crown: five points
    g.beginPath(); g.moveTo(cx - 42, h * .19);
    [-42, -31, -21, -10, 0, 10, 21, 31, 42].forEach((dx, i) => g.lineTo(cx + dx, h * (i % 2 ? .115 : .165)));
    g.lineTo(cx + 42, h * .19); g.closePath();
    g.fillStyle = GOLD; g.fill(); g.strokeStyle = "#6b4c1c"; g.lineWidth = 2.5; g.stroke();
    // sword
    g.strokeStyle = "#d9d4c4"; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 78, h * .07); g.lineTo(cx + 78, h * .44); g.stroke();
    g.strokeStyle = GOLD; g.lineWidth = 8; g.beginPath(); g.moveTo(cx + 60, h * .4); g.lineTo(cx + 96, h * .4); g.stroke();
  } else if (kind === "Q") {
    // hair
    g.beginPath(); g.moveTo(cx - 40, h * .2); g.quadraticCurveTo(cx - 64, h * .3, cx - 50, h * .36); g.lineTo(cx - 34, h * .3);
    g.moveTo(cx + 40, h * .2); g.quadraticCurveTo(cx + 64, h * .3, cx + 50, h * .36); g.lineTo(cx + 34, h * .3);
    g.fillStyle = "#2b1a12"; g.fill();
    // crown: rounded arches
    g.beginPath(); g.moveTo(cx - 40, h * .19);
    for (let i = 0; i < 4; i++) g.arc(cx - 30 + i * 20, h * .17, 10, Math.PI, 0);
    g.lineTo(cx + 40, h * .19); g.closePath();
    g.fillStyle = GOLD; g.fill(); g.strokeStyle = "#6b4c1c"; g.lineWidth = 2.5; g.stroke();
    // flower
    g.fillStyle = "#c9a35a";
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.ellipse(cx - 78 + Math.cos(a) * 11, h * .14 + Math.sin(a) * 11, 8, 8, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#5a1020"; g.beginPath(); g.arc(cx - 78, h * .14, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = BOTTLE; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 78, h * .16); g.lineTo(cx - 70, h * .4); g.stroke();
  } else {
    // jack: cap with feather + halberd
    g.beginPath(); g.moveTo(cx - 44, h * .195); g.quadraticCurveTo(cx - 10, h * .1, cx + 46, h * .18); g.lineTo(cx + 40, h * .2); g.closePath();
    g.fillStyle = "#14151b"; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(cx + 30, h * .17); g.quadraticCurveTo(cx + 90, h * .06, cx + 100, h * .12); g.quadraticCurveTo(cx + 70, h * .14, cx + 34, h * .19);
    g.fillStyle = "#e9dcc0"; g.fill(); g.strokeStyle = "#a88b55"; g.lineWidth = 2; g.stroke();
    // halberd
    g.strokeStyle = "#7a5a2a"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 82, h * .06); g.lineTo(cx - 82, h * .46); g.stroke();
    g.beginPath(); g.moveTo(cx - 82, h * .06); g.lineTo(cx - 104, h * .1); g.lineTo(cx - 82, h * .13); g.closePath();
    g.fillStyle = "#d9d4c4"; g.fill();
  }
  // chest emblem: small spade
  spade(g, cx, h * .42, 34, INK);
}

function court(g, w, h, kind) {
  const x0 = 96, y0 = 150, fw = w - 192, fh = h - 300;
  g.save();
  g.beginPath(); g.rect(x0, y0, fw, fh); g.clip();
  g.fillStyle = "#f3e7cc"; g.fillRect(x0, y0, fw, fh);
  g.translate(x0, y0);
  courtHalf(g, fw, fh, kind);
  g.translate(fw, fh); g.rotate(Math.PI);
  courtHalf(g, fw, fh, kind);
  g.restore();
  // frame + diagonal divider
  g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(x0, y0, fw, fh);
  g.strokeStyle = "rgba(201,163,90,.6)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x0, y0 + fh * .56); g.lineTo(x0 + fw, y0 + fh * .44); g.stroke();
  g.fillStyle = INK; g.font = `700 34px Georgia, serif`; g.textAlign = "center";
  g.fillText(kind, x0 + 26, y0 + 40);
}

function ace(g, w, h) {
  g.strokeStyle = GOLD; g.lineWidth = 3;
  g.beginPath(); g.arc(w / 2, h / 2, 150, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 1.5;
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2;
    g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 156, h / 2 + Math.sin(a) * 156); g.lineTo(w / 2 + Math.cos(a) * 166, h / 2 + Math.sin(a) * 166); g.stroke();
  }
  spade(g, w / 2, h / 2, 230, INK);
  vMark(g, w / 2, h / 2 - 8, 70, GOLD_HI, "#a07a38");
}

function ten(g, w, h) {
  const cols = [w * .33, w * .67], rows = [.22, .4, .6, .78];
  const put = (x, y, flip) => {
    if (flip) { g.save(); g.translate(x, y); g.rotate(Math.PI); spade(g, 0, 0, 78); g.restore(); }
    else spade(g, x, y, 78);
  };
  cols.forEach((x) => rows.forEach((r) => put(x, h * r, r > .5)));
  put(w / 2, h * .31, false);
  put(w / 2, h * .69, true);
}

export function cardFace(rank) {
  const W = 512, H = 716;
  const [c, g] = canvas(W, H);
  paper(g, W, H, rank.charCodeAt(0) * 7 + rank.length);
  g.strokeStyle = "rgba(201,163,90,.55)"; g.lineWidth = 2;
  g.strokeRect(14, 14, W - 28, H - 28);
  index(g, W, H, rank);
  if (rank === "A") ace(g, W, H);
  else if (rank === "10") ten(g, W, H);
  else court(g, W, H, rank);
  return c;
}

export function cardBack() {
  const W = 512, H = 716;
  const [c, g] = canvas(W, H);
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#0e4a31"); grad.addColorStop(.5, BOTTLE); grad.addColorStop(1, "#06241a");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(243,215,154,.16)"; g.lineWidth = 1.4;
  for (let i = -H; i < W + H; i += 18) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke();
    g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke();
  }
  g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(26, 26, W - 52, H - 52);
  g.lineWidth = 2; g.strokeRect(40, 40, W - 80, H - 80);
  g.fillStyle = BOTTLE; g.beginPath(); g.arc(W / 2, H / 2, 98, 0, Math.PI * 2); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 4; g.stroke();
  g.lineWidth = 1.5; g.beginPath(); g.arc(W / 2, H / 2, 86, 0, Math.PI * 2); g.stroke();
  vMark(g, W / 2, H / 2, 110);
  return c;
}

/* ---------- Chips ---------- */
export const CHIP_VARIANTS = {
  obsidian: { base: "#0b0c0e", inner: "#16181c", insert: "#e9cf8f", line: "#caa04f", v: GOLD_HI },
  green:    { base: "#0d5a3a", inner: "#0a4630", insert: "#f4ecd6", line: "#f4ecd6", v: "#f4ecd6" },
  ruby:     { base: "#7e0f1f", inner: "#5d0b17", insert: "#121214", line: "#e7c88c", v: "#f3d79a" },
  white:    { base: "#efe9dc", inner: "#e6decb", insert: "#c9a35a", line: "#b48a45", v: "#b48a45" }
};

export function chipFace(variant, withPrintedV) {
  const v = CHIP_VARIANTS[variant];
  const S = 1024, C = S / 2;
  const [c, g] = canvas(S, S);
  const r = rng(variant.length * 31);
  g.fillStyle = v.base; g.fillRect(0, 0, S, S);
  // inner disc
  g.fillStyle = v.inner; g.beginPath(); g.arc(C, C, C * .78, 0, Math.PI * 2); g.fill();
  // eight ceramic inserts with radial marks
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * Math.PI * 2 - .17, a1 = a0 + .34;
    g.beginPath(); g.arc(C, C, C * .985, a0, a1); g.arc(C, C, C * .8, a1, a0, true); g.closePath();
    g.fillStyle = v.insert; g.fill();
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1;
    for (let k = 1; k < 10; k++) {
      const a = a0 + (a1 - a0) * k / 10;
      g.beginPath(); g.moveTo(C + Math.cos(a) * C * .82, C + Math.sin(a) * C * .82); g.lineTo(C + Math.cos(a) * C * .97, C + Math.sin(a) * C * .97); g.stroke();
    }
  }
  // fine guilloché in the inner disc
  g.strokeStyle = "rgba(255,240,200,.07)"; g.lineWidth = 1;
  for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(C, C, C * (.3 + k * .012), 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * Math.PI * 2;
    g.beginPath(); g.moveTo(C + Math.cos(a) * C * .62, C + Math.sin(a) * C * .62); g.lineTo(C + Math.cos(a) * C * .76, C + Math.sin(a) * C * .76); g.stroke();
  }
  // printed metallic rings
  g.strokeStyle = v.line; g.lineWidth = 5;
  g.beginPath(); g.arc(C, C, C * .79, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(C, C, C * .66, 0, Math.PI * 2); g.stroke();
  // ceramic speckle
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(255,255,255,${r() * .035})`; g.fillRect(r() * S, r() * S, 2, 2); }
  if (withPrintedV) vMark(g, C, C, C * .78, v.v, v.line);
  return c;
}

export function chipRim(variant) {
  const v = CHIP_VARIANTS[variant];
  const W = 2048, H = 64;
  const [c, g] = canvas(W, H);
  g.fillStyle = v.base; g.fillRect(0, 0, W, H);
  // inserts: same eight blocks as the face, continuing over the edge
  for (let i = 0; i < 8; i++) {
    const x = (i / 8 - .17 / (Math.PI * 2)) * W;
    g.fillStyle = v.insert; g.fillRect(((x % W) + W) % W, 10, .34 / (Math.PI * 2) * W, H - 20);
  }
  g.fillStyle = v.line; g.fillRect(0, 4, W, 3); g.fillRect(0, H - 7, W, 3);
  return c;
}
