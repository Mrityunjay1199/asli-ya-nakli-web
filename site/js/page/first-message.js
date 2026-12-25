// @ts-check
// The assistant's first chat message in the page language (ui-redesign Req 5.2).
// DOM only. The runtime builds the message; this module only swaps its text, and the
// page's language toggle switches it again through its data-i18n key.
import { t } from "../i18n.js";
/** @typedef {import("../i18n.js").Lang} Lang */
/** The first chat message once the visitor has a key: what the assistant can do here. */
export const GREETING = t("assistant_greeting", "en");
/**
 * The page's current language.
 * @param {Document} doc
 * @returns {Lang}
 */
export function pageLang(doc) {
  return doc.getElementById("page-root")?.getAttribute("lang") === "hi" ? "hi" : "en";
}
/**
 * Give the runtime's first chat message a page string: its key, its text and its language.
 * @param {Document} doc
 * @param {string} key
 * @param {Element} node
 */
function localise(doc, key, node) {
  const lang = pageLang(doc);
  node.setAttribute("data-i18n", key);
  node.setAttribute("lang", lang);
  node.textContent = t(key, lang);
}
/**
 * Replace the runtime's general first chat message with the greeting. "New chat" keeps
 * the first message, so the greeting stays for the whole visit.
 * @param {Document} doc
 * @returns {boolean} whether the message was changed
 */
export function greet(doc) {
  const first = doc.querySelector("#ns-msgs .ns-msg.bot");
  if (!first) return false;
  localise(doc, "assistant_greeting", first);
  return true;
}
/**
 * Take over the runtime's setup message (no key yet) when it is the one the site has a
 * copy of: the https or localhost form with both Connect buttons. Any other text, such
 * as the form without Connect buttons or a changed runtime, stays as the runtime wrote it.
 * @param {Document} doc
 * @returns {boolean} whether the message was changed
 */
export function localiseSetup(doc) {
  const first = doc.querySelector("#ns-msgs .ns-msg.bot");
  if (!first || first.textContent !== t("assistant_setup", "en")) return false;
  localise(doc, "assistant_setup", first);
  return true;
}
