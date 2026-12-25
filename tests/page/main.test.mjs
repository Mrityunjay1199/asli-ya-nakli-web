// @ts-check
// Tests for the page's own forms, buttons and language toggle (tasks.md → Task 7).
import assert from "node:assert/strict";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { all, textOf } from "../helpers/dom.mjs";

import { rules, setup } from "../helpers/page-ui.mjs";
/**
 * Submit a form by id.
 * @param {any} doc
 * @param {string} id
 */
const submit = (doc, id) => doc.getElementById(id).dispatch("submit", {});

/** Let pending promise callbacks run. */
const tick = () => new Promise((resolve) => setImmediate(resolve));

/**
 * The first button with this text in the case list.
 * @param {any} doc
 * @param {string} text
 * @returns {any}
 */
const caseButton = (doc, text) => all(doc.getElementById("case-list"), "button").find((b) => b.textContent === text);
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

test("Copy summary puts the case summary with its refs on the clipboard and says so; the text box stays hidden (india-depth R4.1, R4.3)", async () => {
  const { doc, page, copied } = setup();
  page.saveCase({ title: "UPI fraud", date: "2027-01-05", situation: "money_lost", refs: ["NCRP-31"] });
  const box = all(doc.getElementById("case-list"), "textarea")[0];
  assert.equal(box.hidden, true);
  assert.equal(box.value, "", "the hidden box holds no summary");
  caseButton(doc, STRINGS.summary_button.en).dispatch("click");
  await tick();
  assert.equal(copied.length, 1);
  assert.equal(copied[0], /** @type {any} */ (page.caseSummary({ id: "case-1" }, "en")).text);
  assert.ok(copied[0].includes("- NCRP-31") && copied[0].includes("days left as of Saturday, 09/01/2027"));
  const status = all(doc.getElementById("case-list"), "p").find((p) => p.getAttribute("role") === "status");
  assert.equal(status.textContent, STRINGS.summary_copied.en);
  assert.equal(box.hidden, true);
  doc.getElementById("lang-toggle").dispatch("click");
  const statusHi = all(doc.getElementById("case-list"), "p").find((p) => p.getAttribute("role") === "status");
  assert.equal(statusHi.textContent, STRINGS.summary_copied.hi, "the status follows the language switch");
  caseButton(doc, STRINGS.summary_button.hi).dispatch("click");
  await tick();
  assert.ok(copied[1].includes("रेफ़रेंस नंबर:"), "the summary is in the page language");
});
test("a blocked clipboard reveals a read-only text box with the summary selected (india-depth R4.3)", async () => {
  for (const clipboard of [{ writeText: async () => Promise.reject(new Error("denied")) }, undefined]) {
    const { doc, page, ui } = setup();
    ui.clipboard = clipboard;
    page.saveCase({ title: "UPI fraud", date: "2027-01-05", situation: "money_lost", refs: ["NCRP-31"] });
    caseButton(doc, STRINGS.summary_button.en).dispatch("click");
    await tick();
    const box = all(doc.getElementById("case-list"), "textarea")[0];
    assert.equal(box.hidden, false);
    assert.equal(box.readOnly, true);
    assert.equal(box.getAttribute("aria-label"), STRINGS.summary_box_label.en);
    assert.equal(box.value, /** @type {any} */ (page.caseSummary({ id: "case-1" }, "en")).text);
    assert.equal(box.focused, true);
    assert.equal(box.selected, true);
    const status = all(doc.getElementById("case-list"), "p").find((p) => p.getAttribute("role") === "status");
    assert.equal(status.textContent, STRINGS.summary_copy_failed.en);
    doc.getElementById("lang-toggle").dispatch("click");
    const again = all(doc.getElementById("case-list"), "textarea")[0];
    assert.equal(again.hidden, false, "the box stays open after a language switch");
    assert.ok(again.value.includes("रेफ़रेंस नंबर:"), "with the summary in the new language");
  }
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
  const del = () => caseButton(doc, STRINGS.delete_button.en).dispatch("click");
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
  caseButton(doc, STRINGS.delete_button.en).dispatch("click");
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
test("an example button fills the form, opens More details, checks and focuses the result (peer-ready R1.1, R1.2)", async () => {
  const { EXAMPLES } = await import("../../site/js/page/examples.js");
  const { doc, ui } = setup();
  const list = doc.getElementById("examples-list");
  assert.equal(list.children.length, 5);
  for (const b of list.children) assert.equal(b.getAttribute("type"), "button");
  assert.deepEqual(list.children.map((/** @type {any} */ b) => b.textContent), EXAMPLES.map((e) => STRINGS[`example_${e.id}`].en));
  doc.getElementById("check-number").value = "stale";
  list.children[1].dispatch("click");
  const kyc = EXAMPLES[1];
  assert.equal(doc.getElementById("check-text").value, kyc.text);
  assert.equal(doc.getElementById("check-channel").value, "sms");
  assert.equal(doc.getElementById("check-header").value, "XY-BNKALR-P");
  assert.equal(doc.getElementById("check-number").value, "");
  assert.equal(doc.getElementById("check-number-kind").checked, false);
  assert.equal(doc.getElementById("check-more").open, true);
  assert.equal(ui.shown.check.verdict, "do_not_respond");
  assert.equal(doc.getElementById("check-result").hidden, false);
  const verdict = doc.getElementById("check-result").querySelector("h3");
  assert.equal(verdict.textContent, STRINGS.verdict_do_not_respond.en);
  assert.equal(verdict.getAttribute("tabindex"), "-1");
  assert.equal(verdict.focused, true);
  list.children[3].dispatch("click");
  assert.equal(doc.getElementById("check-number-kind").checked, true);
  assert.equal(doc.getElementById("check-header").value, "");
  assert.equal(ui.shown.check.verdict, "be_careful");
  ui.toggleLang();
  assert.deepEqual(doc.getElementById("examples-list").children.map((/** @type {any} */ b) => b.textContent), EXAMPLES.map((e) => STRINGS[`example_${e.id}`].hi));
  doc.getElementById("examples-list").children[4].dispatch("click");
  assert.equal(ui.shown.check.verdict, "no_signs_found");
});
