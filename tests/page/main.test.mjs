// @ts-check
// Tests for the page's own forms, buttons and language toggle (tasks.md → Task 7).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { Page } from "../../site/js/page/app.js";
import { PageUi } from "../../site/js/page/main.js";
import { all, textOf } from "../helpers/dom.mjs";
import { MemoryStorage } from "../helpers/memory-storage.mjs";
import { StubDocument } from "../site/stub_document.mjs";
import { StubElement } from "../site/stub_element.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../../site/index.html", import.meta.url), "utf8");
const NOON = Date.UTC(2027, 0, 9, 12, 0);

/** A page built from index.html, with every data-i18n element given to the stand-in. */
function setup() {
  const doc = StubDocument.fromHtml(html);
  /** @type {any[]} */
  const nodes = [];
  for (const m of html.matchAll(/<[a-z0-9]+\s([^>]*)>/gu)) {
    const attrs = m[1];
    const key = /data-i18n="([^"]+)"/u.exec(attrs)?.[1];
    if (!key) continue;
    const id = /\sid="([^"]+)"/u.exec(` ${attrs}`)?.[1];
    const node = id ? doc.getElementById(id) : new StubElement("node");
    node.setAttribute("data-i18n", key);
    nodes.push(node);
  }
  doc.provide("[data-i18n]", nodes);
  const storage = new MemoryStorage();
  const page = new Page({ now: () => NOON, storage: () => storage });
  page.setRules(rules);
  /** @type {string[]} */
  const copied = [];
  const clipboard = { writeText: async (/** @type {string} */ text) => void copied.push(text) };
  const ui = new PageUi({ doc, page, rules, clipboard });
  page.setView(ui.view());
  ui.wire();
  return { doc, page, ui, nodes, copied, storage };
}

/**
 * Submit a form by id.
 * @param {any} doc
 * @param {string} id
 */
const submit = (doc, id) => doc.getElementById(id).dispatch("submit", {});

/** Let pending promise callbacks run. */
const tick = () => new Promise((resolve) => setImmediate(resolve));

/**
 * The open dialog in the page body, if any.
 * @param {any} doc
 * @returns {any}
 */
const openDialog = (doc) => doc.body.children.find((/** @type {any} */ c) => c.tag === "dialog" && c.open && !c.removed);

test("wire shows every i18n string in English and the pack date in the footer", () => {
  const { doc, nodes } = setup();
  assert.ok(nodes.length > 40);
  for (const n of nodes) assert.equal(n.textContent, STRINGS[n.getAttribute("data-i18n")].en);
  const checked = rules.checked.split("-").reverse().join("/");
  assert.equal(doc.getElementById("rules-checked").textContent, `Rules checked on ${checked} (Rule pack ${rules.version}). Each rule shown links to its official source.`);
  assert.equal(doc.getElementById("steps-incident").getAttribute("max"), "2027-01-09");
});

test("the Hindi toggle changes every i18n string and the shown Rule pack text", () => {
  const { doc, page, nodes } = setup();
  page.saveCase({ title: "Lost money", date: "2027-01-05", situation: "money_lost" });
  doc.getElementById("draft-kind").value = "ucc_1909";
  doc.getElementById("draft-sender").value = "XY-OFFERS-P";
  doc.getElementById("draft-date").value = "2027-01-08";
  submit(doc, "draft-form");
  doc.getElementById("check-text").value = "Your KYC has expired. Your account will be blocked today";
  submit(doc, "check-form");
  doc.getElementById("steps-situation").value = "spam_commercial";
  submit(doc, "steps-form");
  const sign = rules.signs.find((/** @type {any} */ s) => s.id === "kyc_block");
  assert.ok(textOf(doc.getElementById("check-result")).includes(sign.explain.en));
  doc.getElementById("lang-toggle").dispatch("click");
  for (const n of nodes) assert.equal(n.textContent, STRINGS[n.getAttribute("data-i18n")].hi);
  assert.ok(textOf(doc.getElementById("draft-result")).includes(rules.drafts.ucc_1909.note.hi));
  assert.ok(textOf(doc.getElementById("case-list")).includes(STRINGS.deadline_rbi_zero_liability.hi));
  assert.equal(doc.getElementById("lang-toggle").getAttribute("lang"), "en");
  assert.equal(doc.getElementById("page-root").getAttribute("lang"), "hi");
  assert.ok(textOf(doc.getElementById("check-result")).includes(sign.explain.hi));
  assert.ok(!textOf(doc.getElementById("check-result")).includes(sign.explain.en));
  assert.ok(textOf(doc.getElementById("steps-result")).includes(rules.channels.find((/** @type {any} */ c) => c.id === "ucc_1909").label.hi));
  doc.getElementById("lang-toggle").dispatch("click");
  for (const n of nodes) assert.equal(n.textContent, STRINGS[n.getAttribute("data-i18n")].en);
});

