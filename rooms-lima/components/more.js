/* "Más" screen: about, methodology, corrections, transparency, credits. */
import { icon } from "./icons.js";
import { statusBadge, contactAction } from "./ui.js";
import { esc } from "../utilities/text.js";
import { STATUS } from "../utilities/status.js";
import { config } from "../data/config.js";

const STATUS_ORDER = ["publicado", "confirmado", "inicio-previsto", "actividad-confirmada", "pendiente", "modificado", "cancelado", "sin-informacion"];

const TRANSPARENCY = [
  {
    id: "procedencia",
    title: "Procedencia de los datos",
    icon: "fileText",
    body: "La información procede de publicaciones oficiales de cada establecimiento, del contacto directo con sus representantes y de la revisión del equipo editorial de VOSS. Cada horario indica su fuente y la fecha de su última actualización.",
  },
  {
    id: "actualizacion",
    title: "Política de actualización",
    icon: "rotate",
    body: "Revisamos la programación publicada de forma periódica. Las confirmaciones de actividad tienen una vigencia limitada y caducan automáticamente: al expirar, el registro vuelve a su estado editorial y se indica que la confirmación ha expirado.",
  },
  {
    id: "patrocinio",
    title: "Contenido patrocinado",
    icon: "info",
    body: "Esta versión del directorio no incluye contenido patrocinado. Si en el futuro existiera, se identificará de forma explícita en cada ficha y nunca alterará el orden cronológico de la agenda.",
  },
  {
    id: "privacidad",
    title: "Privacidad",
    icon: "lock",
    body: "El directorio no requiere cuentas, no usa cookies propias ni herramientas de analítica. Tus filtros se guardan solo en este dispositivo mientras dura la sesión. Si escribes por WhatsApp, se aplican las condiciones de ese servicio. No publicamos direcciones privadas ni coordenadas exactas sin autorización del establecimiento.",
  },
  {
    id: "edad",
    title: "Información para mayores de edad",
    icon: "shieldCheck",
    body: "El contenido de este directorio está dirigido exclusivamente a personas mayores de 18 años. Cada establecimiento es responsable de cumplir la normativa peruana que le corresponda.",
  },
  {
    id: "responsable",
    title: "Juego responsable",
    icon: "heart",
    body: "El póker debe ser un entretenimiento. Fija límites de tiempo y de dinero antes de jugar, no persigas pérdidas y busca ayuda profesional si el juego deja de ser una actividad recreativa para ti o para alguien cercano.",
  },
];

export function morePage({ hasDemo, roomCount }) {
  return `<div class="page page--narrow">
    <header class="page-head">
      <h1 class="page-head__title" id="more-title">Más</h1>
      <p class="page-head__sub">Cómo funciona el directorio</p>
    </header>

    <section class="block" aria-labelledby="about-title">
      <h2 class="block__title" id="about-title">Acerca del directorio</h2>
      <p class="prose">El ${esc(config.naming.title)} es un directorio informativo de establecimientos y agendas de póker en Lima. Reúne la programación publicada de mesas de cash, sus modalidades y referencias públicas en un solo lugar, indicando siempre la fuente y el estado de cada dato.</p>
      <p class="prose prose--muted">El directorio no organiza actividades, no gestiona reservas ni intermedia pagos. Los establecimientos listados son de terceros; para información sobre ONE BOARD Poker Room, se puede contactar al equipo por <a href="https://wa.me/573007068986?text=Hola%2C%20quisiera%20informaci%C3%B3n%20sobre%20ONE%20BOARD%20Poker%20Room%20en%20Lima." target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
      ${hasDemo ? `<p class="notice notice--demo">${icon("info", { size: 16 })}<span>Esta versión muestra ${roomCount} establecimientos <strong>ficticios</strong> de demostración. Sus nombres, horarios y fotografías no corresponden a lugares reales.</span></p>` : ""}
    </section>

    <section class="block" aria-labelledby="method-title">
      <h2 class="block__title" id="method-title">Cómo verificamos la información</h2>
      <p class="prose prose--muted">Cada horario muestra un estado. Los estados basados en la hora se calculan con la hora oficial de Lima.</p>
      <ul class="legend" role="list">
        ${STATUS_ORDER.map((k) => `<li class="legend__row">${statusBadge({ ...STATUS[k] })}<p>${esc(STATUS[k].description)}</p></li>`).join("")}
      </ul>
    </section>

    <section class="block" aria-labelledby="report-title">
      <h2 class="block__title" id="report-title">Reportar un error</h2>
      <p class="prose prose--muted">Si un horario, una modalidad o una referencia no es correcta, avísanos. También puedes hacerlo desde la ficha de cada establecimiento para incluir la fecha afectada.</p>
      <div class="actions">
        ${contactAction({ key: "correctionGeneral", label: "Reportar información incorrecta", iconName: "flag", variant: "primary" })}
        ${contactAction({ key: "updateGeneral", label: "Comunicar una actualización", iconName: "pencil" })}
        ${contactAction({ key: "general", label: "Consultar sobre el directorio", iconName: "message" })}
      </div>
    </section>

    <section class="block" aria-labelledby="join-title">
      <h2 class="block__title" id="join-title">Incorporar un establecimiento</h2>
      <p class="prose prose--muted">Canal para representantes autorizados. La incorporación no tiene coste y no implica ningún acuerdo comercial.</p>
      <div class="actions">
        ${contactAction({ key: "join", label: "Solicitar incorporación", iconName: "plusCircle" })}
        ${contactAction({ key: "editorial", label: "Contactar con el equipo editorial", iconName: "message" })}
      </div>
    </section>

    <section class="block" aria-labelledby="transp-title">
      <h2 class="block__title" id="transp-title">Información y transparencia</h2>
      <div class="accordion">
        ${TRANSPARENCY.map(
          (t) => `<details class="acc" id="t-${t.id}">
            <summary class="acc__sum">${icon(t.icon, { size: 18 })}<span>${esc(t.title)}</span>${icon("chevronDown", { size: 18, className: "acc__chev" })}</summary>
            <div class="acc__body"><p>${esc(t.body)}</p></div>
          </details>`
        ).join("")}
      </div>
    </section>

    <footer class="credits">
      <img src="/rooms-lima/assets/brand/voss-v-96.webp" alt="" width="40" height="48" loading="lazy">
      <p class="credits__name">${esc(config.naming.publicName)}</p>
      <p>${esc(config.city.name)}, ${esc(config.city.country)}</p>
      <p>Una iniciativa de VOSS Poker.</p>
      <p class="credits__links"><a href="/">vosspoker.org</a></p>
      <p class="credits__version">Versión ${esc(config.version)}${hasDemo ? " · Datos de demostración" : ""}</p>
    </footer>
  </div>`;
}
