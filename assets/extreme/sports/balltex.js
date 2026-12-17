/*
  VOSS Sports · procedural ball textures (no dependencies).
  Equirectangular canvases laid out exactly like three.js SphereGeometry UVs:
    pixel (i, j) → phi = (i+.5)/W·2π, theta = (j+.5)/H·π
    dir = (-cos phi · sin theta, cos theta, sin phi · sin theta)
  Also renders a lit 2D ball (fallback when WebGL is unavailable).
*/
const PHI = (1 + Math.sqrt(5)) / 2;
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const dirOf = (i, j, W, H) => {
  const phi = (i + .5) / W * Math.PI * 2, th = (j + .5) / H * Math.PI, st = Math.sin(th);
  return [-Math.cos(phi) * st, Math.cos(th), Math.sin(phi) * st];
};
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

/* Football: true truncated-icosahedron panels by radial projection.
   A ray hits the face f that maximises dot(n, c_f) / d_f (d = face distance). */
const PENT = [], HEXC = [];
[[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI]].forEach(([a, b, c]) => {
  PENT.push(norm([a, b, c]), norm([b, c, a]), norm([c, a, b]));
});
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) HEXC.push(norm([x, y, z]));
[[0, 1 / PHI, PHI], [0, -1 / PHI, PHI], [0, 1 / PHI, -PHI], [0, -1 / PHI, -PHI]].forEach(([a, b, c]) => {
  HEXC.push(norm([a, b, c]), norm([b, c, a]), norm([c, a, b]));
});
const DP = 2.32744, DH = 2.26728; // pentagon / hexagon face distances (edge = 1)

export function footballTextures(W = 1024, H = 512) {
  const map = document.createElement("canvas"), bump = document.createElement("canvas");
  map.width = bump.width = W; map.height = bump.height = H;
  const mg = map.getContext("2d"), bg = bump.getContext("2d");
  const md = mg.createImageData(W, H), bd = bg.createImageData(W, H);
  const ivory = hex("#f3ecdb"), obs = hex("#07140d"), champ = hex("#e7c88c"), seamC = hex("#20231c");
  seed = 11;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = dirOf(i, j, W, H);
    let b1 = -9, b2 = -9, pent = false;
    for (let k = 0; k < 12; k++) { const s = (n[0] * PENT[k][0] + n[1] * PENT[k][1] + n[2] * PENT[k][2]) / DP; if (s > b1) { b2 = b1; b1 = s; pent = true; } else if (s > b2) b2 = s; }
    for (let k = 0; k < 20; k++) { const s = (n[0] * HEXC[k][0] + n[1] * HEXC[k][1] + n[2] * HEXC[k][2]) / DH; if (s > b1) { b2 = b1; b1 = s; pent = false; } else if (s > b2) b2 = s; }
    const edge = b1 / b2 - 1;                         // 0 on a seam
    const o = (j * W + i) * 4, grain = (rnd() - .5) * 6;
    let c, h;
    if (edge < .0042) { c = seamC; h = 40; }
    else if (pent && edge < .016) { c = champ; h = 230; }              // champagne pinline inside the black panels
    else if (pent) { c = obs; h = 255; }
    else { c = ivory; h = 255; }
    const soft = Math.min(1, (edge - .0042) / .006);  // stitched, slightly cushioned panels
    md.data[o] = c[0] + grain; md.data[o + 1] = c[1] + grain; md.data[o + 2] = c[2] + grain; md.data[o + 3] = 255;
    const hv = edge < .0042 ? 30 : 140 + 115 * soft;
    bd.data[o] = bd.data[o + 1] = bd.data[o + 2] = Math.min(h, hv); bd.data[o + 3] = 255;
  }
  mg.putImageData(md, 0, 0); bg.putImageData(bd, 0, 0);
  return { map, bump };
}

