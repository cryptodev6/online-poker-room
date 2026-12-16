/*
  VOSS Extreme 6.1 · worker host for the hero 3D set (OffscreenCanvas).
  All WebGL work (context, shaders, environment map, rendering) happens here,
  so scrolling, taps and the first paint on the main thread stay free.
  Messages in:  init {canvas, st, skipIntro} · state {st, resize?} · endIntro · at {ms} · render · dispose
  Messages out: live · lamp {x,y,r,ry} · fallback {why} · error {message}
*/
import { createSet, gpuContext } from "./set.js";

let set = null;
const st = {};
const raf = typeof self.requestAnimationFrame === "function"
  ? (f) => self.requestAnimationFrame(f)
  : (f) => setTimeout(() => f(performance.now()), 16);

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "init") {
      Object.assign(st, data.st);
      const gl = gpuContext(data.canvas);
      if (!gl) { self.postMessage({ type: "fallback", why: gpuContext.why || "none" }); return; }
      const [THREE, T] = await Promise.all([import("./vendor/three.module.min.js"), import("./textures.js")]);
      set = await createSet(THREE, T, data.canvas, gl, { st, skipIntro: data.skipIntro, raf, onLive: () => self.postMessage({ type: "live" }), onLamp: (lamp) => self.postMessage({ type: "lamp", lamp }) });
    } else if (data.type === "state") {
      Object.assign(st, data.st);
      if (set) data.resize ? set.resize() : set.kick();
    } else if (set && data.type === "endIntro") set.endIntro();
    else if (set && data.type === "at") set.at(data.ms);
    else if (set && data.type === "render") { set.render(); self.postMessage({ type: "rendered" }); }
    else if (set && data.type === "dispose") { set.dispose(); set = null; }
  } catch (err) {
    self.postMessage({ type: "error", message: String(err && err.message || err) });
  }
};
