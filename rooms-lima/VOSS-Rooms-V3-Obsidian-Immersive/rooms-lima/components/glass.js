import { fx } from "../voss-visual-config.js";
/*
  Obsidian Glass — interactive material.

  Desktop (fine pointer): a soft light follows the cursor inside the glass
  card under it; the card lifts 2px (CSS) and its edge brightens.
  Touch: on contact the card compresses slightly and a light appears at the
  touch point; it recovers when the finger lifts. The browser's native click
  still performs the navigation, so the feedback never delays it, and a
  scroll (pointercancel) releases the card immediately.

  It only writes two custom properties (--mx, --my) and two classes, once
  per animation frame at most: no layout reads during scrolling.

  It also pauses the ambient light while the page is hidden and lifts the
  floating tab bar out of the way while the on-screen keyboard is open.
*/

const SURFACES = ".entry__link, .room-card__link, .sched, .team, .loc, .facts, .legend, .accordion, .panel--legend, .quick .chip, .tab";
const PRESS_SURFACES = ".entry__link, .room-card__link, .quick .chip, .tab";
const LIGHT_OUT_MS = 90;

function place(el, x, y) {
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
  el.style.setProperty("--my", `${Math.round(y - r.top)}px`);
}

function hoverLight() {
  let current = null;
  let raf = 0;
  let x = 0;
  let y = 0;
  const frame = () => {
    raf = 0;
    if (current) place(current, x, y);
  };
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target instanceof Element ? e.target.closest(SURFACES) : null;
      if (el !== current) {
        current?.classList.remove("is-lit");
        current = el;
        if (el) {
          place(el, e.clientX, e.clientY);
          el.classList.add("is-lit");
        }
      }
      x = e.clientX;
      y = e.clientY;
      if (current && !raf) raf = requestAnimationFrame(frame);
    },
    { passive: true }
  );
  document.documentElement.addEventListener("mouseleave", () => {
    current?.classList.remove("is-lit");
    current = null;
  });
}

function touchPress() {
  let el = null;
  let x0 = 0;
  let y0 = 0;
  const release = () => {
    if (!el) return;
    const target = el;
    el = null;
    target.classList.remove("is-pressed");
    setTimeout(() => target.classList.remove("is-lit"), LIGHT_OUT_MS);
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse" || !e.isPrimary) return;
      const target = e.target instanceof Element ? e.target.closest(PRESS_SURFACES) : null;
      if (!target) return;
      release();
      el = target;
      x0 = e.clientX;
      y0 = e.clientY;
      place(el, x0, y0);
      el.classList.add("is-pressed", "is-lit");
    },
    { passive: true }
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (el) place(el,e.clientX,e.clientY);
    },
    { passive: true }
  );
  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
  window.addEventListener("scroll", release, { passive: true });
}

function ambientVisibility() {
  const root = document.documentElement;
  const sync = () => root.classList.toggle("is-hidden", document.visibilityState === "hidden");
  document.addEventListener("visibilitychange", sync);
  sync();
}

/** Hide the floating tab bar while a text field has focus on touch devices. */
function keyboardAware() {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  const root = document.documentElement;
  const isField = (el) => el instanceof HTMLElement && el.matches("input:not([type=checkbox]):not([type=radio]), textarea, select");
  document.addEventListener("focusin", (e) => isField(e.target) && root.classList.add("kb-open"));
  document.addEventListener("focusout", (e) => isField(e.target) && root.classList.remove("kb-open"));
}

export function initGlass() {
  if (!fx.touch) { ambientVisibility(); keyboardAware(); return; }
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) hoverLight();
  touchPress();
  ambientVisibility();
  keyboardAware();
}
