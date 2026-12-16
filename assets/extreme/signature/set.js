/*
  VOSS Extreme 6.0 · The Signature Experience — the hero 3D set.
  Environment-neutral: runs inside set-worker.js (OffscreenCanvas, off the
  main thread) or on the main thread when WebGL in workers is unavailable.
  It never touches the DOM: the page state arrives in host.st.
  Monumental VOSS chip with the V in relief on both faces, A♠ K♠ Q♠ J♠ 10♠
  fan with individual pivots, two chip towers and loose chips on the felt.
*/
const clip = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
const ease = (v) => 1 - Math.pow(1 - clip(v), 3);
const back = (v, s = 1.25) => { v = clip(v) - 1; return 1 + v * v * ((s + 1) * v + s); };
const lerp = (a, b, f) => a + (b - a) * f;

// One WebGL2 context, created once and handed to three.js. A real GPU is
// required: software rasterisers (SwiftShader, llvmpipe, Basic Render) would
// run the set at a few fps, so those visitors keep the still image.
export function gpuContext(canvas) {
  try {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true,
      preserveDrawingBuffer: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
    if (!gl) { gpuContext.why = "none"; return null; }
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) { const l = gl.getExtension("WEBGL_lose_context"); l && l.loseContext(); gpuContext.why = "software"; return null; }
    return gl;
  } catch (_) { gpuContext.why = "none"; return null; }
}

