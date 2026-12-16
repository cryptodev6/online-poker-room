import { immersive,navigate } from "./components/immersive.js";
/*
  Directorio de mesas presenciales — application shell.
  Hash routes (no server rewrites needed):
    #/                 Agenda (default)
    #/salas            Directory
    #/sala/<slug>      Room page   (?fecha=YYYY-MM-DD optional)
    #/mas              More
*/
import { config } from "./data/config.js";
import { icon } from "./components/icons.js";
import { emptyState } from "./components/ui.js";
import { weekStrip, monthCalendar } from "./components/calendar.js";
import { agendaList } from "./components/agenda.js";
import { roomCard, roomDetail, roomNotFound, roomSchedule } from "./components/rooms.js";
import { carousel, mountCarousels } from "./components/carousel.js";
import { createSheet } from "./components/sheet.js";
import { morePage } from "./components/more.js";
import { initGlass } from "./components/glass.js";
import {
  emptyFilters,
  normalizeFilters,
  quickChips,
  applyFilters,
  activeCount,
  secondaryCount,
  filtersForm,
  readForm,
  activeFiltersBar,
} from "./components/filters.js";
import {
  todayISO,
  addDays,
  addMonths,
  diffDays,
  formatLongDate,
  relativeDayLabel,
  isValidISODate,
  parseISODate,

} from "./utilities/time.js";
import { resolveStatus } from "./utilities/status.js";
import { esc, plural } from "./utilities/text.js";

const $ = (sel, root = document) => root.querySelector(sel);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STORAGE_KEY = "voss-rooms:lima:v2";
const BASE_TITLE = `${config.naming.title} | ${config.naming.brand}`;

const views = {
  agenda: $("#view-agenda"),
  salas: $("#view-salas"),
  sala: $("#view-sala"),
  mas: $("#view-mas"),
};

const state = {
  now: new Date(),
  today: "",
  date: "",
  filters: emptyFilters(),
  query: "",
  district: "",
  roomDate: "",
  room: null,
  route: null,
  calMonth: { sheet: "", aside: "" },
  built: { agenda: false, salas: false, mas: false },
  depth: 0,
};

let store = null;

/* ---------- persistence ---------- */

function loadPrefs() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (!saved) return;
    if (saved.filters) state.filters = normalizeFilters(saved.filters);
    if (saved.setOn === state.today && isValidISODate(saved.date)) state.date = saved.date;
    if (typeof saved.query === "string") state.query = saved.query;
    if (typeof saved.district === "string") state.district = saved.district;
  } catch {
    /* storage unavailable (private mode / in-app browsers): keep defaults */
  }
}

function savePrefs() {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ date: state.date, setOn: state.today, filters: state.filters, query: state.query, district: state.district })
    );
  } catch {
    /* ignore */
  }
}

/* ---------- data helpers ---------- */

const countCache = new Map();
function countFor(iso) {
  if (!countCache.has(iso)) countCache.set(iso, store.occurrencesFor(iso).length);
  return countCache.get(iso);
}

function withStatus(list) {
  return list.map((o) => ({ ...o, status: resolveStatus(o, store.updates, state.now, state.today) }));
}

function agendaItems(date = state.date, filters = state.filters) {
  return applyFilters(store.occurrencesFor(date), filters);
}

/* ---------- AGENDA ---------- */

