/*
  VOSS Sports · 3D layer (three.js r170, local copy shared with the hero).
  Three real balls separated in depth, driven by scroll progress:
    football  (protagonist, foreground)  — volley arc into frame (phase D)
    tennis    (mid-depth)                — crosses part of the frame
    basketball(far, between the lights)  — revealed in phase C
  API: createBalls(canvas, { mobile }) → { render(state), resize(), dispose() }
  state = { s, e, t, px, py }  s: 0..1 scene progress · e: 0..1 exit to the book
*/
import * as THREE from "/assets/extreme/signature/vendor/three.module.min.js";
import { footballTextures, tennisTexture, basketTextures } from "./balltex.js?v=20261216-r4";

const clip = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => (v = clip(v), v * v * (3 - 2 * v));
const lerp = (a, b, f) => a + (b - a) * f;
const bez = (a, b, c, f) => a.map((v, i) => (1 - f) * (1 - f) * v + 2 * (1 - f) * f * b[i] + f * f * c[i]);

export function createBalls(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: "high-performance" });
  const dprCap = mobile ? 1.5 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 80);

  // environment: warm floodlight softboxes over a forest-green bowl → believable reflections
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x03100a, side: THREE.BackSide })));
  const panel = (w, h, col, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
  panel(18, 4, new THREE.Color(1, .93, .8).multiplyScalar(5), [0, 13, -6]);
  panel(6, 3, new THREE.Color(1, .9, .7).multiplyScalar(4), [-12, 9, 4]);
  panel(6, 3, new THREE.Color(1, .9, .7).multiplyScalar(4), [12, 9, 4]);
  panel(30, 8, new THREE.Color(.03, .32, .18).multiplyScalar(1.4), [0, -9, 0]);
  panel(10, 10, new THREE.Color(.11, .53, .34), [-14, 0, -8]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, .04).texture; pm.dispose();

  // lights: warm key (floodlight), emerald rim from behind, champagne kicker
  const hemi = new THREE.HemisphereLight(0x3d5a44, 0x020c08, .55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3dc, 3.2); key.position.set(-4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x1c8856, 5); rim.position.set(5, 2, -6); scene.add(rim);
  const kick = new THREE.PointLight(0xe7c88c, 30, 14, 1.6); kick.position.set(4, -1, 4); scene.add(kick);

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

  const fb = footballTextures(mobile ? 768 : 1024, mobile ? 384 : 512);
  const footMat = new THREE.MeshPhysicalMaterial({ map: tex(fb.map), bumpMap: tex(fb.bump, false), bumpScale: 2.2, roughness: .42, clearcoat: .65, clearcoatRoughness: .25, envMapIntensity: .9 });
  const sphere = new THREE.SphereGeometry(1, mobile ? 64 : 96, mobile ? 48 : 64);
  const football = new THREE.Mesh(sphere, footMat); scene.add(football);
  // motion ghosts: the ball's own geometry, trailing along its path while it moves
  const ghosts = [0, 1, 2, 3].map((k) => {
    const m = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xe7c88c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.userData.k = k + 1; scene.add(m); return m;
  });

  const tennis = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ map: tex(tennisTexture()), roughness: .92, sheen: 1, sheenColor: new THREE.Color(0xeaffc8), sheenRoughness: .55, transparent: true }));
  scene.add(tennis);
  const streak = [0, 1, 2, 3, 4, 5].map((k) => {
    const m = new THREE.Mesh(tennis.geometry, new THREE.MeshBasicMaterial({ color: 0xb8f467, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.userData.k = k + 1; scene.add(m); return m;
  });

  const bk = basketTextures();
  const basket = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ map: tex(bk.map), bumpMap: tex(bk.bump, false), bumpScale: 1.5, roughness: .7, transparent: true, opacity: 0 }));
  scene.add(basket);

  let W = 1, H = 1;
  function resize() {
    W = Math.max(1, canvas.clientWidth); H = Math.max(1, canvas.clientHeight);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  resize();

  // composition (world units at z=0; the camera sits at z≈10)
  const L = mobile
    ? { foot: [.42, -1.55, .6], fR: .78, fFrom: [3.4, 4.2, -26], fCtl: [2.4, 3.2, -6],
        ten: [-.95, -.45, -2.2], tR: .34, tFrom: [4.2, -2.6, -5], bas: [1.5, -.75, -9], bR: .5 }
    : { foot: [2.35, -.55, 1], fR: 1.02, fFrom: [7, 4.6, -30], fCtl: [5.2, 4, -7],
        ten: [.55, 1.75, -2.4], tR: .3, tFrom: [7.5, .2, -4], bas: [6.4, 3.2, -9.5], bR: .78 };

  // px of parallax per unit of pointer offset, converted to world units at each depth
  const pxToWorld = (px, z) => px * (2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * (camera.position.z - z)) / H;

  function render({ s = 0, e = 0, t = 0, px = 0, py = 0 }) {
    // camera: cinematic approach during phase C, subtle drift + parallax
    const appr = smooth((s - .35) / .4);
    camera.position.set(px * .08, -py * .05 + Math.sin(t * .23) * .03, lerp(11.5, 10, appr) - e * .6);
    camera.lookAt(0, 0, -2);

    // ---- football: volley arc (phase D), then lives; on exit it rushes the lens
    const fd = smooth((s - .62) / .36);
    let p = bez(L.fFrom, L.fCtl, L.foot, fd);
    const bob = Math.sin(t * .9) * .05 * fd;
    p = [p[0] + pxToWorld(30 * px, p[2]), p[1] - pxToWorld(30 * py, p[2]) + bob, p[2]];
    const ex = smooth(e);
    p = [lerp(p[0], p[0] + (mobile ? .9 : 1.9), ex), lerp(p[1], p[1] + (mobile ? 1.1 : .9), ex), lerp(p[2], 8.2, Math.pow(ex, 1.4))];
    football.position.set(...p);
    football.scale.setScalar(L.fR);
    football.visible = fd > .001;
    football.rotation.set(.35 + fd * 2.2 + t * .11, fd * 9.5 + t * .45 + e * 3, .2);
    const speed = Math.sin(Math.PI * fd);
    ghosts.forEach((g) => {
      const f2 = clip(fd - g.userData.k * .035), q = bez(L.fFrom, L.fCtl, L.foot, f2);
      g.position.set(q[0], q[1], q[2]); g.scale.setScalar(L.fR * (1 - g.userData.k * .04));
      g.material.opacity = football.visible && fd < .995 ? speed * (.22 - g.userData.k * .045) : 0;
      g.visible = g.material.opacity > .005;
    });

    // ---- tennis ball: crosses part of the frame, then a slow, slight orbit
    const td = smooth((s - .55) / .32);
    const tp = [lerp(L.tFrom[0], L.ten[0], td) + Math.sin(t * .5) * .12 * td + pxToWorld(16 * px, L.ten[2]),
      lerp(L.tFrom[1], L.ten[1], td) + Math.sin(td * Math.PI) * .9 + Math.cos(t * .6) * .08 * td - pxToWorld(16 * py, L.ten[2]),
      lerp(L.tFrom[2], L.ten[2], td) + e * 2.5];
    tennis.position.set(...tp); tennis.scale.setScalar(L.tR);
    tennis.rotation.set(t * .7 + td * 6, t * 1.1 + td * 8, 0);
    tennis.material.opacity = clip(td * 4) * (1 - ex * .8);
    tennis.visible = td > .001;
    const tspeed = Math.sin(Math.PI * td);
    streak.forEach((m) => {
      const f2 = clip(td - m.userData.k * .03);
      m.position.set(lerp(L.tFrom[0], L.ten[0], f2), lerp(L.tFrom[1], L.ten[1], f2) + Math.sin(f2 * Math.PI) * .9, lerp(L.tFrom[2], L.ten[2], f2));
      m.scale.setScalar(L.tR * (1 - m.userData.k * .1));
      m.material.opacity = tennis.visible && td < .99 ? tspeed * (.3 - m.userData.k * .045) : 0;
      m.visible = m.material.opacity > .005;
    });

    // ---- basketball: far plane, revealed between the floodlights (phase C)
    const bd = smooth((s - .42) / .3);
    basket.position.set(L.bas[0] + pxToWorld(10 * px, L.bas[2]), L.bas[1] - (1 - bd) * .8 + Math.sin(t * .4) * .06 - pxToWorld(10 * py, L.bas[2]), L.bas[2] - e * 3);
    basket.scale.setScalar(L.bR * lerp(.8, 1, bd));
    basket.rotation.set(.4, t * .25 + bd * 2, -.3);
    basket.material.opacity = bd * .9 * (1 - ex);
    basket.visible = bd > .001;

    // lights answer the scene: floodlights ignite in C, breathe, dim on exit
    const on = smooth((s - .4) / .3);
    key.intensity = (1.2 + 2.4 * on) * (1 + .05 * Math.sin(t * 2.1)) * (1 - ex * .75);
    rim.intensity = (2 + 4 * on) * (1 - ex * .6);
    kick.intensity = 30 * on * (1 - ex) + 60 * ex;            // warm library light takes over
    kick.color.setRGB(lerp(.9, 1, ex), lerp(.78, .7, ex), lerp(.55, .42, ex));
    renderer.toneMappingExposure = 1.1 * (1 - ex * .35);

    renderer.render(scene, camera);
  }

  function dispose() {
    renderer.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.bumpMap && m.bumpMap.dispose(); m.dispose(); }); });
  }
  return { render, resize, dispose };
}
