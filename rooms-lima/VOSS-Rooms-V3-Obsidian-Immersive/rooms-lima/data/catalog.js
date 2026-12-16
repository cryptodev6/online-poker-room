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

/*
  VOSS Rooms publica una sola categoría de programación: mesas de cash.
  Por eso la interfaz no muestra categorías. Cada horario indica una o
  varias modalidades (`modalities`) y, opcionalmente, el formato
  complementario Double Board (`doubleBoard: true`).
*/

/** Modalidades: clave → etiqueta corta (filtros, agenda, tarjetas). */
export const MODALITIES = {
  nlh: "NLH",
  plo4: "PLO4",
  plo5: "PLO5",
  plo6: "PLO6",
};

/** Nombre completo de cada modalidad (ficha y lectores de pantalla). */
export const MODALITIES_LONG = {
  nlh: "No Limit Hold'em",
  plo4: "Pot Limit Omaha de 4 cartas",
  plo5: "Pot Limit Omaha de 5 cartas",
  plo6: "Pot Limit Omaha de 6 cartas",
};

/** Característica complementaria del formato (no es una modalidad). */
export const DOUBLE_BOARD = { label: "Double Board", long: "Formato Double Board (dos tableros)" };

/*
  Color de identidad del establecimiento (campo opcional `accent`).
  Solo representa su identidad gráfica: genera la luz difusa alrededor
  del logotipo. Nunca expresa horarios, ocupación ni disponibilidad.
  Acepta una de estas claves o un color hexadecimal propio ("#RRGGBB").
  Sin `accent` se usa la luz esmeralda neutra (DEFAULT_ACCENT).
*/
export const ACCENTS = {
  champagne: "#d1b47b",
  esmeralda: "#2fbf7a",
  petroleo: "#2e9cab",
  plata: "#b8c3cc",
  burdeos: "#c0475f",
  amatista: "#9b74d9",
  ambar: "#e39b3d",
};
export const DEFAULT_ACCENT = "#1c8856";

/*
  Campos opcionales de la sección "El equipo" (objeto `team`).
  Publicar solo nombres públicos, marcas o seudónimos autorizados.
  Un campo vacío u omitido no se muestra.
*/
export const TEAM_LABELS = {
  organizer: "Organizador",
  dealer: "Dealer",
  staff: "Equipo de atención",
  hospitality: "Hospitalidad",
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
    modalities: ["nlh", "plo4"],        // claves de MODALITIES
    doubleBoard: false,                 // true si ofrece mesas Double Board
    accent: "champagne",                // opcional: clave de ACCENTS o "#RRGGBB"
    team: {                             // opcional: solo nombres públicos autorizados
      organizer: "Marca o nombre público del organizador",
      dealer: "",                       // vacío u omitido = no se muestra
      staff: "",
      hospitality: "",
    },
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
  { id: "sala-omaha-15dic", roomId: "nombre-unico", date: "2026-12-15", start: "20:00",
    modalities: ["plo4", "plo5"], doubleBoard: true, title: "Mesa de Omaha",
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
