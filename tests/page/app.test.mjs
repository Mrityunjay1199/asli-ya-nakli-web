// @ts-check
// Tests for App.page state and operations (tasks.md → Task 6).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { draftComplaint } from "../../site/js/core/drafts.js";
import { getReportSteps } from "../../site/js/core/steps.js";
import { STRINGS } from "../../site/js/i18n.js";
import { App, CANNOT_DO, Page } from "../../site/js/page/app.js";
import { CASES_KEY } from "../../site/js/page/cases.js";
import { MemoryStorage } from "../helpers/memory-storage.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
/** 2027-01-09 12:00 UTC = 17:30 IST */
const NOON = Date.UTC(2027, 0, 9, 12, 0);
const TODAY = "2027-01-09";
const DAY = 86400000;

/**
 * A page with its own storage, clock and a view that counts renders.
 * @param {number} [at]
 */
function setup(at = NOON) {
  const storage = new MemoryStorage();
  const clock = { at };
  const renders = { result: 0, cases: 0 };
  const page = new Page({
    now: () => clock.at,
    storage: () => storage,
    view: { result: () => renders.result++, cases: () => renders.cases++ },
  });
  page.setRules(rules);
  return { page, storage, clock, renders };
}

/**
 * Snapshot of everything a refusal must leave as it was.
 * @param {ReturnType<typeof setup>} s
 */
const snapshot = (s) => JSON.stringify({ items: [...s.storage.items], state: s.page.getState(), renders: s.renders });

const CASE = { title: "UPI fraud on PhonePe", date: "2027-01-05", situation: "money_lost", refs: ["NCRP-31501270012345", "SBI-REF-778"] };

test("App.page is a single Page instance", () => {
  assert.ok(App.page instanceof Page);
  assert.throws(() => new Page().getState(), /Rule pack is not loaded/u);
});

test("checkRead, steps and draft give the core results and change nothing", () => {
  const s = setup();
  const before = snapshot(s);
  const msg = { text: "Share the OTP now, click here http://x.example", number: "9876501234", channel: "call" };
  assert.deepEqual(s.page.checkRead(msg), checkMessage(msg, rules));
  const st = { situation: "money_lost", incidentDate: "2026-12-31", bankMessageDate: "2027-01-02" };
  assert.deepEqual(s.page.steps(st), getReportSteps({ ...st, today: TODAY }, rules));
  const dr = { kind: "ucc_1909", sender: "XY-OFFERS-P", date: "2027-01-08" };
  assert.deepEqual(s.page.draft(dr), draftComplaint({ ...dr, today: TODAY }, rules));
  assert.deepEqual(s.page.draft({ ...dr, today: "2030-01-01", date: "2027-01-10" }), { ok: false, reason: "date_future", field: "date" }, "today comes from the clock only");
  assert.equal(snapshot(s), before);
  assert.equal(s.page.getState().lastCheck, null);
});

test("lastCheck changes only through check(), which renders the result", () => {
  const s = setup();
  const r = s.page.check({ text: "Your KYC has expired. Your account will be blocked today" });
  assert.equal(s.renders.result, 1);
  assert.deepEqual(s.page.getState().lastCheck, { verdict: r.ok && r.verdict, signIds: ["kyc_block"] });
  s.page.checkRead({ text: "hello" });
  assert.deepEqual(s.page.getState().lastCheck?.signIds, ["kyc_block"]);
  const before = snapshot(s);
  const refused = s.page.check({ text: "" });
  assert.deepEqual(refused, { ok: false, reason: "text_empty", field: "text" });
  assert.equal(snapshot(s), before, "a refusal keeps the shown result and the last check");
  s.page.saveCase(CASE);
  s.page.steps({ situation: "attempted_fraud" });
  assert.deepEqual(s.page.getState().lastCheck?.signIds, ["kyc_block"]);
});

test("today and yesterday are Asia/Kolkata dates from now(): 18:29 and 18:31 UTC differ", () => {
  const before = setup(Date.UTC(2027, 0, 9, 18, 29)).page.getState().today;
  const after = setup(Date.UTC(2027, 0, 9, 18, 31)).page.getState().today;
  assert.deepEqual(before, {
    iso: "2027-01-09",
    weekday: "Saturday",
    label: "Sat, Jan 9, 2027",
    yesterday: { iso: "2027-01-08", weekday: "Friday", label: "Fri, Jan 8, 2027" },
  });
  assert.equal(after.iso, "2027-01-10");
  assert.equal(after.yesterday.iso, "2027-01-09");
});

