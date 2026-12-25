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
  /** @type {any[]} */
  const ariaNodes = [];
  for (const m of html.matchAll(/<[a-z0-9]+\s([^>]*)>/gu)) {
    const attrs = m[1];
    const key = /data-i18n="([^"]+)"/u.exec(attrs)?.[1];
    const aria = /data-i18n-aria-label="([^"]+)"/u.exec(attrs)?.[1];
    if (!key && !aria) continue;
    const id = /\sid="([^"]+)"/u.exec(` ${attrs}`)?.[1];
    const node = id ? doc.getElementById(id) : new StubElement("node");
    if (key) {
      node.setAttribute("data-i18n", key);
      nodes.push(node);
    }
    if (aria) {
      node.setAttribute("data-i18n-aria-label", aria);
      ariaNodes.push(node);
    }
  }
  doc.provide("[data-i18n]", nodes);
  doc.provide("[data-i18n-aria-label]", ariaNodes);
  const storage = new MemoryStorage();
  const page = new Page({ now: () => NOON, storage: () => storage });
  page.setRules(rules);
  /** @type {string[]} */
  const copied = [];
  const clipboard = { writeText: async (/** @type {string} */ text) => void copied.push(text) };
  const ui = new PageUi({ doc, page, rules, clipboard });
  page.setView(ui.view());
  ui.wire();
  return { doc, page, ui, nodes, ariaNodes, copied, storage };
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
  assert.equal(doc.getElementById("rules-checked").textContent, `Rules checked on ${checked} (Rule pack ${rules.version}). Every result links to its official source.`);
  assert.equal(doc.getElementById("steps-incident").getAttribute("max"), "2027-01-09");
});

test("the Hindi toggle changes every i18n string and the shown Rule pack text", () => {
  const { doc, nodes, ariaNodes } = setup();
  doc.getElementById("check-text").value = "Your KYC has expired. Your account will be blocked today";
  submit(doc, "check-form");
  doc.getElementById("steps-situation").value = "spam_commercial";
  submit(doc, "steps-form");
  const sign = rules.signs.find((/** @type {any} */ s) => s.id === "kyc_block");
  assert.ok(textOf(doc.getElementById("check-result")).includes(sign.explain.en));
  doc.getElementById("lang-toggle").dispatch("click");
  for (const n of nodes) assert.equal(n.textContent, STRINGS[n.getAttribute("data-i18n")].hi);
  for (const n of ariaNodes) assert.equal(n.getAttribute("aria-label"), STRINGS[n.getAttribute("data-i18n-aria-label")].hi);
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
});