function buildAgenda() {
  views.agenda.innerHTML = `<div class="page agenda-layout">
    <div class="agenda-main">
      <div class="dayhead">
        <div class="dayhead__text" id="agenda-dayhead"></div>
        <div class="dayhead__actions">
          <button type="button" class="btn btn--ghost btn--sm" data-action="go-today" id="btn-today" hidden>${icon("rotate", { size: 16 })}Hoy</button>
          <button type="button" class="icon-btn" data-action="week-prev" aria-label="Semana anterior">${icon("chevronLeft")}</button>
          <button type="button" class="icon-btn" data-action="week-next" aria-label="Semana siguiente">${icon("chevronRight")}</button>
        </div>
      </div>
      <div class="week-wrap" id="agenda-week" role="group" aria-label="Seleccionar día de la semana"></div>
      <div class="quick" role="toolbar" aria-label="Filtrar agenda" id="agenda-quick"></div>
      <div id="agenda-active"></div>
      <p class="agenda-summary" id="agenda-summary" aria-live="polite"></p>
      <div class="agenda-list" id="agenda-list"></div>
    </div>
    <aside class="agenda-aside" aria-label="Calendario mensual">
      <div class="panel" data-cal="aside" id="aside-cal"></div>
      <div class="panel panel--legend">
        <p class="panel__title">Sobre los estados</p>
        <p class="panel__text">«Inicio previsto» solo indica que llegó la hora anunciada. Solo «Actividad confirmada» refleja una confirmación reciente, y caduca automáticamente.</p>
        <a class="link-btn" href="#/mas">Cómo verificamos la información ${icon("chevronRight", { size: 14 })}</a>
      </div>
    </aside>
  </div>`;
  state.built.agenda = true;
  bindWeekSwipe($("#agenda-week"));
}

function renderAgenda({ direction = 0 } = {}) {
  if (!state.built.agenda) buildAgenda();
  const { date, today } = state;

  $("#agenda-dayhead").innerHTML = `<h1 class="dayhead__title" id="agenda-title" tabindex="-1">${esc(relativeDayLabel(date, today))}</h1>
    <p class="dayhead__date">${esc(formatLongDate(date, today))}</p>`;
  $("#btn-today").hidden = date === today;

  const weekEl = $("#agenda-week");
  const hadFocus = weekEl.contains(document.activeElement);
  weekEl.innerHTML = weekStrip({ selected: date, today, countFor });
  if (hadFocus) {
    const sel = weekEl.querySelector(".is-selected");
    if (sel) sel.focus({ preventScroll: true });
  }

  const f = state.filters;
  const sec = secondaryCount(f);
  const quick = $("#agenda-quick");
  const games = quick.querySelector(".quick__games");
  const keepScroll = games ? games.scrollLeft : 0;
  quick.innerHTML = `<div class="quick__games chips chips--scroll" role="group" aria-label="Modalidad">${quickChips(f, {
    modalities: store.modalitiesInUse,
    hasDoubleBoard: store.hasDoubleBoard,
  })}</div>` +
    `<button type="button" class="chip chip--filters${sec ? " has-active" : ""}" data-action="open-filters" aria-haspopup="dialog" aria-label="Filtros${sec ? `, ${sec} activos` : ""}">${icon("sliders", { size: 16 })}<span class="chip__label">Filtros</span>${sec ? `<span class="chip__count" aria-hidden="true">${sec}</span>` : ""}</button>`;
  quick.querySelector(".quick__games").scrollLeft = keepScroll;

  $("#agenda-active").innerHTML = activeFiltersBar(f);

  renderAgendaList(direction);
  renderMonth("aside");
}

function renderAgendaList(direction = 0) {
  const listEl = $("#agenda-list");
  if (!listEl) return;
  const all = store.occurrencesFor(state.date);
  const items = withStatus(applyFilters(all, state.filters));
  const focusedHref = listEl.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;

  const summary = $("#agenda-summary");
  summary.innerHTML = `${items.length ? plural(items.length, "horario publicado", "horarios publicados") : "Sin horarios"}${
    activeCount(state.filters) && all.length !== items.length ? ` <span class="muted">de ${all.length}</span>` : ""
  }`;

  let html;
  if (!all.length) {
    html = emptyState({
      iconName: "calendar",
      title: "Aún no hay horarios publicados para esta fecha.",
      text: "Prueba con otro día o consulta el directorio de salas.",
      action: `<a class="btn btn--secondary" href="#/salas">${icon("building", { size: 18 })}<span>Ver salas</span></a>`,
    });
  } else if (!items.length) {
    html = emptyState({
      iconName: "sliders",
      title: "Prueba con otros filtros.",
      text: "Ningún horario de esta fecha coincide con los filtros activos.",
      action: `<button type="button" class="btn btn--secondary" data-action="clear-filters">${icon("x", { size: 18 })}<span>Limpiar filtros</span></button>`,
    });
  } else {
    html = agendaList(items, { groupThreshold: config.groupThreshold });
  }

  listEl.innerHTML = html;
  if (direction && !reducedMotion()) {
    listEl.classList.remove("swap-left", "swap-right");
    void listEl.offsetWidth;
    listEl.classList.add(direction > 0 ? "swap-left" : "swap-right");
  }
  if (focusedHref) {
    const again = listEl.querySelector(`a[href="${CSS.escape(focusedHref)}"]`);
    if (again) again.focus({ preventScroll: true });
  }
}

