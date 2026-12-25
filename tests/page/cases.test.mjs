// @ts-check
// Tests for the case store (tasks.md → Task 6).
import assert from "node:assert/strict";
import test from "node:test";
import { CASES_KEY, CaseStore } from "../../site/js/page/cases.js";
import { MemoryStorage } from "../helpers/memory-storage.mjs";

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
