// @ts-check
// save_case asks first (peer-ready R4): its confirmation dialog in site.js, the site's
// own check before any dialog, and the page's own button, which asks nothing.
import assert from "node:assert/strict";
import test from "node:test";
import { CaseStore } from "../../site/js/page/cases.js";
import { dispatchToolCall } from "../../site/runtime/runner.js";
import { textOf } from "../helpers/dom.mjs";
import { App, AssistantMount, BASE, approve, clearFocus, context, decline, document, focusedIds, load, pageSnapshot, registry, rules, storage, TODAY, tool } from "./harness.mjs";
import { ScriptedModel } from "./scripted_model.mjs";
import { StubElement } from "./stub_element.mjs";

/** @param {object} args */
const saveItem = (args) => ({ action: "save_case", origin: BASE, effect: "irreversible", arguments: args });
/** A save the site would accept now. */
const SAVE = { title: "  Fake courier call  ", date: "2027-01-07", situation: "attempted_fraud", refs: [" NCRP-1 ", "NCRP-2", " "] };

test("save_case is hidden without a confirmation handler", async () => {
  const loaded = await load();
  const reg = await registry();
  assert.equal(await tool(loaded, context(loaded, reg, new ScriptedModel([]), undefined), "save_case"), undefined);
  assert.ok(await tool(loaded, context(loaded, reg, new ScriptedModel([]), decline), "save_case"));
});

test("the save_case dialog shows the call's title, date, what happened and how many refs, and building it changes nothing", () => {
  const before = pageSnapshot();
  const content = AssistantMount.dialogContent(saveItem(SAVE));
  assert.equal(content.refusal, undefined);
  assert.equal(content.title, "Save this case?");
  assert.equal(content.sentence, "Saved in this browser only. You can delete it later.");
  assert.deepEqual(content.details, { Case: "Fake courier call", "Date it happened": "Thursday, 07/01/2027", "What happened": "Someone tried to cheat me, but I lost no money", "Reference numbers": "2" });
  assert.ok(!JSON.stringify(content.details).includes("NCRP"), "the details give the count, not the numbers");
  assert.ok(content.exact.startsWith("save_case on http://localhost:8080 (irreversible)"));
  assert.equal(AssistantMount.dialogContent(saveItem({ ...SAVE, refs: undefined, situation: "money_lost" })).details["What happened"], "I lost money");
  assert.equal(AssistantMount.dialogContent(saveItem({ ...SAVE, refs: undefined })).details["Reference numbers"], "0");
  assert.equal(pageSnapshot(), before);
});

test("a save the site would refuse opens no dialog and gives the pack's English reason", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), AssistantMount.review);
  const entry = await tool(loaded, ctx, "save_case");
  const approved = context(loaded, reg, new ScriptedModel([]), approve);
  const approvedEntry = await tool(loaded, approved, "save_case");
  const realStore = App.page.store;
  const blocked = new CaseStore(() => {
    throw new Error("SecurityError");
  });
  const before = pageSnapshot();
  const refused = [
    [{ ...SAVE, title: "t".repeat(81) }, "field_too_long", realStore],
    [{ ...SAVE, date: "2027-01-10" }, "date_future", realStore],
    [{ ...SAVE, refs: Array(6).fill("r") }, "too_many_refs", realStore],
    [SAVE, "storage_unavailable", blocked],
  ];
  try {
    for (const [args, code, store] of refused) {
      App.page.store = /** @type {CaseStore} */ (store);
      const content = AssistantMount.dialogContent(saveItem(/** @type {object} */ (args)));
      assert.equal(content.refusal, rules.reasons[/** @type {string} */ (code)].en);
      const dialogs = document.body.children.length;
      const call = dispatchToolCall(ctx, entry, args, null, []);
      const opened = document.body.children.length - dialogs;
      if (opened) document.body.children.at(-1).close();
      assert.equal(opened, 0, String(code));
      await assert.rejects(call, { message: content.refusal });
      const direct = await dispatchToolCall(approved, approvedEntry, args, null, []);
      assert.equal(direct.result.reason, content.refusal, "site.js copies no rule");
    }
  } finally {
    App.page.store = realStore;
  }
  assert.equal(pageSnapshot(), before);
});

test("declining the save_case dialog changes nothing; confirming saves what the call asked for", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), AssistantMount.review);
  const entry = await tool(loaded, ctx, "save_case");
  document.provide("#ns-input", [new StubElement("textarea")]);
  const words = AssistantMount.DIALOGS.save_case;
  const answer = async (/** @type {string | null} */ label) => {
    const call = dispatchToolCall(ctx, entry, SAVE, null, []);
    const dialog = document.body.children.at(-1);
    assert.equal(dialog.open, true);
    assert.ok(textOf(dialog).includes(words.sentence));
    if (label === null) dialog.pressEscape();
    else for (const button of dialog.querySelectorAll("button")) if (button.textContent === label) button.dispatch("click");
    return call;
  };
  const before = pageSnapshot();
  for (const label of [words.decline, null]) {
    assert.equal((await answer(label)).status, "cancelled");
    assert.equal(pageSnapshot(), before);
  }
  const v0 = App.page.getState().casesVersion;
  clearFocus();
  const saved = await answer(words.confirm);
  assert.equal(saved.status, "succeeded");
  assert.equal(saved.result.casesVersion, v0 + 1);
  assert.equal(saved.result.case.title, "Fake courier call");
  assert.deepEqual(App.page.getCase({ id: saved.result.case.id }).case.refs, ["NCRP-1", "NCRP-2"]);
  assert.ok(textOf(document.getElementById("case-list")).includes("Fake courier call"));
  assert.deepEqual(focusedIds().filter((id) => id !== "ns-input"), []);
});

test("the page's own Save the case button saves at once, with no dialog", () => {
  const v0 = App.page.getState().casesVersion;
  const dialogs = document.body.children.length;
  const reviewed = AssistantMount.defaultReview;
  /** @type {any[]} */
  const seen = [];
  AssistantMount.defaultReview = async (/** @type {any} */ items) => (seen.push(items), false);
  try {
    document.getElementById("case-title").value = "Page button case";
    document.getElementById("case-date").value = TODAY;
    document.getElementById("case-situation").value = "spam_commercial";
    document.getElementById("case-refs").value = "UCC-9";
    document.getElementById("case-form").dispatch("submit", {});
  } finally {
    AssistantMount.defaultReview = reviewed;
  }
  assert.equal(document.body.children.length, dialogs);
  assert.deepEqual(seen, []);
  assert.equal(App.page.getState().casesVersion, v0 + 1);
  const stored = JSON.parse(/** @type {string} */ (storage.getItem("asli-ya-nakli.cases.v1"))).cases.at(-1);
  assert.equal(stored.title, "Page button case");
});
