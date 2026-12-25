// @ts-check
// Reporting steps, deadlines and the RBI liability rule (design → Dates, getReportSteps()).
// Pure: no DOM, no network, no clock; today is passed in.
import { addWorkingDays, dateInfo, parseIso, windowEnd } from "./dates.js";

/** @typedef {{en: string, hi: string}} Text */
/** @typedef {{id: string, en: string, hi: string}} Note */
/** @typedef {import("./dates.js").DateInfo} DateInfo */
/** @typedef {DateInfo & {rule: string, source: string}} Deadline */
/**
 * @typedef {object} Step
 * @property {number} order
 * @property {string} channelId
 * @property {Text} label
 * @property {string} value
 * @property {string} kind
 * @property {string[]} sources
 * @property {Deadline} [deadline]
 * @property {Note[]} notes
 */
/** @typedef {{ok: false, reason: string, field: string}} Refusal */

/**
 * @param {string} reason
 * @param {string} field
 * @returns {Refusal}
 */
function refuse(reason, field) {
  return { ok: false, reason, field };
}

/**
 * A pack note with its id.
 * @param {any} rules
 * @param {string} id
 * @returns {Note}
 */
function note(rules, id) {
  return { id, ...rules.notes[id] };
}

/**
 * Is an optional field absent (null, undefined or "")?
 * @param {unknown} v
 * @returns {boolean}
 */
function absent(v) {
  return v === null || v === undefined || v === "";
}

/**
 * Validate an optional date that must not be after today.
 * @param {unknown} value
 * @param {string} field
 * @param {string} today
 * @returns {Refusal | null}
 */
function checkDate(value, field, today) {
  if (parseIso(value) === null) return refuse("date_invalid", field);
  if (/** @type {string} */ (value) > today) return refuse("date_future", field);
  return null;
}

/**
 * The RBI liability block for a money-lost transaction date.
 * @param {string} incidentDate
 * @param {string | undefined} bankMessageDate
 * @param {string} today
 * @param {any} rules
 * @returns {{rbi: any, notes: Note[]}}
 */
function rbiBlock(incidentDate, bankMessageDate, today, rules) {
  const old = rules.rbiLiability.find((/** @type {{id: string}} */ r) => r.id === "rbi_2017");
  const neu = rules.rbiLiability.find((/** @type {{id: string}} */ r) => r.id === "rbi_2027");
  const common = (/** @type {any} */ r) => ({ rule: r.id, appliesTo: r.appliesTo, notCovered: r.notCovered, scope: r.scope, source: r.source });
  if (incidentDate <= old.transactionsTo) {
    const from = bankMessageDate ?? incidentDate;
    const notes = [note(rules, "workingDays"), note(rules, "holidays")];
    if (bankMessageDate === undefined) notes.unshift(note(rules, "bankDateMissing"));
    const rbi = {
      ...common(old),
      countedFrom: bankMessageDate === undefined ? "transaction" : "bank_message",
      zeroLiabilityBy: dateInfo(addWorkingDays(from, old.zeroWithin), today),
      limitedLiabilityBy: dateInfo(addWorkingDays(from, old.limitedWithin), today),
      limitedRule: old.limitedRule,
      limitedCaps: old.limitedCaps,
    };
    return { rbi, notes };
  }
  /** @type {any} */
  const rbi = {
    ...common(neu),
    countedFrom: "transaction",
    zeroLiabilityBy: dateInfo(windowEnd(incidentDate, neu.zeroWithin), today),
    afterRule: neu.afterRule,
  };
  const relief = neu.oneTimeRelief;
  if (incidentDate <= relief.transactionsTo) {
    rbi.oneTimeRelief = {
      reportBy: dateInfo(windowEnd(incidentDate, relief.within), today),
      maxGrossLoss: relief.maxGrossLoss,
      percent: relief.percent,
      cap: relief.cap,
      conditions: relief.conditions,
    };
  }
  return { rbi, notes: [] };
}

/**
 * Reporting steps for a situation, with deadlines when the incident date is given.
 * @param {{situation?: unknown, incidentDate?: unknown, bankMessageDate?: unknown, today?: unknown}} input
 * @param {any} rules
 * @returns {{ok: true, situation: string, steps: Step[], rbi?: object, notes: Note[]} | Refusal}
 */
export function getReportSteps(input, rules) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return refuse("situation_unknown", "situation");
  const { situation } = input;
  if (typeof situation !== "string" || !Object.hasOwn(rules.situations, situation)) return refuse("situation_unknown", "situation");
  if (parseIso(input.today) === null) return refuse("date_invalid", "today");
  const today = /** @type {string} */ (input.today);
  const incident = absent(input.incidentDate) ? undefined : input.incidentDate;
  const bank = absent(input.bankMessageDate) ? undefined : input.bankMessageDate;
  if (incident !== undefined) {
    const bad = checkDate(incident, "incidentDate", today);
    if (bad) return bad;
  }
  if (bank !== undefined) {
    if (incident === undefined) return refuse("bank_date_needs_incident", "incidentDate");
    const bad = checkDate(bank, "bankMessageDate", today);
    if (bad) return bad;
    if (/** @type {string} */ (bank) < /** @type {string} */ (incident)) return refuse("bank_date_before_incident", "bankMessageDate");
  }
  const incidentDate = /** @type {string | undefined} */ (incident);
  /** @type {Step[]} */
  const steps = rules.situations[situation].map((/** @type {string} */ id, /** @type {number} */ i) => {
    const ch = rules.channels.find((/** @type {{id: string}} */ c) => c.id === id);
    /** @type {Step} */
    const step = { order: i + 1, channelId: ch.id, label: ch.label, value: ch.value, kind: ch.kind, sources: ch.sources, notes: [] };
    if (ch.windowDays && incidentDate !== undefined) {
      const info = dateInfo(windowEnd(incidentDate, ch.windowDays), today);
      step.deadline = { ...info, rule: "calendar_days_incident_day_1", source: ch.windowSource };
      if (info.passed) step.notes.push(note(rules, "passed"));
    }
    if (ch.id === "ucc_1909") step.notes.push(note(rules, "dndUnregistered"));
    return step;
  });
  if (situation !== "money_lost" || incidentDate === undefined) return { ok: true, situation, steps, notes: [] };
  const { rbi, notes } = rbiBlock(incidentDate, /** @type {string | undefined} */ (bank), today, rules);
  const dates = [rbi.zeroLiabilityBy, rbi.limitedLiabilityBy, rbi.oneTimeRelief?.reportBy];
  if (dates.some((d) => d?.passed)) notes.push(note(rules, "passed"));
  return { ok: true, situation, steps, rbi, notes };
}
