/* Editorial contact links (WhatsApp), built from data/config.js. */
import { config } from "../data/config.js";
import { fill } from "./text.js";

export const contactAvailable = () => /^\d{8,15}$/.test(config.contact.whatsapp || "");

/** wa.me URL for a message key, or null when the channel is not configured. */
export function whatsappUrl(messageKey, values = {}) {
  if (!contactAvailable()) return null;
  const text = fill(config.contact.messages[messageKey] || config.contact.messages.general, values);
  return `https://wa.me/${config.contact.whatsapp}?text=${encodeURIComponent(text)}`;
}