function setDate(iso, { save = true } = {}) {
  if (!isValidISODate(iso) || iso === state.date) return;
  const direction = Math.sign(diffDays(iso, state.date));
  state.date = iso;
  if (save) savePrefs();
  if (state.built.agenda) renderAgenda({ direction });
}

function bindWeekSwipe(el) {
  let x0 = 0;
  let y0 = 0;
  let tracking = false;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    tracking = true;
    x0 = e.clientX;
    y0 = e.clientY;
  });
  el.addEventListener("pointerup", (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) setDate(addDays(state.date, dx < 0 ? 7 : -7));
  });
  el.addEventListener("pointercancel", () => (tracking = false));
}

/* ---------- MONTH CALENDAR (sheet + desktop aside) ---------- */

function renderMonth(where, focusDate) {
  const host = where === "sheet" ? $("#calendar-body") : $("#aside-cal");
  if (!host) return;
  if (!state.calMonth[where]) state.calMonth[where] = state.date;
  host.dataset.cal = where;
  host.innerHTML = monthCalendar({
    month: state.calMonth[where],
    selected: state.date,
    today: state.today,
    countFor,
    focusDate,
  });
  if (focusDate) {
    const btn = host.querySelector(`[data-date="${focusDate}"]`);
    if (btn) btn.focus();
  }
}

function moveMonthFocus(where, from, delta) {
  const target = typeof delta === "number" ? addDays(from, delta) : delta;
  const a = parseISODate(target);
  const m = parseISODate(state.calMonth[where]);
  if (a.m !== m.m || a.y !== m.y) state.calMonth[where] = target;
  renderMonth(where, target);
}

/* ---------- SALAS ---------- */

function buildSalas() {
  const n = store.rooms.length;
  const d = store.districts.length;
  views.salas.innerHTML = `<div class="page">
    <header class="page-head">
      <h1 class="page-head__title" id="salas-title" tabindex="-1">Salas de Lima</h1>
      <p class="page-head__sub">${plural(n, "establecimiento", "establecimientos")} en ${plural(d, "distrito", "distritos")} de Lima</p>
    </header>
    <div class="search" role="search">
      ${icon("search", { size: 18, className: "search__icon" })}
      <label class="sr-only" for="room-search">Buscar sala o distrito</label>
      <input id="room-search" class="search__input" type="search" placeholder="Buscar sala o distrito" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(state.query)}">
      <button type="button" class="search__clear icon-btn" data-action="clear-search" aria-label="Borrar búsqueda"${state.query ? "" : " hidden"}>${icon("x", { size: 18 })}</button>
    </div>
    <div class="chips chips--scroll" role="group" aria-label="Filtrar por distrito" id="district-chips"></div>
    <p class="results-count" id="salas-count" aria-live="polite"></p>
    <div id="salas-results"></div>
  </div>`;
  state.built.salas = true;
}

function renderSalas() {
  if (!state.built.salas) buildSalas();
  if (state.district && !store.districts.includes(state.district)) state.district = "";
  $("#district-chips").innerHTML = ["", ...store.districts]
    .map((d) => `<button type="button" class="chip" data-action="district" data-value="${esc(d)}" aria-pressed="${state.district === d}">${d ? esc(d) : "Todos"}</button>`)
    .join("");
  renderSalasResults();
}

