/*
  Editorial status system.

  An occurrence has an editorial `verification` set in the catalog
  (publicado · confirmado · pendiente · modificado · cancelado).
  The displayed status adds two time-based layers:

  1. "Actividad confirmada" — only while a manual confirmation in
     `updates` is inside its validity window. Expired confirmations are
     reported as expired and never kept as active.
  2. "Inicio previsto" — the Lima clock reached the announced start.
     This never implies the activity is actually taking place.
*/
import { config } from "../data/config.js";
import { formatClock, toInstant } from "./time.js";

export const STATUS = {
  publicado: {
    label: "Publicado",
    icon: "calendar",
    tone: "published",
    description: "Existe una programación identificable publicada por el establecimiento.",
  },
  confirmado: {
    label: "Confirmado",
    icon: "circleCheck",
    tone: "confirmed",
    description: "El establecimiento ratificó el horario.",
  },
  "inicio-previsto": {
    label: "Inicio previsto",
    icon: "clock",
    tone: "started",
    description: "Se alcanzó la hora anunciada. No significa que la actividad esté en curso.",
  },
  "actividad-confirmada": {
    label: "Actividad confirmada",
    icon: "activity",
    tone: "live",
    description: "Existe una confirmación reciente y explícita. Caduca automáticamente.",
  },
  pendiente: {
    label: "Pendiente",
    icon: "hourglass",
    tone: "pending",
    description: "La información necesita revisión.",
  },
  modificado: {
    label: "Modificado",
    icon: "pencil",
    tone: "modified",
    description: "Cambió respecto a la publicación inicial.",
  },
  cancelado: {
    label: "Cancelado",
    icon: "circleX",
    tone: "cancelled",
    description: "Se comunicó una cancelación.",
  },
  "sin-informacion": {
    label: "Sin información",
    icon: "circleMinus",
    tone: "none",
    description: "No existe información disponible.",
  },
};

/** Statuses that can be chosen as filters (editorial, not time-based). */
export const VERIFICATION_KEYS = ["publicado", "confirmado", "pendiente", "modificado", "cancelado"];

/** Room-level review status shown on directory cards. */
export const ROOM_REVIEW = {
  revisado: { label: "Revisado", icon: "shieldCheck", tone: "confirmed" },
  pendiente: { label: "Revisión pendiente", icon: "hourglass", tone: "pending" },
  "sin-informacion": { label: "Sin información", icon: "circleMinus", tone: "none" },
};

function confirmationWindow(update) {
  const start = new Date(update.confirmedAt);
  const end = update.validUntil
    ? new Date(update.validUntil)
    : new Date(start.getTime() + config.activityConfirmationTtlMinutes * 60000);
  return { start, end };
}

/**
 * Resolve the status to display for one occurrence.
 * @returns {{key, label, icon, tone, description, base, notes: string[]}}
 */
export function resolveStatus(occ, updates, now, today) {
  const base = STATUS[occ.verification] ? occ.verification : "sin-informacion";
  const notes = [];
  const pick = (key) => ({ key, ...STATUS[key], base, notes });

  if (base === "cancelado") {
    notes.push("Esta actividad fue cancelada.");
    return pick("cancelado");
  }

  if (base === "modificado" && occ.previousStart) notes.push(`Antes anunciado a las ${occ.previousStart}`);
  if (base === "pendiente") notes.push("Esta información está pendiente de revisión.");

  // Manual confirmations for this occurrence, newest first.
  const confirmations = updates
    .filter((u) => u.entryId === occ.entryId && u.date === occ.date && u.kind === "actividad-confirmada")
    .sort((a, b) => new Date(b.confirmedAt) - new Date(a.confirmedAt));

  const latest = confirmations[0];
  if (latest) {
    const { start, end } = confirmationWindow(latest);
    if (now >= start && now < end) {
      notes.push(`Confirmada a las ${formatClock(start)} · vigente hasta las ${formatClock(end)}`);
      return { ...pick("actividad-confirmada"), source: latest.source };
    }
    if (now >= end) notes.push(`Última confirmación a las ${formatClock(start)} · expirada`);
  }

  if (occ.date < today) {
    notes.unshift("Registro de una fecha pasada.");
    return pick(base);
  }

  if (occ.date === today && now >= toInstant(occ.date, occ.start)) {
    notes.unshift(`Hora de inicio alcanzada · ${STATUS[base].label.toLowerCase()}`);
    return pick("inicio-previsto");
  }

  return pick(base);
}
