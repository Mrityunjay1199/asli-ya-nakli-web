// @ts-check
// Renders the saved-cases list with textContent and text nodes only.
import { dateText, t } from "../i18n.js";
import { daysText, el, sourcesLine } from "./render.js";
/** @typedef {import("../i18n.js").Lang} Lang */
/**
 * Render the case list from App.page state. Refs are not in the state, so the list
 * shows titles, dates and deadlines; each case gets a Copy summary and a Delete button.
 * @param {import("./render.js").Doc} doc
 * @param {any} target
 * @param {any} state App.page.getState()
 * @param {Lang} lang
 * @param {any} rules
 * @param {(id: string, title: string) => void} onDelete
 * @param {import("./case-summary.js").SummaryCopy} summary
 */
export function renderCases(doc, target, state, lang, rules, onDelete, summary) {
  summary.reset(state.cases.map((/** @type {any} */ c) => c.id));
  if (!state.cases.length) {
    target.replaceChildren(el(doc, "p", t("no_cases", lang), { class: "note" }));
    return;
  }
  const list = el(doc, "ul", undefined, { class: "cases" });
  for (const c of state.cases) {
    const li = el(doc, "li", undefined, { class: "case" });
    // Each case's buttons are described by its title, so a screen reader can tell them apart.
    li.append(el(doc, "h3", c.title, { id: `case-title-${c.id}` }), el(doc, "p", dateText({ date: c.date, weekday: c.dateWeekday }, lang)));
    const dl = el(doc, "ul", undefined, { class: "case-deadlines" });
    for (const d of c.deadlines) {
      const item = el(doc, "li", undefined, { class: d.passed ? "passed" : "" });
      item.append(el(doc, "p", `${t(`deadline_${d.id}`, lang)}: ${dateText(d, lang)} (${daysText(d.daysLeft, lang)})`), sourcesLine(doc, [d.source], lang, rules));
      dl.append(item);
    }
    if (c.deadlines.length) li.append(dl);
    const [copy, status, box] = summary.controls(doc, c.id, lang);
    const del = el(doc, "button", t("delete_button", lang), { type: "button", class: "secondary" });
    del.addEventListener("click", () => onDelete(c.id, c.title));
    for (const b of [copy, del]) b.setAttribute("aria-describedby", `case-title-${c.id}`);
    const buttons = el(doc, "div", undefined, { class: "case-buttons" });
    buttons.append(copy, del);
    li.append(buttons, status, box);
    list.append(li);
  }
  target.replaceChildren(list);
}
