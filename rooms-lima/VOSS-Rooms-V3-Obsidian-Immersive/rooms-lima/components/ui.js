/* Small presentational building blocks shared by every view. */
import { icon } from "./icons.js";
import { esc, initials } from "../utilities/text.js";
import { whatsappUrl } from "../utilities/contact.js";
import { MODALITIES, MODALITIES_LONG, DOUBLE_BOARD } from "../data/catalog.js";

/** Status pill: icon + readable label (never colour alone). */
export function statusBadge(status, { compact = false } = {}) {
  return `<span class="badge badge--${status.tone}${compact ? " badge--compact" : ""}">${icon(status.icon, { size: 14 })}<span>${esc(status.label)}</span></span>`;
}

/**
 * Inline custom properties carrying the room's identity colour.
 * Used by the logo glow and the light wash it projects on its card.
 */
export function accentStyle(room) {
  const a = room.accentColor;
  return a ? ` style="--accent: ${a.hex}; --accent-rgb: ${a.rgb}"` : "";
}

/**
 * Room logo on its own glass plinth, lit by the room's identity colour.
 * Without a logo it renders a typographic monogram in the same plinth.
 */
export function roomLogo(room, size = "md") {
  const mono = initials(room.name);
  if (!room.logo) {
    return `<span class="logo logo--${size} logo--fallback"${accentStyle(room)} aria-hidden="true">${esc(mono)}<i class="foil"></i></span>`;
  }
  return `<span class="logo logo--${size}"${accentStyle(room)}><img src="${esc(room.logo)}" alt="" width="96" height="96" loading="lazy" decoding="async" data-fallback="${esc(mono)}"></span>`;
}

/** Compact modality keycaps (NLH · PLO4 …) plus the Double Board feature. */
export function gameTags(modalities = [], doubleBoard = false, { tag = "span" } = {}) {
  const items = modalities.map(
    (m) => `<${tag} class="key"><abbr title="${esc(MODALITIES_LONG[m] || m)}">${esc(MODALITIES[m] || m)}</abbr></${tag}>`
  );
  if (doubleBoard) items.push(`<${tag} class="key key--feature" title="${esc(DOUBLE_BOARD.long)}">${icon("layers", { size: 12 })}${esc(DOUBLE_BOARD.label)}</${tag}>`);
  const wrap = tag === "li" ? "ul" : "span";
  return `<${wrap} class="keys"${wrap === "ul" ? ' role="list"' : ""}>${items.join("")}</${wrap}>`;
}

/** Responsive photo. `illustrative` photos carry a visible label. */
export function photo(p, { sizes = "100vw", eager = false, label = true } = {}) {
  const srcset = p.srcSmall ? `${esc(p.srcSmall)} 640w, ${esc(p.src)} 1280w` : "";
  return `<img class="photo" src="${esc(p.srcSmall || p.src)}"${srcset ? ` srcset="${srcset}" sizes="${esc(sizes)}"` : ""} alt="${esc(p.alt || "")}" width="1280" height="800" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${
    label && p.illustrative ? `<span class="tag tag--illustrative">${icon("sparkles", { size: 12 })}Imagen ilustrativa</span>` : ""
  }`;
}

/** Typographic fallback used when a room has no photo (or it fails to load). */
export function photoFallback(room) {
  return `<div class="photo-fallback" role="img" aria-label="${esc(room.name)}, sin fotografía disponible">
    <span class="photo-fallback__mono" aria-hidden="true">${esc(initials(room.name))}</span>
    <span class="photo-fallback__name" aria-hidden="true">${esc(room.name)}</span>
    <span class="photo-fallback__note" aria-hidden="true">${icon("image", { size: 14 })}Fotografía pendiente</span>
  </div>`;
}

export function emptyState({ iconName = "info", title, text = "", action = "" }) {
  return `<div class="empty" role="status">
    <span class="empty__icon">${icon(iconName, { size: 22 })}</span>
    <p class="empty__title">${esc(title)}</p>
    ${text ? `<p class="empty__text">${esc(text)}</p>` : ""}
    ${action}
  </div>`;
}

/**
 * WhatsApp action. When the channel is not configured it renders a
 * disabled control with an explanation instead of a broken link.
 */
export function contactAction({ key, values, label, iconName = "message", variant = "secondary" }) {
  const url = whatsappUrl(key, values);
  if (!url) {
    return `<span class="btn btn--${variant}" aria-disabled="true">${icon(iconName, { size: 18 })}<span>${esc(label)}<small>Canal en configuración</small></span></span>`;
  }
  return `<a class="btn btn--${variant}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(iconName, { size: 18 })}<span>${esc(label)}</span>${icon("arrowUpRight", { size: 16, className: "btn__trail" })}<span class="sr-only">(abre WhatsApp)</span></a>`;
}
