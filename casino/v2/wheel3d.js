/*
  VOSS Casino · Welcome Wheel 3D (three.js r170, local).
  Promoción FIJA: la rueda siempre revela el bono de bienvenida. Solo el
  segmento dorado lleva el bono; el resto son palos y el emblema V (no son
  premios), de modo que el giro no simula un sorteo.
  API: createWheel(container, { label, mobile }) → { spin(): Promise, dispose() }
*/
import * as THREE from "/assets/extreme/signature/vendor/three.module.min.js";

const N = 12;
const BONUS = 0; // índice del segmento dorado
const R1 = .92, R2 = 1.86;
const ENAMEL = [0x0d0f10, 0x06593a, 0x7a0d18];

function suitPath(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  if (kind === "heart") {
    g.moveTo(0, .35); g.bezierCurveTo(-.9, -.25, -.45, -.95, 0, -.45); g.bezierCurveTo(.45, -.95, .9, -.25, 0, .35);
  } else if (kind === "diamond") {
    g.moveTo(0, -.6); g.lineTo(.42, 0); g.lineTo(0, .6); g.lineTo(-.42, 0); g.closePath();
  } else if (kind === "club") {
    [[0, -.32], [-.3, .05], [.3, .05]].forEach(([cx, cy]) => { g.moveTo(cx + .24, cy); g.arc(cx, cy, .24, 0, Math.PI * 2); });
    g.moveTo(-.08, .05); g.lineTo(-.2, .55); g.lineTo(.2, .55); g.lineTo(.08, .05);
  } else if (kind === "spade") {
    g.moveTo(0, -.55); g.bezierCurveTo(.9, .05, .45, .7, 0, .2); g.bezierCurveTo(-.45, .7, -.9, .05, 0, -.55);
    g.moveTo(-.08, .15); g.lineTo(-.2, .58); g.lineTo(.2, .58); g.lineTo(.08, .15);
  } else if (kind === "v") {
    g.moveTo(-.5, -.45); g.lineTo(-.28, -.45); g.lineTo(0, .28); g.lineTo(.28, -.45); g.lineTo(.5, -.45); g.lineTo(0, .55); g.closePath();
  }
  g.fill(); g.restore();
}

