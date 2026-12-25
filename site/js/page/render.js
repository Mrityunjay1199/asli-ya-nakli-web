// @ts-check
// Renders the result, steps and draft panels with textContent and text nodes only:
// visitor text is never parsed as HTML. Page strings come from i18n.js, result text
// from the Rule pack.
import { dateText, t } from "../i18n.js";

/** @typedef {import("../i18n.js").Lang} Lang */
/** @typedef {{createElement(tag: string): any}} Doc */

/**
 * Make an element with optional text and attributes.
 * @param {Doc} doc
 * @param {string} tag
 * @param {string} [text]
 * @param {Record<string, string>} [attrs]
 * @returns {any}
 */
export function el(doc, tag, text, attrs = {}) {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/**
 * A link that opens an official page in a new tab.
 * @param {Doc} doc
 * @param {string} href
 * @param {string} text
 * @returns {any}
 */
export function link(doc, href, text) {
  return el(doc, "a", text, { href, target: "_blank", rel: "noopener noreferrer" });
}

/**
 * "Official source:" with one link per source id.
 * @param {Doc} doc
 * @param {string[]} ids
 * @param {Lang} lang
 * @param {any} rules
 * @returns {any}
 */
export function sourcesLine(doc, ids, lang, rules) {
  const p = el(doc, "p", undefined, { class: "source" });
  p.append(`${t("source_label", lang)} `);
  ids.forEach((id, i) => {
    const s = rules.sources[id];
    if (i > 0) p.append(" · ");
    p.append(link(doc, s.url, s.title[lang]));
  });
  return p;
}

/**
 * How many days are left, in words.
 * @param {number} daysLeft
 * @param {Lang} lang
 * @returns {string}
 */
export function daysText(daysLeft, lang) {
  if (daysLeft > 1) return t("days_left", lang, { n: daysLeft });
  if (daysLeft === 1) return t("day_left", lang);
  if (daysLeft === 0) return t("last_day", lang);
  return daysLeft === -1 ? t("day_ago", lang) : t("days_ago", lang, { n: -daysLeft });
}

/**
 * A date line such as "Report by Monday, 11/01/2027 (1 day left)".
 * @param {Doc} doc
 * @param {string} key i18n key with a {date} slot
 * @param {{date: string, weekday: string, daysLeft: number, passed: boolean}} d
 * @param {Lang} lang
 * @returns {any}
 */
export function deadlineLine(doc, key, d, lang) {
  return el(doc, "p", `${t(key, lang, { date: dateText(d, lang) })} (${daysText(d.daysLeft, lang)})`, { class: d.passed ? "deadline passed" : "deadline" });
}

/**
 * One sender result.
 * @param {Doc} doc
 * @param {any} s
 * @param {Lang} lang
 * @param {any} rules
 * @returns {any}
 */
function senderBlock(doc, s, lang, rules) {
  const box = el(doc, "div", undefined, { class: "sender" });
  if (s.number !== undefined) box.append(el(doc, "p", `${t("sender_number", lang)} ${s.number}`));
  if (s.header) {
    const h = s.header;
    box.append(el(doc, "p", `${t("sender_header", lang)} ${[h.prefix, h.sender, h.suffix].filter(Boolean).join("-")}`));
  }
  box.append(el(doc, "p", s.meaning[lang]));
  if (s.lookup) {
    const p = el(doc, "p");
    p.append(link(doc, s.lookup, t("header_lookup", lang)));
    box.append(p);
  }
  box.append(el(doc, "p", s.cannotTellOwner[lang]), sourcesLine(doc, [s.source], lang, rules));
  return box;
}

/**
 * The quote, with the Matched words in a <mark> when the Checker gave them.
 * @param {Doc} doc
 * @param {{quote: string, matched?: string | null, matchedAt?: number | null}} s
 * @returns {any}
 */
export function quoteNode(doc, s) {
  const q = el(doc, "q");
  const at = s.matchedAt;
  const m = s.matched;
  if (typeof m !== "string" || m === "" || typeof at !== "number" || s.quote.slice(at, at + m.length) !== m) {
    q.textContent = s.quote;
    return q;
  }
  const before = s.quote.slice(0, at);
  const after = s.quote.slice(at + m.length);
  if (before) q.append(before);
  q.append(el(doc, "mark", m));
  if (after) q.append(after);
  return q;
}

/**
 * Render a check result: verdict, Signs with quote, explanation and source, senders.
 * @param {Doc} doc
 * @param {any} target
 * @param {any} r an accepted checkMessage result
 * @param {Lang} lang
 * @param {any} rules
 */
export function renderCheck(doc, target, r, lang, rules) {
  const banner = el(doc, "div", undefined, { class: `verdict verdict-${r.verdict}` });
  const words = el(doc, "div");
  // tabindex -1: an example click moves focus to the verdict (peer-ready R1.2).
  words.append(el(doc, "h3", t(`verdict_${r.verdict}`, lang), { tabindex: "-1" }));
  if (r.note) words.append(el(doc, "p", r.note[lang], { class: "note" }));
  banner.append(el(doc, "span", r.verdict === "no_signs_found" ? "ⓘ" : "!", { class: "verdict-icon", "aria-hidden": "true" }), words);
  const nodes = [banner];
  if (r.signs.length) {
    nodes.push(el(doc, "h4", t("signs_heading", lang)));
    const list = el(doc, "ul", undefined, { class: "signs" });
    for (const s of r.signs) {
      const li = el(doc, "li", undefined, { class: `sign-card sign-${s.severity}` });
      li.append(el(doc, "p", s.explain[lang]));
      if (s.quote !== null) {
        const q = el(doc, "p", undefined, { class: "quote" });
        q.append(`${t("quote_label", lang)} `, quoteNode(doc, s));
        li.append(q);
      }
      if (s.note) li.append(el(doc, "p", s.note[lang], { class: "note" }));
      li.append(sourcesLine(doc, s.sources, lang, rules));
      list.append(li);
    }
    nodes.push(list);
  }
  if (r.senders.length) {
    nodes.push(el(doc, "h4", t("sender_heading", lang)));
    for (const s of r.senders) nodes.push(senderBlock(doc, s, lang, rules));
  }
  target.replaceChildren(...nodes);
  target.hidden = false;
}

/**
 * The call or open link for a step value.
 * @param {Doc} doc
 * @param {string} kind "phone" or "url"
 * @param {string} value
 * @returns {any}
 */
export function valueLink(doc, kind, value) {
  return kind === "phone" ? el(doc, "a", value, { href: `tel:${value}` }) : link(doc, value, value);
}

/**
 * The RBI liability block.
 * @param {Doc} doc
 * @param {any} rbi
 * @param {Lang} lang
 * @param {any} rules
 * @returns {any[]}
 */
function rbiNodes(doc, rbi, lang, rules) {
  const nodes = [el(doc, "h4", t("rbi_heading", lang)), el(doc, "p", rbi.scope[lang]), deadlineLine(doc, "zero_by", rbi.zeroLiabilityBy, lang)];
  if (rbi.limitedLiabilityBy) {
    nodes.push(deadlineLine(doc, "limited_by", rbi.limitedLiabilityBy, lang), el(doc, "p", rbi.limitedRule[lang]), el(doc, "h5", t("caps_heading", lang)));
    const caps = el(doc, "ul", undefined, { class: "caps" });
    for (const c of rbi.limitedCaps) caps.append(el(doc, "li", `₹${c.cap.toLocaleString("en-IN")}: ${c.accounts[lang]}`));
    nodes.push(caps);
  }
  if (rbi.afterRule) nodes.push(el(doc, "p", rbi.afterRule[lang]));
  if (rbi.oneTimeRelief) nodes.push(el(doc, "p", rbi.oneTimeRelief.conditions[lang]), deadlineLine(doc, "relief_by", rbi.oneTimeRelief.reportBy, lang));
  nodes.push(el(doc, "p", `${t("applies_to", lang)} ${rbi.appliesTo[lang]}`), el(doc, "p", rbi.notCovered[lang]), sourcesLine(doc, [rbi.source], lang, rules));
  return nodes;
}

/**
 * Render reporting steps: each step's label, phone or link, deadline and notes; the RBI block.
 * @param {Doc} doc
 * @param {any} target
 * @param {any} r an accepted getReportSteps result
 * @param {Lang} lang
 * @param {any} rules
 */
export function renderSteps(doc, target, r, lang, rules) {
  const list = el(doc, "ol", undefined, { class: "steps" });
  for (const s of r.steps) {
    const li = el(doc, "li", undefined, { class: "step" });
    const value = el(doc, "p", undefined, { class: "step-value" });
    value.append(valueLink(doc, s.kind, s.value));
    li.append(el(doc, "p", s.label[lang]), value);
    if (s.deadline) li.append(deadlineLine(doc, "report_by", s.deadline, lang));
    for (const n of s.notes) li.append(el(doc, "p", n[lang], { class: "note" }));
    li.append(sourcesLine(doc, s.sources, lang, rules));
    list.append(li);
  }
  const nodes = [list];
  if (r.rbi) nodes.push(...rbiNodes(doc, r.rbi, lang, rules));
  for (const n of r.notes) nodes.push(el(doc, "p", n[lang], { class: "note" }));
  target.replaceChildren(...nodes);
  target.hidden = false;
}

/**
 * Render a draft: the text to paste, where to send it and its notes.
 * @param {Doc} doc
 * @param {any} target
 * @param {any} r an accepted draftComplaint result
 * @param {Lang} lang
 * @param {any} rules
 */
export function renderDraft(doc, target, r, lang, rules) {
  const to = el(doc, "p");
  to.append(`${t("send_to", lang)} `, valueLink(doc, r.sendTo.startsWith("https://") ? "url" : "phone", r.sendTo));
  const nodes = [el(doc, "pre", r.text, { class: "draft-text" }), to, el(doc, "p", r.note[lang], { class: "note" })];
  for (const n of r.notes) nodes.push(el(doc, "p", n[lang], { class: "note" }));
  nodes.push(sourcesLine(doc, [r.source], lang, rules));
  target.replaceChildren(...nodes);
  target.hidden = false;
}
