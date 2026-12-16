/*
  Agenda filters: state helpers, the quick game chips, the bottom-sheet
  form and the active-filter summary. Filters persist (sessionStorage).

  Every entry is a cash game, so there is no category filter. Games are
  multi-select: an entry matches when it offers ANY selected modality.
  Double Board is a format feature, combined with AND: selecting it keeps
  only Double Board entries (of the selected modalities, if any).
*/
import { icon } from "./icons.js";
import { esc } from "../utilities/text.js";
import { STATUS, VERIFICATION_KEYS } from "../utilities/status.js";
import { MODALITIES, MODALITIES_LONG, DOUBLE_BOARD } from "../data/catalog.js";
import { addDays, relativeDayLabel, weekdayShort, parseISODate } from "../utilities/time.js";

export const emptyFilters = () => ({ modalities: [], doubleBoard: false, districts: [], verifications: [] });

/** Sanitise filters restored from storage (older versions used other keys). */
export function normalizeFilters(f) {
  const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  return {
    modalities: list(f && f.modalities).filter((m) => MODALITIES[m]),
    doubleBoard: Boolean(f && f.doubleBoard),
    districts: list(f && f.districts),
    verifications: list(f && f.verifications),
  };
}

export const gameCount = (f) => f.modalities.length + (f.doubleBoard ? 1 : 0);

export function activeCount(f) {
  return gameCount(f) + f.districts.length + f.verifications.length;
}

/** Number of secondary (sheet-only) filters, shown on the "Filtros" button. */
export const secondaryCount = (f) => f.districts.length + f.verifications.length;

export function applyFilters(occurrences, f) {
  return occurrences.filter(
    (o) =>
      (!f.modalities.length || o.modalities.some((m) => f.modalities.includes(m))) &&
      (!f.doubleBoard || o.doubleBoard) &&
      (!f.districts.length || f.districts.includes(o.room.district)) &&
      (!f.verifications.length || f.verifications.includes(o.verification))
  );
}

/** Quick game chips shown above the agenda (multi-select toggles). */
export function quickChips(f, { modalities, hasDoubleBoard }) {
  const all = !gameCount(f);
  const chips = [
    `<button type="button" class="chip" data-action="games-all" aria-pressed="${all}">Todas</button>`,
    ...modalities.map(
      (m) =>
        `<button type="button" class="chip" data-action="game" data-value="${esc(m)}" aria-pressed="${f.modalities.includes(m)}" title="${esc(MODALITIES_LONG[m] || m)}">${esc(MODALITIES[m] || m)}</button>`
    ),
  ];
  if (hasDoubleBoard) {
    chips.push(
      `<button type="button" class="chip chip--feature" data-action="double-board" aria-pressed="${f.doubleBoard}" title="${esc(DOUBLE_BOARD.long)}">${icon("layers", { size: 14 })}${esc(DOUBLE_BOARD.label)}</button>`
    );
  }
  return chips.join("");
}

function chip({ type, name, value, label, checked, title = "" }) {
  return `<label class="chip--check"${title ? ` title="${esc(title)}"` : ""}><input type="${type}" name="${name}" value="${esc(value)}"${checked ? " checked" : ""}><span>${esc(label)}</span></label>`;
}

/** Form body of the filters sheet. */
export function filtersForm({ draft, date, today, districts, modalities, hasDoubleBoard }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const dayLabel = (iso) => {
    const rel = relativeDayLabel(iso, today);
    return rel === "Hoy" || rel === "Mañana" ? rel : `${weekdayShort(iso)} ${parseISODate(iso).d}`;
  };
  return `
    <fieldset class="fgroup">
      <legend class="fgroup__title">Fecha</legend>
      <div class="chips chips--wrap">
        ${days.map((iso) => chip({ type: "radio", name: "date", value: iso, label: dayLabel(iso), checked: iso === date })).join("")}
      </div>
      <label class="date-field">
        <span>Otra fecha</span>
        <input type="date" name="dateOther" value="${days.includes(date) ? "" : date}">
      </label>
    </fieldset>
    <fieldset class="fgroup">
      <legend class="fgroup__title">Modalidad</legend>
      <div class="chips chips--wrap">
        ${modalities.map((m) => chip({ type: "checkbox", name: "modalities", value: m, label: MODALITIES[m] || m, title: MODALITIES_LONG[m], checked: draft.modalities.includes(m) })).join("")}
      </div>
    </fieldset>
    ${
      hasDoubleBoard
        ? `<fieldset class="fgroup">
      <legend class="fgroup__title">Formato</legend>
      <div class="chips chips--wrap">
        ${chip({ type: "checkbox", name: "doubleBoard", value: "1", label: DOUBLE_BOARD.label, title: DOUBLE_BOARD.long, checked: draft.doubleBoard })}
      </div>
    </fieldset>`
        : ""
    }
    <fieldset class="fgroup">
      <legend class="fgroup__title">Distrito</legend>
      <div class="chips chips--wrap">
        ${districts.map((d) => chip({ type: "checkbox", name: "districts", value: d, label: d, checked: draft.districts.includes(d) })).join("")}
      </div>
    </fieldset>
    <fieldset class="fgroup">
      <legend class="fgroup__title">Estado de verificación</legend>
      <div class="chips chips--wrap">
        ${VERIFICATION_KEYS.map((k) => chip({ type: "checkbox", name: "verifications", value: k, label: STATUS[k].label, checked: draft.verifications.includes(k) })).join("")}
      </div>
    </fieldset>`;
}

/** Read a FormData into a filter object + date. */
export function readForm(form, fallbackDate) {
  const fd = new FormData(form);
  const other = fd.get("dateOther");
  return {
    date: other || fd.get("date") || fallbackDate,
    filters: {
      modalities: fd.getAll("modalities"),
      doubleBoard: fd.get("doubleBoard") === "1",
      districts: fd.getAll("districts"),
      verifications: fd.getAll("verifications"),
    },
  };
}

/** Removable pills summarising active sheet-only filters (games show in the quick row). */
export function activeFiltersBar(f) {
  const pills = [
    ...f.districts.map((v) => ({ group: "districts", v, label: v })),
    ...f.verifications.map((v) => ({ group: "verifications", v, label: STATUS[v] ? STATUS[v].label : v })),
  ];
  if (!pills.length) return "";
  return `<div class="active-filters" role="group" aria-label="Filtros activos">
    ${pills
      .map(
        (p) => `<button type="button" class="pill pill--active" data-action="remove-filter" data-group="${p.group}" data-value="${esc(p.v)}" aria-label="Quitar filtro ${esc(p.label)}">${esc(p.label)}${icon("x", { size: 14 })}</button>`
      )
      .join("")}
    <button type="button" class="link-btn" data-action="clear-filters">Limpiar</button>
  </div>`;
}
