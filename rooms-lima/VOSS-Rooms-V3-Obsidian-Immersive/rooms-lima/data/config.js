/*
  VOSS Rooms — product configuration.
  Edit this file to change the editorial contact or global rules.
  See CONTENT-GUIDE.md › "Contacto editorial".
*/
export const config = Object.freeze({
  product: "VOSS Rooms",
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
      general: "Hola, VOSS. Tengo una consulta sobre la información del directorio VOSS Rooms.",
      correction: "Hola, VOSS. Quiero reportar una corrección sobre la información publicada de {sala} para el {fecha}.",
      correctionGeneral: "Hola, VOSS. Quiero reportar información incorrecta publicada en el directorio VOSS Rooms.",
      update: "Hola, VOSS. Quiero comunicar una actualización sobre {sala}.",
      updateGeneral: "Hola, VOSS. Quiero comunicar una actualización para el directorio VOSS Rooms.",
      join: "Hola, VOSS. Represento a un establecimiento de Lima y quiero solicitar su incorporación a VOSS Rooms.",
      editorial: "Hola, VOSS. Quiero contactar con el equipo editorial de VOSS Rooms.",
    }),
  }),

  // How long a manual "Actividad confirmada" stays valid when the update
  // itself does not define `validUntil`.
  activityConfirmationTtlMinutes: 90,

  // Number of agenda entries needed before grouping by Mañana/Tarde/Noche.
  groupThreshold: 5,
});