test("a refused form shows the pack reason and focuses the field; a later accepted result clears it", () => {
  const { doc, page } = setup();
  submit(doc, "check-form");
  const err = doc.getElementById("check-error");
  assert.equal(err.textContent, rules.reasons.text_empty.en);
  assert.equal(err.hidden, false);
  assert.equal(doc.getElementById("check-text").focused, true);
  assert.equal(doc.getElementById("check-result").hidden, true, "a refusal does not open the result panel");
  page.check({ text: "Tell me OTP fast" });
  assert.equal(err.hidden, true, "the assistant's accepted check clears the old error");
  doc.getElementById("steps-situation").value = "money_lost";
  doc.getElementById("steps-incident").value = "2027-01-10";
  submit(doc, "steps-form");
  assert.equal(doc.getElementById("steps-error").textContent, rules.reasons.date_future.en);
  assert.equal(doc.getElementById("steps-incident").focused, true);
});

test("the copy button writes the draft to the clipboard and makes no network call", async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = /** @type {any} */ (() => {
    calls++;
    throw new Error("no network in this test");
  });
  try {
    const { doc, copied } = setup();
    assert.equal(doc.getElementById("draft-copy").hidden, true);
    doc.getElementById("draft-kind").value = "ucc_1909";
    doc.getElementById("draft-sender").value = "XY-OFFERS-P";
    doc.getElementById("draft-date").value = "2027-01-08";
    submit(doc, "draft-form");
    assert.equal(doc.getElementById("draft-copy").hidden, false);
    doc.getElementById("draft-copy").dispatch("click");
    await tick();
    assert.deepEqual(copied, ["The UCC, XY-OFFERS-P, 08/01/27"]);
    assert.equal(doc.getElementById("draft-copy-status").textContent, STRINGS.copied.en);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a failed copy says so", async () => {
  const { doc, ui } = setup();
  ui.clipboard = { writeText: async () => Promise.reject(new Error("denied")) };
  doc.getElementById("draft-kind").value = "chakshu";
  doc.getElementById("draft-summary").value = "Caller asked for OTP";
  doc.getElementById("draft-date").value = "2027-01-08";
  submit(doc, "draft-form");
  doc.getElementById("draft-copy").dispatch("click");
  await tick();
  assert.equal(doc.getElementById("draft-copy-status").textContent, STRINGS.copy_failed.en);
});

test("delete asks first; declining changes nothing; confirming deletes", async () => {
  const { doc, page, storage } = setup();
  doc.getElementById("case-title").value = "Fake KYC call";
  doc.getElementById("case-date").value = "2027-01-08";
  doc.getElementById("case-situation").value = "attempted_fraud";
  doc.getElementById("case-refs").value = "CHK-1\nCHK-2";
  submit(doc, "case-form");
  assert.equal(page.getState().cases.length, 1);
  assert.equal(doc.getElementById("case-title").value, "", "the page's own form is cleared after a save");
  assert.equal(doc.getElementById("delete-all").hidden, false);
  const before = JSON.stringify([...storage.items]);
  const del = () => all(doc.getElementById("case-list"), "button")[0].dispatch("click");
  del();
  const dialog = openDialog(doc);
  assert.ok(dialog, "a dialog opens before anything is deleted");
  assert.ok(textOf(dialog).includes("Fake KYC call") && textOf(dialog).includes(STRINGS.confirm_delete_title.en));
  assert.equal(page.getState().cases.length, 1);
  all(dialog, "button").find((b) => b.textContent === STRINGS.confirm_keep.en).dispatch("click");
  await tick();
  assert.equal(JSON.stringify([...storage.items]), before, "declining changes nothing");
  assert.equal(dialog.removed, true);
  del();
  openDialog(doc).pressEscape();
  await tick();
  assert.equal(JSON.stringify([...storage.items]), before, "Escape changes nothing");
  del();
  const second = openDialog(doc);
  all(second, "button").find((b) => b.textContent === STRINGS.confirm_delete.en).dispatch("click");
  await tick();
  assert.deepEqual(page.getState().cases, []);
  assert.equal(doc.getElementById("delete-all").hidden, true);
});