function renderSalasResults() {
  if (!store.rooms.length) {
    $("#salas-results").innerHTML = emptyState({
      iconName: "building",
      title: "Aún no hay establecimientos publicados.",
      text: "El directorio se está preparando. Si representas a un establecimiento, puedes solicitar su incorporación.",
      action: `<a class="btn btn--secondary" href="#/mas">${icon("plusCircle", { size: 18 })}<span>Incorporar un establecimiento</span></a>`,
    });
    return;
  }
  const results = store.searchRooms(state.query, state.district);
  $("#salas-count").textContent = results.length === store.rooms.length ? "" : plural(results.length, "resultado", "resultados");
  $(".search__clear").hidden = !state.query;
  $("#salas-results").innerHTML = results.length
    ? `<ul class="room-grid" role="list">${results.map((r, i) => roomCard(r, { eager: i === 0 })).join("")}</ul>`
    : emptyState({
        iconName: "search",
        title: state.query ? "No encontramos establecimientos con ese nombre." : "Prueba con otros filtros.",
        text: state.query && state.district ? "Prueba con otros filtros o busca en todos los distritos." : "Revisa la ortografía o busca por distrito.",
        action: `<button type="button" class="btn btn--secondary" data-action="reset-search">${icon("x", { size: 18 })}<span>Limpiar búsqueda</span></button>`,
      });
}

/* ---------- SALA (detail) ---------- */

function renderSala(slug, fecha) {
  const room = store.roomsBySlug.get(slug);
  state.room = room || null;
  if (!room) {
    views.sala.innerHTML = roomNotFound();
    document.title = `Establecimiento no encontrado | ${config.naming.title}`;
    return;
  }
  state.roomDate = isValidISODate(fecha) ? fecha : state.date;
  const occurrences = withStatus(store.occurrencesFor(state.roomDate).filter((o) => o.roomId === room.id));
  views.sala.innerHTML = roomDetail({
    room,
    date: state.roomDate,
    today: state.today,
    occurrences,
    countFor: (iso) => store.occurrencesFor(iso).filter((o) => o.roomId === room.id).length,
    now: state.now,
  });
  mountCarousels(views.sala, { reducedMotion });
  document.title = `${room.name} · ${room.district} | ${config.naming.title}`;
}

function renderRoomSchedule(direction = 0) {
  const host = $("#room-schedule");
  if (!host || !state.room) return;
  const room = state.room;
  const hadFocus = host.contains(document.activeElement);
  host.innerHTML = roomSchedule({
    room,
    date: state.roomDate,
    today: state.today,
    occurrences: withStatus(store.occurrencesFor(state.roomDate).filter((o) => o.roomId === room.id)),
    countFor: (iso) => store.occurrencesFor(iso).filter((o) => o.roomId === room.id).length,
    now: state.now,
  });
  if (hadFocus) host.querySelector(".is-selected")?.focus({ preventScroll: true });
  if (direction && !reducedMotion()) {
    const list = host.querySelector(".scheds, .empty");
    list?.classList.add(direction > 0 ? "swap-left" : "swap-right");
  }
  // keep the URL in step without adding history entries
  history.replaceState(history.state, "", `#/sala/${encodeURIComponent(room.slug)}?fecha=${state.roomDate}`);
}

/* ---------- MÁS ---------- */

function renderMas() {
  if (state.built.mas) return;
  views.mas.innerHTML = morePage({ hasDemo: store.hasDemo, roomCount: store.rooms.length });
  state.built.mas = true;
}

/* ---------- ROUTER ---------- */

function parseRoute() {
  const hash = location.hash || "#/";
  if (!hash.startsWith("#/")) return null; // e.g. skip link "#main"
  const [path, query = ""] = hash.slice(2).split("?");
  const params = new URLSearchParams(query);
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return { name: "agenda", key: "agenda" };
  if (parts[0] === "salas") return { name: "salas", key: "salas" };
  if (parts[0] === "mas") return { name: "mas", key: "mas" };
  if (parts[0] === "sala" && parts[1]) {
    const slug = decodeURIComponent(parts[1]);
    return { name: "sala", key: `sala:${slug}`, slug, fecha: params.get("fecha") };
  }
  return { name: "agenda", key: "agenda" };
}

const tabScroll = new Map();

