/*
  Directorio de mesas presenciales (VOSS Poker) — product configuration.
  Edit this file to change the editorial contact or global rules.
  See CONTENT-GUIDE.md › "Contacto editorial".
*/
export const config = Object.freeze({
  // Naming is centralised here (VOSS-Claude-Code.md). The URL stays /rooms-lima,
  // but "Rooms Lima" / "VOSS Rooms" must not appear as a visible name.
  product: "Directorio de mesas presenciales",
  naming: Object.freeze({
    publicName: "Póker en vivo · Directorio de mesas presenciales",
    nav: "Directorio de mesas",
    title: "Directorio de mesas presenciales",
    short: "Directorio",
    brand: "VOSS Poker",
  }),
  version: "2.0.0",
  city: Object.freeze({
    id: "lima",
    name: "Lima",
    country: "Perú",
    // Lima has no daylight-saving time; the offset is used only as a fallback
    // when the browser cannot resolve IANA time zones.
    timeZone: "America/Lima",
    fallbackUtcOffsetMinutes: -300,
  }),

  contact: Object.freeze({
    // Public VOSS WhatsApp number as used on vosspoker.org (home, /payment,
    // /private-game, /mindset). Digits only, with country code, no "+".
    // Leave empty ("") to hide every WhatsApp action without breaking links.
    whatsapp: "573007068986",
    messages: Object.freeze({
      general: "Hola, VOSS. Tengo una consulta sobre la información del Directorio de mesas presenciales.",
      correction: "Hola, VOSS. Quiero reportar una corrección sobre la información publicada de {sala} para el {fecha}.",
      correctionGeneral: "Hola, VOSS. Quiero reportar información incorrecta publicada en el Directorio de mesas presenciales.",
      update: "Hola, VOSS. Quiero comunicar una actualización sobre {sala}.",
      updateGeneral: "Hola, VOSS. Quiero comunicar una actualización para el Directorio de mesas presenciales.",
      join: "Hola, VOSS. Represento a un establecimiento de Lima y quiero solicitar su incorporación al Directorio de mesas presenciales.",
      editorial: "Hola, VOSS. Quiero contactar con el equipo editorial del Directorio de mesas presenciales.",
    }),
  }),

  // How long a manual "Actividad confirmada" stays valid when the update
  // itself does not define `validUntil`.
  activityConfirmationTtlMinutes: 90,

  // Number of agenda entries needed before grouping by Mañana/Tarde/Noche.
  groupThreshold: 5,
});