test("delete all asks first and removes every case only on confirm", async () => {
  const { doc, page } = setup();
  page.saveCase({ title: "a", date: "2027-01-08", situation: "attempted_fraud" });
  page.saveCase({ title: "b", date: "2027-01-08", situation: "spam_commercial" });
  doc.getElementById("delete-all").dispatch("click");
  const dialog = openDialog(doc);
  assert.ok(textOf(dialog).includes(STRINGS.confirm_delete_all_title.en));
  all(dialog, "button").find((b) => b.textContent === STRINGS.confirm_keep.en).dispatch("click");
  await tick();
  assert.equal(page.getState().cases.length, 2);
  doc.getElementById("delete-all").dispatch("click");
  all(openDialog(doc), "button").find((b) => b.textContent === STRINGS.confirm_delete_all.en).dispatch("click");
  await tick();
  assert.deepEqual(page.getState().cases, []);
  assert.equal(doc.getElementById("cases-heading").focused, true);
});

test("a shown error and the copy status follow the language toggle", async () => {
  const { doc } = setup();
  submit(doc, "check-form");
  doc.getElementById("draft-kind").value = "chakshu";
  doc.getElementById("draft-summary").value = "x";
  doc.getElementById("draft-date").value = "2027-01-08";
  submit(doc, "draft-form");
  doc.getElementById("draft-copy").dispatch("click");
  await tick();
  doc.getElementById("lang-toggle").dispatch("click");
  assert.equal(doc.getElementById("check-error").textContent, rules.reasons.text_empty.hi);
  assert.equal(doc.getElementById("draft-copy-status").textContent, STRINGS.copied.hi);
});

test("showError gives every pack reason in en and hi", () => {
  const { ui, doc } = setup();
  for (const lang of /** @type {const} */ (["en", "hi"])) {
    ui.lang = lang;
    for (const reason of Object.keys(rules.reasons)) {
      ui.showError("check", { reason, field: "text" });
      assert.equal(doc.getElementById("check-error").textContent, rules.reasons[reason][lang], `${reason} ${lang}`);
    }
  }
});

test("draft and case refusals show the reason and focus the field; a refused draft hides the copy button", () => {
  const { doc, page } = setup();
  doc.getElementById("draft-kind").value = "ucc_1909";
  doc.getElementById("draft-sender").value = "XY-OFFERS-P";
  doc.getElementById("draft-date").value = "2027-01-08";
  submit(doc, "draft-form");
  doc.getElementById("draft-sender").value = "";
  submit(doc, "draft-form");
  assert.equal(doc.getElementById("draft-error").textContent, rules.reasons.field_missing.en);
  assert.equal(doc.getElementById("draft-sender").focused, true);
  assert.equal(doc.getElementById("draft-copy").hidden, true);
  assert.equal(doc.getElementById("draft-copy-status").textContent, "");
  doc.getElementById("case-title").value = "t".repeat(81);
  submit(doc, "case-form");
  assert.equal(doc.getElementById("case-error").textContent, rules.reasons.field_too_long.en);
  assert.equal(doc.getElementById("case-title").focused, true);
  page.saveCase({ title: "From the assistant", date: "2027-01-08", situation: "attempted_fraud" });
  assert.equal(doc.getElementById("case-error").hidden, true, "a case change from the assistant clears the old error");
});

test("focus goes to the cases heading after a delete", async () => {
  const { doc, page } = setup();
  page.saveCase({ title: "a", date: "2027-01-08", situation: "attempted_fraud" });
  all(doc.getElementById("case-list"), "button")[0].dispatch("click");
  const dialog = openDialog(doc);
  assert.ok(dialog.getAttribute("aria-describedby"));
  all(dialog, "button").find((b) => b.textContent === STRINGS.confirm_delete.en).dispatch("click");
  await tick();
  assert.equal(doc.getElementById("cases-heading").focused, true);
});

test("a refused field inside More details opens it before focusing the field", () => {
  const { doc } = setup();
  const more = doc.getElementById("check-more");
  const number = doc.getElementById("check-number");
  /** @type {boolean[]} */
  const openWhenFocused = [];
  number.focus = () => openWhenFocused.push(more.open === true);
  more.open = false;
  doc.getElementById("check-text").value = "hello";
  number.value = "98765abc10";
  submit(doc, "check-form");
  assert.equal(doc.getElementById("check-error").textContent, rules.reasons.number_invalid.en);
  assert.deepEqual(openWhenFocused, [true]);
  more.open = false;
  doc.getElementById("check-text").value = "";
  number.value = "";
  submit(doc, "check-form");
  assert.equal(more.open, false, "a refused message text does not open More details");
});
