/*
  Agenda filters: state helpers, the bottom-sheet form and the
  active-filter summary. Filters persist (sessionStorage) across views.
*/
import { icon } from "./icons.js";
import { esc } from "../utilities/text.js";
import { STATUS, VERIFICATION_KEYS } from "../utilities/status.js";
import { CATEGORIES, MODALITIES } from "../data/catalog.js";
import { addDays, relativeDayLabel, weekdayShort, parseISODate } from "../utilities/time.js";

export const emptyFilters = () => ({ category: "todo", districts: [], modalities: [], verifications: [] });

export function activeCount(f) {
  return (f.category !== "todo" ? 1 : 0) + f.districts.length + f.modalities.length + f.verifications.length;
}

/** Number of secondary (sheet-only) filters, shown on the "Filtros" chip. */
export const secondaryCount = (f) => f.districts.length + f.modalities.length + f.verifications.length;

export function applyFilters(occurrences, f) {
  return occurrences.filter(
    (o) =>
      (f.category === "todo" || o.category === f.category) &&
      (!f.districts.length || f.districts.includes(o.room.district)) &&
      (!f.modalities.length || f.modalities.includes(o.modality)) &&
      (!f.verifications.length || f.verifications.includes(o.verification))
  );
}

function chip({ type, name, value, label, checked }) {
  return `<label class="chip--check"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? " checked" : ""}><span>${esc(label)}</span></label>`;
}

/** Form body of the filters sheet. */
export function filtersForm({ draft, date, today, districts, modalities }) {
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
      <legend class="fgroup__title">Categoría</legend>
      <div class="chips chips--wrap">
        ${chip({ type: "radio", name: "category", value: "todo", label: "Todo", checked: draft.category === "todo" })}
        ${Object.entries(CATEGORIES).map(([k, v]) => chip({ type: "radio", name: "category", value: k, label: k === "torneo" ? "Torneos" : v, checked: draft.category === k })).join("")}
      </div>
    </fieldset>
    <fieldset class="fgroup">
      <legend class="fgroup__title">Distrito</legend>
      <div class="chips chips--wrap">
        ${districts.map((d) => chip({ type: "checkbox", name: "districts", value: d, label: d, checked: draft.districts.includes(d) })).join("")}
      </div>
    </fieldset>
    <fieldset class="fgroup">
      <legend class="fgroup__title">Modalidad</legend>
      <div class="chips chips--wrap">
        ${modalities.map((m) => chip({ type: "checkbox", name: "modalities", value: m, label: MODALITIES[m] || m, checked: draft.modalities.includes(m) })).join("")}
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
      category: fd.get("category") || "todo",
      districts: fd.getAll("districts"),
      modalities: fd.getAll("modalities"),
      verifications: fd.getAll("verifications"),
    },
  };
}

/** Removable pills summarising active secondary filters. */
export function activeFiltersBar(f) {
  const pills = [
    ...f.districts.map((v) => ({ group: "districts", v, label: v })),
    ...f.modalities.map((v) => ({ group: "modalities", v, label: MODALITIES[v] || v })),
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
