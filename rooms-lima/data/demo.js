/*
  VOSS Rooms — DATOS DE DEMOSTRACIÓN (ficticios).

  Seis establecimientos inventados para evaluar la interfaz. Los horarios se
  generan alrededor de la fecha actual de Lima, de modo que el producto se
  puede probar cualquier día. Nada de este archivo describe lugares reales.

  Para retirar todo: en data/catalog.js poner INCLUDE_DEMO = false
  (y, opcionalmente, borrar este archivo y assets/rooms/*-demo).
*/
import { addDays, isoWeekday, toInstant } from "../utilities/time.js";

const P = "/rooms-lima/assets/placeholders/";
const photo = (name, alt) => ({
  src: `${P}${name}-1280.webp`,
  srcSmall: `${P}${name}-640.webp`,
  alt,
  illustrative: true,
});
const DEMO_SOURCE = { type: "demo" };

export const demoRooms = [
  {
    id: "demo-alameda",
    slug: "sala-alameda-demo",
    name: "Sala Alameda Demo",
    logo: "/rooms-lima/assets/rooms/sala-alameda-demo/logo.svg",
    cover: photo("salon-mesas", "Salón con mesas de póker y luz cálida, imagen ilustrativa"),
    gallery: [
      photo("mesa-privada", "Mesa de juego junto a un ventanal al atardecer, imagen ilustrativa"),
      photo("mesa-noche", "Detalle de una mesa de paño verde por la noche, imagen ilustrativa"),
      photo("comedor", "Mesa de comedor con plato de ceviche, imagen ilustrativa"),
    ],
    district: "Miraflores",
    zone: "Miraflores centro",
    reference: "Referencia próxima al parque central.",
    description:
      "Establecimiento ficticio con torneos de fin de semana y mesas de cash por la noche. Ambiente sobrio, iluminación cálida y servicio de cocina.",
    modalities: ["nlh", "plo"],
    services: {
      ambience: "Salón interior de ambiente tranquilo.",
      accessibility: "Acceso a nivel de calle, sin escalones.",
      climate: "Espacios climatizados.",
      food: "Carta de cocina y bebidas sin alcohol.",
      photoPolicy: "No se permite fotografiar las mesas durante el juego.",
    },
    source: DEMO_SOURCE,
    lastReviewed: -3,
    status: "revisado",
    demo: true,
  },
  {
    id: "demo-malecon",
    slug: "circulo-social-demo-del-malecon-de-barranco",
    name: "Círculo Social Demo del Malecón de Barranco",
    logo: "/rooms-lima/assets/rooms/circulo-social-demo-del-malecon-de-barranco/logo.svg",
    cover: photo("bar-clasico", "Barra clásica con sillones de cuero, imagen ilustrativa"),
    gallery: [photo("salon-barranco", "Salón de techos altos con público y luces cálidas, imagen ilustrativa")],
    district: "Barranco",
    zone: "Cerca del malecón",
    reference: "Referencia aproximada: a pocas cuadras del malecón.",
    description:
      "Nombre extenso a propósito para probar el comportamiento de la interfaz. Programación de Omaha y torneos nocturnos.",
    modalities: ["plo", "nlh"],
    services: {
      ambience: "Casona con salón principal y barra.",
      transit: "Paraderos de transporte público a poca distancia.",
    },
    source: DEMO_SOURCE,
    lastReviewed: -6,
    status: "revisado",
    demo: true,
  },
  {
    id: "demo-uno",
    slug: "demo-uno",
    name: "Demo Uno",
    logo: null,
    cover: null,
    gallery: [],
    district: "San Isidro",
    zone: "",
    reference: "",
    description: "Ficha sin fotografía ni logotipo para comprobar la identidad tipográfica de respaldo.",
    modalities: ["nlh"],
    services: {},
    source: DEMO_SOURCE,
    lastReviewed: -12,
    status: "pendiente",
    demo: true,
  },
  {
    id: "demo-vertice",
    slug: "vertice-demo",
    name: "Vértice Demo",
    logo: null,
    cover: photo("mesa-noche", "Mesa de paño verde con fichas en penumbra, imagen ilustrativa"),
    gallery: [],
    district: "Santiago de Surco",
    zone: "Surco",
    reference: "Referencia próxima a una avenida principal del distrito.",
    description: "Una sola fotografía y sin logotipo: el carrusel oculta sus controles.",
    modalities: ["nlh", "plo5"],
    services: {
      parking: "Estacionamiento propio con plazas limitadas.",
    },
    source: DEMO_SOURCE,
    lastReviewed: -2,
    status: "revisado",
    demo: true,
  },
  {
    id: "demo-pacifico",
    slug: "pacifico-room-demo",
    name: "Pacífico Room Demo",
    logo: "/rooms-lima/assets/rooms/pacifico-room-demo/logo.svg",
    cover: photo("terraza", "Terraza frente al mar al anochecer, imagen ilustrativa"),
    gallery: [
      photo("sala-vista", "Sala amplia con vista a la costa, imagen ilustrativa"),
      photo("pano-verde", "Fichas verdes y cartas sobre el paño, imagen ilustrativa"),
    ],
    district: "Miraflores",
    zone: "Malecón de Miraflores",
    reference: "Referencia próxima al malecón.",
    description: "Cash diario y un torneo de juegos mixtos los fines de semana. Incluye horarios modificados.",
    modalities: ["nlh", "mixtos"],
    services: {
      ambience: "Espacio con terraza exterior.",
      general: "Guardarropa.",
      food: "Bebidas y piqueos.",
    },
    source: DEMO_SOURCE,
    lastReviewed: -1,
    status: "revisado",
    demo: true,
  },
  {
    id: "demo-mesa-norte",
    slug: "mesa-norte-demo",
    name: "Mesa Norte Demo",
    logo: "/rooms-lima/assets/rooms/mesa-norte-demo/logo.svg",
    cover: photo("mesa-privada", "Mesa de juego junto a un ventanal al atardecer, imagen ilustrativa"),
    gallery: [photo("salon-mesas", "Salón con mesas de juego, imagen ilustrativa")],
    district: "San Borja",
    zone: "",
    reference: "Ubicación reservada. El establecimiento solo autoriza publicar el distrito.",
    description: "Programación con cancelaciones para probar los estados informativos.",
    modalities: ["nlh"],
    services: {},
    source: DEMO_SOURCE,
    lastReviewed: -9,
    status: "revisado",
    demo: true,
  },
];

