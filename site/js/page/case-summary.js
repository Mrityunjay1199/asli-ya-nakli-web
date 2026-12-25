// @ts-check
// The "Copy summary" of a saved case (R4). Page-only: no site action or shared read
// calls this, so the reference numbers in a summary never reach the assistant (K-089).
import { caseSummary as summaryText } from "../core/summary.js";
import { t } from "../i18n.js";
import { daysText, el } from "./render.js";
/** @typedef {import("../i18n.js").Lang} Lang */
/** @typedef {import("./case-fields.js").Refusal} Refusal */
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/**
 * The summary labels in one language, from i18n.js and the Rule pack.
 * @param {import("../core/summary.js").SummaryCase} view
 * @param {Lang} lang
 * @param {any} rules
 * @returns {import("../core/summary.js").SummaryLabels}
 */
function labels(view, lang, rules) {
  const names = (/** @type {string} */ prefix, /** @type {string[]} */ ids) => Object.fromEntries(ids.map((id) => [id, t(`${prefix}${id}`, lang)]));
  return {
    date: t("case_date_label", lang),
    situation: t("summary_situation", lang),
    deadlines: t("summary_deadlines", lang),
    refs: t("summary_refs", lang),
    source: t("source_label", lang),
    situations: names("situation_", Object.keys(rules.situations)),
    deadlineNames: names("deadline_", view.deadlines.map((d) => d.id)),
    weekdays: names("weekday_", WEEKDAYS),
    sources: rules.sources,
  };
}
/**
 * The plain-text summary of one saved case, with its refs, in the page language.
 * @param {import("./app.js").Page} page
 * @param {unknown} input {id}
 * @param {Lang} lang
 * @returns {{ok: true, text: string} | Refusal}
 */
export function caseSummary(page, input, lang) {
  const id = input !== null && typeof input === "object" ? /** @type {{id?: unknown}} */ (input).id : undefined;
  const c = typeof id === "string" ? page.store.get(id) : undefined;
  if (!c) return { ok: false, reason: "case_unknown", field: "id" };
  const today = page.todayIso();
  const view = /** @type {import("../core/summary.js").SummaryCase} */ (page.caseView(c, today, true));
  return summaryText(view, lang, labels(view, lang, page.pack()), daysText, today);
}
/** The per-case "Copy summary" controls and what the last copy did. */
export class SummaryCopy {
  /**
   * @param {import("./app.js").Page} page
   * @param {() => ({writeText(text: string): Promise<void>} | undefined)} clipboard read on each copy
   */
  constructor(page, clipboard) {
    this.page = page;
    this.clipboard = clipboard;
    /** @type {{id: string, status: string, reveal: boolean} | null} the last copy, kept across re-renders */
    this.last = null;
    /** @type {Map<string, {status: any, box: any}>} the rendered controls of each case */
    this.nodes = new Map();
  }
  /**
   * Forget the controls of the last drawing, and the last copy of a case that is gone, so a
   * later case with the same id never opens an old summary.
   * @param {string[]} ids the cases about to be drawn
   */
  reset(ids) {
    this.nodes.clear();
    if (this.last && !ids.includes(this.last.id)) this.last = null;
  }
  /**
   * The button, its status line and the text box (hidden until a copy fails) for one case.
   * @param {import("./render.js").Doc} doc
   * @param {string} id
   * @param {Lang} lang
   * @returns {any[]}
   */
  controls(doc, id, lang) {
    const button = el(doc, "button", t("summary_button", lang), { type: "button", class: "secondary" });
    const status = el(doc, "p", undefined, { role: "status", class: "summary-status" });
    const box = el(doc, "textarea", undefined, { class: "summary-box", rows: "8", "aria-label": t("summary_box_label", lang) });
    box.readOnly = true;
    box.hidden = true;
    const last = this.last?.id === id ? this.last : null;
    if (last) status.textContent = t(last.status, lang);
    const r = last?.reveal ? this.page.caseSummary({ id }, lang) : null;
    if (r?.ok) show(box, r.text);
    this.nodes.set(id, { status, box });
    button.addEventListener("click", () => this.copy(id, lang));
    return [button, status, box];
  }
  /**
   * Copy the summary; when the clipboard is blocked, show it selected in the text box (R4.3).
   * @param {string} id
   * @param {Lang} lang
   */
  async copy(id, lang) {
    const r = this.page.caseSummary({ id }, lang);
    if (!r.ok) return;
    let reveal = false;
    try {
      const clipboard = this.clipboard();
      if (!clipboard) throw new Error("No clipboard");
      await clipboard.writeText(r.text);
    } catch {
      reveal = true;
    }
    this.last = { id, status: reveal ? "summary_copy_failed" : "summary_copied", reveal };
    // Read the nodes after the wait: the list may have been drawn again meanwhile.
    const nodes = this.nodes.get(id);
    if (!nodes) return;
    nodes.status.textContent = t(this.last.status, lang);
    nodes.box.hidden = true;
    if (!reveal) return;
    show(nodes.box, r.text);
    nodes.box.focus();
    nodes.box.select();
  }
}
/**
 * Fill and show the read-only text box.
 * @param {any} box
 * @param {string} text
 */
function show(box, text) {
  box.value = text;
  box.hidden = false;
}