function route({ initial = false } = {}) {
  let r = parseRoute();
  if (!r) {
    if (!initial) return; // in-page anchors such as the skip link
    history.replaceState(null, "", "#/");
    r = { name: "agenda", key: "agenda" };
  }
  // A route change (e.g. the back gesture) dismisses any open sheet.
  [filterSheet, calendarSheet, lightbox].forEach((s) => s && s.isOpen && s.close());

  const prev = state.route;
  if (prev && ["agenda", "salas", "mas"].includes(prev.name)) tabScroll.set(prev.name, window.scrollY);

  // History bookkeeping (depth + scroll per entry) for the back gesture.
  const hs = history.state;
  const returning = hs && typeof hs.depth === "number";
  if (returning) state.depth = hs.depth;
  else {
    state.depth = initial ? 0 : state.depth + 1;
    history.replaceState({ depth: state.depth, scroll: 0 }, "");
  }

  const sameRoom = prev && prev.name === "sala" && r.name === "sala" && prev.slug === r.slug;
  if (r.name === "agenda") renderAgenda();
  if (r.name === "salas") renderSalas();
  if (r.name === "mas") renderMas();
  if (r.name === "sala" && !sameRoom) renderSala(r.slug, r.fecha);
  if (r.name !== "sala") document.title = BASE_TITLE;

  for (const [name, el] of Object.entries(views)) {
    const active = name === r.name;
    if (el.hidden === !active) continue;
    el.hidden = !active;
    if (active && !initial && !reducedMotion()) {
      el.classList.remove("view-enter", "view-enter--detail");
      void el.offsetWidth;
      el.classList.add(r.name === "sala" ? "view-enter--detail" : "view-enter");
    }
  }
  document.querySelectorAll("[data-tab]").forEach((a) => {
    const on = a.dataset.tab === (r.name === "sala" ? "salas" : r.name);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.body.dataset.route = r.name;
  state.route = r;

  if (sameRoom) return;
  const y = returning ? hs.scroll || 0 : tabScroll.get(r.name) || 0;
  window.scrollTo(0, r.name === "sala" && !returning ? 0 : y);

  if (!initial) {
    const heading = views[r.name].querySelector("h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  }
}

let scrollTimer = 0;
window.addEventListener(
  "scroll",
  () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (history.state && typeof history.state.depth === "number") {
        history.replaceState({ ...history.state, scroll: window.scrollY }, "");
      }
    }, 120);
  },
  { passive: true }
);

/* ---------- SHEETS ---------- */

let filterSheet;
let calendarSheet;
let lightbox;
let draftDate = "";

function renderFiltersForm(draft) {
  $("#filters-body").innerHTML = filtersForm({
    draft,
    date: draftDate,
    today: state.today,
    districts: store.districts,
    modalities: store.modalitiesInUse,
    hasDoubleBoard: store.hasDoubleBoard,
  });
  updateFilterCount();
}

function updateFilterCount() {
  const { date, filters } = readForm($("#filters-form"), draftDate);
  const n = isValidISODate(date) ? agendaItems(date, filters).length : 0;
  const btn = $("#filters-apply");
  btn.textContent = n ? `Mostrar ${plural(n, "resultado", "resultados")}` : "Sin resultados · aplicar";
}

function openFilters(trigger) {
  draftDate = state.date;
  renderFiltersForm(state.filters);
  filterSheet.open(trigger);
}

function openLightbox(trigger) {
  const room = state.room;
  if (!room) return;
  const photos = [room.cover, ...(room.gallery || [])].filter(Boolean);
  const hero = trigger.closest("[data-carousel]");
  const start = hero ? Number(hero.dataset.index) || 0 : 0;
  $("#lightbox-body").innerHTML = carousel(photos, room.name, { variant: "lightbox", start });
  lightbox.open(trigger);
  mountCarousels($("#lightbox"), { reducedMotion });
}

/* ---------- EVENTS ---------- */

/** Re-render after a quick game chip and keep focus on the same chip. */
function applyQuick(chip) {
  const sel = chip.dataset.value ? `[data-value="${CSS.escape(chip.dataset.value)}"]` : `[data-action="${chip.dataset.action}"]`;
  savePrefs();
  renderAgenda();
  $(`#agenda-quick ${sel}`)?.focus({ preventScroll: true });
}

function onClick(e) {
  const t = e.target.closest("[data-action], [data-date], a[href^='#/']");
  if (!t) return;

  // Tapping the active tab scrolls to the top.
  if (t.matches("[data-tab]") && t.getAttribute("aria-current") === "page" && state.route?.name === t.dataset.tab) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
    return;
  }

  const dateBtn = t.matches("[data-date]") ? t : null;
  if (dateBtn) {
    const iso = dateBtn.dataset.date;
    if (dateBtn.closest("#room-schedule")) {
      const dir = Math.sign(diffDays(iso, state.roomDate));
      state.roomDate = iso;
      renderRoomSchedule(dir);
      return;
    }
    const cal = dateBtn.closest("[data-cal]");
    if (cal && cal.dataset.cal === "sheet") {
      setDate(iso);
      calendarSheet.close();
      if (state.route?.name !== "agenda") location.hash = "#/";
      return;
    }
    setDate(iso);
    return;
  }

  const action = t.dataset.action;
  switch (action) {
    case "week-prev":
      return setDate(addDays(state.date, -7));
    case "week-next":
      return setDate(addDays(state.date, 7));
    case "go-today":
      return setDate(state.today);
    case "game": {
      const m = t.dataset.value;
      const list = state.filters.modalities;
      state.filters = { ...state.filters, modalities: list.includes(m) ? list.filter((x) => x !== m) : [...list, m] };
      return applyQuick(t);
    }
    case "double-board":
      state.filters = { ...state.filters, doubleBoard: !state.filters.doubleBoard };
      return applyQuick(t);
    case "games-all":
      state.filters = { ...state.filters, modalities: [], doubleBoard: false };
      return applyQuick(t);
    case "open-filters":
      return openFilters(t);
    case "remove-filter": {
      const g = t.dataset.group;
      state.filters = { ...state.filters, [g]: state.filters[g].filter((v) => v !== t.dataset.value) };
      savePrefs();
      renderAgenda();
      return $("#agenda-quick .chip--filters")?.focus();
    }
    case "clear-filters":
      state.filters = emptyFilters();
      savePrefs();
      renderAgenda();
      return $("#agenda-quick .chip")?.focus();
    case "filters-reset":
      return renderFiltersForm(emptyFilters());
    case "open-calendar":
      state.calMonth.sheet = state.date;
      renderMonth("sheet");
      return calendarSheet.open(t);
    case "month-prev":
    case "month-next": {
      const host = t.closest("[data-cal]");
      const where = host.dataset.cal;
      state.calMonth[where] = addMonths(state.calMonth[where], action === "month-next" ? 1 : -1);
      renderMonth(where);
      return host.querySelector(`[data-action="${action}"]`)?.focus();
    }
    case "month-today": {
      const where = t.closest("[data-cal]").dataset.cal;
      state.calMonth[where] = state.today;
      setDate(state.today);
      renderMonth(where, state.today);
      return;
    }
    case "district":
      state.district = t.dataset.value;
      savePrefs();
      renderSalas();
      return $(`#district-chips [data-value="${CSS.escape(state.district)}"]`)?.focus();
    case "clear-search":
      state.query = "";
      $("#room-search").value = "";
      savePrefs();
      renderSalasResults();
      return $("#room-search").focus();
    case "reset-search":
      state.query = "";
      state.district = "";
      $("#room-search").value = "";
      savePrefs();
      return renderSalas();
    case "back":
      e.preventDefault();
      if (state.depth > 0) history.back();
      else location.hash = "#/salas";
      return;
    case "open-lightbox":
      return openLightbox(t);
    default:
  }
}

