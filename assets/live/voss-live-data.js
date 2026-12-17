/*
  VOSS Poker · Mesa privada (PRESENCIAL) — single source of truth.

  Feeds, at the same time: the home card (01 / PRESENCIAL), the lime strip,
  the mobile bottom bar and /private-game/. Online sessions (ClubGG) live in
  /assets/landing.js and are NEVER read here.

  HOW TO PUBLISH A SESSION
  - Add an object to `sessions`. Dates and times are America/Lima.
  - status: "confirmed" | "pending" | "cancelled".
      confirmed → shown, and the seat request opens only if `contact.verified`.
      pending   → shown as "LIMA"; action is always "Ver detalles".
      cancelled → removed from card, strip and bar at the same time.
  - A session expires at `end` (if given) or at the end of its day in Lima.
  - Leave a field null when it is not confirmed: it is simply omitted.
    Never copy online data (13:00, US$500, NL400, PLO5 400, Club ID…).
  - `district` is a public district name only. Never a private address.
  - Each minimum belongs to its modality: { modality, minimum }.

  EXAMPLE (do not uncomment without confirmed data):
  {
    id: "2026-12-18",
    type: "presencial",
    status: "confirmed",
    date: "2026-12-18",
    start: "20:00",
    end: null,
    secondSchedule: null,          // e.g. "Segunda mesa desde las 22:30"
    district: null,                // e.g. "Miraflores"
    host: "VOSS Poker",
    games: [ { modality: "NLH", minimum: null } ]
  }
*/
window.VOSS_LIVE_DATA = {
  timeZone: "America/Lima",
  cityLabel: "Lima, Perú",
  host: "VOSS Poker",
  detailsHref: "https://wa.me/573007068986?text=Hola%2C%20quisiera%20informaci%C3%B3n%20sobre%20ONE%20BOARD%20Poker%20Room%20en%20Lima.",
  recurring: { start: "19:00", games: ["PLO4", "PLO5"], facts: [["Formato", "Un solo board"], ["Bomb pot", "Opcional · 1 por ronda"]] },

  // In-person inquiry channel. It is the destination the former /private-game/
  // redirect already used (same number as the rest of vosspoker.org).
  // It is used for a seat request ONLY when a session is "confirmed".
  // PENDING VALIDATION: confirm with the owner that this channel attends the
  // Friday in-person table before publishing a confirmed session.
  contact: {
    verified: true,
    whatsapp: "573007068986",
    general: "Hola, quisiera información sobre ONE BOARD Poker Room en Lima.",
    // {fecha} is replaced with the session date, e.g. "viernes 18 de diciembre".
    seat: "Hola, quisiera información sobre ONE BOARD Poker Room del {fecha} en Lima."
  },

  // No future in-person session has been confirmed in the repository.
  sessions: []
};
