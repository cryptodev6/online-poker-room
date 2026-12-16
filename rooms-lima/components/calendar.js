/* Week strip and month calendar. Pure render functions; events are delegated in app.js. */
import { icon } from "./icons.js";
import { esc } from "../utilities/text.js";
import {
  addDays,
  formatMonthYear,
  monthMatrix,
  parseISODate,
  weekDates,
  weekdayLong,
  weekdayShort,
  monthName,
} from "../utilities/time.js";

function dayLabel(iso, today, count) {
  const { d, m } = parseISODate(iso);
  const parts = [`${weekdayLong(iso)} ${d} de ${monthName(m)}`];
  if (iso === today) parts.push("hoy");
  if (count === 0) parts.push("sin horarios publicados");
  else if (count) parts.push(`${count} ${count === 1 ? "horario" : "horarios"}`);
  return parts.join(", ");
}

/**
 * Seven-day selector (Monday to Sunday) containing `selected`.
 * `countFor(iso)` returns the number of published entries for a date.
 */
export function weekStrip({ selected, today, countFor, compact = false }) {
  const days = compact ? Array.from({ length: 7 }, (_, i) => addDays(selected, i - 3)) : weekDates(selected);
  return `<ol class="week${compact ? " week--compact" : ""}" role="list">${days
    .map((iso) => {
      const count = countFor(iso);
      const cls = ["day", iso === selected && "is-selected", iso === today && "is-today", count === 0 && "is-empty"]
        .filter(Boolean)
        .join(" ");
      return `<li><button type="button" class="${cls}" data-date="${iso}" aria-pressed="${iso === selected}" aria-label="${esc(dayLabel(iso, today, count))}">
        <span class="day__dow" aria-hidden="true">${iso === today ? "Hoy" : weekdayShort(iso)}</span>
        <span class="day__num" aria-hidden="true">${parseISODate(iso).d}</span>
        <span class="day__mark" aria-hidden="true"></span>
      </button></li>`;
    })
    .join("")}</ol>`;
}

/**
 * Month grid with roving focus. `month` is any ISO date inside the month shown.
 */
export function monthCalendar({ month, selected, today, countFor, focusDate }) {
  const { m, y } = parseISODate(month);
  const weeks = monthMatrix(month);
  const inMonth = (iso) => {
    const p = parseISODate(iso);
    return p.m === m && p.y === y;
  };
  const tabTarget = [focusDate, selected, today].find((iso) => iso && inMonth(iso)) || `${y}-${String(m).padStart(2, "0")}-01`;
  const head = ["L", "M", "X", "J", "V", "S", "D"];
  const full = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

  return `<div class="month" data-month="${month}">
    <div class="month__head">
      <button type="button" class="icon-btn" data-action="month-prev" aria-label="Mes anterior">${icon("chevronLeft")}</button>
      <p class="month__title" aria-live="polite">${formatMonthYear(month)}</p>
      <button type="button" class="icon-btn" data-action="month-next" aria-label="Mes siguiente">${icon("chevronRight")}</button>
    </div>
    <table class="month__grid" role="grid" aria-label="${formatMonthYear(month)}">
      <thead><tr>${head.map((h, i) => `<th scope="col" abbr="${full[i]}"><span aria-hidden="true">${h}</span><span class="sr-only">${full[i]}</span></th>`).join("")}</tr></thead>
      <tbody>${weeks
        .map(
          (week) =>
            `<tr>${week
              .map((iso) => {
                const count = countFor(iso);
                const cls = [
                  "mday",
                  !inMonth(iso) && "is-outside",
                  iso === today && "is-today",
                  iso === selected && "is-selected",
                  count > 0 && "has-entries",
                ]
                  .filter(Boolean)
                  .join(" ");
                return `<td role="gridcell" aria-selected="${iso === selected}"><button type="button" class="${cls}" data-date="${iso}" tabindex="${iso === tabTarget ? 0 : -1}" aria-label="${esc(dayLabel(iso, today, count))}">${parseISODate(iso).d}</button></td>`;
              })
              .join("")}</tr>`
        )
        .join("")}</tbody>
    </table>
    <div class="month__foot">
      <span class="month__legend"><span class="mday-dot" aria-hidden="true"></span>Con horarios publicados</span>
      <button type="button" class="btn btn--ghost btn--sm" data-action="month-today">${icon("rotate", { size: 16 })}Ir a hoy</button>
    </div>
  </div>`;
}
