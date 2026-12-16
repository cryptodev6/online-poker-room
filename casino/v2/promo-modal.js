/*
  VossPromotionModal — ventanas promocionales de VOSS Casino.
  Formatos: "cinematic" (pantalla completa) · "sheet" (hoja inferior móvil) ·
  "floating" (ventana flotante, no bloquea la página) · "card" (tarjeta que se
  expande desde su origen) · "terms" (panel lateral de condiciones).

  Garantías:
  - <dialog> nativo: foco dentro, Escape cierra, fondo inerte (salvo "floating").
  - Botón de cierre siempre visible, con texto accesible.
  - La decisión de descartar se guarda (localStorage) y se respeta:
    VossPromotionModal.isDismissed(id) → no se vuelve a mostrar sola.
  - Sin cuentas regresivas, sin sonido, sin vibración.
*/
(() => {
  "use strict";
  const KEY = "voss-casino-dismissed:";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const store = {
    get(id) { try { return localStorage.getItem(KEY + id) === "1"; } catch (_) { return false; } },
    set(id) { try { localStorage.setItem(KEY + id, "1"); } catch (_) {} }
  };

  class VossPromotionModal {
    static isDismissed(id) { return store.get(id); }
    static dismiss(id) { store.set(id); }

    /**
     * @param {object} o
     * @param {string} o.id            identificador (para el descarte)
     * @param {"cinematic"|"sheet"|"floating"|"card"|"terms"} o.format
     * @param {string} o.label         nombre accesible del diálogo
     * @param {(root:HTMLElement, modal:VossPromotionModal)=>void} o.render  pinta el contenido
     * @param {string} [o.theme]       "casino" | "sports" | "game"
     * @param {HTMLElement} [o.origin] elemento de origen (formato "card")
     * @param {string} [o.background]  url de fondo / vídeo optimizado (opcional)
     * @param {(reason:string)=>void} [o.onClose]
     * @param {boolean} [o.remember]   guardar el descarte al cerrar (por defecto true)
     */
    constructor(o) {
      this.o = Object.assign({ remember: true, theme: "casino" }, o);
      this.el = null;
    }

    open() {
      if (this.el) return this;
      const o = this.o;
      const d = document.createElement("dialog");
      d.className = `vpm vpm--${o.format} vpm--${o.theme}`;
      d.setAttribute("aria-label", o.label);
      d.innerHTML = `
        <div class="vpm__backdrop" aria-hidden="true"></div>
        <div class="vpm__frame">
          ${o.background ? (/\.(mp4|webm)$/.test(o.background)
            ? `<video class="vpm__bg" src="${o.background}" muted playsinline loop autoplay aria-hidden="true"></video>`
            : `<div class="vpm__bg" style="background-image:url('${o.background}')" aria-hidden="true"></div>`) : ""}
          <button class="vpm__close" type="button" aria-label="Cerrar"><span aria-hidden="true">×</span><em>Cerrar</em></button>
          <div class="vpm__body"></div>
        </div>`;
      document.body.append(d);
      this.el = d;
      this.body = d.querySelector(".vpm__body");
      this.frame = d.querySelector(".vpm__frame");
      o.render(this.body, this);

      d.querySelector(".vpm__close").addEventListener("click", () => this.close("close"));
      d.addEventListener("cancel", (e) => { e.preventDefault(); this.close("escape"); });
      d.querySelector(".vpm__backdrop").addEventListener("click", () => this.close("backdrop"));
      this.returnFocus = document.activeElement;

      if (o.format === "floating") d.show(); else d.showModal();
      document.documentElement.classList.toggle("vpm-lock", o.format !== "floating");
      this.animateIn();
      return this;
    }

    animateIn() {
      const g = window.gsap, d = this.el, f = this.frame, o = this.o;
      if (!g || reduce.matches) { d.classList.add("is-in"); return; }
      d.classList.add("is-in");
      const back = d.querySelector(".vpm__backdrop");
      g.fromTo(back, { opacity: 0 }, { opacity: 1, duration: .45, ease: "power2.out" });
      if (o.format === "cinematic") {
        g.fromTo(f, { opacity: 0, scale: 1.08, filter: "blur(14px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .9, ease: "expo.out" });
      } else if (o.format === "sheet") {
        g.fromTo(f, { yPercent: 105 }, { yPercent: 0, duration: .7, ease: "elastic.out(1,.85)" });
      } else if (o.format === "floating") {
        g.fromTo(f, { opacity: 0, y: 40, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: "back.out(1.8)" });
      } else if (o.format === "terms") {
        g.fromTo(f, { xPercent: 105 }, { xPercent: 0, duration: .55, ease: "power3.out" });
      } else if (o.format === "card" && o.origin) {
        // shared-element: the frame grows out of the tile that opened it
        const a = o.origin.getBoundingClientRect(), b = f.getBoundingClientRect();
        g.fromTo(f, { x: a.left - b.left, y: a.top - b.top, scaleX: a.width / b.width, scaleY: a.height / b.height, transformOrigin: "0 0", borderRadius: 18 },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .65, ease: "expo.out", clearProps: "transform" });
        g.fromTo(this.body.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .45, delay: .25, stagger: .05, ease: "power2.out" });
      }
    }

    close(reason = "close") {
      const d = this.el;
      if (!d || d.dataset.closing) return;
      d.dataset.closing = "1";
      if (this.o.remember && reason !== "action") VossPromotionModal.dismiss(this.o.id);
      const done = () => {
        d.close(); d.remove(); this.el = null;
        if (!document.querySelector("dialog.vpm[open]:not(.vpm--floating)")) document.documentElement.classList.remove("vpm-lock");
        if (this.returnFocus && this.returnFocus.focus) this.returnFocus.focus({ preventScroll: true });
        this.o.onClose && this.o.onClose(reason);
      };
      const g = window.gsap;
      if (!g || reduce.matches) return done();
      const f = this.frame, fmt = this.o.format;
      const to = fmt === "sheet" ? { yPercent: 105 } : fmt === "terms" ? { xPercent: 105 } : { opacity: 0, scale: .96 };
      g.to(d.querySelector(".vpm__backdrop"), { opacity: 0, duration: .3 });
      g.to(f, Object.assign({ duration: .32, ease: "power2.in", onComplete: done }, to));
    }
  }

  window.VossPromotionModal = VossPromotionModal;
})();
