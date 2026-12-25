// @ts-check
// Tests for getReportSteps() (tasks.md → Task 4).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getReportSteps } from "../../site/js/core/steps.js";
import { bannedMatchers, collectStrings, findBanned } from "../helpers/banned.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const banned = bannedMatchers(rules.bannedWords);
const TODAY = "2027-01-10";
const SITUATIONS = ["money_lost", "attempted_fraud", "spam_commercial", "intl_call_plus91", "unknown_connection"];

/**
 * Run getReportSteps and assert it did not refuse.
 * @param {object} input
 * @returns {any}
 */
function ok(input) {
  const r = /** @type {any} */ (getReportSteps(/** @type {any} */ ({ today: TODAY, ...input }), rules));
  assert.equal(r.ok, true, `${JSON.stringify(input)} refused: ${JSON.stringify(r)}`);
  return r;
}

/**
 * Note ids of a list.
 * @param {{id: string}[]} notes
 * @returns {string[]}
 */
const noteIds = (notes) => notes.map((n) => n.id);

test("each situation gives its steps, each with a URL or phone value from the pack", () => {
  assert.deepEqual(Object.keys(rules.situations).sort(), [...SITUATIONS].sort());
  for (const situation of SITUATIONS) {
    const r = ok({ situation });
    assert.equal(r.situation, situation);
    assert.deepEqual(r.steps.map((/** @type {any} */ s) => s.channelId), rules.situations[situation]);
    r.steps.forEach((/** @type {any} */ s, /** @type {number} */ i) => {
      assert.equal(s.order, i + 1);
      const ch = rules.channels.find((/** @type {{id: string}} */ c) => c.id === s.channelId);
      assert.equal(s.value, ch.value);
      assert.deepEqual(s.label, ch.label);
      assert.ok(s.label.en && s.label.hi);
      if (s.kind === "url") assert.match(s.value, /^https:\/\//u, s.channelId);
      else {
        assert.equal(s.kind, "phone", s.channelId);
        assert.match(s.value, /^\d{4,10}$/u, s.channelId);
      }
      assert.ok(s.sources.length > 0);
    });
    assert.equal(r.rbi, undefined);
  }
});

test("money lost puts 1930, then cybercrime.gov.in, then the bank first", () => {
  const r = ok({ situation: "money_lost" });
  assert.deepEqual(r.steps.slice(0, 3).map((/** @type {any} */ s) => s.channelId), ["cyber_1930", "ncrp_portal", "bank_helpline"]);
  assert.equal(r.steps[0].value, "1930");
  assert.equal(r.steps[1].value, "https://cybercrime.gov.in/");
});

test("unknown or missing situation, bad input and a bad today are refused", () => {
  for (const situation of ["lost_money", "", undefined, 3, "toString", "__proto__"]) {
    assert.deepEqual(getReportSteps(/** @type {any} */ ({ situation, today: TODAY }), rules), { ok: false, reason: "situation_unknown", field: "situation" }, String(situation));
  }
  assert.deepEqual(getReportSteps(/** @type {any} */ (null), rules), { ok: false, reason: "situation_unknown", field: "situation" });
  for (const today of [undefined, "2027-1-10", "2027-02-30"]) {
    assert.deepEqual(getReportSteps({ situation: "money_lost", today }, rules), { ok: false, reason: "date_invalid", field: "today" });
  }
});

test("incident and bank message dates: invalid, future and order refusals name the field", () => {
  const refusal = (/** @type {object} */ input) => getReportSteps(/** @type {any} */ ({ situation: "money_lost", today: TODAY, ...input }), rules);
  assert.deepEqual(refusal({ incidentDate: "2027-02-30" }), { ok: false, reason: "date_invalid", field: "incidentDate" });
  assert.deepEqual(refusal({ incidentDate: "10/01/2027" }), { ok: false, reason: "date_invalid", field: "incidentDate" });
  assert.deepEqual(refusal({ incidentDate: "2027-01-11" }), { ok: false, reason: "date_future", field: "incidentDate" });
  assert.deepEqual(refusal({ incidentDate: "2027-01-05", bankMessageDate: "2027-13-01" }), { ok: false, reason: "date_invalid", field: "bankMessageDate" });
  assert.deepEqual(refusal({ incidentDate: "2027-01-05", bankMessageDate: "2027-01-11" }), { ok: false, reason: "date_future", field: "bankMessageDate" });
  assert.deepEqual(refusal({ incidentDate: "2027-01-05", bankMessageDate: "2027-01-04" }), { ok: false, reason: "bank_date_before_incident", field: "bankMessageDate" });
  assert.deepEqual(refusal({ bankMessageDate: "2027-01-05" }), { ok: false, reason: "bank_date_needs_incident", field: "incidentDate" });
  for (const r of [refusal({ incidentDate: "x" }), refusal({ incidentDate: "2027-01-11" }), refusal({ bankMessageDate: "2027-01-05" })]) {
    const reason = /** @type {any} */ (r).reason;
    assert.ok(rules.reasons[reason].en && rules.reasons[reason].hi, reason);
  }
  assert.equal(ok({ situation: "money_lost", incidentDate: TODAY, bankMessageDate: TODAY }).ok, true);
  assert.equal(ok({ situation: "money_lost", incidentDate: null, bankMessageDate: "" }).rbi, undefined);
});

test("1909 and Chakshu deadlines: incident + 6 and + 29 days, with weekday and days left", () => {
  const spam = ok({ situation: "spam_commercial", incidentDate: "2027-01-05" }).steps[0];
  assert.deepEqual(spam.deadline, { date: "2027-01-11", weekday: "Monday", daysLeft: 1, passed: false, rule: "calendar_days_incident_day_1", source: "pib_tcccpr_2025" });
  const fraud = ok({ situation: "attempted_fraud", incidentDate: "2027-01-05" }).steps[0];
  assert.deepEqual(fraud.deadline, { date: "2027-02-03", weekday: "Wednesday", daysLeft: 24, passed: false, rule: "calendar_days_incident_day_1", source: "chakshu" });
  assert.equal(ok({ situation: "attempted_fraud" }).steps[0].deadline, undefined);
  assert.equal(ok({ situation: "intl_call_plus91", incidentDate: "2027-01-05" }).steps[0].deadline, undefined);
});

test("days left 0, positive and negative; a passed deadline keeps its step with the passed note", () => {
  const zero = ok({ situation: "spam_commercial", incidentDate: "2027-01-04" }).steps[0];
  assert.equal(zero.deadline.daysLeft, 0);
  assert.equal(zero.deadline.passed, false);
  assert.ok(!noteIds(zero.notes).includes("passed"));
  const past = ok({ situation: "spam_commercial", incidentDate: "2027-01-01" });
  assert.equal(past.steps.length, 1);
  assert.equal(past.steps[0].deadline.daysLeft, -3);
  assert.equal(past.steps[0].deadline.passed, true);
  assert.deepEqual(noteIds(past.steps[0].notes), ["passed", "dndUnregistered"]);
  assert.equal(past.steps[0].notes[0].en, rules.notes.passed.en);
});

test("spam_commercial steps carry the DND note", () => {
  const step = ok({ situation: "spam_commercial" }).steps[0];
  assert.deepEqual(step.notes, [{ id: "dndUnregistered", ...rules.notes.dndUnregistered }]);
  for (const situation of SITUATIONS.filter((s) => s !== "spam_commercial")) {
    for (const s of ok({ situation }).steps) assert.ok(!noteIds(s.notes).includes("dndUnregistered"), situation);
  }
});

test("RBI 2017 with a bank message date: Mon–Sat working days, Sunday skipped, across the year end", () => {
  const r = ok({ situation: "money_lost", incidentDate: "2026-12-31", bankMessageDate: "2026-12-31", today: "2027-01-02" });
  const old = rules.rbiLiability[0];
  assert.equal(r.rbi.rule, "rbi_2017");
  assert.equal(r.rbi.countedFrom, "bank_message");
  assert.deepEqual(r.rbi.zeroLiabilityBy, { date: "2027-01-04", weekday: "Monday", daysLeft: 2, passed: false });
  assert.deepEqual(r.rbi.limitedLiabilityBy, { date: "2027-01-08", weekday: "Friday", daysLeft: 6, passed: false });
  assert.deepEqual(r.rbi.appliesTo, old.appliesTo);
  assert.deepEqual(r.rbi.notCovered, old.notCovered);
  assert.deepEqual(r.rbi.limitedCaps, old.limitedCaps);
  assert.deepEqual(r.rbi.limitedCaps.map((/** @type {{cap: number}} */ c) => c.cap), [5000, 10000, 25000]);
  assert.deepEqual(r.rbi.limitedRule, old.limitedRule);
  assert.deepEqual(r.rbi.scope, old.scope);
  assert.equal(r.rbi.source, "rbi_2017");
  assert.match(r.rbi.notCovered.en, /not checked/u);
  assert.match(r.rbi.notCovered.en, /ask your bank/u);
  assert.equal(r.rbi.oneTimeRelief, undefined);
  assert.deepEqual(noteIds(r.notes), ["workingDays", "holidays"]);
  const later = ok({ situation: "money_lost", incidentDate: "2026-12-30", bankMessageDate: "2027-01-02", today: "2027-01-02" });
  assert.equal(later.rbi.zeroLiabilityBy.date, "2027-01-06");
});

test("RBI 2017 without a bank message date counts from the transaction date, with the note", () => {
  const r = ok({ situation: "money_lost", incidentDate: "2026-12-31", today: "2027-01-02" });
  assert.equal(r.rbi.countedFrom, "transaction");
  assert.equal(r.rbi.zeroLiabilityBy.date, "2027-01-04");
  assert.deepEqual(noteIds(r.notes), ["bankDateMissing", "workingDays", "holidays"]);
  assert.match(r.notes[2].en, /holidays/u);
});

test("RBI 2027 on 1 Jan 2027: 5 calendar days, appliesTo, notCovered, scope and the relief with every condition", () => {
  const r = ok({ situation: "money_lost", incidentDate: "2027-01-01", bankMessageDate: "2027-01-02", today: "2027-01-02" });
  const neu = rules.rbiLiability[1];
  assert.equal(r.rbi.rule, "rbi_2027");
  assert.equal(r.rbi.countedFrom, "transaction");
  assert.deepEqual(r.rbi.zeroLiabilityBy, { date: "2027-01-05", weekday: "Tuesday", daysLeft: 3, passed: false });
  assert.equal(r.rbi.limitedLiabilityBy, undefined);
  assert.deepEqual(r.rbi.appliesTo, neu.appliesTo);
  assert.deepEqual(r.rbi.notCovered, neu.notCovered);
  assert.deepEqual(r.rbi.scope, neu.scope);
  assert.deepEqual(r.rbi.afterRule, neu.afterRule);
  assert.equal(r.rbi.source, "rbi_2026_167");
  assert.match(r.rbi.notCovered.en, /not checked/u);
  assert.match(r.rbi.notCovered.en, /ask your bank/u);
  for (const kind of ["small finance banks", "payments banks", "regional rural banks", "local area banks"]) {
    assert.ok(r.rbi.notCovered.en.includes(kind) && r.rbi.appliesTo.en.includes(kind), kind);
  }
  assert.deepEqual(r.rbi.oneTimeRelief, {
    reportBy: { date: "2027-01-05", weekday: "Tuesday", daysLeft: 3, passed: false },
    maxGrossLoss: 50000,
    percent: 85,
    cap: 25000,
    conditions: neu.oneTimeRelief.conditions,
  });
  for (const bit of ["₹50,000", "85%", "₹25,000", "once in a lifetime", "1930", "cybercrime.gov.in", "5 calendar days", "45 calendar days", "60"]) {
    assert.ok(r.rbi.oneTimeRelief.conditions.en.includes(bit), bit);
  }
  assert.deepEqual(r.notes, []);
});

test("RBI 2026-12-31 vs 2027-01-01 picks the rule by transaction date; 2027-12-31 has the relief, 2028-01-01 not", () => {
  assert.equal(ok({ situation: "money_lost", incidentDate: "2026-12-31" }).rbi.rule, "rbi_2017");
  assert.equal(ok({ situation: "money_lost", incidentDate: "2027-01-01" }).rbi.rule, "rbi_2027");
  const late = { situation: "money_lost", today: "2028-01-02" };
  assert.ok(ok({ ...late, incidentDate: "2027-12-31" }).rbi.oneTimeRelief);
  const after = ok({ ...late, incidentDate: "2028-01-01" });
  assert.equal(after.rbi.rule, "rbi_2027");
  assert.equal(after.rbi.oneTimeRelief, undefined);
});

test("passed RBI 2017 dates keep the notes in order with passed last", () => {
  const r = ok({ situation: "money_lost", incidentDate: "2026-12-26", today: "2027-01-07" });
  assert.deepEqual(r.rbi.zeroLiabilityBy, { date: "2026-12-30", weekday: "Wednesday", daysLeft: -8, passed: true });
  assert.deepEqual(r.rbi.limitedLiabilityBy, { date: "2027-01-04", weekday: "Monday", daysLeft: -3, passed: true });
  assert.deepEqual(noteIds(r.notes), ["bankDateMissing", "workingDays", "holidays", "passed"]);
  const onlyZero = ok({ situation: "money_lost", incidentDate: "2026-12-26", today: "2027-01-02" });
  assert.equal(onlyZero.rbi.zeroLiabilityBy.passed, true);
  assert.equal(onlyZero.rbi.limitedLiabilityBy.passed, false);
  assert.equal(noteIds(onlyZero.notes).at(-1), "passed");
});

test("the relief report-by date passes on the day after its 5-day window", () => {
  const last = ok({ situation: "money_lost", incidentDate: "2027-01-01", today: "2027-01-05" });
  assert.equal(last.rbi.oneTimeRelief.reportBy.passed, false);
  assert.deepEqual(last.notes, []);
  const next = ok({ situation: "money_lost", incidentDate: "2027-01-01", today: "2027-01-06" });
  assert.deepEqual(next.rbi.oneTimeRelief.reportBy, { date: "2027-01-05", weekday: "Tuesday", daysLeft: -1, passed: true });
  assert.deepEqual(noteIds(next.notes), ["passed"]);
});

test("a passed RBI date adds the passed note", () => {
  const r = ok({ situation: "money_lost", incidentDate: "2027-01-01" });
  assert.equal(r.rbi.zeroLiabilityBy.passed, true);
  assert.equal(r.rbi.zeroLiabilityBy.daysLeft, -5);
  assert.deepEqual(noteIds(r.notes), ["passed"]);
});

test("no Banned word in any step, note or RBI text", () => {
  const skip = new Set(["id", "channelId", "source", "sources", "value", "kind", "situation", "rule", "countedFrom", "date", "weekday"]);
  const inputs = [
    ...SITUATIONS.map((situation) => ({ situation, incidentDate: "2027-01-01" })),
    { situation: "money_lost", incidentDate: "2026-12-20" },
    { situation: "money_lost", incidentDate: "2026-12-20", bankMessageDate: "2026-12-21" },
  ];
  for (const input of inputs) {
    for (const { path, text } of collectStrings(ok(input), skip)) assert.deepEqual(findBanned(text, banned), [], `${path}: ${text}`);
  }
});
