/*
  VOSS Extreme 6.1 · ONE BOARD — The Living Table (hero 3D set).
  Environment-neutral: runs inside set-worker.js (OffscreenCanvas, off the
  main thread) or on the main thread when WebGL in workers is unavailable.
  It never touches the DOM: the page state arrives in host.st.

  One scene, one camera, one lamp: the penthouse (room.js), the table, the
  monumental VOSS chip, the A♠ K♠ Q♠ J♠ 10♠ fan and the secondary chips share
  perspective, light and shadows.

  Choreography (ms after the first frame)
    01 Entrada        0–1500   lamp powers on, the camera cranes down to the table
    02 Presentación   900–2300 the VOSS chip spins in and faces the visitor; the fan opens
    03 Resolución     1500–3300 secondary chips settle; a warm light runs the trim
    04 Ambiente       always   city, glass, lamp, emerald sweep, dust, idle motion
  Scroll (E: 0→1, reversible): the camera advances over the felt, chips split in
  depth, the fan turns, the VOSS chip goes edge-on, the camera lifts to the glass.
*/
import { createRoom } from "./room.js";

const clip = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
const ease = (v) => 1 - Math.pow(1 - clip(v), 3);
const ease5 = (v) => 1 - Math.pow(1 - clip(v), 5);
const back = (v, s = 1.25) => { v = clip(v) - 1; return 1 + v * v * ((s + 1) * v + s); };
const lerp = (a, b, f) => a + (b - a) * f;

// One WebGL2 context, created once and handed to three.js. A real GPU is
// required: software rasterisers (SwiftShader, llvmpipe, Basic Render) would
// run the set at a few fps, so those visitors keep the still image.
export function gpuContext(canvas, tier = "high") {
  try {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: tier !== "low", depth: true, stencil: false, premultipliedAlpha: true,
      preserveDrawingBuffer: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    if (!gl) { gpuContext.why = "none"; return null; }
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) { const l = gl.getExtension("WEBGL_lose_context"); l && l.loseContext(); gpuContext.why = "software"; return null; }
    return gl;
  } catch (_) { gpuContext.why = "none"; return null; }
}

