/* Chronological agenda: entry cards (agenda view) and schedule items (room detail). */
import { icon } from "./icons.js";
import { statusBadge, roomLogo, gameTags, accentStyle } from "./ui.js";
import { esc } from "../utilities/text.js";
import { STATUS } from "../utilities/status.js";
import { MODALITIES, SOURCES } from "../data/catalog.js";
import { DAY_PART_LABEL, dayPart, formatStamp, toInstant } from "../utilities/time.js";

const sourceLabel = (s) => (s && (s.label || SOURCES[s.type])) || "Fuente no indicada";

/**
 * Agenda cards only flag what needs attention. "Publicado" is the normal
 * case and "Inicio previsto" only means the clock reached the start, so
 * both stay quiet here; the full status, source and update time live in
 * the room page.
 */
function rowBadge(s) {
  const key = s.key === "inicio-previsto" ? s.base : s.key;
  if (key === "publicado") return "";
  return statusBadge(key === s.key ? s : { key, ...STATUS[key] }, { compact: true });
}

/** One tappable agenda card. */
export function entryRow(occ) {
  const s = occ.status;
  const room = occ.room;
  const cancelled = s.key === "cancelado";
  const href = `#/sala/${encodeURIComponent(room.slug)}?fecha=${occ.date}`;
  const dt = toInstant(occ.date, occ.start).toISOString();
  const was = s.base === "modificado" && occ.previousStart ? `<span class="entry__was">antes ${esc(occ.previousStart)}</span>` : "";
  return `<li class="entry${cancelled ? " entry--cancelled" : ""}">
    <a class="entry__link" href="${href}"${accentStyle(room)}>
      ${roomLogo(room, "row")}
      <span class="entry__name">${esc(room.name)}</span>
      <span class="entry__district">${icon("mapPin", { size: 13 })}${esc(room.district)}</span>
      <span class="entry__time"><span class="sr-only">Inicio a las </span><time datetime="${dt}">${esc(occ.start)}</time>${was}</span>
      <span class="entry__tags">${gameTags(occ.modalities, occ.doubleBoard)}${rowBadge(s)}</span>
    </a>
  </li>`;
}

/** Agenda list, grouped by part of day only when there is enough content. */
export function agendaList(occurrences, { groupThreshold }) {
  const groups = new Map();
  for (const occ of occurrences) {
    const part = dayPart(occ.start);
    if (!groups.has(part)) groups.set(part, []);
    groups.get(part).push(occ);
  }
  const grouped = occurrences.length >= groupThreshold && groups.size > 1;
  if (!grouped) return `<ul class="entries" role="list">${occurrences.map((o) => entryRow(o)).join("")}</ul>`;

  return [...groups]
    .map(
      ([part, items]) => `<section class="daypart" aria-labelledby="dp-${part}">
        <h2 class="daypart__title" id="dp-${part}">${DAY_PART_LABEL[part]}<span class="daypart__count">${items.length}</span></h2>
        <ul class="entries" role="list">${items.map((o) => entryRow(o)).join("")}</ul>
      </section>`
    )
    .join("");
}

/** Title for a schedule entry: the catalogue title, or one built from its games. */
export const entryTitle = (occ) => occ.title || `Mesa de ${occ.modalities.map((m) => MODALITIES[m] || m).join(" / ")}`;

/** Detailed schedule item used inside a room page (full status and provenance). */
export function scheduleItem(occ, now) {
  const s = occ.status;
  const updated = formatStamp(new Date(occ.updatedAt), now);
  return `<li class="sched${s.key === "cancelado" ? " sched--cancelled" : ""}">
    <div class="sched__top">
      <time class="sched__time" datetime="${toInstant(occ.date, occ.start).toISOString()}">${esc(occ.start)}</time>
      <div class="sched__title">
        <p class="sched__name">${esc(entryTitle(occ))}</p>
        ${gameTags(occ.modalities, occ.doubleBoard)}
      </div>
    </div>
    <div class="sched__status">${statusBadge(s, { compact: true })}</div>
    ${s.notes.length ? `<ul class="sched__notes">${s.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
    ${occ.note ? `<p class="sched__desc sched__desc--note">${icon("info", { size: 14 })}${esc(occ.note)}</p>` : ""}
    ${occ.description ? `<p class="sched__desc">${esc(occ.description)}</p>` : ""}
    <dl class="sched__facts">
      <div><dt>Fuente</dt><dd>${esc(sourceLabel(s.source || occ.source))}</dd></div>
      <div><dt>Estado editorial</dt><dd>${esc(STATUS[s.base].label)}</dd></div>
      ${updated ? `<div><dt>Actualizado</dt><dd>${esc(updated)}</dd></div>` : ""}
    </dl>
  </li>`;
}
