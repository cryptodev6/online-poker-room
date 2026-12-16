/* Text helpers: escaping, accent-insensitive search, templates. */

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape any value before interpolating it into HTML. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Lower-case, accent-free, collapsed whitespace — for search matching. */
export function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Replace {key} placeholders. */
export function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (values[k] ?? ""));
}

/** Initials for typographic fallbacks; ignores the word "Demo". */
export function initials(name) {
  const words = String(name)
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((w) => w && !/^demo$/i.test(w) && /^[\p{L}\p{N}]/u.test(w) && !/^(de|del|la|las|el|los|y|&)$/i.test(w));
  return (words.slice(0, 2).map((w) => w[0]).join("") || "V").toUpperCase();
}

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}