function onKeydown(e) {
  const day = e.target.closest(".mday");
  if (!day) return;
  const where = day.closest("[data-cal]").dataset.cal;
  const iso = day.dataset.date;
  const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (moves[e.key] !== undefined) {
    e.preventDefault();
    moveMonthFocus(where, iso, moves[e.key]);
  } else if (e.key === "PageUp" || e.key === "PageDown") {
    e.preventDefault();
    const target = addMonths(iso, e.key === "PageDown" ? 1 : -1);
    const d = Math.min(parseISODate(iso).d, 28);
    moveMonthFocus(where, iso, `${target.slice(0, 8)}${String(d).padStart(2, "0")}`);
  }
}

function bindEvents() {
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKeydown);
  window.addEventListener("hashchange", () => navigate(() => route()));

  document.addEventListener("input", (e) => {
    if (e.target.id === "room-search") {
      state.query = e.target.value;
      savePrefs();
      renderSalasResults();
    }
  });

  const form = $("#filters-form");
  form.addEventListener("change", (e) => {
    if (e.target.name === "date") form.elements.dateOther.value = "";
    if (e.target.name === "dateOther" && e.target.value) {
      form.querySelectorAll('input[name="date"]').forEach((r) => (r.checked = false));
      draftDate = e.target.value;
    }
    updateFilterCount();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { date, filters } = readForm(form, state.date);
    state.filters = filters;
    savePrefs();
    if (isValidISODate(date) && date !== state.date) setDate(date);
    else renderAgenda();
    filterSheet.close();
  });

  // Broken images: fall back to typographic identity instead of a broken icon.
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const logo = img.closest(".logo");
      if (logo) {
        logo.classList.add("logo--fallback");
        logo.setAttribute("aria-hidden", "true");
        logo.textContent = img.dataset.fallback || "V";
        return;
      }
      if (img.classList.contains("photo")) {
        const frame = img.parentElement;
        img.remove();
        frame.querySelector(".tag--illustrative")?.remove();
        frame.insertAdjacentHTML(
          "afterbegin",
          `<div class="photo-fallback" role="img" aria-label="Fotografía no disponible"><span class="photo-fallback__note">${icon("image", { size: 14 })}Fotografía no disponible</span></div>`
        );
      }
    },
    true
  );

  const netbar = $("#netbar");
  const syncNet = () => (netbar.hidden = navigator.onLine !== false);
  window.addEventListener("online", syncNet);
  window.addEventListener("offline", syncNet);
  syncNet();

  // Lima clock: refresh time-based statuses and handle midnight rollover.
  const tick = () => {
    const now = new Date();
    const newToday = todayISO(now);
    const prevMinute = Math.floor(state.now.getTime() / 60000);
    state.now = now;
    if (newToday !== state.today) return rollover(newToday);
    if (Math.floor(now.getTime() / 60000) === prevMinute) return;
    if (state.route?.name === "agenda") renderAgendaList();
    if (state.route?.name === "sala") renderRoomSchedule();
  };
  setInterval(tick, 20000);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && tick());
}