/*
  Weekly patterns are expressed as day offsets from today (0 = today) so the
  demo looks the same any day. Offset 3 is intentionally left empty to show
  a day without published schedule.
*/
const PATTERNS = [
  // id, roomId, offsets, start, category, modality, title, verification, updated days ago
  ["a-torneo", "demo-alameda", [0, 2, 5], "20:00", "torneo", "nlh", "Torneo semanal de la casa", "confirmado", 2],
  ["a-cash", "demo-alameda", [0, 1, 2, 4, 5, 6], "19:00", "cash", "nlh", "Mesas de cash Hold'em", "publicado", 4],
  ["a-mediodia", "demo-alameda", [1, 5, 6], "13:00", "torneo", "nlh", "Torneo de mediodía", "publicado", 4],
  ["b-omaha", "demo-malecon", [0, 4, 6], "21:00", "cash", "plo", "Mesa de Pot Limit Omaha", "publicado", 5],
  ["b-nocturno", "demo-malecon", [1, 4], "20:00", "torneo", "nlh", "Torneo nocturno", "confirmado", 1],
  ["b-tarde", "demo-malecon", [0, 1, 2, 5, 6], "16:00", "cash", "nlh", "Cash de la tarde", "publicado", 5],
  ["c-cash", "demo-uno", [0, 6], "20:00", "cash", "nlh", "Mesa de cash", "pendiente", 8],
  ["d-matinal", "demo-vertice", [0, 2, 6], "11:00", "torneo", "nlh", "Torneo matinal", "publicado", 2],
  ["d-plo5", "demo-vertice", [1, 2, 4], "20:00", "cash", "plo5", "Mesa de PLO de 5 cartas", "publicado", 2],
  ["e-cash", "demo-pacifico", [0, 1, 2, 4, 5, 6], "18:00", "cash", "nlh", "Cash Hold'em diario", "confirmado", 1],
  ["e-mixtos", "demo-pacifico", [5], "17:00", "torneo", "mixtos", "Torneo de juegos mixtos", "publicado", 3],
  ["f-torneo", "demo-mesa-norte", [0, 2, 5], "19:30", "torneo", "nlh", "Torneo de la semana", "publicado", 6],
  ["f-cash", "demo-mesa-norte", [1, 4, 6], "21:30", "cash", "nlh", "Cash nocturno", "publicado", 6],
];

const DESCRIPTIONS = {
  torneo: "Descripción ficticia de demostración. Consulta siempre las condiciones directamente con el establecimiento.",
  cash: "Descripción ficticia de demostración. La disponibilidad de mesas no está garantizada.",
};