export async function createSet(THREE, T, canvas, gl, host) {
  const st = host.st; // live view of the page: size, scroll, pointer, visibility
  const reduce = { get matches() { return !!st.reduce; } };
  const mobile = st.vw <= 940;

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(st.dpr || 1, mobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const breathe = () => new Promise((r) => setTimeout(r, 0)); // split the build into short tasks
  await breathe();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  /* Environment: warm lamp ring + cool windows → reflections on metal. */
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x07090a, side: THREE.BackSide })));
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, .35, 16, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, .62, .25).multiplyScalar(9) }));
  lampRing.position.set(1, 7, 1); lampRing.rotation.x = Math.PI / 2; env.add(lampRing);
  for (let i = -2; i <= 2; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.16, .3, .8).multiplyScalar(1.4) }));
    w.position.set(i * 4, 2, -12); env.add(w);
  }
  // soft warm reflector in front of the set: gives the gold V its champagne face
  const warmCard = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .72, .38).multiplyScalar(1.6), side: THREE.DoubleSide }));
  warmCard.position.set(-3, 3.5, 12); warmCard.lookAt(0, 0, 0); env.add(warmCard);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(.02, .12, .06) }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3; env.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, .035).texture;
  pmrem.dispose();
  await breathe();

  /* Lights */
  scene.add(new THREE.HemisphereLight(0x3a4a66, 0x0b2116, .55));
  const key = new THREE.SpotLight(0xffc98a, 120, 40, .55, .6, 1.6);
  key.position.set(1.2, 9, 4.5); key.target.position.set(0, -1, 0);
  key.castShadow = true; key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.bias = -.0004; key.shadow.radius = 6; key.shadow.camera.near = 2; key.shadow.camera.far = 22;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x8fb4ff, 1.5); rim.position.set(4, 3, -6); scene.add(rim);
  const warm = new THREE.DirectionalLight(0xffd7a0, .55); warm.position.set(-5, 2, 6); scene.add(warm);
  const glint = new THREE.PointLight(0xfff0c8, 0, 6, 1.5); scene.add(glint);

  /* Felt contact shadows (the photo shows the table; we only add shadows). */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.ShadowMaterial({ opacity: .5 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1; ground.receiveShadow = true; scene.add(ground);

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
    const face = new THREE.MeshPhysicalMaterial({ map: tex(T.chipFace(variant, printedV)), roughness: .42, metalness: 0, clearcoat: .55, clearcoatRoughness: .3, sheen: .2 });
    const edge = new THREE.MeshPhysicalMaterial({ map: tex(T.chipRim(variant)), roughness: .48, clearcoat: .45, clearcoatRoughness: .35 });
    return (mats[k] = { face, edge });
  };
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0c674, metalness: .92, roughness: .26, emissive: 0x6a4512, emissiveIntensity: .18 });

  // V relief (isotype-like): angular arms, pointed base, ridge = double edge.
  const vShape = new THREE.Shape();
  [[-.47, .5], [-.29, .5], [0, -.25], [.29, .5], [.47, .5], [0, -.52]].forEach(([x, y], i) => (i ? vShape.lineTo(x, y + .01) : vShape.moveTo(x, y + .01)));
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: .006, bevelEnabled: true, bevelThickness: .05, bevelSize: .058, bevelOffset: -.058, bevelSegments: 1, curveSegments: 1 });
  vGeo.scale(.93, .93, 1);
  const ringGeo = new THREE.TorusGeometry(.79, .011, 8, SEG);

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
        const ring = new THREE.Mesh(ringGeo, gold); ring.position.z = side * (H / 2 + .006);
        g.add(v, ring);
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

  await breathe();
  /* ---- Cards ---- */
  const CH = 1.78, CW = CH * 5 / 7, CR = .1;
  const rr = new THREE.Shape();
  rr.moveTo(-CW / 2 + CR, -CH / 2); rr.lineTo(CW / 2 - CR, -CH / 2); rr.quadraticCurveTo(CW / 2, -CH / 2, CW / 2, -CH / 2 + CR);
  rr.lineTo(CW / 2, CH / 2 - CR); rr.quadraticCurveTo(CW / 2, CH / 2, CW / 2 - CR, CH / 2); rr.lineTo(-CW / 2 + CR, CH / 2);
  rr.quadraticCurveTo(-CW / 2, CH / 2, -CW / 2, CH / 2 - CR); rr.lineTo(-CW / 2, -CH / 2 + CR); rr.quadraticCurveTo(-CW / 2, -CH / 2, -CW / 2 + CR, -CH / 2);
  const cardGeo = new THREE.ShapeGeometry(rr, 6);
  const uv = cardGeo.attributes.uv, p = cardGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + CW / 2) / CW, (p.getY(i) + CH / 2) / CH);
  const cardBackGeo = cardGeo.clone(); cardBackGeo.rotateY(Math.PI);
  const edgeGeo = new THREE.ExtrudeGeometry(rr, { depth: .009, bevelEnabled: false, curveSegments: 6 }); edgeGeo.translate(0, 0, -.0045);
  const ivoryEdge = new THREE.MeshStandardMaterial({ color: 0xeadfc6, roughness: .7 });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const backMat = new THREE.MeshPhysicalMaterial({ map: tex(T.cardBack()), roughness: .5, clearcoat: .35, clearcoatRoughness: .4 });
  const ranks = ["A", "K", "Q", "J", "10"];
  const cards = ranks.map((rank, i) => {
    const pivot = new THREE.Group();
    const body = new THREE.Group(); body.position.y = CH / 2 - .2; // pivot near the bottom
    const front = new THREE.Mesh(cardGeo, new THREE.MeshPhysicalMaterial({ map: tex(T.cardFace(rank)), roughness: .55, clearcoat: .25, clearcoatRoughness: .5 }));
    front.position.z = .0052;
    const backM = new THREE.Mesh(cardBackGeo, backMat); backM.position.z = -.0052;
    const edge = new THREE.Mesh(edgeGeo, [hidden, ivoryEdge]);
    body.add(front, backM, edge);
    body.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    pivot.add(body);
    backP.add(pivot);
    return { pivot, body, i };
  });
  const FAN = { x: .02, y: -.05, z: -1.25 };
  const fanPose = (c, open, flip) => {
    const k = c.i - 2;
    c.pivot.position.set(FAN.x + k * .3 * open, FAN.y + Math.abs(k) * -.05 * open, FAN.z + c.i * .03);
    c.pivot.rotation.set(-.08, k * -.05 * open + Math.PI * flip, -k * .29 * open);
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
      c.position.set(Math.sin(k * 2.1) * .018, -1 + th / 2 + k * (th + .002), Math.cos(k * 1.3) * .018);
      g.add(c);
    });
    g.position.set(t.x, 0, t.z);
    frontP.add(g);
    return { g, base: new THREE.Vector3(t.x, 0, t.z), n: t.list.length };
  });
  const looseSpec = [
    { v: "white", x: -1.3, z: 2.15, rz: .6 },
    { v: "green", x: 1.05, z: 2.45, rz: 2.2 },
    { v: "obsidian", x: 3.2, z: .35, rz: 1.1 }
  ];
  const loose = looseSpec.map((s) => {
    const c = chip(s.v); c.scale.setScalar(small); c.rotation.x = -Math.PI / 2; c.rotation.z = s.rz;
    c.position.set(s.x, -1 + th / 2, s.z); frontP.add(c);
    return { c, base: new THREE.Vector3(s.x, -1 + th / 2, s.z) };
  });

  /* ---- Framing: chip apparent radius in CSS px and its screen anchor ---- */
  let W = 1, Hh = 1, radiusPx = 110, anchor = [0, 0], spreadX = 1;
  const PITCH = .14;
  function layout() {
    W = Math.max(1, st.W); Hh = Math.max(1, st.H);
    const vw = st.vw;
    if (vw <= 940) { radiusPx = Math.min(76, vw * .158); anchor = [W * .5, Hh * .64]; spreadX = Math.min(1, (vw / 2 - 34) / (2.7 * radiusPx)); }
    else { radiusPx = Math.max(92, Math.min(150, vw * .0764)); anchor = [W * .5, Hh * .58]; spreadX = 1; }
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    const D = Hh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * radiusPx);
    camera.userData.D = D;
    camera.setViewOffset(W, Hh, W / 2 - anchor[0], Hh / 2 - anchor[1], W, Hh);
    camera.updateProjectionMatrix();
    dirty = true;
  }

  await breathe(); // last yield: from here to kick() everything is synchronous
  /* ---- Choreography ---- */
  // The clock starts on the first rendered frame (after shader compilation),
  // at 600 ms: photo and title (0–900 ms) are CSS and already under way.
  let introStart = host.skipIntro ? -1e6 : null;
  const endIntro = () => { introStart = -1e6; };
  const ptr = { x: 0, y: 0, get tx() { return st.ptx || 0; }, get ty() { return st.pty || 0; } };

  let dirty = true, idleT = 0, lastPose = 0;
  function pose(now) {
    const t = now - introStart;                 // ms on the 0–2800 timeline
    const exit = reduce.matches ? 0 : clip(st.scrollY / Math.max(1, st.heroH)); // reversible hero exit
    const E = smooth(exit);
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    // the breathing clock only advances on rendered frames: no jumps after a pause
    idleT += lastPose ? Math.min(50, Math.max(0, now - lastPose)) : 0; lastPose = now;
    const idle = reduce.matches ? 0 : idleT * .00042;

    // hero chip: from depth, edge-on, spins with inertia and presents the V
    const a = ease((t - 600) / 700);
    const spin = Math.pow(1 - clip((t - 600) / 1100), 2.4);
    const restY = .34 + .2 * Math.sin(idle);
    heroHolder.position.set(lerp(3.6, 0, a), lerp(.6, 0, a) + .02 * Math.sin(idle * 1.7), lerp(-14, 0, a));
    heroChip.rotation.set(-.04 + .05 * Math.sin(idle * .9), lerp(restY, Math.PI / 2 + .1, E) + spin * (Math.PI * 4.5), lerp(.05, .0, a) + .12 * spin);
    heroHolder.visible = t > 600 || t < -1e5;
    // keep the chip standing on its edge on the felt
    heroHolder.position.y += 0;

    // secondary chips separate in depth, towers settle with a minimal bounce
    const s = clip((t - 1100) / 700);
    towers.forEach((tw, i) => {
      const k = back(clip((t - 1100 - i * 120) / 600), .9);
      tw.g.position.set(lerp(tw.base.x * .2, tw.base.x * spreadX, k) * (1 + E * 1.6), lerp(1.4, 0, k), lerp(-1, tw.base.z, k) + E * 1.2);
      tw.g.visible = t > 1100 || t < -1e5;
    });
    loose.forEach((l, i) => {
      const k = ease(clip((t - 1150 - i * 90) / 560));
      l.c.position.set(lerp(0, l.base.x * spreadX, k) * (1 + E * 2.2), l.base.y + (1 - k) * .9, lerp(-.5, l.base.z, k) + E * 1.6);
      l.c.visible = t > 1150 || t < -1e5;
    });

    // cards: out of a deck, staggered flip, open fan; close back on exit
    cards.forEach((c) => {
      const start = 1400 + c.i * 85;
      const k = smooth((t - start) / 520);
      const open = k * (1 - E);
      fanPose(c, open, 1 - k);
      c.pivot.position.y += (1 - k) * -.25 + .015 * Math.sin(idle * 1.3 + c.i);
      c.pivot.visible = t > 1400 || t < -1e5;
    });

    // single glint across the V (2200–2800)
    const gl = clip((t - 2200) / 600);
    glint.intensity = gl > 0 && gl < 1 ? Math.sin(gl * Math.PI) * 6 : 0;
    glint.position.set(lerp(-1.2, 1.2, gl), lerp(.8, -.6, gl), 1.2);
    gold.emissiveIntensity = .18 + (gl > 0 && gl < 1 ? Math.sin(gl * Math.PI) * .9 : 0);

    // parallax in three planes (pointer on desktop, scroll on mobile)
    const px = ptr.x, py = ptr.y;
    backP.position.set(px * .25, -py * .12, 0);
    midP.position.set(px * .5, -py * .22, 0);
    frontP.position.set(px * .95, -py * .35, 0);

    // camera: slight orbit with the pointer, rises toward the window on exit
    const D = camera.userData.D || 14;
    camera.position.set(Math.sin(px * .12) * D * .06, Math.sin(PITCH) * D + E * 3.2 - py * .4, Math.cos(PITCH) * D - E * 2);
    camera.lookAt(0, -.15 + E * 2.6, 0);
    key.position.x = 1.2 + px * 2;
    // keep rendering while the intro runs or the damped pointer is settling;
    // at rest the set is static and only scroll / pointer / resize draw a frame
    return (t < 2900 && t > -1e5) || Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > .002;
  }

  layout();

  let raf = 0, last = 0, live = false;
  const loop = (now) => {
    raf = 0;
    if (!st.visible || st.hidden) return;
    const mobileIdle = mobile && now - last < 30; // ~30 fps idle on phones
    let busy = true;
    if (!mobileIdle || dirty) {
      if (introStart === null) introStart = now - 600;
      busy = pose(now);
      renderer.render(scene, camera);
      last = now; dirty = false;
      if (!live) { live = true; host.onLive(); }
    }
    if (busy && !reduce.matches) raf = host.raf(loop);
    else lastPose = 0;
  };
  const kick = () => { dirty = true; if (!raf) raf = host.raf(loop); };
  try { if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); } catch (_) {}
  kick();

  const dispose = () => {
    renderer.dispose();
    scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); } });
  };
  // at(ms): place the intro clock (QA / replay); render(): draw one frame now
  const at = (ms) => { introStart = performance.now() - ms; kick(); };
  const render = () => { pose(performance.now()); renderer.render(scene, camera); };
  const resize = () => { layout(); kick(); };
  return { renderer, scene, camera, pose, at, render, kick, resize, endIntro, dispose };
}

