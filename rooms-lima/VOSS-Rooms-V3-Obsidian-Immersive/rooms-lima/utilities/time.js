/*
  Calendar and clock helpers, always evaluated in the city's time zone
  (America/Lima), never in the device's zone or locale.

  Dates are handled as civil ISO strings "YYYY-MM-DD"; times as "HH:MM".
  Spanish names are hard-coded so output never depends on device locale.
*/
import { config } from "../data/config.js";

const TZ = config.city.timeZone;
const FALLBACK_OFFSET = config.city.fallbackUtcOffsetMinutes;

const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const WEEKDAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

let formatter = null;
try {
  formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
} catch {
  formatter = null; // very old in-app browsers: use the fixed offset
}

const pad = (n) => String(n).padStart(2, "0");

/** Wall-clock parts in Lima for an instant. */
export function zonedParts(date = new Date()) {
  if (formatter) {
    const parts = {};
    for (const p of formatter.formatToParts(date)) parts[p.type] = p.value;
    return {
      year: +parts.year,
      month: +parts.month,
      day: +parts.day,
      hour: +parts.hour % 24,
      minute: +parts.minute,
      second: +parts.second,
    };
  }
  const shifted = new Date(date.getTime() + FALLBACK_OFFSET * 60000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

/** UTC offset of Lima (minutes) at a given instant. */
function offsetAt(date) {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

export function toISODate(y, m, d) {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function parseISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

export function isValidISODate(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const { y, m, d } = parseISODate(iso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Today's civil date in Lima. */
export function todayISO(now = new Date()) {
  const p = zonedParts(now);
  return toISODate(p.year, p.month, p.day);
}

/** Instant (Date) for a Lima civil date + "HH:MM". */
export function toInstant(iso, hhmm = "00:00") {
  const { y, m, d } = parseISODate(iso);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offset = offsetAt(new Date(guess));
  return new Date(guess - offset * 60000);
}

export function addDays(iso, n) {
  const { y, m, d } = parseISODate(iso);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return toISODate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addMonths(iso, n) {
  const { y, m } = parseISODate(iso);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return toISODate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 1);
}

/** ISO weekday: 1 = lunes … 7 = domingo. */
export function isoWeekday(iso) {
  const { y, m, d } = parseISODate(iso);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return wd === 0 ? 7 : wd;
}

export function startOfWeek(iso) {
  return addDays(iso, 1 - isoWeekday(iso));
}

export function weekDates(iso) {
  const start = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function diffDays(a, b) {
  const pa = parseISODate(a);
  const pb = parseISODate(b);
  return Math.round((Date.UTC(pa.y, pa.m - 1, pa.d) - Date.UTC(pb.y, pb.m - 1, pb.d)) / 86400000);
}

/** Weeks (Monday first) covering the month of `iso`, padded with adjacent days. */
export function monthMatrix(iso) {
  const { y, m } = parseISODate(iso);
  const first = toISODate(y, m, 1);
  let cursor = startOfWeek(first);
  const weeks = [];
  do {
    const week = Array.from({ length: 7 }, (_, i) => addDays(cursor, i));
    weeks.push(week);
    cursor = addDays(cursor, 7);
  } while (parseISODate(cursor).m === m && parseISODate(cursor).y === y);
  return weeks;
}

/* ---------- Spanish formatting ---------- */

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const weekdayShort = (iso) => WEEKDAYS_SHORT[isoWeekday(iso) - 1];
export const weekdayLong = (iso) => WEEKDAYS[isoWeekday(iso) - 1];
export const monthName = (m) => MONTHS[m - 1];

/** "Martes 15 de diciembre" (+ " de 2027" when not the current year). */
export function formatLongDate(iso, today) {
  const { y, m, d } = parseISODate(iso);
  const sameYear = today ? parseISODate(today).y === y : true;
  return `${cap(weekdayLong(iso))} ${d} de ${MONTHS[m - 1]}${sameYear ? "" : ` de ${y}`}`;
}

/** "martes 15 de diciembre de 2026" — used in messages. */
export function formatFullDate(iso) {
  const { y, m, d } = parseISODate(iso);
  return `${weekdayLong(iso)} ${d} de ${MONTHS[m - 1]} de ${y}`;
}

/** "15 de diciembre de 2026" */
export function formatPlainDate(iso) {
  const { y, m, d } = parseISODate(iso);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

export function formatMonthYear(iso) {
  const { y, m } = parseISODate(iso);
  return `${cap(MONTHS[m - 1])} ${y}`;
}

/** "Hoy" | "Mañana" | "Ayer" | "Jueves" */
export function relativeDayLabel(iso, today) {
  const diff = diffDays(iso, today);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  if (diff === -1) return "Ayer";
  return cap(weekdayLong(iso));
}

/** "HH:MM" in Lima for an instant. */
export function formatClock(date) {
  const p = zonedParts(date);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** Compact timestamp relative to now: "hoy 14:32", "ayer 09:10", "12 dic 18:20". */
export function formatStamp(date, now = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const p = zonedParts(date);
  const iso = toISODate(p.year, p.month, p.day);
  const today = todayISO(now);
  const diff = diffDays(iso, today);
  const clock = `${pad(p.hour)}:${pad(p.minute)}`;
  if (diff === 0) return `hoy ${clock}`;
  if (diff === -1) return `ayer ${clock}`;
  const sameYear = parseISODate(today).y === p.year;
  return `${p.day} ${MONTHS_SHORT[p.month - 1]}${sameYear ? "" : ` ${p.year}`} ${clock}`;
}

/** Day part used to group the agenda. */
export function dayPart(hhmm) {
  const h = Number(hhmm.slice(0, 2));
  if (h < 12) return "manana";
  if (h < 19) return "tarde";
  return "noche";
}

export const DAY_PART_LABEL = { manana: "Mañana", tarde: "Tarde", noche: "Noche" };