function labelTexture(label) {
  const S = 2048, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d");
  const k = S / 2 / R2;                                // world → px
  const P = (a, r) => [S / 2 + Math.cos(a) * r * k, S / 2 - Math.sin(a) * r * k];
  const kinds = ["v", "spade", "heart", "diamond", "club"];
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * Math.PI * 2;
    const [x, y] = P(a, (R1 + R2) / 2 + .08);
    g.save(); g.translate(x, y); g.rotate(-a + Math.PI / 2);
    if (i === BONUS) {
      const gr = g.createLinearGradient(0, -90, 0, 90); gr.addColorStop(0, "#2a1704"); gr.addColorStop(1, "#000");
      g.fillStyle = gr; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "900 104px 'Arial Black', Arial, sans-serif"; g.fillText(label, 0, -20);
      g.font = "800 46px Arial, sans-serif"; g.fillText("BONO", 0, 64);
    } else {
      g.fillStyle = i % 3 === 0 ? "#f4d58f" : "#e9c27a"; g.globalAlpha = .92;
      suitPath(g, kinds[i % kinds.length], 0, 0, 120);
    }
    g.restore();
  }
  // fine gold engraving circles
  g.strokeStyle = "rgba(244,213,143,.55)"; g.lineWidth = 3;
  [R1 + .05, R2 - .05].forEach((r) => { g.beginPath(); g.arc(S / 2, S / 2, r * k, 0, Math.PI * 2); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function softDot() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,240,200,1)"); r.addColorStop(.35, "rgba(255,210,120,.5)"); r.addColorStop(1, "rgba(255,200,100,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function beamAlpha() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), r = g.createLinearGradient(0, 0, 0, 256);
  r.addColorStop(0, "#000"); r.addColorStop(.25, "#666"); r.addColorStop(1, "#000");
  g.fillStyle = r; g.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

export function createWheel(container, { label = "US$100", mobile = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "ww-canvas"; canvas.setAttribute("aria-hidden", "true");
  container.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);

  /* environment: warm softbox + emerald walls + red accent → reflections on gold */
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050807, side: THREE.BackSide })));
  const add = (geo, col, pos, look) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(...(look || [0, 0, 0])); env.add(m); };
  add(new THREE.PlaneGeometry(14, 6), new THREE.Color(1, .82, .55).multiplyScalar(4), [0, 12, 2]);
  add(new THREE.PlaneGeometry(8, 10), new THREE.Color(.05, .5, .28).multiplyScalar(1.6), [-12, 3, -4]);
  add(new THREE.PlaneGeometry(8, 10), new THREE.Color(.6, .05, .08).multiplyScalar(1.4), [12, 3, -4]);
  add(new THREE.PlaneGeometry(16, 4), new THREE.Color(1, .75, .4).multiplyScalar(1.8), [0, 3, 14]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, .04).texture; pm.dispose();

  /* lights (synchronised with the spin) */
  scene.add(new THREE.HemisphereLight(0x60705a, 0x0a120d, .5));
  const key = new THREE.SpotLight(0xffe0b0, 160, 30, .5, .55, 1.4);
  key.position.set(.6, 9, 2.4); key.target.position.set(0, 0, 0); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.radius = 5;
  scene.add(key, key.target);
  const emerald = new THREE.PointLight(0x19d98a, 6, 9, 1.6); emerald.position.set(-3, 1.4, -1); scene.add(emerald);
  const ruby = new THREE.PointLight(0xff3040, 4, 9, 1.6); ruby.position.set(3, 1.2, -1.5); scene.add(ruby);
  const flash = new THREE.PointLight(0xfff1c8, 0, 6, 1.4); flash.position.set(0, 1.6, -1.2); scene.add(flash);

  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe7b65a, metalness: 1, roughness: .18, clearcoat: .6, clearcoatRoughness: .15 });
  const darkGold = new THREE.MeshPhysicalMaterial({ color: 0x8c6424, metalness: 1, roughness: .32 });

  const wheel = new THREE.Group(); scene.add(wheel);
  const spinner = new THREE.Group(); wheel.add(spinner);

  // bowl / cabinet (static): lathe profile in black lacquer with gold lip
  const prof = [[2.45, -.35], [2.5, -.2], [2.42, .02], [2.2, .06], [2.05, .02]].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), new THREE.MeshPhysicalMaterial({ color: 0x0a0b0b, roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }));
  bowl.receiveShadow = bowl.castShadow = true; wheel.add(bowl);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(2.46, .06, 24, 160), gold); lip.rotation.x = Math.PI / 2; lip.position.y = .0; wheel.add(lip);

  // enamel compartments
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2 + .012, a1 = (i + 1) / N * Math.PI * 2 - .012;
    const sh = new THREE.Shape(); sh.absarc(0, 0, R2, a0, a1, false); sh.absarc(0, 0, R1, a1, a0, true);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 3, curveSegments: 24 });
    geo.rotateX(-Math.PI / 2);
    const mat = i === BONUS
      ? new THREE.MeshPhysicalMaterial({ color: 0xf0c36a, metalness: .85, roughness: .22, clearcoat: 1, clearcoatRoughness: .05 })
      : new THREE.MeshPhysicalMaterial({ color: ENAMEL[i % 3], roughness: .12, clearcoat: 1, clearcoatRoughness: .04, sheen: .3 });
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; spinner.add(m);
    // gold separator + stud at each boundary
    const a = i / N * Math.PI * 2;
    const sep = new THREE.Mesh(new THREE.BoxGeometry(R2 - R1 + .06, .16, .035), gold);
    sep.position.set(Math.cos(a) * (R1 + R2) / 2, .08, -Math.sin(a) * (R1 + R2) / 2); sep.rotation.y = a; sep.castShadow = true; spinner.add(sep);
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), gold);
    stud.position.set(Math.cos(a) * (R2 + .12), .12, -Math.sin(a) * (R2 + .12)); spinner.add(stud);
  }
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R2 + .1, .07, 24, 160), gold); outer.rotation.x = Math.PI / 2; outer.position.y = .08; spinner.add(outer);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(R1 - .03, .05, 20, 120), gold); inner.rotation.x = Math.PI / 2; inner.position.y = .1; spinner.add(inner);
  // engraved labels
  const ring = new THREE.RingGeometry(R1, R2, 128, 1); ring.rotateX(-Math.PI / 2);
  const labels = new THREE.Mesh(ring, new THREE.MeshStandardMaterial({ map: labelTexture(label), transparent: true, roughness: .35, metalness: .6, depthWrite: false }));
  labels.position.y = .125; spinner.add(labels);

  // hub: gold dome + V emblem + glass
  const hubProf = [[0, .55], [.3, .52], [.62, .4], [.86, .2], [.9, .1], [.9, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const hub = new THREE.Mesh(new THREE.LatheGeometry(hubProf, 96), darkGold); hub.castShadow = true; spinner.add(hub);
  const v = new THREE.Shape();
  [[-.45, .42], [-.26, .42], [0, -.24], [.26, .42], [.45, .42], [0, -.5]].forEach(([x, y], i) => (i ? v.lineTo(x, y) : v.moveTo(x, y)));
  v.closePath();
  const vGeo = new THREE.ExtrudeGeometry(v, { depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 3 });
  vGeo.rotateX(-Math.PI / 2); vGeo.scale(.78, 1, .78);
  const vMesh = new THREE.Mesh(vGeo, gold); vMesh.position.y = .52; vMesh.castShadow = true; wheel.add(vMesh); // fijo: la V siempre se lee derecha
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.95, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2),
    mobile
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, metalness: 0, transparent: true, opacity: .16, clearcoat: 1 })
      : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, metalness: 0, transparent: true, opacity: .14, clearcoat: 1, envMapIntensity: 2.2, iridescence: .35, depthWrite: false }));
  glass.scale.y = .62; glass.position.y = .06; spinner.add(glass);

  // pointer (static, far side) with a hinge so it can flick on every boundary
  const hinge = new THREE.Group(); hinge.position.set(0, .46, -(R2 + .32)); wheel.add(hinge);
  const ptrShape = new THREE.Shape(); ptrShape.moveTo(-.16, 0); ptrShape.lineTo(.16, 0); ptrShape.lineTo(0, -.5); ptrShape.closePath();
  const ptrGeo = new THREE.ExtrudeGeometry(ptrShape, { depth: .06, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 });
  ptrGeo.rotateX(Math.PI / 2 + .35); ptrGeo.translate(0, 0, .0);
  const pointer = new THREE.Mesh(ptrGeo, gold); pointer.castShadow = true; hinge.add(pointer);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.1, 0), new THREE.MeshPhysicalMaterial({ color: 0x19d98a, roughness: .05, transmission: mobile ? 0 : .6, thickness: .2, emissive: 0x08502f, emissiveIntensity: .6 }));
  gem.position.set(0, .05, 0); hinge.add(gem);

  // floor shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.36; floor.receiveShadow = true; scene.add(floor);

  // volumetric beam
  const beamGeo = new THREE.ConeGeometry(2.9, 8, 48, 1, true); beamGeo.translate(0, -4, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffd9a0, alphaMap: beamAlpha(), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(.4, 8, .8); scene.add(beam);

  // suspended particles (bokeh-like depth)
  const PN = mobile ? 90 : 170, pos = new Float32Array(PN * 3), spd = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { pos[i * 3] = (Math.random() - .5) * 9; pos[i * 3 + 1] = Math.random() * 5 - .3; pos[i * 3 + 2] = (Math.random() - .5) * 7; spd[i] = .002 + Math.random() * .006; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: softDot(), size: .09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd28a, opacity: .8 }));
  scene.add(dust);

  /* framing: the wheel fills ~92% of the canvas width */
  function fit() {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const half = 2.62 / .92;
    const D = Math.max(half / Math.tan(hf / 2), 2.1 / Math.tan(vf / 2));
    const dir = new THREE.Vector3(0, .78, .63).normalize();
    camera.position.copy(dir.multiplyScalar(D)); camera.lookAt(0, -.2, 0); camera.updateProjectionMatrix();
  }
  fit();
  const ro = new ResizeObserver(fit); ro.observe(container);

  /* motion */
  const state = { phi: .3, vel: 0, lastSeg: 0, flick: 0, glow: 0, tx: 0, ty: 0, px: 0, py: 0 };
  container.addEventListener("pointermove", (e) => { const r = container.getBoundingClientRect(); state.tx = (e.clientX - r.left) / r.width - .5; state.ty = (e.clientY - r.top) / r.height - .5; });
  container.addEventListener("pointerleave", () => { state.tx = state.ty = 0; });
  let spinning = false, raf = 0, last = performance.now(), alive = true;
  const segOf = (phi) => Math.floor(((Math.PI / 2 - phi) / (Math.PI * 2) * N % N + N) % N);
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!spinning) state.phi += dt * .06; // ambient drift
    spinner.rotation.y = state.phi;
    const seg = segOf(state.phi);
    if (seg !== state.lastSeg) { state.lastSeg = seg; state.flick = 1; state.glow = 1; }
    state.flick *= Math.pow(.0009, dt); state.glow *= Math.pow(.02, dt);
    hinge.rotation.x = -state.flick * .5;
    flash.intensity = state.glow * 5;
    key.intensity = 150 + state.glow * 60;
    state.px += (state.tx - state.px) * .05; state.py += (state.ty - state.py) * .05;
    wheel.rotation.z = state.px * .06; wheel.rotation.x = state.py * .05;
    beam.rotation.y += dt * .05; beam.material.opacity = .13 + .04 * Math.sin(now * .0011);
    const p = pGeo.attributes.position.array;
    for (let i = 0; i < PN; i++) { p[i * 3 + 1] += spd[i]; if (p[i * 3 + 1] > 4.8) p[i * 3 + 1] = -.3; }
    pGeo.attributes.position.needsUpdate = true;
    emerald.intensity = 5 + Math.sin(now * .0013) * 1.2; ruby.intensity = 3.5 + Math.cos(now * .0011) * 1;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  // compila los shaders en paralelo (KHR_parallel_shader_compile) antes del primer fotograma
  const start = () => { if (alive && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  if (renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile")) renderer.compileAsync(scene, camera).then(start, start);
  else start();
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", onVis);

  /** Spin and land on the bonus segment (fixed promotion). */
  function spin({ duration = 5.6 } = {}) {
    if (spinning) return Promise.resolve();
    spinning = true;
    const a = (BONUS + .5) / N * Math.PI * 2;
    const jitter = (Math.random() - .5) * .45 * (Math.PI * 2 / N);
    let target = Math.PI / 2 - a + jitter;
    const turns = 6;
    while (target < state.phi + turns * Math.PI * 2) target += Math.PI * 2;
    return new Promise((res) => {
      const g = window.gsap;
      if (!g || duration < .1) { state.phi = target; spinning = false; return res(); }
      g.timeline({ onComplete: () => { spinning = false; res(); } })
        .to(state, { phi: state.phi - .22, duration: .38, ease: "power2.inOut" })        // wind-up
        .to(state, { phi: target, duration, ease: "power4.out" });                          // launch + friction
    });
  }

  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    renderer.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.alphaMap && m.alphaMap.dispose(); m.dispose(); }); });
    canvas.remove();
  }
  return { spin, dispose, canvas };
}
