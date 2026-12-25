// @ts-check
// A saved case as plain text the visitor can paste elsewhere (design → Page, R4).
// Pure: no DOM, no clock; today and every label are passed in, so core imports no page code.
import { parseIso, weekday } from "./dates.js";
/**
 * @typedef {object} SummaryLabels page strings, already in the summary's language
 * @property {string} date heading of the case date, such as "Date it happened"
 * @property {string} situation heading of what happened, such as "What happened"
 * @property {string} deadlines heading of the deadlines with a {date} slot for today
 * @property {string} refs heading of the reference numbers
 * @property {string} source the words before a source, such as "Official source:"
 * @property {Record<string, string>} situations situation id → its text
 * @property {Record<string, string>} deadlineNames deadline id → its name
 * @property {Record<string, string>} weekdays English weekday name → its name
 * @property {Record<string, {url: string, title: Record<string, string>}>} sources the Rule pack sources
 */
/**
 * @typedef {object} SummaryCase a case as `Page.caseView(c, today, true)` returns it
 * @property {string} title
 * @property {string} date
 * @property {string} situation
 * @property {{id: string, date: string, daysLeft: number, source: string}[]} deadlines
 * @property {string[]} refs
 */
/**
 * The case as plain text: title, date, what happened, each deadline with its date,
 * days left as of today and its source, then the reference numbers.
 * @param {SummaryCase} caseView
 * @param {string} lang the summary's language, used for the source titles
 * @param {SummaryLabels} labels
 * @param {(daysLeft: number, lang: any) => string} daysText days left in words
 * @param {string} today YYYY-MM-DD
 * @returns {{ok: true, text: string} | {ok: false, reason: string, field: string}}
 */
export function caseSummary(caseView, lang, labels, daysText, today) {
  if (parseIso(today) === null) return { ok: false, reason: "date_invalid", field: "today" };
  const day = (/** @type {string} */ iso) => {
    const [y, m, d] = iso.split("-");
    return `${labels.weekdays[weekday(iso)]}, ${d}/${m}/${y}`;
  };
  const lines = [caseView.title, `${labels.date}: ${day(caseView.date)}`, `${labels.situation}: ${labels.situations[caseView.situation] ?? caseView.situation}`];
  if (caseView.deadlines.length) {
    lines.push("", `${labels.deadlines.replace("{date}", day(today))}:`);
    for (const d of caseView.deadlines) {
      lines.push(`- ${labels.deadlineNames[d.id] ?? d.id}: ${day(d.date)} (${daysText(d.daysLeft, lang)})`);
      const s = labels.sources[d.source];
      if (s) lines.push(`  ${labels.source} ${s.title[lang]} ${s.url}`);
    }
  }
  if (caseView.refs.length) lines.push("", `${labels.refs}:`, ...caseView.refs.map((r) => `- ${r}`));
  return { ok: true, text: lines.join("\n") };
}
