/*
  VOSS Casino V2 — comportamiento.
  - Todos los importes salen de window.VOSS_PROMO (promotions.js).
  - Secuencia de ofertas: rueda de bienvenida (1.ª visita, descartable y recordada),
    hoja deportiva (una vez, al llegar a Deportes), acceso flotante (ocultable).
  - Sin cuentas regresivas, sin escasez inventada, sin ganadores falsos.
*/
(() => {
  "use strict";
  const P = window.VOSS_PROMO;
  const Modal = window.VossPromotionModal;
  if (!P || !Modal) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const g = window.gsap;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(max-width: 680px)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const lowEnd = (navigator.deviceMemory && navigator.deviceMemory < 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) ||
    (navigator.connection && navigator.connection.saveData);
  if (lowEnd) document.documentElement.classList.add("vx-lite");
  const motion = !!g && !reduce;
  if (g && window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);

  const byId = (id) => P.all.find((p) => p.id === id) || null;
  const casino = P.byProduct("casino");
  const sports = P.byProduct("sports");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  };
  const SS = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} }
  };

  /* ---------------------------------------------------------------
     1. Datos → página (una sola fuente)
     --------------------------------------------------------------- */
  const fieldValue = (p, f) => (f === "headline" ? P.headline(p) : P.usd(p[f]));
  $$("[data-promo][data-field]").forEach((el) => {
    const p = byId(el.dataset.promo);
    if (!p) {                                   // promoción no válida → no se anuncia
      const box = el.closest("[data-slide], .vx-offer__item, [role=tab], .vx-float, .vx-tile__acts, .vx-final p");
      (box || el).remove();
      return;
    }
    const v = fieldValue(p, el.dataset.field);
    el.textContent = v;
    if (el.hasAttribute("data-text")) el.dataset.text = v;
  });
  $$("a[data-promo-id]").forEach((a) => {
    const p = byId(a.dataset.promoId);
    a.href = P.depositHref(p);
  });
  if (!casino) $$("[data-open-wheel]").forEach((b) => b.remove());

  /* Escalera: qué recibes según lo que depositas (aritmética de la promoción) */
  $$("[data-ladder]").forEach((row) => {
    const p = byId(row.dataset.ladder);
    if (!p) return row.remove();
    const steps = [...new Set([p.minDeposit, 200, 300, p.maxDeposit])].filter((d) => d >= p.minDeposit && d <= p.maxDeposit).sort((a, b) => a - b);
    const bonusFor = (d) => (p.kind === "amount" ? p.value : Math.min(d * p.value / 100, p.maxBonus));
    row.innerHTML =
      `<div class="vx-ladder__label"><small>${p.product === "casino" ? "CASINO" : "DEPORTES"}</small>${esc(P.headline(p))}<small>${p.kind === "amount" ? "DE BONO" : "DE TU DEPÓSITO"}</small></div>` +
      steps.map((d) => `<div class="vx-step"><small>Depositas</small><b>${P.usd(d)}</b><em>+${P.usd(bonusFor(d))} de bono</em><strong>Juegas con <span>${P.usd(d + bonusFor(d))}</span></strong></div>`).join("");
    row.setAttribute("role", "list"); row.tabIndex = 0; row.setAttribute("aria-label", (p.product === "casino" ? "Bono de casino" : "Bono deportivo") + " según tu depósito");
    $$(".vx-step, .vx-ladder__label", row).forEach((c) => c.setAttribute("role", "listitem"));
  });

  /* ---------------------------------------------------------------
     2. Hero: dos productos, crossfade, pausa y paralaje
     --------------------------------------------------------------- */
  const hero = $(".vx-hero");
  const slides = $$(".vx-slide", hero);
  const tabs = $$("[role=tab][data-go]", hero);
  const pauseBtn = $(".vx-hero__pause", hero);
  let current = slides.findIndex((s) => s.classList.contains("is-active"));
  if (current < 0) current = 0;
  let paused = reduce, timer = 0, userHeld = false;

  slides.forEach((s, i) => { s.id = s.id || "vx-slide-" + s.dataset.slide; s.toggleAttribute("inert", i !== current); });
  tabs.forEach((t) => { const s = slides.find((x) => x.dataset.slide === t.dataset.go); if (s) { t.setAttribute("aria-controls", s.id); t.id = "tab-" + s.id; } });
  if (reduce && pauseBtn) { pauseBtn.setAttribute("aria-pressed", "true"); pauseBtn.innerHTML = '<span aria-hidden="true">▶</span>'; pauseBtn.setAttribute("aria-label", "Reanudar el cambio automático"); }

  function show(i, fromUser) {
    if (i === current || !slides[i]) return;
    const out = slides[current], inn = slides[i];
    current = i;
    tabs.forEach((t) => { const on = t.dataset.go === inn.dataset.slide; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    out.toggleAttribute("inert", true); inn.toggleAttribute("inert", false);
    if (!motion) { out.classList.remove("is-active"); inn.classList.add("is-active"); return; }
    inn.classList.add("is-active");
    g.killTweensOf([out, inn]);
    g.timeline({ onComplete: () => out.classList.remove("is-active") })
      .to(out, { autoAlpha: 0, duration: .6, ease: "power2.inOut" }, 0)
      .fromTo(inn, { autoAlpha: 0 }, { autoAlpha: 1, duration: .7, ease: "power2.out" }, .1)
      .fromTo($(".vx-slide__media", inn), { scale: 1.08 }, { scale: 1, duration: 1.6, ease: "expo.out" }, .1)
      .fromTo($(".vx-slide__copy", inn).children, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .06, ease: "power3.out" }, .2);
    if (fromUser) restart();
  }
  function restart() {
    clearInterval(timer);
    if (paused || userHeld || slides.length < 2) return;
    timer = setInterval(() => { if (!document.hidden) show((current + 1) % slides.length); }, 7000);
  }
  tabs.forEach((t, k) => {
    t.addEventListener("click", () => show(slides.findIndex((s) => s.dataset.slide === t.dataset.go), true));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = tabs[(k + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
  });
  if (pauseBtn) pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.setAttribute("aria-pressed", paused);
    pauseBtn.setAttribute("aria-label", paused ? "Reanudar el cambio automático" : "Pausar el cambio automático");
    pauseBtn.innerHTML = `<span aria-hidden="true">${paused ? "▶" : "❚❚"}</span>`;
    restart();
  });
  // no cambia mientras el visitante lee o interactúa
  hero.addEventListener("focusin", () => { userHeld = true; restart(); });
  hero.addEventListener("focusout", () => { userHeld = false; restart(); });
  if (finePointer) { hero.addEventListener("pointerenter", () => { userHeld = true; restart(); }); hero.addEventListener("pointerleave", () => { userHeld = false; restart(); }); }
  restart();

  // entrada monumental
  if (motion) {
    const c = $(".vx-slide.is-active .vx-slide__copy", hero);
    g.from(c.children, { y: 40, autoAlpha: 0, duration: .9, stagger: .07, ease: "expo.out", delay: .1 });
    g.from($(".vx-slide.is-active .vx-mega", hero), { scale: .82, filter: "blur(10px)", duration: 1.2, ease: "expo.out", delay: .15, clearProps: "filter" });
  }
  // paralaje por puntero / toque
  if (motion) {
    const layers = $$(".vx-plx", hero).map((el) => ({ d: +el.dataset.depth || .05, x: g.quickTo(el, "x", { duration: .8, ease: "power3" }), y: g.quickTo(el, "y", { duration: .8, ease: "power3" }) }));
    const move = (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      layers.forEach((l) => { l.x(-nx * l.d * 260); l.y(-ny * l.d * 200); });
    };
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", () => layers.forEach((l) => { l.x(0); l.y(0); }));
    if (window.ScrollTrigger) {
      g.to($$(".vx-slide__media > img:first-child", hero), { yPercent: 8, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    }
  }

  /* ---------------------------------------------------------------
     3. Condiciones (panel lateral)
     --------------------------------------------------------------- */
  function conditionsHTML(p) {
    const rows = P.conditions(p).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="${/Consulta/.test(v) ? "is-pending" : ""}">${esc(v)}</dd></div>`).join("");
    return `<dl>${rows}</dl><ul>${p.terms.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  }
  function openTerms(p) {
    if (!p) return;
    new Modal({
      id: p.id + ":terms", format: "terms", theme: p.product === "sports" ? "sports" : "casino", remember: false,
      label: "Condiciones: " + p.title,
      render(root) {
        root.innerHTML = `<div class="vt">
          <div class="vt__head"><span class="vx-kicker${p.product === "sports" ? " vx-kicker--blue" : ""}"><i></i> CONDICIONES</span>
            <h2>${esc(p.title)}</h2><span class="vt__big">${esc(P.headline(p))}</span></div>
          ${conditionsHTML(p)}
          <a class="vx-cta ${p.product === "sports" ? "vx-cta--blue" : "vx-cta--gold"}" href="${P.depositHref(p)}"><span class="vx-cta__label">${p.minDeposit ? (p.product === "poker-live" ? "RECLAMAR DESDE " : "DEPOSITAR DESDE ") + esc(P.amount(p, p.minDeposit)) : "RECLAMAR " + esc(P.headline(p))}</span><i aria-hidden="true">↗</i></a>
          <p class="vt__rg"><span class="vx-18">+18</span> Solo mayores de edad. Juega con responsabilidad: deposita solo lo que puedas permitirte perder y fija tus límites.</p>
        </div>`;
      }
    }).open();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-terms]");
    if (t) { e.preventDefault(); openTerms(byId(t.dataset.terms)); }
  });

  /* ---------------------------------------------------------------
     4. Rueda de bienvenida (cinemática)
     --------------------------------------------------------------- */
  const WHEEL_ID = casino ? casino.id + ":wheel" : "";
  let webglOK = null;
  const hasWebGL = () => {
    if (webglOK !== null) return webglOK;
    try {
      const c = document.createElement("canvas"); const gl = c.getContext("webgl2") || c.getContext("webgl");
      webglOK = !!gl;
      if (gl) {
        // GL por software (SwiftShader, llvmpipe…): bloquearía el hilo → imagen fija
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
        if (/swiftshader|llvmpipe|software|basic render/i.test(ren)) webglOK = false;
        const lc = gl.getExtension("WEBGL_lose_context"); lc && lc.loseContext();
      }
    }
    catch (_) { webglOK = false; }
    return webglOK;
  };

  function burst(host) {
    if (!motion) return;
    const n = mobile ? 26 : 44;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i");
      host.append(s);
      const a = Math.random() * Math.PI * 2, r = 140 + Math.random() * (mobile ? 180 : 360);
      g.fromTo(s, { x: 0, y: 0, rotate: 0, scale: .4 + Math.random(), opacity: 1 },
        { x: Math.cos(a) * r, y: Math.sin(a) * r + 120, rotate: Math.random() * 720 - 360, opacity: 0, duration: 1.4 + Math.random() * .9, ease: "power3.out", onComplete: () => s.remove() });
    }
  }

  /* Segmentos de la rueda: SOLO promociones publicadas en promotions.js
     (campo "wheel"). El giro SIEMPRE se detiene en el índice 0, el bono de
     bienvenida del casino, tanto en la rueda 3D como en la 2D de respaldo. */
  const wheelOffers = P.all.filter((p) => p !== casino && p.wheel);
  const WHEEL_SEGMENTS = (() => {
    if (!casino) return [];
    const base = [{ top: P.headline(casino), bottom: casino.wheel || "BONO", prize: true },
      ...wheelOffers.map((p) => ({ top: P.headline(p), bottom: p.wheel }))];
    return Array.from({ length: 12 }, (_, i) => base[i % base.length]);
  })();

  function drawWheel2D(segs) {
    const S = 640, c = document.createElement("canvas"); c.width = c.height = S;
    const x = c.getContext("2d"), n = segs.length, step = Math.PI * 2 / n, R = S / 2 - 14, cols = ["#0d0f10", "#06593a", "#7a0d18"];
    x.translate(S / 2, S / 2);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * step; // el segmento 0 queda centrado arriba (bajo el puntero)
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a - step / 2, a + step / 2); x.closePath();
      x.fillStyle = segs[i].prize ? "#f0c36a" : cols[i % 3]; x.fill();
      x.strokeStyle = "#e7b65a"; x.lineWidth = 4; x.stroke();
      x.save(); x.rotate(a + Math.PI / 2); x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = segs[i].prize ? "#2a1704" : "#f4d58f";
      x.font = "900 34px 'Arial Black', Arial, sans-serif"; x.fillText(segs[i].top, 0, -R * .74, 150);
      x.font = "800 19px Arial, sans-serif"; x.fillText(segs[i].bottom, 0, -R * .58, 120);
      x.restore();
    }
    x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.lineWidth = 12; x.strokeStyle = "#e7b65a"; x.stroke();
    x.beginPath(); x.arc(0, 0, R * .3, 0, Math.PI * 2); x.fillStyle = "#8c6424"; x.fill();
    x.fillStyle = "#f4d58f"; x.font = "900 80px 'Arial Black', Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("V", 0, 6);
    return c;
  }

  function openWheel(auto) {
    if (!casino || $("dialog.vpm--cinematic")) return;
    let wheel = null;
    const head = P.headline(casino);
    const m = new Modal({
      id: WHEEL_ID, format: "cinematic", theme: "casino", label: "Rueda de bienvenida VOSS · " + head + " de bono",
      render(root, modal) {
        root.innerHTML = `<div class="vw">
          <div class="vw__rays" aria-hidden="true"></div>
          <div class="vw__tags"><span>+18</span><span>PROMOCIÓN FIJA</span><span>NO ES UN SORTEO</span></div>
          <h2 class="vw__title">LA RUEDA VOSS</h2>
          <p class="vw__lead">Bonos VOSS en ${esc(["casino", ...wheelOffers.map((p) => p.wheel.toLowerCase())].join(", ").replace(/, ([^,]*)$/, " y $1"))}. Todas las tiradas terminan en tu bono de bienvenida de <b>${esc(head)}</b>.</p>
          <div class="vw__stage" aria-hidden="true"><div class="vw__loading">CARGANDO…</div></div>
          <button class="vx-cta vx-cta--gold vx-cta--xl vw__spin" type="button"><span class="vx-cta__label">GIRAR LA RUEDA</span><i aria-hidden="true">◎</i></button>
          <p class="vw__note">Bono sujeto a depósito elegible desde ${P.usd(casino.minDeposit)} hasta ${P.usd(casino.maxDeposit)} y a las condiciones de la promoción.</p>
          ${wheelOffers.length ? `<p class="vw__others">Condiciones: ${wheelOffers.map((p) => `<button type="button" class="vx-link" data-terms="${esc(p.id)}">${esc(P.headline(p) + " " + p.wheel.toLowerCase())}</button>`).join(" · ")}</p>` : ""}
          <button class="vw__decline" type="button">No, gracias</button>
          <div class="vw__reveal" role="status" aria-live="polite">
            <div class="vw__burst" aria-hidden="true"></div>
            <span class="vx-kicker"><i></i> DESBLOQUEADO <i style="transform:scaleX(-1)"></i></span>
            <p class="vx-mega vw__amount" data-text="${esc(head)}">${esc(head)}</p>
            <p class="vw__label">BONO DE BIENVENIDA</p>
            <p class="vw__cond">Sujeto a depósito elegible y condiciones.</p>
            <a class="vx-cta vx-cta--gold vx-cta--xl vw__claim" href="${P.depositHref(casino)}"><span class="vx-cta__label">DEPOSITAR Y RECLAMAR</span><span class="vx-cta__value">${esc(head)}</span><i aria-hidden="true">↗</i></a>
            <div class="vw__links"><button type="button" class="vx-link vw__terms">Ver condiciones</button><button type="button" class="vw__decline">No, gracias</button></div>
          </div>
          <div class="vw__flash" aria-hidden="true"></div>
        </div>`;
        const vw = $(".vw", root), stage = $(".vw__stage", root), spinBtn = $(".vw__spin", root);
        $$(".vw__decline", root).forEach((b) => b.addEventListener("click", () => modal.close("decline")));
        $(".vw__terms", root).addEventListener("click", () => openTerms(casino));
        $(".vw__claim", root).addEventListener("click", () => SS.set("voss-casino-claim", "1"));

        const fallback = () => {
          stage.innerHTML = `<div class="vw__fallback"></div>`;
          const img = drawWheel2D(WHEEL_SEGMENTS);
          img.className = "vw__wheel2d"; $(".vw__fallback", stage).append(img);
          let rot = 0;
          wheel = {
            spin: () => new Promise((res) => {
              if (!motion) return res();
              // vueltas completas + pequeño desvío dentro del segmento 0 → siempre US$100
              const jitter = (Math.random() - .5) * .45 * (360 / WHEEL_SEGMENTS.length);
              rot = Math.ceil(rot / 360) * 360 + 360 * 6 + jitter;
              g.to(img, { rotate: rot, duration: 4.2, ease: "power4.out", onComplete: res });
            }),
            dispose() {}
          };
        };
        const want3D = !reduce && !lowEnd && hasWebGL();
        if (want3D) {
          const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
          new Promise((res) => setTimeout(() => idle(res, { timeout: 1200 }), motion ? 650 : 0)).then(() => import("./wheel3d.js?v=20261216-r4")).then((mod) => new Promise((r) => idle(() => r(mod), { timeout: 1200 }))).then(({ createWheel }) => {
            if (!modal.el) return;
            try {
              const w = createWheel(stage, { segments: WHEEL_SEGMENTS, mobile });
              $(".vw__loading", stage) && $(".vw__loading", stage).remove();
              wheel = w;
              if (motion) g.fromTo(w.canvas, { opacity: 0, scale: .86, rotate: -8 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.2, ease: "expo.out" });
            } catch (err) { console.warn("[VOSS] rueda 3D no disponible:", err); fallback(); }
          }).catch((err) => { console.warn("[VOSS] rueda 3D no disponible:", err); fallback(); });
        } else fallback();

        const reveal = () => {
          vw.classList.add("is-revealed");
          const r = $(".vw__reveal", root);
          if (motion) {
            g.timeline()
              .fromTo($(".vw__flash", root), { opacity: 0 }, { opacity: 1, duration: .14, ease: "power1.in" })
              .to($(".vw__flash", root), { opacity: 0, duration: .9, ease: "power2.out" })
              .fromTo(r, { autoAlpha: 0 }, { autoAlpha: 1, duration: .4 }, .05)
              .fromTo($(".vw__amount", r), { scale: 2.4, filter: "blur(18px)", autoAlpha: 0 }, { scale: 1, filter: "blur(0px)", autoAlpha: 1, duration: 1.1, ease: "expo.out", clearProps: "filter" }, .08)
              .add(() => burst($(".vw__burst", r)), .15)
              .fromTo([$(".vx-kicker", r), $(".vw__label", r), $(".vw__cond", r)], { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .08, duration: .6, ease: "power3.out" }, .45)
              .fromTo($(".vw__claim", r), { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: "elastic.out(1,.55)" }, .7)
              .fromTo($(".vw__links", r), { autoAlpha: 0 }, { autoAlpha: 1, duration: .4 }, 1.1);
          }
          const focusClaim = () => $(".vw__claim", r).focus({ preventScroll: true });
          if (motion) setTimeout(focusClaim, 900); else focusClaim();
        };
        spinBtn.addEventListener("click", async () => {
          spinBtn.disabled = true;
          $(".vx-cta__label", spinBtn).textContent = "GIRANDO…";
          const go = () => (wheel ? wheel.spin({ duration: motion ? 5.4 : 0 }) : Promise.resolve());
          // si el 3D aún carga, espera hasta 2,5 s antes de girar
          if (!wheel) await new Promise((res) => { let t = 0; const iv = setInterval(() => { if (wheel || (t += 100) > 2500) { clearInterval(iv); res(); } }, 100); });
          await go();
          reveal();
        });
        modal._disposeWheel = () => { if (wheel) { wheel.dispose(); wheel = null; } };
      },
      onClose() { m._disposeWheel && m._disposeWheel(); showFloat(); }
    });
    m.open();
    const sb = m.el && m.el.querySelector(".vw__spin"); if (sb) sb.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open-wheel]");
    if (b) { e.preventDefault(); openWheel(false); }
  });

  /* ---------------------------------------------------------------
     5. Acceso flotante (lo abre el visitante; se puede ocultar)
     --------------------------------------------------------------- */
  const float = $("[data-float]");
  const FLOAT_KEY = "voss-casino-float-hidden";
  let heroVisible = true, floatArmed = false;
  function syncFloat() {
    if (!float) return;
    float.hidden = !(floatArmed && casino && !heroVisible && LS.get(FLOAT_KEY) !== "1" && !$("dialog.vpm--cinematic"));
  }
  function showFloat() { floatArmed = true; syncFloat(); }
  if (float) {
    $(".vx-float__hide", float).addEventListener("click", () => { LS.set(FLOAT_KEY, "1"); syncFloat(); });
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; syncFloat(); }, { threshold: .15 }).observe($(".vx-hero__stage"));
  }

  /* ---------------------------------------------------------------
     6. Oferta deportiva (una vez, al llegar a Deportes)
     --------------------------------------------------------------- */
  const SHEET_ID = sports ? sports.id + ":sheet" : "";
  function openSportsSheet() {
    if (!sports || $("dialog.vpm")) return;
    const head = P.headline(sports);
    const d = sports.minDeposit, b = Math.min(d * sports.value / 100, sports.maxBonus);
    new Modal({
      id: SHEET_ID, format: mobile ? "sheet" : "floating", theme: "sports", label: "Bono deportivo " + head,
      render(root, modal) {
        root.innerHTML = `<div class="vs">
          <div class="vs__hero"><img src="${esc(sports.visuals.hero)}" alt=""><span class="vx-kicker vx-kicker--blue"><i></i> VOSS SPORTSBOOK</span><p class="vx-mega vx-mega--blue" data-text="${esc(head)}">${esc(head)}</p></div>
          <div class="vs__body">
            <h2>DUPLICA TU PRIMER DEPÓSITO</h2>
            <p>Deposita <b>${P.usd(d)}</b> y juegas con <b>${P.usd(d + b)}</b>. Bono del ${sports.value}% hasta <b>${P.usd(sports.maxBonus)}</b>.</p>
            <a class="vx-cta vx-cta--blue" href="${P.depositHref(sports)}"><span class="vx-cta__label">ACTIVAR ${esc(head)}</span><i aria-hidden="true">↗</i></a>
            <p class="vx-fine"><span class="vx-18">+18</span> Sujeto a depósito elegible y condiciones. <button type="button" class="vx-link" data-terms="${sports.id}">Ver condiciones</button></p>
          </div></div>`;
        $("a", root).addEventListener("click", () => modal.close("action"));
      }
    }).open();
  }
  const sportsSec = $("#deportes");
  if (sports && sportsSec && !Modal.isDismissed(SHEET_ID) && !SS.get("voss-casino-sheet")) {
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      setTimeout(() => {
        if ($("dialog.vpm") || SS.get("voss-casino-sheet")) return;
        SS.set("voss-casino-sheet", "1"); io.disconnect(); openSportsSheet();
      }, 1200);
    }, { threshold: .45 });
    io.observe($(".vx-stadium__copy", sportsSec) || sportsSec);
  }

  /* ---------------------------------------------------------------
     7. Fichas de juego (tarjeta que crece desde la mesa)
     --------------------------------------------------------------- */
  const GAMES = {
    blackjack: { name: "Blackjack", tag: "Cartas · Mesa", text: "Suma 21 o acércate más que la banca sin pasarte. Decisiones rápidas: pedir, plantarse, doblar o dividir.", facts: ["Mesa de cartas", "Decisión por mano", "Bono de casino"], promo: casino },
    baccarat: { name: "Baccarat", tag: "Cartas · Mesa", text: "Apuesta a Jugador, Banca o Empate. La mano más cercana a 9 gana. Reglas simples, ritmo elegante.", facts: ["Jugador · Banca · Empate", "Reglas sencillas", "Bono de casino"], promo: casino },
    roulette: { name: "Ruleta", tag: "Mesa · Clásico", text: "Elige número, color, docena o par/impar y mira girar la bola. El clásico de toda sala de casino.", facts: ["Número, color o docena", "Pleno y apuestas externas", "Bono de casino"], promo: casino },
    slots: { name: "Slots", tag: "Carretes", text: "Carretes, líneas de pago y funciones especiales. Revisa la tabla de pagos de cada juego antes de girar.", facts: ["Líneas de pago", "Funciones especiales", "Bono de casino"], promo: casino },
    sports: { name: "Deportes", tag: "Sportsbook", text: "Fútbol, básquet, tenis, MMA y esports. Apuestas a resultado, goles, hándicap y combinadas.", facts: ["Pre-partido", "Combinadas", "Bono deportivo"], promo: sports }
  };
  $$("[data-info]").forEach((btn) => btn.addEventListener("click", () => {
    const key = btn.dataset.info, gm = GAMES[key], tile = btn.closest(".vx-tile");
    if (!gm) return;
    const p = gm.promo, img = $("img", tile).getAttribute("src");
    const m = new Modal({
      id: "game:" + key, format: "card", theme: "game", origin: tile, remember: false, label: "Detalles de " + gm.name,
      render(root) {
        root.closest("dialog").dataset.game = key;
        root.innerHTML = `<div class="vg">
          <div class="vg__media"><img src="${esc(img)}" alt=""></div>
          <div class="vg__body">
            <span class="vx-kicker${key === "sports" ? " vx-kicker--blue" : ""}"><i></i> ${esc(gm.tag.toUpperCase())}</span>
            <h2>${esc(gm.name.toUpperCase())}</h2>
            <p>${esc(gm.text)}</p>
            <div class="vg__facts">${gm.facts.map((f) => `<span>${esc(f)}</span>`).join("")}</div>
            ${p ? `<div class="vx-actions">
              <a class="vx-cta ${key === "sports" ? "vx-cta--blue" : "vx-cta--gold"}" href="${P.depositHref(p)}"><span class="vx-cta__label">${key === "sports" ? "APOSTAR CON" : "JUGAR CON"}</span><span class="vx-cta__value">${esc(P.headline(p))}</span><i aria-hidden="true">↗</i></a>
            </div>
            <p class="vx-fine"><span class="vx-18">+18</span> Bono sujeto a depósito elegible y condiciones. <button type="button" class="vx-link" data-terms="${p.id}">Ver condiciones</button></p>` : ""}
          </div></div>`;
      }
    });
    m.open();
  }));

  /* Luz táctil sobre las mesas (en puntero fino ya la pone app.js) */
  if (!finePointer) $$(".vx-tile").forEach((t) => {
    t.addEventListener("pointerdown", (e) => {
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", e.clientX - r.left + "px"); t.style.setProperty("--my", e.clientY - r.top + "px");
      t.classList.add("is-touch"); clearTimeout(t._tt); t._tt = setTimeout(() => t.classList.remove("is-touch"), 900);
    }, { passive: true });
  });

  /* ---------------------------------------------------------------
     8. Reflectores del estadio (canvas 2D, se pausa fuera de pantalla)
     --------------------------------------------------------------- */
  function beams(cv, opts) {
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, raf = 0, on = false, t0 = performance.now();
    const motes = Array.from({ length: mobile ? 40 : 90 }, () => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random() * 1.6, v: .01 + Math.random() * .03 }));
    const lights = opts.lights;
    const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.max(1, w * dpr); cv.height = Math.max(1, h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    function draw(now) {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      lights.forEach((L, i) => {
        const sx = L.x * w, sy = L.y * h;
        const ang = L.a + Math.sin(t * L.sp + i * 1.7) * L.sw;
        const len = h * 1.25, spread = L.wd;
        const ex = sx + Math.sin(ang) * len, ey = sy + Math.cos(ang) * len;
        const px = Math.cos(ang) * len * spread, py = -Math.sin(ang) * len * spread;
        const gr = ctx.createLinearGradient(sx, sy, ex, ey);
        gr.addColorStop(0, L.c + "66"); gr.addColorStop(.45, L.c + "1a"); gr.addColorStop(1, L.c + "00");
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex - px, ey - py); ctx.lineTo(ex + px, ey + py); ctx.closePath(); ctx.fill();
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 60);
        glow.addColorStop(0, "#ffffffcc"); glow.addColorStop(.25, L.c + "88"); glow.addColorStop(1, L.c + "00");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 60, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#cfe9ff";
      motes.forEach((m) => {
        m.y -= m.v * .016; if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); }
        ctx.globalAlpha = .25 + .35 * Math.sin(t * 2 + m.x * 20) ** 2;
        ctx.beginPath(); ctx.arc(m.x * w + Math.sin(t + m.y * 8) * 6, m.y * h, m.s, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      if (on && motion) raf = requestAnimationFrame(draw);
    }
    size();
    new ResizeObserver(() => { size(); if (!on || !motion) draw(performance.now()); }).observe(cv);
    new IntersectionObserver(([en]) => {
      on = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(draw);
    }, { rootMargin: "100px" }).observe(cv);
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else if (on && motion) raf = requestAnimationFrame(draw); });
  }
  const BEAMS = [
    { x: .08, y: -.04, a: .55, sw: .16, sp: .35, wd: .2, c: "#3aa0ff" },
    { x: .36, y: -.06, a: .12, sw: .2, sp: .27, wd: .16, c: "#ffe2a0" },
    { x: .66, y: -.06, a: -.1, sw: .22, sp: .31, wd: .16, c: "#8fd3ff" },
    { x: .94, y: -.04, a: -.55, sw: .16, sp: .4, wd: .2, c: "#3aa0ff" }
  ];
  $$("canvas[data-beams]").forEach((cv) => { if (!lowEnd) beams(cv, { lights: BEAMS }); });

  /* ---------------------------------------------------------------
     9. Apariciones al hacer scroll + paralaje del estadio
     --------------------------------------------------------------- */
  if (motion && window.ScrollTrigger) {
    const ST = window.ScrollTrigger;
    g.set(".vx-tile, .vx-catalog .vx-head > *, .vx-stadium__copy > *, .vx-sports__links a, .vx-final__box > *", { autoAlpha: 0, y: 46 });
    ST.batch(".vx-tile, .vx-catalog .vx-head > *, .vx-stadium__copy > *, .vx-sports__links a, .vx-final__box > *", {
      start: "top 92%", once: true,
      onEnter: (els) => g.to(els, { autoAlpha: 1, y: 0, duration: .9, stagger: .08, ease: "expo.out", overwrite: true })
    });
    g.to(".vx-stadium__photo", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".vx-stadium", start: "top bottom", end: "bottom top", scrub: true } });
    g.from(".vx-stadium__turf", { opacity: 0, scaleY: .4, ease: "none", scrollTrigger: { trigger: ".vx-stadium", start: "top 80%", end: "top 20%", scrub: true } });
    // si se entra por un ancla, que no quede nada invisible
    addEventListener("load", () => ST.refresh());
  }

  /* Navegación inferior con rebote elástico */
  if (motion) $$(".voss-dock__item").forEach((a) => a.addEventListener("pointerdown", () => {
    g.fromTo(a, { scale: .84 }, { scale: 1, duration: .8, ease: "elastic.out(1.1,.4)" });
  }));

  /* ---------------------------------------------------------------
     10. Primera visita: rueda de bienvenida (descartable y recordada)
     --------------------------------------------------------------- */
  const entryHash = location.hash;
  if (casino && !Modal.isDismissed(WHEEL_ID) && entryHash !== "#deportes") {
    setTimeout(() => { if (!$("dialog.vpm")) openWheel(true); }, 900);
  } else if (casino) {
    showFloat();
  }
})();
