/* Directory cards and the individual room page. */
import { icon } from "./icons.js";
import { statusBadge, roomLogo, photo, photoFallback, emptyState, contactAction, gameTags, accentStyle } from "./ui.js";
import { weekStrip } from "./calendar.js";
import { scheduleItem } from "./agenda.js";
import { carousel } from "./carousel.js";
import { esc } from "../utilities/text.js";
import { ROOM_REVIEW } from "../utilities/status.js";
import { SERVICE_LABELS, SOURCES, TEAM_LABELS } from "../data/catalog.js";
import { formatFullDate, formatLongDate, formatPlainDate, relativeDayLabel } from "../utilities/time.js";

const photosOf = (room) => [room.cover, ...(room.gallery || [])].filter(Boolean).slice(0, 6);
const review = (room) => ROOM_REVIEW[room.status] || ROOM_REVIEW["sin-informacion"];

export function roomCard(room, { eager = false } = {}) {
  const cover = room.cover;
  const flagged = room.status !== "revisado";
  return `<li class="room-card">
    <a class="room-card__link" href="#/sala/${encodeURIComponent(room.slug)}"${accentStyle(room)}>
      <span class="room-card__media media-frame">
        ${cover ? photo(cover, { sizes: "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw", eager }) : photoFallback(room)}
      </span>
      <span class="room-card__body">
        ${roomLogo(room, "card")}
        <span class="room-card__name">${esc(room.name)}</span>
        <span class="room-card__district">${icon("mapPin", { size: 14 })}${esc(room.district)}</span>
        ${room.description ? `<span class="room-card__desc">${esc(room.description)}</span>` : ""}
        <span class="room-card__foot">
          ${gameTags(room.modalities, room.doubleBoard)}
          ${flagged ? statusBadge(review(room), { compact: true }) : ""}
          <span class="room-card__go" aria-hidden="true">${icon("arrowRight", { size: 18 })}</span>
        </span>
      </span>
    </a>
  </li>`;
}

export function roomNotFound() {
  return `<div class="page page--narrow">
    ${emptyState({
      iconName: "search",
      title: "No encontramos este establecimiento.",
      text: "Puede que el enlace sea antiguo o que la ficha se haya retirado del directorio.",
      action: `<a class="btn btn--primary" href="#/salas">${icon("building", { size: 18 })}<span>Ver salas de Lima</span></a>`,
    })}
  </div>`;
}

function locationBlock(room) {
  const reserved = /reservad/i.test(room.reference || "");
  return `<section class="block" aria-labelledby="loc-title">
    <h2 class="block__title" id="loc-title">Referencia geográfica</h2>
    <div class="loc">
      <span class="loc__icon">${icon("mapPin", { size: 20 })}</span>
      <div>
        <p class="loc__main">${esc(room.zone && room.zone !== room.district ? `${room.zone}, ${room.district}` : room.district)}, Lima</p>
        ${room.reference ? `<p class="loc__ref">${esc(room.reference)}</p>` : `<p class="loc__ref loc__ref--muted">Sin referencia pública autorizada.</p>`}
      </div>
    </div>
    <p class="block__note">${icon(reserved ? "eyeOff" : "lock", { size: 14 })}Ubicación aproximada. El directorio no publica direcciones exactas sin autorización del establecimiento.</p>
  </section>`;
}

const TEAM_ICONS = { organizer: "user", dealer: "layers", staff: "headset", hospitality: "coffee" };

/** "El equipo": only fields with public, authorised names; omitted when empty. */
function teamBlock(room) {
  const team = room.team || {};
  const rows = Object.entries(TEAM_LABELS).filter(([k]) => typeof team[k] === "string" && team[k].trim());
  if (!rows.length) return "";
  return `<section class="block" aria-labelledby="team-title">
    <h2 class="block__title" id="team-title">El equipo</h2>
    <dl class="team">${rows
      .map(
        ([k, label]) => `<div class="team__row"><dt><span class="team__icon" aria-hidden="true">${icon(TEAM_ICONS[k], { size: 18 })}</span>${esc(label)}</dt><dd>${esc(team[k].trim())}</dd></div>`
      )
      .join("")}</dl>
  </section>`;
}

