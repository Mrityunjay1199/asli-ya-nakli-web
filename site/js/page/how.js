// @ts-check
// "How we decide" (india-depth R2): every Sign and sender rule of the Rule pack with its
// label, explanation and official sources, then the site's limits (CANNOT_DO through the
// cannot_<n> strings). Built with text nodes only; needs no assistant.
import { t } from "../i18n.js";
import { CANNOT_DO } from "./app.js";
import { el, sourcesLine } from "./render.js";
/** @typedef {import("../i18n.js").Lang} Lang */
/** @typedef {import("./render.js").Doc} Doc */
/**
 * One rule as a closed box: the label to open it, then the explanation and sources.
 * @param {Doc} doc
 * @param {any} rule a Sign or sender rule of the pack
 * @param {Lang} lang
 * @param {any} rules
 * @returns {any}
 */
function ruleBox(doc, rule, lang, rules) {
  const box = el(doc, "details", undefined, { class: `how-rule sign-${rule.severity}`, "data-rule": rule.id });
  box.append(el(doc, "summary", rule.label[lang]), el(doc, "p", rule.explain[lang]), sourcesLine(doc, rule.sources, lang, rules));
  return box;
}
/**
 * A heading and a list of rule boxes.
 * @param {Doc} doc
 * @param {string} key i18n key of the heading
 * @param {any[]} list
 * @param {Lang} lang
 * @param {any} rules
 * @returns {any[]}
 */
function group(doc, key, list, lang, rules) {
  const ul = el(doc, "ul", undefined, { class: "how-rules" });
  for (const rule of list) {
    const li = el(doc, "li");
    li.append(ruleBox(doc, rule, lang, rules));
    ul.append(li);
  }
  return [el(doc, "h3", t(key, lang)), ul];
}
/**
 * Fill the "How we decide" list in the page language.
 * @param {Doc} doc
 * @param {any} target #how-list
 * @param {Lang} lang
 * @param {any} rules
 */
export function renderHow(doc, target, lang, rules) {
  const limits = el(doc, "ul", undefined, { class: "how-limits" });
  CANNOT_DO.forEach((_, i) => limits.append(el(doc, "li", t(`cannot_${i + 1}`, lang))));
  target.replaceChildren(
    ...group(doc, "how_signs_heading", [...rules.signs, ...rules.linkSigns], lang, rules),
    ...group(doc, "how_sender_heading", rules.senderSigns, lang, rules),
    el(doc, "h3", t("how_limits_heading", lang)),
    limits,
  );
}
