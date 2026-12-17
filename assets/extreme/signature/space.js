/*
  VOSS Extreme 6.0 · Emerald space behind #planet (home only).
  Precomputed procedural nebula (value-noise fBm at low resolution, upscaled),
  two star depths, gold dust and thin constellations. Drawn once (and on a
  real size change), then drifted by CSS. Fades out with --ruby before the
  approved roulette state (see signature.css).
*/
(() => {
  "use strict";
  const sky = document.querySelector("body.home #sky");
  if (!sky) return;
  const wrap = document.createElement("div");
  wrap.className = "sig-space";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = '<canvas class="far"></canvas><canvas class="near"></canvas>';
  sky.prepend(wrap);
  const [far, near] = wrap.querySelectorAll("canvas");

  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // value noise
  const P = 256, grid = new Float32Array(P * P);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const at = (x, y) => grid[((y & (P - 1)) * P) + (x & (P - 1))];
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => { let s = 0, a = .5, f = 1; for (let o = 0; o < 5; o++) { s += a * noise(x * f, y * f); f *= 2.03; a *= .5; } return s; };

  function drawFar() {
    const mobile = innerWidth <= 940;
    const w = 320, h = Math.round(320 * (innerHeight / Math.max(1, innerWidth)));
    far.width = w; far.height = h;
    const g = far.getContext("2d");
    const img = g.createImageData(w, h);
    // light centre behind the sphere: desktop 74% / 50%, mobile 50% / 68%
    const cx = mobile ? .5 : .74, cy = mobile ? .68 : .5;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = x / w, ny = y / h;
      const n = fbm(nx * 3.1 + 11, ny * 3.1 * (h / w) + 3);
      const m = fbm(nx * 6.5 + 40, ny * 6.5 * (h / w) + 9);
      // asymmetric masses: denser to the lower right, clean dark area for the text
      const mass = Math.max(0, n * 1.25 - .42) * (.35 + .9 * nx) * (1 - Math.max(0, .42 - nx) * 1.6);
      const halo = Math.max(0, 1 - Math.hypot((nx - cx) * 1.4, (ny - cy)) * 1.9);
      const k = Math.min(1, mass * 1.6 + halo * .55 + m * .06);
      const i = (y * w + x) * 4;
      // #010805 → #063c25 → #007947 → touches of #00e889
      img.data[i] = 1 + k * 10 + Math.max(0, k - .7) * 20;
      img.data[i + 1] = 8 + k * 95 + Math.max(0, k - .6) * 140;
      img.data[i + 2] = 5 + k * 50 + Math.max(0, k - .7) * 60;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // far stars
    for (let i = 0; i < 260; i++) {
      const a = .25 + rnd() * .55;
      g.fillStyle = `rgba(244,249,232,${a})`;
      g.fillRect(rnd() * w, rnd() * h, rnd() < .9 ? .6 : 1, rnd() < .9 ? .6 : 1);
    }
  }

  function drawNear() {
    const dpr = Math.min(devicePixelRatio || 1, innerWidth <= 940 ? 1.5 : 2);   // phones: 6.3 → 3.6 MB
    const w = Math.round(innerWidth * 1.12), h = Math.round(innerHeight * 1.12);
    near.width = w * dpr; near.height = h * dpr;
    const g = near.getContext("2d");
    g.scale(dpr, dpr);
    seed = 99;
    // near stars
    const stars = [];
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, r = .5 + rnd() * 1.1;
      stars.push([x, y]);
      g.fillStyle = `rgba(244,249,232,${.5 + rnd() * .5})`;
      g.shadowColor = "rgba(244,249,232,.8)"; g.shadowBlur = r * 4;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // gold dust
    g.shadowColor = "rgba(255,216,138,.9)";
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(255,216,138,${.25 + rnd() * .45})`; g.shadowBlur = 6;
      g.beginPath(); g.arc(w * (.45 + rnd() * .55), rnd() * h, .4 + rnd() * .9, 0, Math.PI * 2); g.fill();
    }
    g.shadowBlur = 0;
    // thin constellations (right half, away from the text)
    g.strokeStyle = "rgba(235,201,129,.22)"; g.lineWidth = .7;
    const right = stars.filter(([x]) => x > w * .55);
    for (let c = 0; c < 3; c++) {
      const s = right.slice(c * 5, c * 5 + 5);
      if (s.length < 3) break;
      g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
  }

  let lastW = 0, lastH = 0, t;
  const draw = () => {
    if (Math.abs(innerWidth - lastW) < 40 && Math.abs(innerHeight - lastH) < 120) return; // ignore URL-bar resizes
    lastW = innerWidth; lastH = innerHeight; seed = 7;
    drawFar(); drawNear();
  };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  // R5: the nebula is painted when the online-poker scene approaches
  const orbit = document.getElementById("orbit");
  if (orbit && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); idle(draw); } }, { rootMargin: "100% 0px" });
    io.observe(orbit);
  } else idle(draw);
  addEventListener("resize", () => { clearTimeout(t); t = setTimeout(draw, 300); }, { passive: true });
})();
