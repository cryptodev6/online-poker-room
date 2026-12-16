/*
  VOSS Poker · Online — platform configuration.

  ClubGG is the initial platform (Voss Poker's own club, data already published
  on this page). Suprema Poker and PPPoker are prepared but stay hidden until
  someone with authority verifies every field below.

  Rules (see VOSS-Claude-Code.md):
  - A platform is shown only when `active` AND `verified` are true.
  - Never copy conditions, schedules or IDs from one club to another.
  - Associated USD alternatives are described by role, never by private names.
  - No operator, payment, promotion or commercial link without verified
    authorisation and validity.
*/
(() => {
  "use strict";

  const PLATFORMS = [
    {
      id: "clubgg",
      name: "ClubGG",
      role: "own",              // own club
      active: true,
      verified: true,           // published on the original landing (Club ID 526745)
      clubId: "526745",
      currency: "USD",
      summary: "Club propio de Voss Poker. Martes y viernes, horarios en hora de Perú.",
      action: { label: "CÓMO ENTRAR", href: "#acceso" }
    },
    {
      id: "suprema",
      name: "Suprema Poker",
      role: "associated",       // associated USD alternative
      active: false,
      verified: false,          // PENDING: club ID, schedules, conditions and contact
      clubId: "",
      currency: "USD",
      summary: "",
      action: null
    },
    {
      id: "pppoker",
      name: "PPPoker",
      role: "associated",
      active: false,
      verified: false,          // PENDING: club ID, schedules, conditions and contact
      clubId: "",
      currency: "USD",
      summary: "",
      action: null
    }
  ];

  const ROLE_LABEL = {
    own: "CLUB PROPIO",
    associated: "ALTERNATIVA ASOCIADA · USD"
  };

  const visible = PLATFORMS.filter((p) => p.active && p.verified && p.summary);
  const section = document.getElementById("plataformas");
  const grid = document.getElementById("platformsGrid");
  // With a single platform the original page already covers it: keep the block hidden.
  if (!section || !grid || visible.length < 2) return;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  grid.innerHTML = visible.map((p) => `
    <article class="platform-card platform-card--${esc(p.role)}">
      <span class="platform-card__role">${esc(ROLE_LABEL[p.role] || "")}</span>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.summary)}</p>
      ${p.clubId ? `<p class="platform-card__id">CLUB ID <b>${esc(p.clubId)}</b></p>` : ""}
      ${p.action ? `<a class="line-link" href="${esc(p.action.href)}">${esc(p.action.label)} <span aria-hidden="true">↗</span></a>` : ""}
    </article>`).join("");
  section.hidden = false;
})();