export async function createSet(THREE, T, canvas, gl, host) {
  const T0 = performance.now(); // QA timings (reported with "live")
  const st = host.st; // live view of the page: size, scroll, pointer, visibility
  const reduce = { get matches() { return !!st.reduce; } };
  const mobile = st.vw <= 940;
  // Quality tiers (signature.js qualityTier): same composition, different density.
  const tier = st.tier || (mobile ? "mid" : "high");
  const Q = {
    high: { quality: 1, shadow: 2048, soft: true, dprCap: 1.75, minDpr: 1 },
    mid: { quality: .75, shadow: 1024, soft: false, dprCap: 1.5, minDpr: .85 },   // phones: PCF shadows, lower pixel cap (MSAA kept: near free on tile GPUs)
    low: { quality: .5, shadow: 512, soft: false, dprCap: 1.25, minDpr: .75 }
  }[tier] || { quality: .75, shadow: 1024, soft: false, dprCap: 1.5, minDpr: .85 };
  const quality = mobile && tier === "high" ? .75 : Q.quality;

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: tier !== "low" });
  let dpr = Math.min(st.dpr || 1, Q.dprCap);
  const minDpr = Q.minDpr;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.setClearColor(0x04070a, 1);

  const breathe = () => new Promise((r) => setTimeout(r, 0)); // split the build into short tasks
  await breathe();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.4, 6000);

  /* Environment for reflections: the same lamp ring, glass wall and city glow as the room. */
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x060809, side: THREE.BackSide })));
  const envRing = new THREE.Mesh(new THREE.TorusGeometry(3.9, .3, 16, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, .66, .3).multiplyScalar(8) }));
  envRing.position.set(.3, 4.6, -.9); envRing.rotation.x = Math.PI / 2; env.add(envRing);
  for (let i = -3; i <= 3; i++) { // the glass wall: cool city glow, low
    const w = new THREE.Mesh(new THREE.PlaneGeometry(4, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(.12, .2, .5).multiplyScalar(1.3) }));
    w.position.set(i * 4.6, 2.5, -13); env.add(w);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4, .8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .6, .3).multiplyScalar(.9) }));
    s.position.set(i * 4.6, -1.2, -12.9); env.add(s); // warm band of city lights below the horizon
  }
  const warmCard = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .72, .38).multiplyScalar(1.3), side: THREE.DoubleSide }));
  warmCard.position.set(-3, 3.5, 13); warmCard.lookAt(0, 0, 0); env.add(warmCard);
  const envFelt = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(.04, .35, .18) }));
  envFelt.rotation.x = -Math.PI / 2; envFelt.position.y = -1.3; env.add(envFelt);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, .035).texture;
  pmrem.dispose();
  await breathe();

  /* Lights: the lamp is the key (warm, with shadows); the glass gives a cool rim. */
  const hemi = new THREE.HemisphereLight(0x33435e, 0x0b2116, .4); scene.add(hemi);
  const key = new THREE.SpotLight(0xffc88a, 95, 30, .85, .8, 1.6);
  key.position.set(.4, 4.4, -.5); key.target.position.set(0, -1, .6);
  key.castShadow = true; key.shadow.mapSize.set(Math.min(Q.shadow, mobile ? 1024 : 2048), Math.min(Q.shadow, mobile ? 1024 : 2048));
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5; key.shadow.camera.near = 2; key.shadow.camera.far = 14;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x8fb4ff, 1.1); rim.position.set(3, 4, -9); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffd7a0, .5); fill.position.set(-4, 3, 9); scene.add(fill);
  const glint = new THREE.PointLight(0xfff0c8, 0, 6, 1.5); scene.add(glint);

  const room = createRoom(THREE, T, { mobile, renderer, quality });
  scene.add(room.group);
  await breathe();

  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };

  /* ---- Chips: shared geometry, axis along +Z (front face toward camera) ---- */
  const H = .17, SEG = mobile ? 72 : 128;
  const prof = [[.972, -H / 2], [.99, -H / 2 + .01], [1, -H / 2 + .03], [1, H / 2 - .03], [.99, H / 2 - .01], [.972, H / 2]].map(([r, y]) => new THREE.Vector2(r, y));
  const rimGeo = new THREE.LatheGeometry(prof, SEG); rimGeo.rotateX(Math.PI / 2);
  const faceGeo = new THREE.CircleGeometry(.975, SEG);
  const faceBack = faceGeo.clone(); faceBack.rotateY(Math.PI);
  const mats = {};
  const chipMats = (variant, printedV) => {
    const k = variant + (printedV ? "v" : "");
    if (mats[k]) return mats[k];
    // ceramic: satin body under a thin clear glaze
    const face = new THREE.MeshPhysicalMaterial({ map: tex(T.chipFace(variant, printedV)), roughness: .38, metalness: 0, clearcoat: .7, clearcoatRoughness: .22, sheen: .2 });
    const edge = new THREE.MeshPhysicalMaterial({ map: tex(T.chipRim(variant)), roughness: .44, clearcoat: .55, clearcoatRoughness: .3 });
    return (mats[k] = { face, edge });
  };
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0c674, metalness: .95, roughness: .24, emissive: 0x6a4512, emissiveIntensity: .12 });

  // V relief (isotype): angular arms, pointed base, ridge = double edge.
  const vShape = new THREE.Shape();
  [[-.47, .5], [-.29, .5], [0, -.25], [.29, .5], [.47, .5], [0, -.52]].forEach(([x, y], i) => (i ? vShape.lineTo(x, y + .01) : vShape.moveTo(x, y + .01)));
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: .006, bevelEnabled: true, bevelThickness: .05, bevelSize: .058, bevelOffset: -.058, bevelSegments: 1, curveSegments: 1 });
  vGeo.scale(.93, .93, 1);
  const ringGeo = new THREE.TorusGeometry(.79, .011, 8, SEG);
  const bezelGeo = new THREE.TorusGeometry(.985, .016, 8, SEG); // metal bevel at the face edge

  function chip(variant, { hero: isHero = false } = {}) {
    const g = new THREE.Group();
    const m = chipMats(variant, !isHero);
    const r = new THREE.Mesh(rimGeo, m.edge);
    const f = new THREE.Mesh(faceGeo, m.face); f.position.z = H / 2;
    const b = new THREE.Mesh(faceBack, m.face); b.position.z = -H / 2;
    g.add(r, f, b);
    if (isHero) {
      for (const side of [1, -1]) {
        const v = new THREE.Mesh(vGeo, gold);
        v.position.z = side * (H / 2 + .002);
        if (side < 0) v.rotation.y = Math.PI; // reads correctly from the back
        const ringM = new THREE.Mesh(ringGeo, gold); ringM.position.z = side * (H / 2 + .006);
        const bez = new THREE.Mesh(bezelGeo, gold); bez.position.z = side * (H / 2 - .004);
        g.add(v, ringM, bez);
      }
    }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = !isHero; } });
    return g;
  }

  /* ---- Planes for parallax: back (cards), mid (hero chip), front (towers) ---- */
  const rig = new THREE.Group(); scene.add(rig);
  const backP = new THREE.Group(), midP = new THREE.Group(), frontP = new THREE.Group();
  rig.add(backP, midP, frontP);

  const heroChip = chip("obsidian", { hero: true });
  const heroHolder = new THREE.Group(); heroHolder.add(heroChip); midP.add(heroHolder);
  // contact shadow under the standing chip (soft, follows its yaw)
  const contactTex = (() => {
    const c = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(128, 128);
    c.width = c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .7), new THREE.MeshBasicMaterial({ color: 0, alphaMap: contactTex, transparent: true, opacity: .7, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = room.FELT_Y + .004; midP.add(contact);

  await breathe();
  /* ---- Cards: printed card stock with a real edge, fanned from one pivot on the felt ---- */
  const CH = 1.78, CW = CH * 5 / 7, CR = .1;
  const rr = new THREE.Shape();
  rr.moveTo(-CW / 2 + CR, -CH / 2); rr.lineTo(CW / 2 - CR, -CH / 2); rr.quadraticCurveTo(CW / 2, -CH / 2, CW / 2, -CH / 2 + CR);
  rr.lineTo(CW / 2, CH / 2 - CR); rr.quadraticCurveTo(CW / 2, CH / 2, CW / 2 - CR, CH / 2); rr.lineTo(-CW / 2 + CR, CH / 2);
  rr.quadraticCurveTo(-CW / 2, CH / 2, -CW / 2, CH / 2 - CR); rr.lineTo(-CW / 2, -CH / 2 + CR); rr.quadraticCurveTo(-CW / 2, -CH / 2, -CW / 2 + CR, -CH / 2);
  const cardGeo = new THREE.ShapeGeometry(rr, 6);
  const uv = cardGeo.attributes.uv, p = cardGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + CW / 2) / CW, (p.getY(i) + CH / 2) / CH);
  const cardBackGeo = cardGeo.clone(); cardBackGeo.rotateY(Math.PI);
  const edgeGeo = new THREE.ExtrudeGeometry(rr, { depth: .012, bevelEnabled: false, curveSegments: 6 }); edgeGeo.translate(0, 0, -.006);
  const ivoryEdge = new THREE.MeshStandardMaterial({ color: 0xeadfc6, roughness: .75 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const backMat = new THREE.MeshPhysicalMaterial({ map: tex(T.cardBack()), roughness: .5, clearcoat: .35, clearcoatRoughness: .4 });
  const ranks = ["A", "K", "Q", "J", "10"];
  const PIVOT_Y = room.FELT_Y + .02;
  const cards = ranks.map((rank, i) => {
    const pivot = new THREE.Group();
    const body = new THREE.Group(); body.position.y = CH / 2 - .06; // pivot at the bottom corner region
    const front = new THREE.Mesh(cardGeo, new THREE.MeshPhysicalMaterial({ map: tex(T.cardFace(rank)), roughness: .58, clearcoat: .3, clearcoatRoughness: .45, sheen: .15 }));
    front.position.z = .0062;
    const backM = new THREE.Mesh(cardBackGeo, backMat); backM.position.z = -.0062;
    const edge = new THREE.Mesh(edgeGeo, [hidden, ivoryEdge]);
    body.add(front, backM, edge);
    body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    pivot.add(body);
    backP.add(pivot);
    return { pivot, body, i };
  });
  const FAN = { x: .02, z: -1.3 };
  // The fan stands on its pivot on the felt, leaning back like a hand shown to the table.
  const fanPose = (c, open, flip, turn) => {
    const k = c.i - 2;
    c.pivot.position.set(FAN.x + k * .05 * open, PIVOT_Y, FAN.z + c.i * .035);
    c.pivot.rotation.set(-.3 - turn * .5, k * -.06 * open + Math.PI * flip + turn * 1.1, -k * .3 * open);
  };

  /* ---- Towers + loose chips (front plane, on the felt) ---- */
  const small = .5, th = H * small;
  const towerSpec = [
    { x: -2.35, z: 1.15, list: ["ruby", "ruby", "obsidian", "ruby", "obsidian", "ruby", "ruby"] },
    { x: 2.25, z: 1.35, list: ["green", "white", "green", "green"] }
  ];
  const towers = towerSpec.map((t, ti) => {
    const g = new THREE.Group();
    t.list.forEach((v, k) => {
      const c = chip(v); c.scale.setScalar(small); c.rotation.x = -Math.PI / 2;
      c.rotation.z = (k * 1.7 + ti) % 6.28;
      c.position.set(Math.sin(k * 2.1) * .018, room.FELT_Y + th / 2 + k * (th + .002), Math.cos(k * 1.3) * .018);
      g.add(c);
    });
    g.position.set(t.x, 0, t.z);
    frontP.add(g);
    return { g, base: new THREE.Vector3(t.x, 0, t.z), n: t.list.length };
  });
  const looseSpec = [
    { v: "white", x: -1.3, z: 2.0, rz: .6 },
    { v: "green", x: 1.05, z: 2.25, rz: 2.2 },
    { v: "obsidian", x: 3.2, z: .35, rz: 1.1 }
  ];
  const loose = looseSpec.map((s) => {
    const c = chip(s.v); c.scale.setScalar(small); c.rotation.x = -Math.PI / 2; c.rotation.z = s.rz;
    c.position.set(s.x, room.FELT_Y + th / 2 + .002, s.z); frontP.add(c);
    return { c, base: new THREE.Vector3(s.x, room.FELT_Y + th / 2 + .002, s.z) };
  });

  /* ---- Framing: chip apparent radius in CSS px, its screen anchor, lens per format ---- */
  let W = 1, Hh = 1, radiusPx = 110, anchor = [0, 0], spreadX = 1, PITCH = .2;
  function layout() {
    W = Math.max(1, st.W); Hh = Math.max(1, st.H);
    const vw = st.vw, portrait = W / Hh < 1.05;
    if (portrait) {
      // vertical phones: wider lens, higher camera → felt, chips and the lamp all read
      camera.fov = 50; PITCH = .2;
      radiusPx = Math.min(80, W * .195); anchor = [W * .5, Hh * .66];
      spreadX = Math.min(1, (W / 2 - 18) / (2.55 * radiusPx));
    } else {
      camera.fov = 32; PITCH = .17;
      radiusPx = Math.max(84, Math.min(138, Math.min(vw * .07, Hh * .16))); anchor = [W * .5, Hh * .63];
      spreadX = 1;
    }
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    const D = Hh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * radiusPx);
    camera.userData.D = D;
    camera.setViewOffset(W, Hh, W / 2 - anchor[0], Hh / 2 - anchor[1], W, Hh);
    camera.updateProjectionMatrix();
    room.setPixelRatio(dpr);
    dirty = true;
  }

  await breathe(); // last yield: from here to kick() everything is synchronous
  /* ---- Choreography ---- */
  let introStart = host.skipIntro ? -1e6 : null;
  const endIntro = () => { introStart = -1e6; };
  const ptr = { x: 0, y: 0, get tx() { return st.ptx || 0; }, get ty() { return st.pty || 0; } };

  let dirty = true, idleT = 0, lastPose = 0;
  const lookAt = new THREE.Vector3();
  const lampW = new THREE.Vector3(), lampEdge = new THREE.Vector3(), lampEdgeZ = new THREE.Vector3();
  let lastLamp = "";

  function pose(now) {
    const t = now - introStart;                 // ms on the 0–3300 timeline
    const done = t < -1e5;                      // intro skipped / finished state
    const exit = reduce.matches ? 0 : clip((st.scrollY - (st.stageTop || 0)) / Math.max(1, st.exitSpan || st.heroH)); // reversible
    const E = smooth(exit);
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    // the breathing clock only advances on rendered frames: no jumps after a pause
    idleT += lastPose ? Math.min(50, Math.max(0, now - lastPose)) : 0; lastPose = now;
    const idle = reduce.matches ? 0 : idleT * .00042;
    const secs = reduce.matches ? 12 : idleT / 1000;
    const T0 = done ? 1e5 : t;

    // 01 · lamp powers on, camera cranes down from the glass towards the table
    const power = done ? 1 : smooth((T0 - 100) / 900);
    const crane = done ? 1 : ease5((T0 - 0) / 1500);
    renderer.toneMappingExposure = lerp(.55, 1.05, done ? 1 : smooth(T0 / 1200));

    // 02 · hero chip: from depth, edge-on, spins with inertia and presents the V
    const a = ease((T0 - 900) / 800);
    const spin = Math.pow(1 - clip((T0 - 900) / 1300), 2.4);
    const restY = .34 + .2 * Math.sin(idle);
    heroHolder.position.set(lerp(3.6, 0, a) - E * .3, lerp(.6, 0, a) + .015 * Math.sin(idle * 1.7) + E * .1, lerp(-14, 0, a) + E * .9);
    heroChip.rotation.set(-.04 + .05 * Math.sin(idle * .9) - E * .2, lerp(restY, Math.PI / 2 + .1, E) + spin * (Math.PI * 4.5), lerp(.05, .0, a) + .12 * spin);
    heroHolder.visible = T0 > 900;
    contact.visible = heroHolder.visible;
    contact.material.opacity = .7 * a * (1 - E * .5);
    contact.position.set(heroHolder.position.x, room.FELT_Y + .004, heroHolder.position.z + .02);
    contact.scale.set(lerp(1, .45, Math.abs(Math.sin(heroChip.rotation.y))), 1, 1);

    // 03 · secondary chips settle with a minimal bounce; on exit they split in depth
    towers.forEach((tw, i) => {
      const k = back(clip((T0 - 1500 - i * 140) / 650), .9);
      tw.g.position.set(lerp(tw.base.x * .2, tw.base.x * spreadX, k) * (1 + E * 1.6), lerp(1.4, 0, k) + E * (i ? .6 : 1.1), lerp(-1, tw.base.z, k) + E * (i ? 3.2 : 1.4));
      tw.g.visible = T0 > 1500;
    });
    loose.forEach((l, i) => {
      const k = ease(clip((T0 - 1560 - i * 100) / 600));
      l.c.position.set(lerp(0, l.base.x * spreadX, k) * (1 + E * 2.2), l.base.y + (1 - k) * .9 + E * (.4 + i * .5), lerp(-.5, l.base.z, k) + E * (2 + i * 1.3));
      l.c.rotation.z = lerp(0, looseSpec[i].rz, k) + E * (i + 1) * .8;
      l.c.visible = T0 > 1560;
    });

    // cards: out of a deck, staggered flip, open fan; on exit the fan turns in perspective
    cards.forEach((c) => {
      const start = 1300 + c.i * 90;
      const k = smooth((T0 - start) / 560);
      fanPose(c, k * (1 - E * .3), 1 - k, E);
      c.pivot.position.y += (1 - k) * .4 + .012 * Math.sin(idle * 1.3 + c.i);
      c.pivot.visible = T0 > 1300;
    });

    // 03 · one warm pass along the trim + glint across the V (2500–3300)
    const sw = done ? -1 : clip((T0 - 2400) / 900);
    const gk = done ? 0 : clip((T0 - 2500) / 700);
    glint.intensity = gk > 0 && gk < 1 ? Math.sin(gk * Math.PI) * 6 : 0;
    glint.position.set(lerp(-1.2, 1.2, gk), lerp(.8, -.6, gk), 1.2);
    gold.emissiveIntensity = .12 + (gk > 0 && gk < 1 ? Math.sin(gk * Math.PI) * .9 : 0);

    // 04 · ambient life
    room.update(secs, { power, sweepK: sw > 0 && sw < 1 ? sw : -1, px: ptr.x, py: ptr.y, E });
    key.intensity = 95 * power * (1 + .025 * Math.sin(secs * 1.7));

    // parallax in three planes (pointer on desktop, scroll position on phones)
    const sp = mobile ? clip(st.scrollY / Math.max(1, st.H)) : 0;
    const px = ptr.x, py = ptr.y - sp * .5;
    backP.position.set(px * .25, -py * .12, 0);
    midP.position.set(px * .5, -py * .22, 0);
    frontP.position.set(px * .95, -py * .35, sp * .6);

    // camera: crane in, micro-drift, pointer orbit; on exit advance over the felt and lift to the glass
    const D = camera.userData.D || 14;
    const pitch = lerp(PITCH + .2, PITCH, crane) - E * .12;
    const dist = lerp(D * 1.22, D, crane) * (1 - E * .42);
    const drift = reduce.matches ? 0 : Math.sin(secs * .13) * .25;
    camera.position.set(Math.sin(px * .12) * D * .06 + drift + E * .4, Math.sin(pitch) * dist - py * .4 + E * 1.2, Math.cos(pitch) * dist);
    lookAt.set(drift * .4, lerp(1.6, -.15, crane) + E * 5.2, -E * 9);
    camera.lookAt(lookAt);
    key.position.x = .4 + px * 1.5;

    // lamp ring on screen (for the bridge towards the radar waves)
    room.lamp.updateMatrixWorld(); camera.updateMatrixWorld();
    lampW.setFromMatrixPosition(room.lamp.matrixWorld).y -= .22;
    lampEdge.copy(lampW).x += room.LR; lampEdgeZ.copy(lampW).z += room.LR;
    const proj = (v) => { v.project(camera); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * Hh]; };
    const c0 = proj(lampW.clone()), c1 = proj(lampEdge.clone()), c2 = proj(lampEdgeZ.clone());
    const lamp = { x: c0[0], y: c0[1], r: Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), ry: Math.abs(c2[1] - c0[1]) };
    const sig = `${lamp.x | 0},${lamp.y | 0},${lamp.r | 0},${lamp.ry | 0}`;
    if (sig !== lastLamp) { lastLamp = sig; host.onLamp && host.onLamp(lamp); }

    // the room is alive: keep rendering unless reduced motion asked for stillness
    return !reduce.matches || (t < 3400 && t > -1e5) || Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > .002;
  }

  layout();

  /* ---- Loop: ~60 fps desktop / ~30 fps phones, adaptive pixel ratio ---- */
  let raf = 0, last = 0, live = false, slow = 0, lastDrop = 0, frames = 0;
  const budget = mobile ? 34 : 17.5;
  const loop = (now) => {
    raf = 0;
    if (!st.visible || st.hidden) { last = 0; return; }
    const minGap = mobile ? 30 : 0;
    let busy = true;
    if (now - last >= minGap || dirty) {
      if (introStart === null) introStart = now;
      const dt = last ? now - last : budget;
      busy = pose(now);
      const tf = live ? 0 : performance.now();
      renderer.render(scene, camera);
      last = now; dirty = false; frames++;
      if (!live) {
        live = true;
        const info = renderer.info;
        host.onLive({ build: Math.round(tBuilt - T0), compile: Math.round(tCompiled - tBuilt), compileMaxSlice: Math.round(compileMaxSlice), firstFrame: Math.round(performance.now() - tf), sinceCreate: Math.round(performance.now() - T0),
          programs: info.programs ? info.programs.length : 0, textures: info.memory.textures, geometries: info.memory.geometries, calls: info.render.calls, triangles: info.render.triangles, dpr, quality, tier, shadow: key.shadow.mapSize.x });
      }
      // sustained slow frames → lower the pixel ratio (never below minDpr)
      if (frames > 30 && dt > budget * 1.45) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 20 && dpr > minDpr && now - lastDrop > 2000) {
        dpr = Math.max(minDpr, +(dpr - .2).toFixed(2)); renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false); room.setPixelRatio(dpr);
        slow = 0; lastDrop = now;
      }
    }
    if (busy) raf = host.raf(loop);
    else lastPose = 0;
  };
  const kick = () => { dirty = true; if (!raf) raf = host.raf(loop); };
  const tBuilt = performance.now();
  // Shader programs. With KHR_parallel_shader_compile they build off the
  // critical path, all at once. A phone without it would link all of them
  // inside the first frame and stall the whole browser for seconds: there they
  // go one material at a time, each link forced before the next is queued,
  // with a yield in between. (QA: ?sig-noksc forces the sliced path.)
  let compileMaxSlice = 0;
  try {
    const ksc = renderer.extensions.has("KHR_parallel_shader_compile") && !st.noksc;
    if (ksc) await renderer.compileAsync(scene, camera);
    else if (!mobile) renderer.compile(scene, camera);
    else {
      const seen = new Set(), parts = [];
      scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) { const k = [].concat(o.material).map((m) => m.uuid).join(); if (!seen.has(k)) { seen.add(k); parts.push(o); } } });
      let linked = (renderer.info.programs || []).length;
      for (const o of parts) {
        const t = performance.now();
        renderer.compile(o, camera, scene);
        const progs = renderer.info.programs || [];
        for (; linked < progs.length; linked++) progs[linked].getUniforms();
        compileMaxSlice = Math.max(compileMaxSlice, performance.now() - t);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  } catch (_) {}
  const tCompiled = performance.now();
  kick();

  const dispose = () => {
    renderer.dispose(); room.dispose();
    scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); } });
  };
  // at(ms): place the intro clock (QA / replay); render(): draw one frame now
  const at = (ms) => { introStart = performance.now() - ms; kick(); };
  const render = () => { pose(performance.now()); renderer.render(scene, camera); };
  const resize = () => { layout(); kick(); };
  return { renderer, scene, camera, pose, at, render, kick, resize, endIntro, dispose, get dpr() { return dpr; } };
}
