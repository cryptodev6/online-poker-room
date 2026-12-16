/*
  VOSS Extreme 6.0 · Home-only adapter for 01 · tarjeta.
  Turns .hero-panel.live-card[data-live-card] into a horizontal smoked-glass
  band WITHOUT replacing its action node: the same <a.live-action
  data-live-action="card"> that voss-live.js rendered (and that home.js
  observes to show the mobile bar) is moved into the band and relabelled.
  Runs after voss-live.js and before home.js (script order in index.html).
  State comes from window.VOSS_LIVE.resolve(): same single source of truth.
*/
(() => {
  "use strict";
  const card = document.querySelector("body.home .live-hero [data-live-card]");
  if (!card || !window.VOSS_LIVE || typeof window.VOSS_LIVE.resolve !== "function") return;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let busy = false;

  function adapt() {
    const st = window.VOSS_LIVE.resolve();
    const action = card.querySelector("a.live-action[data-live-action]");
    if (!action) return;
    busy = true;
    action.remove(); // keep the node (listeners + IntersectionObserver target)

    const segs = [];
    if (st.kind === "none") {
      // No dated session: compact, no empty fields, no "por confirmar".
      segs.push(["Lima, Perú"], ["Todos los viernes"], ["Mesa presencial"]);
    } else {
      segs.push([st.dateLabel.replace(/\.$/, ".")]);
      if (st.time) segs.push([st.time, "Hora de Lima"]);
      if (st.games.length) segs.push([st.games.map((g) => g.modality).join(" · "), "Modalidades"]);
      st.games.filter((g) => g.minimum).forEach((g) => segs.push([g.minimum, "Mínimo " + g.modality]));
      const district = st.facts.find(([k]) => k === "Distrito");
      if (district) segs.push([district[1], "Distrito"]);
    }

    card.classList.add("sig-band");
    card.dataset.bandState = st.kind;
    card.innerHTML =
      `<p class="sig-band__tag"><i class="pulse-dot" aria-hidden="true"></i><span>${st.kind === "none" ? "01 / Presencial" : esc(st.kind === "confirmed" ? "Próxima sesión" : "Próxima sesión")}</span></p>` +
      `<ul class="sig-band__facts">${segs.map(([a, b]) => `<li>${b ? `<small>${esc(b)}</small>` : ""}<strong>${esc(a)}</strong></li>`).join("")}</ul>` +
      `<div class="sig-band__act"></div>`;

    // Relabel the preserved action; destination and kind stay those of voss-live.
    const inquiry = action.dataset.actionKind === "inquiry";
    action.dataset.event = "home_hero_experience"; // the former hero button event, kept for analytics
    action.innerHTML = `${inquiry ? "Consultar disponibilidad" : "Conocer la mesa"} <b aria-hidden="true">↗</b>`;
    card.querySelector(".sig-band__act").append(action);
    card.setAttribute("aria-label", st.kind === "none" ? "Mesa presencial en Lima" : "Próxima sesión presencial");
    busy = false;
  }

  adapt();
  // If anything re-renders the card later, adapt again (never twice per change).
  new MutationObserver(() => { if (!busy && !card.querySelector(".sig-band__act")) adapt(); })
    .observe(card, { childList: true });
})();