function servicesBlock(room) {
  const entries = Object.entries(SERVICE_LABELS).filter(([k]) => room.services && room.services[k]);
  if (!entries.length) return "";
  return `<section class="block" aria-labelledby="info-title">
    <h2 class="block__title" id="info-title">Información complementaria</h2>
    <dl class="facts">${entries
      .map(([k, label]) => `<div class="facts__row"><dt>${esc(label)}</dt><dd>${esc(room.services[k])}</dd></div>`)
      .join("")}</dl>
  </section>`;
}

/** Schedule section content (re-rendered on date change). */
export function roomSchedule({ room, date, today, occurrences, countFor, now }) {
  return `${weekStrip({ selected: date, today, countFor, compact: true })}
    <p class="sched-date"><strong>${esc(relativeDayLabel(date, today))}</strong> · ${esc(formatLongDate(date, today))}</p>
    ${
      occurrences.length
        ? `<ul class="scheds" role="list">${occurrences.map((o) => scheduleItem(o, now)).join("")}</ul>`
        : emptyState({
            iconName: "calendar",
            title: "Aún no hay horarios publicados para esta fecha.",
            text: `${room.name} no tiene programación registrada este día.`,
          })
    }`;
}

export function roomDetail({ room, date, today, occurrences, countFor, now }) {
  const photos = photosOf(room);
  const src = room.source ? room.source.label || SOURCES[room.source.type] : "";
  const dateText = formatFullDate(date);

  return `<article class="detail"${accentStyle(room)} aria-labelledby="room-title">
    <div class="detail__media">
      ${photos.length ? carousel(photos, room.name) : `<div class="media-frame">${photoFallback(room)}</div>`}
      <a class="detail__back icon-btn icon-btn--glass" href="#/salas" data-action="back" aria-label="Volver">${icon("arrowLeft")}</a>
    </div>

    <div class="detail__content">
      <header class="identity">
        ${roomLogo(room, "hero")}
        <div class="identity__text">
          <h1 class="identity__name" id="room-title">${esc(room.name)}</h1>
          <p class="identity__district">${icon("mapPin", { size: 14 })}${esc(room.district)}, Lima</p>
        </div>
      </header>
      ${gameTags(room.modalities, room.doubleBoard, { tag: "li" })}
      ${room.description ? `<p class="identity__desc">${esc(room.description)}</p>` : ""}
      <div class="identity__meta">
        ${statusBadge(review(room), { compact: true })}
        ${room.lastReviewed ? `<span>Última revisión: ${esc(formatPlainDate(room.lastReviewed))}</span>` : ""}
        ${src ? `<span>Fuente: ${esc(src)}</span>` : ""}
      </div>
      ${room.status === "pendiente" ? `<p class="notice notice--pending">${icon("hourglass", { size: 16 })}Esta información está pendiente de revisión.</p>` : ""}

      <section class="block" aria-labelledby="sched-title">
        <h2 class="block__title" id="sched-title">Programación</h2>
        <div id="room-schedule" data-room="${esc(room.slug)}">${roomSchedule({ room, date, today, occurrences, countFor, now })}</div>
      </section>

      ${teamBlock(room)}
      ${locationBlock(room)}
      ${servicesBlock(room)}

      <section class="block" aria-labelledby="fix-title">
        <h2 class="block__title" id="fix-title">¿Algo no es correcto?</h2>
        <p class="block__lead">Las correcciones llegan al equipo editorial de VOSS e incluyen el establecimiento y la fecha seleccionada.</p>
        <div class="actions">
          ${contactAction({ key: "correction", values: { sala: room.name, fecha: dateText }, label: "Reportar una corrección", iconName: "flag" })}
          ${contactAction({ key: "update", values: { sala: room.name }, label: "Comunicar una actualización", iconName: "pencil" })}
        </div>
      </section>
    </div>
  </article>`;
}
