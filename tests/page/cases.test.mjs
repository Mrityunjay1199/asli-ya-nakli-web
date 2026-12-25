// @ts-check
// Tests for the case store (tasks.md → Task 6) and the case summary (india-depth Task 6).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { Page } from "../../site/js/page/app.js";
import { CASES_KEY, CaseStore } from "../../site/js/page/cases.js";
import { MemoryStorage } from "../helpers/memory-storage.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const fields = { title: "UPI fraud", date: "2027-01-05", situation: "money_lost", refs: ["NCRP-1"], deadlines: [] };

test("cases are stored only under asli-ya-nakli.cases.v1, with a version bumped on every change", () => {
  const storage = new MemoryStorage();
  const store = new CaseStore(() => storage);
  assert.equal(CASES_KEY, "asli-ya-nakli.cases.v1");
  assert.equal(store.version(), 0);
  assert.deepEqual(store.list(), []);
  const a = store.add(fields);
  assert.equal(a.saved.id, "case-1");
  assert.equal(a.version, 1);
  const b = store.add({ ...fields, title: "Spam" });
  assert.equal(b.saved.id, "case-2");
  assert.equal(store.remove("case-1"), 3);
  assert.deepEqual(store.list().map((c) => c.id), ["case-2"]);
  assert.equal(store.clear(), 4);
  assert.deepEqual(store.list(), []);
  assert.equal(store.add(fields).saved.id, "case-3", "ids are never reused");
  assert.deepEqual([...storage.keysWritten], [CASES_KEY]);
  assert.deepEqual([...storage.items.keys()], [CASES_KEY]);
});

test("list and get return copies", () => {
  const storage = new MemoryStorage();
  const store = new CaseStore(() => storage);
  store.add(fields);
  const got = /** @type {any} */ (store.get("case-1"));
  got.refs.push("x");
  store.list()[0].title = "changed";
  assert.deepEqual(store.get("case-1")?.refs, ["NCRP-1"]);
  assert.equal(store.get("case-1")?.title, "UPI fraud");
  assert.equal(store.get("case-9"), undefined);
});

test("missing or unreadable data reads as an empty store; storage is read on each call", () => {
  const storage = new MemoryStorage();
  const store = new CaseStore(() => storage);
  storage.setItem(CASES_KEY, "{not json");
  assert.equal(store.version(), 0);
  storage.setItem(CASES_KEY, JSON.stringify({ version: "x", cases: [] }));
  assert.deepEqual(store.list(), []);
  storage.setItem(CASES_KEY, JSON.stringify({ version: 7, nextId: 3, cases: [{ ...fields, id: "case-2" }] }));
  assert.equal(store.version(), 7, "a change made in another tab is seen");
  assert.equal(store.list().length, 1);
  storage.setItem(CASES_KEY, JSON.stringify({ version: 8, nextId: 3, cases: [{ ...fields, id: "case-2", date: "2027-02-30" }] }));
  assert.deepEqual(store.list(), [], "a stored impossible date is skipped");
});

test("the storage getter is called only on use, so the module loads under Node", () => {
  let calls = 0;
  const store = new CaseStore(() => {
    calls++;
    return new MemoryStorage();
  });
  assert.equal(calls, 0);
  store.version();
  assert.equal(calls, 1);
});
test("Page.caseSummary gives a saved case with its deadlines, today's date and refs in en and hi; an unknown id is refused (india-depth R4.1, R4.2)", () => {
  const storage = new MemoryStorage();
  const page = new Page({ now: () => Date.UTC(2027, 0, 9, 12, 0), storage: () => storage });
  page.setRules(rules);
  const saved = /** @type {any} */ (page.saveCase({ title: "UPI fraud", date: "2027-01-05", situation: "money_lost", refs: ["NCRP-31", "BANK-9"] }));
  const src = rules.sources.rbi_2026_167;
  const en = /** @type {any} */ (page.caseSummary({ id: saved.case.id }, "en"));
  assert.equal(
    en.text,
    [
      "UPI fraud",
      "Date it happened: Tuesday, 05/01/2027",
      "What happened: I lost money",
      "",
      "Deadlines (days left as of Saturday, 09/01/2027):",
      "- Tell your bank (zero liability for a third-party breach): Saturday, 09/01/2027 (Today is the last day)",
      `  Official source: ${src.title.en} ${src.url}`,
      "- One-time relief report: Saturday, 09/01/2027 (Today is the last day)",
      `  Official source: ${src.title.en} ${src.url}`,
      "",
      "Reference numbers:",
      "- NCRP-31",
      "- BANK-9",
    ].join("\n"),
  );
  const hi = /** @type {any} */ (page.caseSummary({ id: saved.case.id }, "hi"));
  for (const part of ["यह कब हुआ: मंगलवार, 05/01/2027", `क्या हुआ: ${STRINGS.situation_money_lost.hi}`, "समय-सीमाएँ (शनिवार, 09/01/2027 के हिसाब से बाक़ी दिन):", STRINGS.deadline_rbi_one_time_relief.hi, STRINGS.last_day.hi, src.title.hi, "रेफ़रेंस नंबर:", "- NCRP-31"]) {
    assert.ok(hi.text.includes(part), part);
  }
  assert.ok(!hi.text.includes(src.title.en));
  assert.ok(!JSON.stringify(page.getState()).includes("NCRP-31"), "getState still has no refs");
  for (const input of [{ id: "case-9" }, {}, null, "case-1"]) assert.deepEqual(page.caseSummary(input, "en"), { ok: false, reason: "case_unknown", field: "id" });
});
