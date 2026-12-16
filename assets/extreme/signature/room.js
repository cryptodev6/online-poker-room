/*
  VOSS Extreme 6.1 · ONE BOARD — The Living Table: the penthouse around the set.
  Everything here is built in code (no photograph), so the table, the chips,
  the cards and the room share one camera, one lamp and one shadow map.

  Layers (back → front):
    01 city      sky, sea, Costa Verde cliff, Miraflores towers, street lights, traffic
    02 building  obsidian floor/ceiling/wall, panoramic glass with moving reflections
    03 lamp      suspended champagne ring, LED, volumetric cone, dust
    04 table     emerald felt (fibres + VOSS print), champagne trim, padded leather rail
    06 motes     close bokeh particles (the set adds layer 05: chips and cards)
  DOM-free: runs inside the worker (OffscreenCanvas) or on the main thread.
*/

/* ---------- small helpers ---------- */
function canvas(w, h) {
  const c = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(w, h);
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* Felt: woven fibres, darker vignette, betting line and the VOSS print. */
function feltCanvas(T, size) {
  const W = size, H = size / 2;
  const [c, g] = canvas(W, H);
  const r = rng(11);
  const base = g.createRadialGradient(W * .5, H * .5, H * .1, W * .5, H * .5, W * .55);
  base.addColorStop(0, "#0e6a42"); base.addColorStop(.55, "#0a4f35"); base.addColorStop(1, "#04271a");
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // fibres: thousands of tiny strokes in two weave directions
  const n = Math.round(W * H / 34);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, l = 1 + r() * 3.2, a = (r() < .5 ? .25 : -.25) + (r() - .5) * .5;
    g.strokeStyle = r() < .5 ? `rgba(160,255,200,${.03 + r() * .05})` : `rgba(0,20,10,${.05 + r() * .08})`;
    g.lineWidth = .6 + r() * .6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // betting line (stadium inset), printed slightly lighter
  const inset = (k) => { const R = H * .5 - k, L = W * .5 - H * .5;
    g.beginPath(); g.moveTo(W / 2 - L, H / 2 - R); g.lineTo(W / 2 + L, H / 2 - R); g.arc(W / 2 + L, H / 2, R, -Math.PI / 2, Math.PI / 2);
    g.lineTo(W / 2 - L, H / 2 + R); g.arc(W / 2 - L, H / 2, R, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
  g.lineWidth = W / 520; g.strokeStyle = "rgba(190,230,170,.22)"; inset(H * .2); g.stroke();
  g.lineWidth = W / 1400; g.strokeStyle = "rgba(231,200,140,.28)"; inset(H * .205); g.stroke();
  // VOSS print in front of the dealer position (towards the camera)
  const cx = W * .5, cy = H * .79;
  g.save();
  g.globalAlpha = .5;
  T.vMark(g, cx, cy - H * .035, H * .085, "#e9cf93", "#9c7c43");
  g.globalAlpha = .55;
  g.fillStyle = "#e7d29e";
  g.font = `700 ${Math.round(H * .028)}px Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  const word = "V  O  S  S     P  O  K  E  R";
  g.fillText(word, cx, cy + H * .045);
  g.globalAlpha = .38; g.font = `600 ${Math.round(H * .018)}px Arial, sans-serif`;
  g.fillText("O N E   B O A R D   ·   L I M A", cx, cy + H * .08);
  g.restore();
  // edge darkening under the rail
  g.globalCompositeOperation = "multiply";
  const vg = g.createRadialGradient(W * .5, H * .5, H * .3, W * .5, H * .5, W * .52);
  vg.addColorStop(0, "#ffffff"); vg.addColorStop(1, "#7a8a80");
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return c;
}

/* Leather grain as a normal map (cells + pores). */
function grainCanvas(size, seed, cell) {
  const [c, g] = canvas(size, size);
  const r = rng(seed);
  const h = new Float32Array(size * size);
  const pts = Array.from({ length: Math.round(size * size / (cell * cell)) }, () => [r() * size, r() * size]);
  const grid = new Map(); const key = (x, y) => x + "," + y;
  pts.forEach((p) => { const k = key(Math.floor(p[0] / cell), Math.floor(p[1] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(p); });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let d1 = 1e9, d2 = 1e9; const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const list = grid.get(key((gx + i + size / cell) % (size / cell), (gy + j + size / cell) % (size / cell))); if (!list) continue;
      for (const p of list) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, size - dx); dy = Math.min(dy, size - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    }
    h[y * size + x] = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / (cell * .45)) + (r() - .5) * .25;
  }
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const hx = h[y * size + (x + 1) % size] - h[y * size + (x + size - 1) % size];
    const hy = h[((y + 1) % size) * size + x] - h[((y + size - 1) % size) * size + x];
    const nx = -hx * 1.6, ny = -hy * 1.6, nz = 1, l = Math.hypot(nx, ny, nz), o = (y * size + x) * 4;
    img.data[o] = (nx / l * .5 + .5) * 255; img.data[o + 1] = (ny / l * .5 + .5) * 255; img.data[o + 2] = (nz / l * .5 + .5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/* Soft radial sprite. */
function dotCanvas(size, inner = .0) {
  const [c, g] = canvas(size, size);
  g.fillStyle = "#000"; g.fillRect(0, 0, size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, size * inner, size / 2, size / 2, size / 2);
  gr.addColorStop(0, "#fff"); gr.addColorStop(.35, "#737373"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}

/* Stadium (racetrack) outline: straight half-length L, radius R, in the XY plane. */
function stadium(THREE, L, R, path = new THREE.Shape(), reverse = false) {
  const pts = [];
  const seg = 48;
  for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg; pts.push([L + Math.cos(a) * R, Math.sin(a) * R]); }
  for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 + Math.PI * i / seg; pts.push([-L + Math.cos(a) * R, Math.sin(a) * R]); }
  if (reverse) pts.reverse();
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
function ring(THREE, L, rIn, rOut) {
  const s = stadium(THREE, L, rOut);
  s.holes.push(stadium(THREE, L, rIn, new THREE.Path(), true));
  return s;
}

/* Shared GLSL bits */
const HASH = `
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
`;
const HAZE = `
vec3 haze(vec3 col, vec3 wp, vec3 cam){ float d = length(wp - cam); float k = 1. - exp(-d * .0013); return mix(col, vec3(.028, .032, .058), clamp(k, 0., .8)); }
`;

export function createRoom(THREE, T, { mobile, renderer, quality = 1 }) {
  const group = new THREE.Group();
  const uni = { uTime: { value: 0 }, uLamp: { value: 1 } };
  const r = rng(2026);
  const disposables = [];
  const tex = (c, srgb = true, repeat) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    disposables.push(t);
    return t;
  };

  const FELT_Y = -1;                       // the set stands on y = -1
  const L = 3.15, RF = 3.0;                // felt: straight half-length, radius
  const FLOOR_Y = -3.7, CEIL_Y = 9.8, WALL_Z = -13;

  /* ======================= 01 · CITY ======================= */
  const city = new THREE.Group(); group.add(city);
  const CITY_Y = -92;                      // penthouse height above the city
  // coast: from the near right, along the cliff, to the far left (Costa Verde)
  const coastPts = [[120, -120], [80, -220], [30, -330], [-40, -450], [-150, -590], [-300, -740], [-520, -900], [-800, -1080]].map(([x, z]) => new THREE.Vector3(x, CITY_Y, z));
  const coast = new THREE.CatmullRomCurve3(coastPts);
  const coastX = (z) => { // x of the cliff for a given z (monotone in z)
    for (let i = 0; i < coastPts.length - 1; i++) { const a = coastPts[i], b = coastPts[i + 1]; if (z <= a.z && z >= b.z) return a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z); }
    return z > coastPts[0].z ? coastPts[0].x : coastPts.at(-1).x;
  };

  // sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: uni,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `${HASH} uniform float uTime; varying vec3 vD;
      void main(){ float e = vD.y;
        vec3 top = vec3(.006,.01,.03), mid = vec3(.022,.032,.08), glow = vec3(.2,.11,.1);
        vec3 c = mix(mid, top, smoothstep(.02,.45,e));
        c = mix(glow, c, smoothstep(-.06,.1,e));                       // warm light pollution on the horizon
        c += vec3(.05,.06,.1) * exp(-abs(e - .01) * 80.) * .35;        // thin haze line
        vec2 sp = floor(vec2(atan(vD.x, vD.z) * 420., e * 420.));       // sparse stars
        float s = step(.9965, h21(sp)) * smoothstep(.08,.3,e) * (.5 + .5 * sin(uTime * 1.3 + h21(sp + 3.) * 40.));
        gl_FragColor = vec4(c + s * .55, 1.); }`
  }));
  sky.renderOrder = -10; city.add(sky);

  // sea: deep navy, moving glints, shimmering reflections of the coast lights
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShaderMaterial({
    uniforms: uni, depthWrite: true,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} ${HAZE} uniform float uTime; varying vec3 vW;
      void main(){ vec3 c = vec3(.006,.012,.03);
        float w = vnoise(vW.xz * vec2(.05,.9) + vec2(uTime*.2, 0.)) * vnoise(vW.xz * vec2(.11,1.7) - vec2(0., uTime*.35));
        float near = exp(-max(0., vW.x - (${coastPts[0].x.toFixed(1)} + (vW.z - ${coastPts[0].z.toFixed(1)}) * .55)) * .02); // brighter close to the shore
        c += vec3(1., .72, .42) * pow(w, 6.) * (.5 + near * 2.2);
        c += vec3(.05,.07,.12) * pow(w, 3.) * .5;
        gl_FragColor = vec4(haze(c, vW, cameraPosition), 1.); }`
  }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = CITY_Y - 4; city.add(sea);

  // land: everything west of the cliff edge (left of the curve), slightly above the sea
  const landShape = new THREE.Shape();
  landShape.moveTo(-3000, 60); landShape.lineTo(coastPts[0].x, 60);
  coastPts.forEach((p) => landShape.lineTo(p.x, -p.z));
  landShape.lineTo(-3000, -coastPts.at(-1).z); landShape.closePath();
  const land = new THREE.Mesh(new THREE.ShapeGeometry(landShape), new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} ${HAZE} varying vec3 vW;
      void main(){ vec2 g = abs(fract(vW.xz / vec2(26., 34.)) - .5);           // street grid glow
        float street = smoothstep(.47,.5,max(g.x,g.y));
        vec3 c = vec3(.012,.014,.02) + vec3(.55,.32,.12) * street * .35;
        c += vec3(.03,.025,.02) * vnoise(vW.xz * .02);
        gl_FragColor = vec4(haze(c, vW, cameraPosition), 1.); }`
  }));
  land.rotation.x = -Math.PI / 2; land.position.y = CITY_Y; city.add(land);

  // cliff face along the coast (lit faintly by the road)
  const cliffGeo = (() => {
    const pts = coast.getSpacedPoints(160), pos = [], idx = [];
    pts.forEach((p, i) => { pos.push(p.x, CITY_Y + .5, p.z, p.x + 3, CITY_Y - 4.5, p.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  })();
  const cliff = new THREE.Mesh(cliffGeo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: uni,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} ${HAZE} varying vec3 vW; void main(){ float k = clamp((vW.y - ${(CITY_Y - 4.5).toFixed(1)}) / 5., 0., 1.);
      vec3 c = mix(vec3(.09,.06,.035), vec3(.025,.02,.015), k) * (.7 + .6 * vnoise(vW.xz * .3));
      gl_FragColor = vec4(haze(c, vW, cameraPosition), 1.); }`
  }));
  city.add(cliff);

  // far headland (Morro Solar) on the horizon, left
  const headShape = new THREE.Shape();
  headShape.moveTo(-1400, 0); [[-1250, 38], [-1120, 62], [-990, 70], [-860, 52], [-760, 30], [-650, 8], [-600, 0]].forEach(([x, y]) => headShape.lineTo(x, y)); headShape.closePath();
  const head = new THREE.Mesh(new THREE.ShapeGeometry(headShape), new THREE.MeshBasicMaterial({ color: 0x07090f }));
  head.position.set(0, CITY_Y - 4, -1500); city.add(head);

  // towers: instanced boxes, procedural windows (lit, flicker), haze with distance
  const bN = Math.round((mobile ? 260 : 460) * quality);
  const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
  const towers = new THREE.InstancedMesh(bGeo, new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `attribute float aSeed; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec3 vS; varying float vSeed;
      void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position,1.); vW = w.xyz;
        vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vL = position * vS; vN = normal; vSeed = aSeed;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} ${HAZE} uniform float uTime; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec3 vS; varying float vSeed;
      void main(){
        vec3 c = vec3(.018,.022,.032) * (.6 + .5 * vL.y / max(vS.y, 1.));
        if (abs(vN.y) < .5) {
          float u = abs(vN.x) > .5 ? vL.z : vL.x;
          vec2 cell = vec2(floor(u / 2.3), floor(vL.y / 3.1));
          vec2 f = vec2(fract(u / 2.3), fract(vL.y / 3.1));
          float win = step(.18, f.x) * step(f.x, .82) * step(.25, f.y) * step(f.y, .8);
          float id = h21(cell + vSeed * 91.7 + (abs(vN.x) > .5 ? 17. : 0.));
          float on = step(.58 - .1 * vSeed, id);
          float flick = step(.985, h21(cell + floor(uTime * .25 + id * 9.)));   // a few switch over time
          on = abs(on - flick);
          vec3 lit = mix(vec3(1., .74, .42), vec3(.78, .86, 1.), step(.72, h21(cell + 4.1)));
          c += lit * win * on * (.65 + .35 * h21(cell + 8.)) * 1.35;
          c += vec3(.02,.03,.05) * win * (1. - on);
        } else c = vec3(.02,.02,.026);
        gl_FragColor = vec4(haze(c, vW, cameraPosition), 1.); }`
  }), bN);
  const seeds = new Float32Array(bN), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const tops = [];
  for (let i = 0; i < bN; i++) {
    // denser and taller along the cliff (Miraflores malecón), lower inland
    const z = -140 - Math.pow(r(), 1.25) * 760;
    const edge = coastX(z) - 10;
    const inland = Math.pow(r(), 1.6) * 520;
    const x = edge - inland - (r() < .25 ? r() * 30 : 0);
    const nearCoast = Math.exp(-inland / 120);
    const h = 6 + r() * 16 + nearCoast * (10 + r() * 30) + (r() < .05 ? 16 : 0);
    const w = 7 + r() * 13, d = 7 + r() * 13;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - .5) * .5);
    m4.compose(ps.set(x, CITY_Y, z), q, sc.set(w, h, d));
    towers.setMatrixAt(i, m4);
    seeds[i] = r();
    if (h > 40) tops.push([x, CITY_Y + h + 1.2, z]);
  }
  towers.geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
  towers.frustumCulled = false; city.add(towers);

  // light points: street lights, aviation beacons, coast road lamps, traffic
  const sprite = tex(dotCanvas(64), false);
  const pointsMat = (extra = "", size = 1) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...uni, uMap: { value: sprite }, uSize: { value: size }, uPx: { value: 1 }, uCurve: { value: [] } },
    vertexShader: `${HASH} uniform float uTime, uSize, uPx; attribute vec3 aColor; attribute float aSeed; varying vec3 vC; varying float vA;
      ${extra}
      void main(){ vec3 p = position; vec3 col = aColor; float a = 1.;
        #ifdef MOVE
          move(p, col, a);
        #endif
        #ifdef BLINK
          a *= step(.5, fract(uTime * .55 + aSeed));
        #endif
        #ifdef TWINKLE
          a *= .65 + .35 * sin(uTime * (1. + aSeed * 2.) + aSeed * 50.);
        #endif
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_PointSize = clamp(uSize * uPx * 260. / -mv.z, 1., 18. * uPx);
        float d = -mv.z; vA = a * clamp(1.15 - d * .0011, .25, 1.);
        vC = col; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ float m = texture2D(uMap, gl_PointCoord).r; gl_FragColor = vec4(vC * m * vA, 1.); }`
  });
  const pts = (positions, colors, seedsArr, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seedsArr, 1));
    const p = new THREE.Points(g, mat); p.frustumCulled = false; return p;
  };
  const lightMats = [];
  { // street lights on the grid
    const n = Math.round((mobile ? 1600 : 3200) * quality), P = [], C = [], S = [];
    for (let i = 0; i < n; i++) {
      const z = -130 - Math.pow(r(), 1.1) * 820, edge = coastX(z) - 4;
      const x = Math.round((edge - Math.pow(r(), 1.3) * 700) / 26) * 26 + (r() < .5 ? (r() - .5) * 26 : 0);
      if (x > edge) continue;
      P.push(x, CITY_Y + .6, Math.round(z / 34) * 34 + (r() - .5) * 30);
      const k = r(); k < .7 ? C.push(1, .62, .26) : k < .9 ? C.push(1, .85, .62) : C.push(.7, .82, 1);
      S.push(r());
    }
    const m = pointsMat("", 1.1); m.defines = { TWINKLE: "" }; lightMats.push(m);
    city.add(pts(P, C, S, m));
  }
  { // red aviation beacons on the tallest towers
    const P = [], C = [], S = [];
    tops.forEach((t) => { P.push(...t); C.push(1, .12, .08); S.push(r()); });
    const m = pointsMat("", 2.2); m.defines = { BLINK: "" }; lightMats.push(m);
    city.add(pts(P, C, S, m));
  }
  // coast road (Circuito de Playas): lamps + moving traffic sampled on the curve
  const ROAD = coast.getSpacedPoints(63).map((p) => new THREE.Vector3(p.x + 4, CITY_Y - 3.2, p.z));
  { const P = [], C = [], S = [];
    for (let i = 0; i < 360; i++) { const p = coast.getPointAt(i / 360); P.push(p.x + 3.4, CITY_Y - 2.4, p.z); C.push(1, .7, .34); S.push(r()); }
    const m = pointsMat("", 1.35); m.defines = { TWINKLE: "" }; lightMats.push(m);
    city.add(pts(P, C, S, m));
  }
  { const n = mobile ? 70 : 130, P = [], C = [], S = [];
    for (let i = 0; i < n; i++) { P.push(0, 0, 0); const dir = i % 2; dir ? C.push(1, .95, .85) : C.push(1, .1, .06); S.push(r()); }
    const m = pointsMat(`uniform vec3 uCurve[64];
      void move(inout vec3 p, inout vec3 col, inout float a){
        float dir = col.g > .5 ? 1. : -1.;
        float t = fract(aSeed * 13.7 + uTime * (.008 + .006 * aSeed) * dir);
        float f = t * 63.; int i = int(floor(f)); float k = fract(f);
        vec3 A = uCurve[i], B = uCurve[min(i + 1, 63)];
        p = mix(A, B, k) + vec3(dir * 1.1, 0., 0.); }`, 1.25);
    m.defines = { MOVE: "" }; m.uniforms.uCurve.value = ROAD; lightMats.push(m);
    city.add(pts(P, C, S, m));
  }

  /* ======================= 02 · ARCHITECTURE ======================= */
  const arch = new THREE.Group(); group.add(arch);
  const obsidian = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: .2, metalness: .3, clearcoat: 1, clearcoatRoughness: .12 });
  const obsidianMatte = new THREE.MeshStandardMaterial({ color: 0x07090a, roughness: .55, metalness: .25 });
  const champagne = new THREE.MeshStandardMaterial({ color: 0xd9b878, metalness: 1, roughness: .28 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 48), obsidian);   // ends at the glass wall
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR_Y, WALL_Z + 24); floor.receiveShadow = true; arch.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(90, 48), obsidianMatte);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CEIL_Y, WALL_Z + 24); arch.add(ceil);
  // warm cove line along the ceiling edge (architecture, gold accent)
  const cove = new THREE.Mesh(new THREE.BoxGeometry(80, .06, .06), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .74, .4).multiplyScalar(2.2) }));
  cove.position.set(0, CEIL_Y - .25, WALL_Z + .6); arch.add(cove);
  // window frame: mullions + transoms (obsidian with a champagne edge)
  const mullGeo = new THREE.BoxGeometry(.22, CEIL_Y - FLOOR_Y, .34), edgeGeo = new THREE.BoxGeometry(.035, CEIL_Y - FLOOR_Y, .36);
  for (let i = -6; i <= 6; i++) {
    const x = i * 4.6;
    const m = new THREE.Mesh(mullGeo, obsidianMatte); m.position.set(x, (CEIL_Y + FLOOR_Y) / 2, WALL_Z); arch.add(m);
    const e = new THREE.Mesh(edgeGeo, champagne); e.position.set(x + .12, (CEIL_Y + FLOOR_Y) / 2, WALL_Z + .01); arch.add(e);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(70, .32, .6), obsidianMatte); sill.position.set(0, FLOOR_Y + .5, WALL_Z); arch.add(sill);
  const sillEdge = new THREE.Mesh(new THREE.BoxGeometry(70, .03, .62), champagne); sillEdge.position.set(0, FLOOR_Y + .67, WALL_Z); arch.add(sillEdge);
  // left: obsidian wall with gold reveals; right: the glass turns the corner (coast view)
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(40, CEIL_Y - FLOOR_Y), obsidian);
  wallL.rotation.y = Math.PI / 2; wallL.position.set(-19, (CEIL_Y + FLOOR_Y) / 2, WALL_Z + 20); arch.add(wallL);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(.05, CEIL_Y - FLOOR_Y - 1, .05), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .72, .38).multiplyScalar(1.4) }));
    s.position.set(-18.95, (CEIL_Y + FLOOR_Y) / 2, WALL_Z + 3 + i * 4.2); arch.add(s);
  }
  // glass: transparent, with a slow reflection sweep and the lamp mirrored in it
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...uni, uSweep: { value: -1 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} uniform float uTime, uSweep, uLamp; varying vec3 vW;
      void main(){
        float band = exp(-pow((vW.x * .55 + vW.y * .9) * .08 - uSweep * 4., 2.) * 6.);     // travelling reflection
        float streak = smoothstep(.0,.9, vnoise(vec2(vW.x * .08, vW.y * .02 + uTime * .01))) * .5;
        vec2 lr = vec2(length(vec2((vW.x - .3) * .9, (vW.y - 4.6) * 3.2)), 0.);                 // lamp ring reflection
        float lamp = exp(-pow(lr.x - 3.9, 2.) * 1.4) * .5 * uLamp;
        vec3 c = vec3(.55,.68,.9) * (band * .22 + streak * .035) + vec3(1., .72, .38) * lamp * .35;
        float a = .05 + band * .12 + streak * .05 + lamp * .25;
        gl_FragColor = vec4(c, a); }`
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(70, CEIL_Y - FLOOR_Y), glassMat);
  glass.position.set(0, (CEIL_Y + FLOOR_Y) / 2, WALL_Z + .05); glass.renderOrder = 5; arch.add(glass);
  const glassR = new THREE.Mesh(new THREE.PlaneGeometry(40, CEIL_Y - FLOOR_Y), glassMat);
  glassR.rotation.y = -Math.PI / 2; glassR.position.set(22, (CEIL_Y + FLOOR_Y) / 2, WALL_Z + 20); glassR.renderOrder = 5; arch.add(glassR);

  /* ======================= 03 · LAMP ======================= */
  const lamp = new THREE.Group(); lamp.position.set(.3, 4.6, -.9); group.add(lamp);
  const LR = 3.9;
  const brushed = new THREE.MeshPhysicalMaterial({ color: 0xd8b26c, metalness: 1, roughness: .32, clearcoat: .3, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, .46, 160, 1, true), brushed); lamp.add(band);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(LR, .035, 8, 160), champagne); lip.rotation.x = Math.PI / 2; lip.position.y = .23; lamp.add(lip);
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .78, .48).multiplyScalar(6) });
  const led = new THREE.Mesh(new THREE.TorusGeometry(LR - .06, .05, 8, 160), ledMat); led.rotation.x = Math.PI / 2; led.position.y = -.22; lamp.add(led);
  const haloMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { opacity: { value: .55 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float opacity; varying vec2 vP; void main(){ float d = length(vP) - ${(LR - .06).toFixed(3)};
      float g = exp(-d * d * 9.) * .7 + exp(-d * d * 90.) * .8; gl_FragColor = vec4(vec3(1., .7, .38) * g * opacity, 1.); }` });
  const halo = new THREE.Mesh(new THREE.RingGeometry(LR - .9, LR + .9, 128), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = -.3; lamp.add(halo);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, CEIL_Y - 4.6, 6), champagne);
    rod.position.set(Math.cos(a) * LR, (CEIL_Y - 4.6) / 2, Math.sin(a) * LR); lamp.add(rod);
  }
  // volumetric cone (additive, view-dependent falloff, drifting dust density)
  const coneH = lamp.position.y - .25 - FELT_Y;
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: uni,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;
      void main(){ vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
        vY = uv.y; vP = position; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HASH} uniform float uTime, uLamp; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vP;
      void main(){ float f = pow(1. - abs(dot(vN, vV)), 1.6);
        float a = (1. - f) * smoothstep(0., .5, vY) * (.35 + .65 * vY);
        float dust = .7 + .6 * vnoise(vec2(atan(vP.z, vP.x) * 3., vP.y * .8 - uTime * .12));
        gl_FragColor = vec4(vec3(1., .78, .5) * a * dust * .075 * uLamp, 1.); }`
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(LR - .1, LR + 1.1, coneH, 64, 1, true), coneMat);
  cone.position.set(lamp.position.x, FELT_Y + coneH / 2, lamp.position.z); cone.renderOrder = 6; group.add(cone);

  // dust in the light
  const dustN = Math.round((mobile ? 150 : 300) * quality);
  const dustPos = new Float32Array(dustN * 3), dustSeed = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * (LR + .6); dustPos.set([lamp.position.x + Math.cos(a) * rr, FELT_Y + r() * coneH, lamp.position.z + Math.sin(a) * rr], i * 3); dustSeed[i] = r(); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3)); dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeed, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, uMap: { value: sprite }, uPx: { value: 1 }, uH: { value: coneH } },
    vertexShader: `uniform float uTime, uPx, uH; attribute float aSeed; varying float vA;
      void main(){ vec3 p = position; p.y = ${FELT_Y.toFixed(1)} + mod(p.y - ${FELT_Y.toFixed(1)} + uTime * (.05 + aSeed * .08), uH);
        p.x += sin(uTime * .3 + aSeed * 20.) * .25; p.z += cos(uTime * .27 + aSeed * 13.) * .25;
        vec4 mv = modelViewMatrix * vec4(p,1.); gl_PointSize = min(uPx * (1.2 + aSeed * 2.2) * 60. / -mv.z, 9. * uPx);
        vA = (.25 + .75 * aSeed) * smoothstep(0., .15, (p.y - ${FELT_Y.toFixed(1)}) / uH) * (.6 + .4 * sin(uTime * 2. + aSeed * 30.));
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uLamp; varying float vA; void main(){ float m = texture2D(uMap, gl_PointCoord).r; gl_FragColor = vec4(vec3(1., .82, .55) * m * vA * .55 * uLamp, 1.); }`
  });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; dust.renderOrder = 7; group.add(dust);

  /* ======================= 04 · TABLE ======================= */
  const table = new THREE.Group(); group.add(table);
  const feltMap = tex(feltCanvas(T, mobile ? 1536 : 2048));
  const feltMat = new THREE.MeshPhysicalMaterial({ map: feltMap, roughness: .93, metalness: 0, sheen: .8, sheenRoughness: .6, sheenColor: new THREE.Color(.16, .5, .3) });
  const feltGeo = new THREE.ShapeGeometry(stadium(THREE, L, RF), 1);
  { const uv = feltGeo.attributes.uv, p = feltGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + L + RF) / (2 * (L + RF)), (p.getY(i) + RF) / (2 * RF)); }
  feltGeo.rotateX(-Math.PI / 2);
  const felt = new THREE.Mesh(feltGeo, feltMat); felt.position.y = FELT_Y; felt.receiveShadow = true; table.add(felt);

  const trimGeo = new THREE.ExtrudeGeometry(ring(THREE, L, RF - .01, RF + .09), { depth: .045, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 4 });
  trimGeo.rotateX(-Math.PI / 2);
  const trimMat = new THREE.MeshPhysicalMaterial({ color: 0xe2c48a, metalness: 1, roughness: .2, clearcoat: .6, clearcoatRoughness: .1 });
  const trim = new THREE.Mesh(trimGeo, trimMat); trim.position.y = FELT_Y; trim.receiveShadow = true; table.add(trim);

  const BEV = .22, RAIL_IN = RF + .09, RAIL_OUT = RF + .98;
  const railGeo = new THREE.ExtrudeGeometry(ring(THREE, L, RAIL_IN + BEV, RAIL_OUT - BEV), { depth: .05, bevelEnabled: true, bevelThickness: .19, bevelSize: BEV, bevelSegments: mobile ? 6 : 10, curveSegments: 4 });
  railGeo.rotateX(-Math.PI / 2);
  const grain = tex(grainCanvas(256, 5, 8), false, [22, 3]);
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: .46, metalness: 0, clearcoat: .55, clearcoatRoughness: .32, normalMap: grain, normalScale: new THREE.Vector2(.35, .35), sheen: .25, sheenColor: new THREE.Color(.3, .26, .2) });
  const rail = new THREE.Mesh(railGeo, leather); rail.position.y = FELT_Y + .19; rail.castShadow = true; rail.receiveShadow = true; table.add(rail);

  const bandGeo = new THREE.ExtrudeGeometry(ring(THREE, L, RAIL_OUT - .05, RAIL_OUT + .02), { depth: .07, bevelEnabled: false, curveSegments: 4 });
  bandGeo.rotateX(-Math.PI / 2);
  const outerBand = new THREE.Mesh(bandGeo, trimMat); outerBand.position.y = FELT_Y - .06; table.add(outerBand);
  const apronGeo = new THREE.ExtrudeGeometry(stadium(THREE, L, RAIL_OUT - .08), { depth: .5, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2, curveSegments: 4 });
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, obsidianMatte); apron.position.y = FELT_Y - .6; table.add(apron);
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.6, 0], [1.6, .12], [.55, .3], [.42, 1.6], [.7, FELT_Y - .6 - FLOOR_Y], [0, FELT_Y - .6 - FLOOR_Y]].map(([x, y]) => new THREE.Vector2(x, y)), 48), obsidian);
  for (const x of [-L * .8, L * .8]) { const p = pedestal.clone(); p.position.set(x, FLOOR_Y, 0); table.add(p); }
  // soft contact shadow of the whole table on the floor (baked blob)
  const blob = new THREE.Mesh(new THREE.PlaneGeometry((L + RAIL_OUT) * 2.6, RAIL_OUT * 2.8), new THREE.MeshBasicMaterial({ alphaMap: tex(dotCanvas(128), false), color: 0x000000, transparent: true, opacity: .8, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = FLOOR_Y + .01; table.add(blob);

  // emerald light that travels along the rail (partial sweep across surfaces)
  const emerald = new THREE.PointLight(0x2bff9a, 0, 7, 1.6); table.add(emerald);
  // warm light that runs the trim once at the end of the intro (Momento 03)
  const sweep = new THREE.PointLight(0xffe3b0, 0, 5, 1.8); table.add(sweep);
  const railPoint = (t, out = new THREE.Vector3(), off = RF + .45) => {
    // perimeter parameter t∈[0,1) on the stadium (straights + arcs), counter-clockwise
    const P = 4 * L + 2 * Math.PI * off; let s = (((t % 1) + 1) % 1) * P;
    if (s < 2 * L) return out.set(-L + s, 0, off);                                     // front straight (towards camera)
    s -= 2 * L; if (s < Math.PI * off) { const a = Math.PI / 2 - s / off; return out.set(L + Math.cos(a) * off, 0, Math.sin(a) * off); }
    s -= Math.PI * off; if (s < 2 * L) return out.set(L - s, 0, -off);
    s -= 2 * L; const a = -Math.PI / 2 - s / off; return out.set(-L + Math.cos(a) * off, 0, Math.sin(a) * off);
  };

  /* ======================= 06 · NEAR MOTES (bokeh) ======================= */
  const moteN = mobile ? 7 : 22;
  const mPos = new Float32Array(moteN * 3), mSeed = new Float32Array(moteN);
  for (let i = 0; i < moteN; i++) { mPos.set([(r() - .5) * 16, FELT_Y + r() * 7, 3 + r() * 9], i * 3); mSeed[i] = r(); }
  const mGeo = new THREE.BufferGeometry(); mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3)); mGeo.setAttribute("aSeed", new THREE.BufferAttribute(mSeed, 1));
  const moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, uMap: { value: tex(dotCanvas(64, .25), false) }, uPx: { value: 1 } },
    vertexShader: `uniform float uTime, uPx; attribute float aSeed; varying float vA;
      void main(){ vec3 p = position; p.x += sin(uTime * .07 + aSeed * 40.) * 1.4; p.y += sin(uTime * .05 + aSeed * 17.) * .9;
        vec4 mv = modelViewMatrix * vec4(p,1.); gl_PointSize = min(uPx * (40. + aSeed * 60.) * 4. / -mv.z, 46. * uPx);
        vA = (.12 + .2 * aSeed) * (.6 + .4 * sin(uTime * .6 + aSeed * 9.)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ float m = texture2D(uMap, gl_PointCoord).r; gl_FragColor = vec4(vec3(1., .86, .62) * m * vA, 1.); }`
  });
  const motes = new THREE.Points(mGeo, moteMat); motes.frustumCulled = false; motes.renderOrder = 9; group.add(motes);

  const pxMats = [...lightMats, dustMat, moteMat];
  const tmp = new THREE.Vector3();

  return {
    group, lamp, LR, FELT_Y, table, floorY: FLOOR_Y,
    lights: { emerald, sweep },
    /** t: seconds; intro: 0→1 lamp/ambient power-on; sweepK: 0→1 trim sweep; E: scroll exit. */
    update(t, { power = 1, sweepK = -1, px = 0, py = 0, E = 0 } = {}) {
      uni.uTime.value = t;
      uni.uLamp.value = power;
      ledMat.color.setRGB(1, .78, .48).multiplyScalar(6 * power * (1 + .05 * Math.sin(t * 1.7)));
      haloMat.uniforms.opacity.value = .55 * power;
      // emerald: travels the far half of the rail and back, with a soft pulse
      railPoint(.5 + .22 * Math.sin(t * .21), tmp); emerald.position.set(tmp.x, FELT_Y + .55, tmp.z);
      emerald.intensity = power * (5 + 2 * Math.sin(t * .9));
      if (sweepK >= 0 && sweepK <= 1) { railPoint(.02 + sweepK * .5, tmp, RF + .1); sweep.position.set(tmp.x, FELT_Y + .4, tmp.z); sweep.intensity = Math.sin(sweepK * Math.PI) * 14; }
      else sweep.intensity = 0;
      // glass reflection: one slow pass every ~11 s
      glassMat.uniforms.uSweep.value = ((t * .09) % 1.6) - .3;
      // city layer: slow parallax beyond the physical one
      city.position.set(-px * 6, py * 2, 0);
      cone.material.uniforms.uLamp.value = power * (1 - E * .6);
    },
    setPixelRatio(k) { pxMats.forEach((m) => { m.uniforms.uPx.value = k; }); },
    dispose() { disposables.forEach((d) => d.dispose()); }
  };
}
