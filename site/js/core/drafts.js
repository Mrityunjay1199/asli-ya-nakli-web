// @ts-check
// Complaint drafts for 1909 and Chakshu (design → draftComplaint, Req 4).
// Pure: no DOM, no network, no clock; today is passed in. Nothing is sent.
import { formatDate, parseIso } from "./dates.js";

/** @typedef {{en: string, hi: string}} Text */
/** @typedef {{id: string, en: string, hi: string}} Note */
/** @typedef {{ok: true, kind: string, text: string, sendTo: string, note: Text, notes: Note[], source: string}} Draft */
/** @typedef {{ok: false, reason: string, field: string}} Refusal */

export const SENDER_MAX = 20;
export const SUMMARY_MAX = 500;
const REQUIRED = { ucc_1909: ["sender", "date"], chakshu: ["summary", "date"] };
/** @type {Record<string, ("sender" | "summary")[]>} */
const USED = { ucc_1909: ["sender"], chakshu: ["sender", "summary"] };
const LIMITS = { sender: SENDER_MAX, summary: SUMMARY_MAX };

/**
 * @param {string} reason
 * @param {string} field
 * @returns {Refusal}
 */
function refuse(reason, field) {
  return { ok: false, reason, field };
}

/**
 * Fill {name} slots in one pass, so visitor text that holds "{date}" stays as typed.
 * @param {string} format
 * @param {Record<string, string>} values
 * @returns {string}
 */
function fill(format, values) {
  return format.replace(/\{(\w+)\}/gu, (slot, name) => (Object.hasOwn(values, name) ? values[name] : slot));
}

/**
 * Draft a complaint text from the visitor's details and the pack format.
 * @param {{kind?: unknown, sender?: unknown, date?: unknown, summary?: unknown, today?: unknown}} input
 * @param {any} rules
 * @returns {Draft | Refusal}
 */
export function draftComplaint(input, rules) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return refuse("value_invalid", "kind");
  const { kind } = input;
  if (kind !== "ucc_1909" && kind !== "chakshu") return refuse("value_invalid", "kind");
  if (parseIso(input.today) === null) return refuse("date_invalid", "today");
  /** @type {Record<string, string>} */
  const given = {};
  for (const field of USED[kind]) {
    const v = input[field];
    if (v === null || v === undefined) continue;
    if (typeof v !== "string") return refuse("value_invalid", field);
    if ([...v].length > LIMITS[field]) return refuse("field_too_long", field);
    let value = field === "sender" ? v.trim().replace(/\s+/gu, " ") : v.trim();
    if (field === "sender" && kind === "ucc_1909") {
      if (/[,،、﹑︐⸴‚]/u.test(value.normalize("NFKC"))) return refuse("value_invalid", field);
      if (/^[\d\s+\-()]+$/u.test(value)) value = value.replace(/\s/gu, "");
    }
    if (value !== "") given[field] = value;
  }
  for (const field of REQUIRED[kind]) {
    if (field === "date" ? input.date === null || input.date === undefined || input.date === "" : !(field in given)) return refuse("field_missing", field);
  }
  if (parseIso(input.date) === null) return refuse("date_invalid", "date");
  const date = /** @type {string} */ (input.date);
  if (date > /** @type {string} */ (input.today)) return refuse("date_future", "date");
  const d = rules.drafts[kind];
  /** @type {Record<string, string>} */
  const values = { date: formatDate(date, d.dateFormat), sender: given.sender ?? "", summary: given.summary ?? "" };
  /** @type {Note[]} */
  const notes = [];
  if (kind === "chakshu") values.fromSender = given.sender ? fill(d.fromSender, { sender: given.sender }) : "";
  else notes.push({ id: "dndUnregistered", ...rules.notes.dndUnregistered });
  return { ok: true, kind, text: fill(d.format, values), sendTo: d.sendTo, note: d.note, notes, source: d.source };
}
