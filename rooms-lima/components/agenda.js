/* Chronological agenda: entry rows (agenda view) and schedule items (room detail). */
import { icon } from "./icons.js";
import { statusBadge, roomLogo } from "./ui.js";
import { esc } from "../utilities/text.js";
import { STATUS } from "../utilities/status.js";
import { CATEGORIES, MODALITIES, MODALITIES_SHORT, SOURCES } from "../data/catalog.js";
import { DAY_PART_LABEL, dayPart, formatStamp, toInstant } from "../utilities/time.js";

const sourceLabel = (s) => (s && (s.label || SOURCES[s.type])) || "Fuente no indicada";

/** Single compact context line for an agenda row. */
function rowLine(occ, now) {
  const s = occ.status;
  const parts = [];
  if (s.key === "inicio-previsto") parts.push("Hora alcanzada", STATUS[s.base].label);
  if (s.key === "actividad-confirmada") parts.push(s.notes[0]);
  if (s.base === "modificado" && occ.previousStart) parts.push(`Antes ${occ.previousStart}`);
  const when = formatStamp(new Date(occ.updatedAt), now);
  if (when) parts.push(`Act. ${when}`.replace(/ /g, " ")); // keep the stamp on one line
  return parts.join(" · ");
}

/** One tappable agenda row. */
export function entryRow(occ, now) {
  const s = occ.status;
  const cancelled = s.key === "cancelado";
  const href = `#/sala/${encodeURIComponent(occ.room.slug)}?fecha=${occ.date}`;
  const dt = toInstant(occ.date, occ.start).toISOString();
  return `<li class="entry${cancelled ? " entry--cancelled" : ""}">
    <a class="entry__link" href="${href}">
      <span class="entry__time">
        <time datetime="${dt}">${esc(occ.start)}</time>
        <span class="entry__cat">${esc(CATEGORIES[occ.category] || occ.category)}</span>
      </span>
      <span class="entry__body">
        <span class="entry__head">
          ${roomLogo(occ.room, "sm")}
          <span class="entry__id">
            <span class="entry__name">${esc(occ.room.name)}</span>
            <span class="entry__meta">${esc(occ.room.district)} · ${esc(MODALITIES_SHORT[occ.modality] || MODALITIES[occ.modality] || occ.modality)}</span>
          </span>
        </span>
        <span class="entry__foot">
          ${statusBadge(s, { compact: true })}
        </span>
        <span class="entry__note">${esc(rowLine(occ, now))}</span>
      </span>
      <span class="entry__chev">${icon("chevronRight", { size: 18 })}</span>
    </a>
  </li>`;
}

/** Agenda list, grouped by part of day only when there is enough content. */
export function agendaList(occurrences, { now, groupThreshold }) {
  const groups = new Map();
  for (const occ of occurrences) {
    const part = dayPart(occ.start);
    if (!groups.has(part)) groups.set(part, []);
    groups.get(part).push(occ);
  }
  const grouped = occurrences.length >= groupThreshold && groups.size > 1;
  if (!grouped) return `<ul class="entries" role="list">${occurrences.map((o) => entryRow(o, now)).join("")}</ul>`;

  return [...groups]
    .map(
      ([part, items]) => `<section class="daypart" aria-labelledby="dp-${part}">
        <h2 class="daypart__title" id="dp-${part}">${DAY_PART_LABEL[part]}<span class="daypart__count">${items.length}</span></h2>
        <ul class="entries" role="list">${items.map((o) => entryRow(o, now)).join("")}</ul>
      </section>`
    )
    .join("");
}

/** Detailed schedule item used inside a room page. */
export function scheduleItem(occ, now) {
  const s = occ.status;
  const updated = formatStamp(new Date(occ.updatedAt), now);
  return `<li class="sched${s.key === "cancelado" ? " sched--cancelled" : ""}">
    <div class="sched__top">
      <time class="sched__time" datetime="${toInstant(occ.date, occ.start).toISOString()}">${esc(occ.start)}</time>
      <div class="sched__title">
        <p class="sched__name">${esc(occ.title || CATEGORIES[occ.category])}</p>
        <p class="sched__meta">${esc(CATEGORIES[occ.category] || occ.category)} · ${esc(MODALITIES[occ.modality] || occ.modality)}</p>
      </div>
      ${statusBadge(s, { compact: true })}
    </div>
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
