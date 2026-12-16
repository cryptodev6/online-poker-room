/*
  ╔══════════════════════════════════════════════════════════════════╗
  ║  VOSS Rooms — CATÁLOGO EDITABLE                                   ║
  ║  Única fuente de información de la agenda, el directorio y las    ║
  ║  fichas. Instrucciones paso a paso en CONTENT-GUIDE.md.           ║
  ╚══════════════════════════════════════════════════════════════════╝

  Mientras INCLUDE_DEMO sea true se añaden los seis establecimientos
  ficticios de data/demo.js. Para retirarlos: INCLUDE_DEMO = false.
*/

export const INCLUDE_DEMO = true;

/* ---------- Vocabularios ---------- */

export const CATEGORIES = {
  torneo: "Torneo",
  cash: "Cash",
};

export const MODALITIES = {
  nlh: "Hold'em No Limit",
  plo: "Pot Limit Omaha",
  plo5: "PLO de 5 cartas",
  mixtos: "Juegos mixtos",
};

/** Etiquetas cortas para las filas compactas de la agenda. */
export const MODALITIES_SHORT = {
  nlh: "NL Hold'em",
  plo: "PLO",
  plo5: "PLO 5",
  mixtos: "Mixtos",
};

export const SOURCES = {
  "sala-oficial": "Publicación oficial del establecimiento",
  "redes-sala": "Redes sociales oficiales del establecimiento",
  "contacto-directo": "Contacto directo con el establecimiento",
  "equipo-voss": "Revisión del equipo editorial de VOSS",
  demo: "Dato de demostración",
};

/** Etiquetas de los campos opcionales de "Información complementaria". */
export const SERVICE_LABELS = {
  ambience: "Tipo de ambiente",
  accessibility: "Accesibilidad física",
  parking: "Estacionamiento",
  transit: "Transporte público",
  general: "Servicios generales",
  climate: "Climatización",
  food: "Alimentos y bebidas",
  photoPolicy: "Política de fotografía",
};

/* ---------- Establecimientos reales ----------
  Plantilla (copiar, pegar y completar):

  {
    id: "nombre-unico",                 // permanente, no cambiar nunca
    slug: "nombre-unico",               // aparece en la URL: #/sala/nombre-unico
    name: "Nombre visible",
    logo: "/rooms-lima/assets/rooms/nombre-unico/logo.svg",   // o null
    cover: { src: "/rooms-lima/assets/rooms/nombre-unico/portada-1280.webp",
             srcSmall: "/rooms-lima/assets/rooms/nombre-unico/portada-640.webp",
             alt: "Descripción de la fotografía", illustrative: false },  // o null
    gallery: [],                        // más fotos con el mismo formato (máx. 5)
    district: "Miraflores",
    zone: "Zona o barrio",              // opcional
    reference: "Referencia pública autorizada.",  // nunca una dirección privada
    description: "Descripción editorial breve.",
    modalities: ["nlh"],                // claves de MODALITIES
    services: { ambience: "…" },        // solo campos verificados (SERVICE_LABELS)
    source: { type: "contacto-directo" },
    lastReviewed: "2026-12-15",
    status: "revisado",                 // revisado | pendiente | sin-informacion
    demo: false,
  },
*/
export const rooms = [];

/* ---------- Programación real ----------
  Fecha única:
  { id: "sala-torneo-15dic", roomId: "nombre-unico", date: "2026-12-15", start: "20:00",
    category: "torneo", modality: "nlh", title: "Torneo semanal",
    description: "Texto oficial disponible.", source: { type: "sala-oficial" },
    verification: "publicado", updatedAt: "2026-12-14T18:20:00-05:00" }

  Semanal (1 = lunes … 7 = domingo), con vigencia:
  { id: "sala-cash-semanal", roomId: "nombre-unico", weekdays: [2, 4, 6], start: "19:00",
    validFrom: "2026-12-01", validUntil: "2027-01-31", … }

  Excepción de un día concreto de un horario semanal (cancelación o cambio):
  { id: "sala-cash-semanal-20dic", overrides: "sala-cash-semanal", date: "2026-12-20",
    verification: "cancelado", note: "…", updatedAt: "…" }
*/
export const schedule = [];

/* ---------- Confirmaciones editoriales ----------
  { id: "conf-001", entryId: "sala-cash-semanal", date: "2026-12-15",
    kind: "actividad-confirmada", confirmedAt: "2026-12-15T19:40:00-05:00",
    validUntil: "2026-12-15T21:10:00-05:00",   // opcional (por defecto 90 min)
    source: { type: "contacto-directo" }, reviewedAt: "2026-12-15T19:42:00-05:00" }
*/
export const updates = [];
