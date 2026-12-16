/*
  Catalog store: merges the editable catalog (and demo data when enabled),
  validates it, and answers the questions the views ask:
  rooms, districts, and the occurrences published for a given date.
*/
import * as catalog from "../data/catalog.js";
import { isoWeekday, isValidISODate } from "./time.js";
import { normalize } from "./text.js";

const REQUIRED_ROOM = ["id", "slug", "name", "district"];
const REQUIRED_ENTRY = ["roomId", "start", "category", "modality", "verification"];

function warn(message, item) {
  // Developer-facing only (console); the UI never shows technical messages.
  console.warn(`[VOSS Rooms] ${message}`, item);
}

export async function createStore({ today, now }) {
  let rooms = [...catalog.rooms];
  let schedule = [...catalog.schedule];
  let updates = [...catalog.updates];

  if (catalog.INCLUDE_DEMO) {
    const { buildDemo } = await import("../data/demo.js");
    const demo = buildDemo(today, now);
    rooms = rooms.concat(demo.rooms);
    schedule = schedule.concat(demo.schedule);
    updates = updates.concat(demo.updates);
  }

  rooms = rooms.filter((r) => {
    const missing = REQUIRED_ROOM.filter((k) => !r[k]);
    if (missing.length) warn(`Establecimiento omitido, faltan campos: ${missing.join(", ")}`, r);
    return !missing.length;
  });

  const roomsById = new Map(rooms.map((r) => [r.id, r]));
  const roomsBySlug = new Map(rooms.map((r) => [r.slug, r]));

  const overrides = new Map(); // `${entryId}|${date}` -> override
  const base = [];
  for (const e of schedule) {
    if (e.overrides) {
      if (!isValidISODate(e.date)) warn("Excepción con fecha no válida", e);
      else overrides.set(`${e.overrides}|${e.date}`, e);
      continue;
    }
    const missing = REQUIRED_ENTRY.filter((k) => !e[k]);
    if (missing.length || !roomsById.has(e.roomId) || (!e.date && !e.weekdays)) {
      warn("Horario omitido (campos incompletos o sala inexistente)", e);
      continue;
    }
    base.push(e);
  }

  function occurrencesFor(date) {
    const wd = isoWeekday(date);
    const list = [];
    for (const e of base) {
      const applies = e.date
        ? e.date === date
        : e.weekdays.includes(wd) && (!e.validFrom || date >= e.validFrom) && (!e.validUntil || date <= e.validUntil);
      if (!applies) continue;
      const ov = overrides.get(`${e.id}|${date}`);
      const { id: _ovId, overrides: _ovOf, ...ovFields } = ov || {};
      const occ = { ...e, ...ovFields, entryId: e.id, date, key: `${e.id}@${date}` };
      delete occ.weekdays;
      occ.room = roomsById.get(occ.roomId);
      list.push(occ);
    }
    return list.sort((a, b) => a.start.localeCompare(b.start) || a.room.name.localeCompare(b.room.name, "es"));
  }

  const districts = [...new Set(rooms.map((r) => r.district))].sort((a, b) => a.localeCompare(b, "es"));

  function searchRooms(query, district) {
    const terms = normalize(query).split(" ").filter(Boolean);
    return rooms
      .filter((r) => !district || r.district === district)
      .filter((r) => {
        const haystack = normalize(`${r.name} ${r.district} ${r.zone || ""}`);
        return terms.every((t) => haystack.includes(t));
      })
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }

  return {
    rooms,
    roomsBySlug,
    districts,
    updates,
    hasDemo: rooms.some((r) => r.demo),
    occurrencesFor,
    searchRooms,
    modalitiesInUse: [...new Set(base.map((e) => e.modality))],
  };
}