test("getState: pack version and date, links.nijama null, cannotDo, no refs", () => {
  const s = setup();
  s.page.saveCase(CASE);
  const st = /** @type {any} */ (s.page.getState());
  assert.equal(st.rulesVersion, rules.version);
  assert.equal(st.rulesChecked, rules.checked);
  assert.deepEqual(st.links, { nijama: null });
  assert.deepEqual(st.cannotDo, CANNOT_DO);
  assert.equal(st.cases.length, 1);
  assert.equal(st.cases[0].refs, undefined);
  for (const ref of CASE.refs) assert.ok(!JSON.stringify(st).includes(ref), ref);
  assert.deepEqual(Object.keys(st.cases[0]).sort(), ["date", "dateLabel", "dateWeekday", "deadlines", "id", "situation", "title"]);
});

test("getState returns copies", () => {
  const s = setup();
  s.page.check({ text: "Your KYC has expired. Your account will be blocked today" });
  s.page.saveCase(CASE);
  const first = /** @type {any} */ (s.page.getState());
  const before = JSON.stringify(first);
  first.lastCheck.signIds.push("x");
  first.cases[0].deadlines[0].date = "x";
  first.cannotDo.push("x");
  first.today.yesterday.iso = "x";
  assert.equal(JSON.stringify(s.page.getState()), before);
});

test("blocked or full storage: reads give an empty list, writes are refused", () => {
  const blocked = new Page({
    now: () => NOON,
    storage: () => {
      throw new Error("SecurityError");
    },
  });
  blocked.setRules(rules);
  assert.deepEqual(blocked.getState().cases, []);
  assert.deepEqual(blocked.saveCase(CASE), { ok: false, reason: "storage_unavailable", field: "cases" });
  const full = new MemoryStorage();
  const page = new Page({ now: () => NOON, storage: () => full });
  page.setRules(rules);
  page.saveCase(CASE);
  full.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  assert.deepEqual(page.saveCase(CASE), { ok: false, reason: "storage_unavailable", field: "cases" });
  assert.deepEqual(page.deleteCase({ id: "case-1", expectedVersion: 1 }), { ok: false, reason: "storage_unavailable", field: "cases" });
  assert.deepEqual(page.deleteAllCases({ expectedVersion: 1 }), { ok: false, reason: "storage_unavailable", field: "cases" });
  assert.equal(page.getState().cases.length, 1);
  assert.ok(rules.reasons.storage_unavailable.en && rules.reasons.storage_unavailable.hi);
});

test("a malformed stored case is skipped, not fatal", () => {
  const s = setup();
  s.page.saveCase(CASE);
  const data = JSON.parse(/** @type {string} */ (s.storage.getItem(CASES_KEY)));
  data.cases.push({ id: "case-x" }, { ...data.cases[0], id: "case-y", deadlines: [{ id: "a", date: "bad", rule: "r", source: "s" }] });
  s.storage.setItem(CASES_KEY, JSON.stringify(data));
  assert.deepEqual(/** @type {any} */ (s.page.getState()).cases.map((/** @type {any} */ c) => c.id), ["case-1"]);
  assert.deepEqual(s.page.getCase({ id: "case-x" }), { ok: false, reason: "case_unknown", field: "id" });
});

test("getCase returns the refs; an unknown id is refused", () => {
  const s = setup();
  const saved = /** @type {any} */ (s.page.saveCase(CASE));
  const got = /** @type {any} */ (s.page.getCase({ id: saved.case.id }));
  assert.deepEqual(got.case.refs, CASE.refs);
  assert.equal(got.case.title, CASE.title);
  assert.deepEqual(s.page.getCase({ id: "case-99" }), { ok: false, reason: "case_unknown", field: "id" });
  assert.deepEqual(s.page.getCase(null), { ok: false, reason: "case_unknown", field: "id" });
});

test("saveCase stores the deadline dates getReportSteps gives, with rule and source only", () => {
  for (const [situation, date] of [["money_lost", "2027-01-05"], ["money_lost", "2026-12-30"], ["spam_commercial", "2027-01-08"], ["attempted_fraud", "2027-01-01"], ["unknown_connection", "2027-01-01"]]) {
    const s = setup();
    const r = /** @type {any} */ (s.page.saveCase({ title: "t", date, situation }));
    assert.equal(r.ok, true, `${situation} ${date}`);
    const steps = /** @type {any} */ (getReportSteps({ situation, incidentDate: date, today: TODAY }, rules));
    const expected = steps.steps.filter((/** @type {any} */ x) => x.deadline).map((/** @type {any} */ x) => ({ id: x.channelId, date: x.deadline.date, rule: x.deadline.rule, source: x.deadline.source }));
    if (steps.rbi) {
      const { rbi } = steps;
      expected.push({ id: "rbi_zero_liability", date: rbi.zeroLiabilityBy.date, rule: rbi.rule, source: rbi.source });
      if (rbi.limitedLiabilityBy) expected.push({ id: "rbi_limited_liability", date: rbi.limitedLiabilityBy.date, rule: rbi.rule, source: rbi.source });
      if (rbi.oneTimeRelief) expected.push({ id: "rbi_one_time_relief", date: rbi.oneTimeRelief.reportBy.date, rule: rbi.rule, source: rbi.source });
    }
    const stored = JSON.parse(/** @type {string} */ (s.storage.getItem(CASES_KEY))).cases[0];
    assert.deepEqual(stored.deadlines, expected, `${situation} ${date}`);
    assert.equal(s.renders.cases, 1);
  }
});

