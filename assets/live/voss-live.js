/*
  VOSS Poker · Mesa privada — resolver and renderer for the three
  approved components, in their in-person version:
    [data-live-card]  01 · tarjeta "Próxima sesión"  (.hero-panel)
    [data-live-strip] 02 · franja lima animada       (.announcement)
    [data-live-bar]   03 · barra móvil inferior      (.mobile-cta)
  All three read the same resolved state, so a cancelled or expired session
  disappears from the three at once. Data: /assets/live/voss-live-data.js.
  Optional, per element (home only today): data-live-brand="ONE BOARD" and
  data-live-descriptor="POKER ROOM" replace the generic "MESA PRESENCIAL"
  label; data-details-label relabels the card's details action. Without
  these attributes the output is exactly the previous one.
*/
(() => {
  "use strict";

  const DATA = window.VOSS_LIVE_DATA || { sessions: [] };
  const TZ = DATA.timeZone || "America/Lima";
  const LIMA_UTC_OFFSET_H = 5; // America/Lima is UTC-5 all year (no DST).

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const up = (s) => String(s).toLocaleUpperCase("es-PE");
  const parseDate = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split("-").map(Number) : null);
  const parseTime = (s) => (typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s.split(":").map(Number) : null);
  const instant = (d, t) => new Date(Date.UTC(d[0], d[1] - 1, d[2], t[0] + LIMA_UTC_OFFSET_H, t[1]));

  const startOf = (s) => instant(parseDate(s.date), parseTime(s.start) || [0, 0]);
  const expiryOf = (s) => {
    const d = parseDate(s.date);
    const start = parseTime(s.start);
    const end = parseTime(s.end);
    if (end) {
      let e = instant(d, end);
      if (start && e <= instant(d, start)) e = new Date(e.getTime() + 864e5); // ends after midnight
      return e;
    }
    return instant(d, [24, 0]); // end of that day in Lima
  };

  const fmt = (d, opts) => new Intl.DateTimeFormat("es-PE", { timeZone: TZ, ...opts }).format(instant(d, [12, 0]));
  const shortDate = (d) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("es-PE", { timeZone: TZ, weekday: "long", day: "2-digit", month: "short" })
      .formatToParts(instant(d, [12, 0])).map(({ type, value }) => [type, value]));
    return up(`${parts.weekday} ${parts.day} ${parts.month}`.replace(/\.?$/, "."));
  };
  const longDate = (d) => fmt(d, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");

  const detailsAction = () => ({
    kind: "inquiry",
    href: DATA.detailsHref || "https://wa.me/573007068986",
    label: "VER DETALLES",
    barLabel: "VER DETALLES",
    arrow: "→",
    external: true
  });

  /** Resolve the in-person state for a given instant. Pure; exported for QA. */
  function resolve(now = new Date()) {
    const candidates = (Array.isArray(DATA.sessions) ? DATA.sessions : [])
      .filter((s) => s && s.type === "presencial" && parseDate(s.date))
      .filter((s) => s.status === "confirmed")
      .filter((s) => expiryOf(s) > now)
      .sort((a, b) => startOf(a) - startOf(b));

    const s = candidates[0];
    const host = DATA.host || null;
    const recurring = DATA.recurring || {};

    if (!s) {
      return {
        kind: "none",
        label: "MESA PRIVADA",
        dateLabel: "TODOS LOS VIERNES",
        time: recurring.start || null,
        timeLabel: "PÓKER EN VIVO",
        facts: recurring.facts || [],
        games: (recurring.games || []).map(modality => ({modality})),
        session: null,
        action: detailsAction()
      };
    }

    const d = parseDate(s.date);
    const time = parseTime(s.start) ? s.start : null;
    const confirmed = s.status === "confirmed";
    const games = (Array.isArray(s.games) ? s.games : []).filter((g) => g && g.modality);
    const facts = [
      s.district && ["Distrito", s.district],
      (s.host || host) && ["Anfitrión", s.host || host],
      s.secondSchedule && ["Segundo horario", s.secondSchedule]
    ].filter(Boolean);

    const c = DATA.contact || {};
    const canInquire = confirmed && c.verified === true && /^\d{8,15}$/.test(c.whatsapp || "") && c.seat;
    const action = canInquire
      ? {
          kind: "inquiry",
          href: `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(c.seat.replace("{fecha}", longDate(d)))}`,
          label: "CONSULTAR DISPONIBILIDAD",
          barLabel: "PEDIR ASIENTO",
          arrow: "↗",
          external: true
        }
      : detailsAction();

    return {
      kind: confirmed ? "confirmed" : "pending",
      label: confirmed ? "PRÓXIMA SESIÓN" : "PRÓXIMA SESIÓN · LIMA",
      dateLabel: shortDate(d),
      time,
      timeLabel: time ? null : "PÓKER EN VIVO",
      facts,
      games,
      session: s,
      action
    };
  }

  const brandOf = (el) => (el.dataset.liveBrand
    ? { name: up(el.dataset.liveBrand), line: up([el.dataset.liveBrand, el.dataset.liveDescriptor].filter(Boolean).join(" · ")) }
    : null);

  /* ---------- 01 · Card ---------- */
  function renderCard(el, st) {
    const action = { ...st.action };
    const brand = brandOf(el);
    if (action.kind === "details" && el.dataset.detailsHref) action.href = el.dataset.detailsHref;
    if (action.kind === "details" && el.dataset.detailsLabel) action.label = up(el.dataset.detailsLabel);
    const minima = brand ? [] : st.games.filter((g) => g.minimum);
    const tags = st.games.length ? st.games.map((g) => g.modality) : [brand ? brand.name : "MESA PRESENCIAL"];
    const label = brand && st.kind === "none" ? "PRÓXIMA SESIÓN" : st.label;
    el.dataset.state = st.kind;
    el.innerHTML = `
      <div class="panel-top">
        <span class="panel-live"><i class="pulse-dot" aria-hidden="true"></i>${esc(label)}</span>
        <span>01 / ${brand ? esc(brand.name) : "PRESENCIAL"}</span>
      </div>
      <strong class="panel-date">${esc(st.dateLabel)}</strong>
      <div class="panel-time${st.time ? "" : " panel-time--tbc"}">
        ${st.time ? `<b>${esc(st.time)}</b><span>HORA DE<br>LIMA</span>` : `<b>${esc(up(st.timeLabel))}</b>`}
      </div>
      ${st.facts.length ? `<ul class="panel-timezones panel-facts" aria-label="Datos de la mesa">${st.facts.map(([k, v]) => `<li><span>${esc(k)}</span><strong>${esc(v)}</strong></li>`).join("")}</ul>` : ""}
      <div class="panel-games">${tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
      ${minima.length
        ? minima.map((g) => `<div class="panel-min"><span>ENTRADA MÍNIMA<br>${esc(g.modality)}</span><strong>${esc(g.minimum)}</strong></div>`).join("")
        : ""}
      <a class="live-action" href="${esc(action.href)}" data-live-action="card" data-action-kind="${action.kind}"${action.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>
        ${esc(action.label)} <b aria-hidden="true">${action.arrow}</b>
      </a>`;
  }

  /* ---------- 02 · Strip ---------- */
  function stripItems(st, brand) {
    const mesa = brand ? brand.line : "MESA PRESENCIAL";
    if (st.kind === "none") {
      return brand
        ? [["VOSS POKER"], [mesa], ["VIERNES · 19:00 LIMA"], ["PLO4 + PLO5"], ["NO DOUBLE BOARD"]]
        : [["VOSS POKER"], ["TODOS LOS VIERNES"], ["MESA PRESENCIAL"], ["LIMA · PERÚ"]];
    }
    const items = [["VOSS POKER"], [st.dateLabel.replace(/\.$/, ""), st.time ? `${st.time} LIMA` : "PÓKER EN VIVO"], [mesa]];
    if (st.games.length) items.push([st.games.map((g) => g.modality).join(" + ")]);
    st.games.filter((g) => !brand && g.minimum).forEach((g) => items.push([`MÍN. ${g.modality}`, g.minimum]));
    const district = st.facts.find(([k]) => k === "Distrito");
    if (district) items.push([up(district[1])]);
    if (st.kind === "pending") items.push(["LIMA · PERÚ"]);
    return items;
  }

  function renderStrip(el, st) {
    const items = stripItems(st, brandOf(el));
    const group = items.map(([a, b]) => `<span>${esc(a)}${b ? ` · <b>${esc(b)}</b>` : ""}</span><i>✦</i>`).join("");
    const track = el.querySelector(".announcement-track");
    const sr = el.querySelector("[data-live-strip-text]");
    if (sr) sr.textContent = items.map(([a, b]) => (b ? `${a} · ${b}` : a)).join(". ") + ".";
    if (!track) return;
    track.dataset.group = group;
    // measure after the first paint: reading scrollWidth at DOMContentLoaded forced
    // a full-page layout before anything was on screen (R5 performance pass)
    requestAnimationFrame(() => requestAnimationFrame(() => fillTrack(track)));
  }

  // Repeat the group until each half covers the viewport, then loop seamlessly
  // with the original `ticker` keyframes (translateX(-50%)).
  function fillTrack(track) {
    const group = track.dataset.group;
    if (!group) return;
    track.innerHTML = group;
    const unit = track.scrollWidth || 1;
    const per = Math.max(1, Math.ceil((window.innerWidth + 40) / unit));
    const half = group.repeat(per);
    track.innerHTML = half + half;
    track.style.animationDuration = Math.max(18, Math.round((unit * per) / 48)) + "s";
  }

  /* ---------- 03 · Mobile bar ---------- */
  function renderBar(el, st) {
    const action = { ...st.action };
    if (action.kind === "details" && el.dataset.detailsHref) action.href = el.dataset.detailsHref;
    const brand = brandOf(el);
    const minima = brand ? [] : st.games.filter((g) => g.minimum);
    const line1 = st.kind === "none"
      ? "VIERNES · 19:00 LIMA"
      : [st.dateLabel, st.time ? `${st.time} LIMA` : "PÓKER EN VIVO", minima.length === 1 ? `MÍN. ${minima[0].minimum} ${minima[0].modality}` : ""].filter(Boolean).join(" · ");
    const line2 = (brand ? brand.name + " · " : "") + (st.games.length ? st.games.map((g) => g.modality).join(" + ") : "POKER ROOM");
    el.dataset.state = st.kind;
    el.dataset.actionKind = action.kind;
    el.innerHTML = `
      <span><small>${esc(line1)}</small><strong>${esc(line2)}</strong></span>
      <a href="${esc(action.href)}" data-live-action="bar" data-action-kind="${action.kind}"${action.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(action.barLabel)} <b aria-hidden="true">${action.arrow}</b></a>`;
  }

  const track = (event, extras = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extras });
  };

  function render(now) {
    const st = resolve(now);
    document.querySelectorAll("[data-live-card]").forEach((el) => renderCard(el, st));
    document.querySelectorAll("[data-live-strip]").forEach((el) => renderStrip(el, st));
    document.querySelectorAll("[data-live-bar]").forEach((el) => renderBar(el, st));
    document.documentElement.dataset.liveState = st.kind;
    return st;
  }

  function initStripControls() {
    document.querySelectorAll("[data-live-strip]").forEach((strip) => {
      const btn = strip.querySelector("[data-strip-toggle]");
      if (!btn) return;
      btn.addEventListener("click", () => {
        const paused = strip.classList.toggle("is-paused");
        btn.setAttribute("aria-pressed", String(paused));
        btn.setAttribute("aria-label", paused ? "Reanudar la franja animada" : "Pausar la franja animada");
      });
    });
    let t;
    window.addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => document.querySelectorAll("[data-live-strip] .announcement-track").forEach(fillTrack), 150);
    });
  }

  // Clicks are measured as clicks: a WhatsApp inquiry is effective only when
  // the team receives it, which this page cannot know. No personal data.
  document.addEventListener("click", (event) => {
    const a = event.target.closest("[data-live-action]");
    if (!a) return;
    track(a.dataset.actionKind === "inquiry" ? "inperson_inquiry_click" : "inperson_details_click", {
      placement: a.dataset.liveAction,
      page: location.pathname
    });
  });

  window.VOSS_LIVE = { resolve, render };

  const start = () => { render(); initStripControls(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