/* Tennis ball: VOSS luminous green felt + ivory seam (classic two-lobe curve). */
export function tennisTexture(W = 512, H = 256) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), d = g.createImageData(W, H);
  const pts = [];
  for (let k = 0; k < 360; k++) {
    const t = k / 360 * Math.PI * 2, a = .62, b = .38, cz = 2 * Math.sqrt(a * b);
    pts.push(norm([a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), cz * Math.sin(2 * t)]));
  }
  const base = hex("#b8f467"), deep = hex("#8fc94a"), ivory = hex("#fff9e9");
  seed = 5;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = dirOf(i, j, W, H);
    let best = -1;
    for (const p of pts) { const s = n[0] * p[0] + n[1] * p[1] + n[2] * p[2]; if (s > best) best = s; }
    const ang = Math.acos(Math.min(1, best)), o = (j * W + i) * 4, fuzz = rnd();
    let col = base.map((v, k) => v + (deep[k] - v) * fuzz * .35);
    if (ang < .03) col = ivory; else if (ang < .042) col = col.map((v) => v * .78);
    d.data[o] = col[0]; d.data[o + 1] = col[1]; d.data[o + 2] = col[2]; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

/* Basketball: obsidian pebble leather with champagne channels. */
export function basketTextures(W = 512, H = 256) {
  const map = document.createElement("canvas"), bump = document.createElement("canvas");
  map.width = bump.width = W; map.height = bump.height = H;
  const mg = map.getContext("2d"), bg = bump.getContext("2d");
  const md = mg.createImageData(W, H), bd = bg.createImageData(W, H);
  const leather = hex("#0d1a12"), line = hex("#e7c88c");
  seed = 23;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [x, y, z] = dirOf(i, j, W, H), o = (j * W + i) * 4;
    const d = Math.min(Math.abs(y), Math.abs(x), Math.abs(Math.abs(z) - (.72 - .3 * y * y)));
    const peb = rnd();
    const on = d < .022;
    const c = on ? line : leather.map((v) => v + (peb - .5) * 10);
    md.data[o] = c[0]; md.data[o + 1] = c[1]; md.data[o + 2] = c[2]; md.data[o + 3] = 255;
    bd.data[o] = bd.data[o + 1] = bd.data[o + 2] = on ? 40 : 150 + peb * 90; bd.data[o + 3] = 255;
  }
  mg.putImageData(md, 0, 0); bg.putImageData(bd, 0, 0);
  return { map, bump };
}

/* Lit 2D football (orthographic), for devices without WebGL. */
export function footballSprite(size = 320, spin = .6) {
  const { map } = footballTextures(512, 256);
  const src = map.getContext("2d").getImageData(0, 0, 512, 256).data;
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), d = g.createImageData(size, size), R = size / 2;
  const L = norm([-.55, .6, .58]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x - R + .5) / R, ny = -(y - R + .5) / R, r2 = nx * nx + ny * ny;
    if (r2 > 1) continue;
    const nz = Math.sqrt(1 - r2);
    // rotate view → object space around Y
    const cs = Math.cos(spin), sn = Math.sin(spin), ox = nx * cs + nz * sn, oz = -nx * sn + nz * cs;
    const th = Math.acos(ny), phi = Math.atan2(oz, -ox);
    const u = ((phi / (Math.PI * 2)) % 1 + 1) % 1, v = th / Math.PI;
    const si = ((Math.min(255, v * 256 | 0) * 512) + Math.min(511, u * 512 | 0)) * 4;
    const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const rim = Math.pow(1 - nz, 3) * .9;   // emerald rim light
    const spec = Math.pow(Math.max(0, nz * .55 + lam * .5), 28) * 160;
    const o = (y * size + x) * 4, k = .18 + lam * .95, edgeA = Math.min(1, (1 - Math.sqrt(r2)) * R * .9);
    d.data[o] = src[si] * k + rim * 28 + spec;
    d.data[o + 1] = src[si + 1] * k + rim * 136 + spec;
    d.data[o + 2] = src[si + 2] * k + rim * 86 + spec * .85;
    d.data[o + 3] = 255 * edgeA;
  }
  g.putImageData(d, 0, 0);
  return c;
}