test("money lost on 2026-12-30 stores the RBI 2017 dates worked out by hand", () => {
  const s = setup();
  s.page.saveCase({ title: "t", date: "2026-12-30", situation: "money_lost" });
  const ds = /** @type {any} */ (s.page.getState()).cases[0].deadlines.map((/** @type {any} */ d) => `${d.id}:${d.date}:${d.rule}`);
  assert.deepEqual(ds, ["rbi_zero_liability:2027-01-02:rbi_2017", "rbi_limited_liability:2027-01-07:rbi_2017"]);
});

test("a case saved on day D and read on D+2 shows daysLeft 2 lower", () => {
  const s = setup();
  s.page.saveCase({ title: "Spam SMS", date: "2027-01-08", situation: "spam_commercial" });
  const d0 = /** @type {any} */ (s.page.getState()).cases[0].deadlines[0];
  assert.deepEqual(d0, { id: "ucc_1909", date: "2027-01-14", rule: "calendar_days_incident_day_1", source: "pib_tcccpr_2025", weekday: "Thursday", daysLeft: 5, passed: false, label: "Thu, Jan 14, 2027" });
  assert.equal(/** @type {any} */ (s.page.getState()).cases[0].dateLabel, "Fri, Jan 8, 2027");
  s.clock.at += 2 * DAY;
  const d2 = /** @type {any} */ (s.page.getState()).cases[0].deadlines[0];
  assert.equal(d2.daysLeft, 3);
  s.clock.at += 4 * DAY;
  const late = /** @type {any} */ (s.page.getCase({ id: "case-1" })).case.deadlines[0];
  assert.equal(late.daysLeft, -1);
  assert.equal(late.passed, true);
});

test("saveCase limits: title 80 and 5 refs of 40 accepted; 81, a 6th ref and a 41-char ref refused", () => {
  const s = setup();
  const ok = /** @type {any} */ (s.page.saveCase({ ...CASE, title: "t".repeat(80), refs: Array(5).fill("r".repeat(40)) }));
  assert.equal(ok.ok, true);
  assert.equal(ok.casesVersion, 1);
  assert.equal(s.page.getState().casesVersion, 1);
  const before = snapshot(s);
  const cases = [
    [{ ...CASE, title: "t".repeat(81) }, "field_too_long", "title"],
    [{ ...CASE, refs: Array(6).fill("r") }, "too_many_refs", "refs"],
    [{ ...CASE, title: ` ${"t".repeat(80)}` }, "field_too_long", "title"],
    [{ ...CASE, refs: ["r".repeat(41)] }, "field_too_long", "refs"],
    [{ ...CASE, title: "" }, "field_missing", "title"],
    [{ ...CASE, title: "   " }, "field_missing", "title"],
    [{ ...CASE, title: 5 }, "value_invalid", "title"],
    [{ ...CASE, refs: "NCRP-1" }, "value_invalid", "refs"],
    [{ ...CASE, refs: [5] }, "value_invalid", "refs"],
    [{ ...CASE, date: undefined }, "field_missing", "date"],
    [{ ...CASE, date: "2027-02-30" }, "date_invalid", "date"],
    [{ ...CASE, date: "2027-01-10" }, "date_future", "date"],
    [{ ...CASE, situation: "other" }, "situation_unknown", "situation"],
    [null, "field_missing", "title"],
  ];
  for (const [input, reason, field] of cases) {
    assert.deepEqual(s.page.saveCase(input), { ok: false, reason, field }, JSON.stringify(input));
    assert.ok(rules.reasons[/** @type {string} */ (reason)].hi);
  }
  assert.equal(snapshot(s), before, "refusals change nothing");
});

test("saveCase trims the title and refs and drops empty refs", () => {
  const s = setup();
  const r = /** @type {any} */ (s.page.saveCase({ ...CASE, title: "  Fake KYC call  ", refs: [" A-1 ", "", "  "] }));
  assert.equal(r.case.title, "Fake KYC call");
  assert.deepEqual(r.case.refs, ["A-1"]);
  assert.deepEqual(/** @type {any} */ (s.page.saveCase({ ...CASE, refs: undefined })).case.refs, []);
  const six = /** @type {any} */ (s.page.saveCase({ ...CASE, refs: ["a", "", "b", "c", "d", "e"] }));
  assert.deepEqual(six.case.refs, ["a", "b", "c", "d", "e"], "empty refs do not count toward the 5");
});

