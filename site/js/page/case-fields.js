// @ts-check
// The fields of a case to save, checked and normalised, with the deadlines the site
// works out for it (split from app.js, peer-ready Task 6). Pure: no storage, no DOM.
import { getReportSteps } from "../core/steps.js";

export const TITLE_MAX = 80;
export const REFS_MAX = 5;
export const REF_MAX = 40;

/** @typedef {{ok: false, reason: string, field: string}} Refusal */
/** @typedef {import("./cases.js").StoredDeadline} StoredDeadline */
/** @typedef {{title: string, date: string, situation: string, refs: string[], deadlines: StoredDeadline[]}} CaseFields */

/**
 * @param {string} reason
 * @param {string} field
 * @returns {Refusal}
 */
export function refuse(reason, field) {
  return { ok: false, reason, field };
}

/**
 * Check a case's fields and work out its deadlines from the date it happened.
 * @param {Record<string, unknown>} input {title, date, refs, situation}, already picked
 * @param {string} today YYYY-MM-DD in the pack's time zone
 * @param {any} pack the Rule pack
 * @returns {{ok: true, case: CaseFields} | Refusal}
 */
export function caseFields(input, today, pack) {
  const { title, date, refs, situation } = input;
  if (title === undefined || title === null || (typeof title === "string" && title.trim() === "")) return refuse("field_missing", "title");
  if (typeof title !== "string") return refuse("value_invalid", "title");
  if ([...title].length > TITLE_MAX) return refuse("field_too_long", "title");
  /** @type {string[]} */
  let list = [];
  if (refs !== undefined && refs !== null) {
    if (!Array.isArray(refs)) return refuse("value_invalid", "refs");
    for (const ref of refs) {
      if (typeof ref !== "string") return refuse("value_invalid", "refs");
      if ([...ref].length > REF_MAX) return refuse("field_too_long", "refs");
    }
    list = refs.map((r) => r.trim()).filter((r) => r !== "");
    if (list.length > REFS_MAX) return refuse("too_many_refs", "refs");
  }
  if (date === undefined || date === null || date === "") return refuse("field_missing", "date");
  const steps = /** @type {any} */ (getReportSteps({ situation, incidentDate: date, today }, pack));
  if (!steps.ok) return steps.field === "incidentDate" ? refuse(steps.reason, "date") : steps;
  /** @type {StoredDeadline[]} */
  const deadlines = steps.steps
    .filter((/** @type {any} */ s) => s.deadline)
    .map((/** @type {any} */ s) => ({ id: s.channelId, date: s.deadline.date, rule: s.deadline.rule, source: s.deadline.source }));
  if (steps.rbi) {
    const { rbi } = steps;
    const add = (/** @type {string} */ id, /** @type {{date: string} | undefined} */ d) => d && deadlines.push({ id, date: d.date, rule: rbi.rule, source: rbi.source });
    add("rbi_zero_liability", rbi.zeroLiabilityBy);
    add("rbi_limited_liability", rbi.limitedLiabilityBy);
    add("rbi_one_time_relief", rbi.oneTimeRelief?.reportBy);
  }
  return { ok: true, case: { title: title.trim(), date: /** @type {string} */ (date), situation: /** @type {string} */ (situation), refs: list, deadlines } };
}