/** Lima timestamp `daysAgo` days before today at hh:mm, never in the future. */
function stamp(today, now, daysAgo, hhmm) {
  const t = toInstant(addDays(today, -daysAgo), hhmm);
  return (t > now ? new Date(now.getTime() - 25 * 60000) : t).toISOString();
}

export function buildDemo(today, now) {
  const weekdaysFor = (offsets) => [...new Set(offsets.map((o) => isoWeekday(addDays(today, o))))].sort();

  const rooms = demoRooms.map((r) => ({ ...r, lastReviewed: addDays(today, r.lastReviewed) }));

  const schedule = PATTERNS.map(([id, roomId, offsets, start, category, modality, title, verification, ago]) => ({
    id: `demo-${id}`,
    roomId,
    weekdays: weekdaysFor(offsets),
    validFrom: addDays(today, -21),
    validUntil: addDays(today, 42),
    start,
    category,
    modality,
    title,
    description: DESCRIPTIONS[category],
    source: DEMO_SOURCE,
    verification,
    updatedAt: stamp(today, now, ago, "18:20"),
  }));

  // Day-specific exceptions and one-off events around today.
  schedule.push(
    {
      id: "demo-f-torneo-cancel",
      overrides: "demo-f-torneo",
      date: today,
      verification: "cancelado",
      note: "El establecimiento comunicó la cancelación de esta fecha.",
      updatedAt: stamp(today, now, 0, "10:05"),
    },
    {
      id: "demo-b-omaha-cambio",
      overrides: "demo-b-omaha",
      date: today,
      start: "22:00",
      previousStart: "21:00",
      verification: "modificado",
      note: "Cambio de horario comunicado por el establecimiento.",
      updatedAt: stamp(today, now, 0, "09:40"),
    },
    {
      id: "demo-a-mediodia-pend",
      overrides: "demo-a-mediodia",
      date: addDays(today, 1),
      verification: "pendiente",
      note: "Horario pendiente de confirmación.",
      updatedAt: stamp(today, now, 1, "17:10"),
    },
    {
      id: "demo-d-plo5-cancel",
      overrides: "demo-d-plo5",
      date: addDays(today, 2),
      verification: "cancelado",
      note: "Fecha cancelada por mantenimiento del local (ficticio).",
      updatedAt: stamp(today, now, 1, "12:30"),
    },
    {
      id: "demo-e-cash-ayer",
      overrides: "demo-e-cash",
      date: addDays(today, -1),
      start: "18:30",
      previousStart: "18:00",
      verification: "modificado",
      note: "Inicio retrasado media hora.",
      updatedAt: stamp(today, now, 1, "15:00"),
    },
    {
      id: "demo-e-especial",
      roomId: "demo-pacifico",
      date: addDays(today, 1),
      start: "15:00",
      category: "torneo",
      modality: "nlh",
      title: "Torneo especial de temporada",
      description: "Evento único de demostración.",
      source: DEMO_SOURCE,
      verification: "publicado",
      updatedAt: stamp(today, now, 2, "11:00"),
    }
  );

  // Manual confirmations: only for today's entries whose start already passed.
  const updates = [];
  const started = [
    ["demo-d-matinal", "11:00"],
    ["demo-b-tarde", "16:00"],
    ["demo-e-cash", "18:00"],
    ["demo-a-cash", "19:00"],
    ["demo-a-torneo", "20:00"],
  ]
    .map(([entryId, start]) => ({ entryId, at: toInstant(today, start) }))
    .filter((s) => s.at <= now);

  const latest = started[started.length - 1];
  if (latest) {
    // Active confirmation: issued up to 20 minutes ago, valid for 90 minutes.
    const confirmedAt = new Date(Math.max(latest.at.getTime(), now.getTime() - 20 * 60000));
    updates.push({
      id: "demo-conf-activa",
      entryId: latest.entryId,
      date: today,
      kind: "actividad-confirmada",
      confirmedAt: confirmedAt.toISOString(),
      source: { type: "demo" },
      reviewedAt: confirmedAt.toISOString(),
    });
  }
  const earlier = started[started.length - 2];
  if (earlier && now - earlier.at > 100 * 60000) {
    // Expired confirmation: shows how the state degrades transparently.
    const confirmedAt = new Date(earlier.at.getTime() + 5 * 60000);
    updates.push({
      id: "demo-conf-expirada",
      entryId: earlier.entryId,
      date: today,
      kind: "actividad-confirmada",
      confirmedAt: confirmedAt.toISOString(),
      validUntil: new Date(confirmedAt.getTime() + 90 * 60000).toISOString(),
      source: { type: "demo" },
      reviewedAt: confirmedAt.toISOString(),
    });
  }

  return { rooms, schedule, updates };
}