async function rollover(newToday) {
  const wasToday = state.date === state.today;
  state.today = newToday;
  if (wasToday) state.date = newToday;
  store = await (await import("./utilities/store.js")).createStore({ today: state.today, now: state.now });
  countCache.clear();
  state.built.salas = false;
  state.built.mas = false;
  savePrefs();
  const r = state.route;
  state.route = null;
  if (r?.name === "sala") views.sala.innerHTML = "";
  route({ initial: true });
}

/* ---------- BOOT ---------- */

async function boot() {
  state.now = new Date();
  state.today = todayISO(state.now);
  state.date = state.today;
  loadPrefs();

  filterSheet = createSheet($("#sheet-filters"), { reducedMotion });
  calendarSheet = createSheet($("#sheet-calendar"), { reducedMotion });
  lightbox = createSheet($("#lightbox"), { reducedMotion });

  try {
    const { createStore } = await import("./utilities/store.js");
    store = await createStore({ today: state.today, now: state.now });
  } catch (err) {
    console.error("[Directorio]", err);
    views.agenda.innerHTML = `<div class="page page--narrow">${emptyState({
      iconName: "circleAlert",
      title: "No pudimos cargar la información.",
      text: "Comprueba tu conexión e inténtalo de nuevo.",
      action: `<button type="button" class="btn btn--primary" onclick="location.reload()">${icon("rotate", { size: 18 })}<span>Reintentar</span></button>`,
    })}</div>`;
    return;
  }

  document.documentElement.classList.toggle("has-demo", store.hasDemo);
  document.documentElement.classList.toggle("no-demo", !store.hasDemo);
  bindEvents();
  initGlass();
  if (!location.hash) history.replaceState(null, "", "#/");
  route({ initial: true });
  immersive();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
}

export default boot;