test("checkDeleteCase and deleteCase refuse an unknown id and a stale version, older or newer", () => {
  const s = setup();
  s.page.saveCase(CASE);
  s.page.saveCase({ ...CASE, title: "Second" });
  const v = s.page.getState().casesVersion;
  const before = snapshot(s);
  const refusals = [
    [{ id: "case-9", expectedVersion: v }, "case_unknown", "id"],
    [{ id: 1, expectedVersion: v }, "case_unknown", "id"],
    [{ id: "case-1", expectedVersion: v - 1 }, "cases_changed", "expectedVersion"],
    [{ id: "case-1", expectedVersion: v + 1 }, "cases_changed", "expectedVersion"],
    [{ id: "case-1" }, "cases_changed", "expectedVersion"],
  ];
  for (const [input, reason, field] of refusals) {
    assert.deepEqual(s.page.checkDeleteCase(input), { ok: false, reason, field });
    assert.deepEqual(s.page.deleteCase(input), { ok: false, reason, field });
  }
  assert.equal(snapshot(s), before);
  const check = /** @type {any} */ (s.page.checkDeleteCase({ id: "case-1", expectedVersion: v }));
  assert.equal(check.ok, true);
  assert.deepEqual(check.case.refs, CASE.refs, "the dialog shows the refs");
  assert.equal(snapshot(s), before, "the check is read-only");
  const del = /** @type {any} */ (s.page.deleteCase({ id: "case-1", expectedVersion: v }));
  assert.deepEqual(del, { ok: true, deleted: "case-1", casesVersion: v + 1 });
  assert.deepEqual(/** @type {any} */ (s.page.getState()).cases.map((/** @type {any} */ c) => c.id), ["case-2"]);
  assert.equal(s.renders.cases, 3);
});

test("deleteAllCases refuses a stale version and otherwise removes every case", () => {
  const s = setup();
  s.page.saveCase(CASE);
  s.page.saveCase(CASE);
  const v = s.page.getState().casesVersion;
  const before = snapshot(s);
  for (const expectedVersion of [v - 1, v + 1, undefined, "2"]) {
    assert.deepEqual(s.page.deleteAllCases({ expectedVersion }), { ok: false, reason: "cases_changed", field: "expectedVersion" });
  }
  assert.equal(snapshot(s), before);
  assert.deepEqual(s.page.deleteAllCases({ expectedVersion: v }), { ok: true, casesVersion: v + 1 });
  assert.deepEqual(s.page.getState().cases, []);
  assert.deepEqual([...s.storage.keysWritten], [CASES_KEY]);
});
test("checkSaveCase gives what saveCase stores, refuses as saveCase does, and writes nothing", () => {
  const s = setup();
  const before = snapshot(s);
  const check = /** @type {any} */ (s.page.checkSaveCase({ ...CASE, title: ` ${CASE.title} `, refs: [...CASE.refs, " "], extra: 1 }));
  for (const bad of [{ ...CASE, title: "" }, { ...CASE, date: "2027-01-10" }, { ...CASE, refs: Array(6).fill("r") }]) assert.deepEqual(s.page.checkSaveCase(bad), s.page.saveCase(bad));
  assert.equal(snapshot(s), before);
  assert.equal(s.page.saveCase(CASE).ok, true);
  const { id, ...stored } = JSON.parse(/** @type {string} */ (s.storage.getItem(CASES_KEY))).cases[0];
  assert.deepEqual(check, { ok: true, case: stored });
  const blocked = new Page({ now: () => NOON, storage: () => { throw new Error("SecurityError"); } });
  blocked.setRules(rules);
  assert.deepEqual(blocked.checkSaveCase(CASE), { ok: false, reason: "storage_unavailable", field: "cases" });
});
test("limits: CANNOT_DO is the one list behind get_desk_state and the page's cannot_<n> strings (india-depth R2.3)", () => {
  assert.deepEqual(CANNOT_DO, [
    "Identify who owns a phone number or SMS header.",
    "File a complaint or a police report for the visitor.",
    "Recover lost money.",
    "Give legal advice.",
  ]);
  const st = /** @type {any} */ (setup().page.getState());
  assert.deepEqual(st.cannotDo, CANNOT_DO);
  const pageLimits = Object.keys(STRINGS).filter((k) => /^cannot_\d+$/u.test(k)).sort((a, b) => Number(a.slice(7)) - Number(b.slice(7)));
  assert.deepEqual(pageLimits.map((k) => STRINGS[k].en), CANNOT_DO);
});
