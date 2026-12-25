// @ts-check
// delete_case and the confirmation dialog in site.js (tasks.md → Task 9; skill "Test
// every action"), adapted from the skill's agentified.test.mjs. save_case's dialog
// (peer-ready R4) is in save-dialog.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { dispatchToolCall } from "../../site/runtime/runner.js";
import { textOf } from "../helpers/dom.mjs";
import { App, AssistantMount, BASE, answerDialog, approve, arrangeCase, clearFocus, context, decline, document, focusedIds, load, pageSnapshot, ref, registry, rules, tool } from "./harness.mjs";
import { ScriptedModel } from "./scripted_model.mjs";
import { StubElement } from "./stub_element.mjs";

/**
 * The arguments of a delete the site would accept now.
 * @param {string} [title]
 */
function validDelete(title = "  Case to delete  ") {
  const c = arrangeCase({ title, refs: ["REF-A", "REF-B", "REF-C"] });
  return { id: c.id, expectedVersion: App.page.getState().casesVersion };
}

/**
 * @param {object} args
 * @param {string} [origin]
 */
const item = (args, origin = BASE) => ({ action: "delete_case", origin, effect: "irreversible", arguments: args });
/**
 * @param {object} args
 * @param {string} [origin]
 */
const saveItem = (args, origin = BASE) => ({ action: "save_case", origin, effect: "irreversible", arguments: args });

test("delete_case is hidden without a confirmation handler, and a decline changes nothing", async () => {
  const loaded = await load();
  const reg = await registry();
  assert.equal(await tool(loaded, context(loaded, reg, new ScriptedModel([]), undefined), "delete_case"), undefined);
  const declining = context(loaded, reg, new ScriptedModel([]), decline);
  const entry = await tool(loaded, declining, "delete_case");
  assert.ok(entry);
  const args = validDelete();
  const before = pageSnapshot();
  const receipt = await dispatchToolCall(declining, entry, args, null, []);
  assert.equal(receipt.status, "cancelled");
  assert.equal(pageSnapshot(), before);
  assert.deepEqual(App.page.getCase({ id: args.id }).ok, true, "the case is still there, refs included");
});

test("DIALOGS has words for each irreversible action, buttons say what they do, GREETING is filled in", async () => {
  const reg = await registry();
  const irreversible = reg.catalog({ base: BASE, network: "asli_ya_nakli" }).filter((/** @type {any} */ e) => e.effect === "irreversible").map((/** @type {any} */ e) => e.name);
  assert.deepEqual(Object.keys(AssistantMount.DIALOGS), irreversible);
  assert.deepEqual(irreversible, ["save_case", "delete_case"]);
  for (const words of Object.values(AssistantMount.DIALOGS)) {
    for (const k of ["title", "sentence", "confirm", "decline"]) assert.ok(words[k] && !words[k].includes("TODO"), k);
    for (const k of ["confirm", "decline"]) assert.ok(!["Cancel", "OK", "Confirm"].includes(words[k]));
  }
  const save = AssistantMount.DIALOGS.save_case;
  assert.equal(save.sentence, "Saved in this browser only. You can delete it later.");
  assert.ok(!JSON.stringify(save).includes("cannot be undone"));
  assert.equal(save.confirm, "Save the case");
  assert.equal(save.decline, "Do not save");
  assert.ok(AssistantMount.GREETING.length > 20 && !AssistantMount.GREETING.includes("TODO"));
});

test("the dialog shows the case's title, date and refs from the call, and building it changes nothing", () => {
  const other = arrangeCase({ title: "Other case", refs: ["OTHER-1"] });
  const args = validDelete();
  const before = pageSnapshot();
  const content = AssistantMount.dialogContent(item(args));
  assert.equal(content.refusal, undefined);
  assert.equal(content.sentence, AssistantMount.DIALOGS.delete_case.sentence);
  assert.deepEqual(content.details, { Case: "Case to delete", "Date it happened": "Friday, 08/01/2027", "Reference numbers": "REF-A, REF-B, REF-C" });
  assert.ok(!JSON.stringify(content.details).includes("OTHER-1") && other.id !== args.id);
  assert.ok(content.exact.includes("delete_case"));
  assert.equal(pageSnapshot(), before);
  const noRefs = arrangeCase({ refs: [] });
  assert.equal(AssistantMount.dialogContent(item({ id: noRefs.id, expectedVersion: App.page.getState().casesVersion })).details["Reference numbers"], "None");
});

test("only the confirm button confirms; decline and Escape decline", async () => {
  const it = item(validDelete());
  AssistantMount.defaultReview = decline;
  const chatInput = new StubElement("textarea");
  document.provide("#ns-input", [chatInput]);
  const words = AssistantMount.DIALOGS.delete_case;
  assert.equal(await answerDialog(it, words.confirm), true);
  assert.equal(chatInput.focused, true);
  assert.equal(await answerDialog(it, words.decline), false);
  assert.equal(await answerDialog(it, null), false);
  const dialog = document.body.children.at(-1);
  assert.ok(textOf(dialog).includes("REF-A, REF-B, REF-C"));
});

test("a delete the site would refuse opens no dialog and gives the pack's English reason", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), AssistantMount.review);
  const entry = await tool(loaded, ctx, "delete_case");
  const approved = context(loaded, reg, new ScriptedModel([]), approve);
  const approvedEntry = await tool(loaded, approved, "delete_case");
  const good = validDelete();
  const before = pageSnapshot();
  const refused = [
    [{ ...good, expectedVersion: good.expectedVersion + 1 }, "cases_changed"],
    [{ ...good, expectedVersion: good.expectedVersion - 1 }, "cases_changed"],
    [{ ...good, id: "case-999" }, "case_unknown"],
  ];
  for (const [args, code] of refused) {
    const content = AssistantMount.dialogContent(item(/** @type {object} */ (args)));
    assert.equal(content.refusal, rules.reasons[/** @type {string} */ (code)].en);
    const dialogs = document.body.children.length;
    const call = dispatchToolCall(ctx, entry, args, null, []);
    const opened = document.body.children.length - dialogs;
    if (opened) document.body.children.at(-1).close();
    assert.equal(opened, 0);
    await assert.rejects(call, { message: content.refusal });
    const direct = await dispatchToolCall(approved, approvedEntry, args, null, []);
    assert.equal(direct.result.ok, false);
    assert.equal(direct.result.reason, content.refusal, "site.js copies no rule");
    assert.equal(pageSnapshot(), before);
  }
});

test("a partner's delete_case gets the runtime's dialog and changes nothing here", async () => {
  const it = item(validDelete(), "https://partner.example");
  /** @type {any[]} */
  const seen = [];
  AssistantMount.defaultReview = async (/** @type {any} */ items) => (seen.push(items), false);
  document.provide("#ns-input", [new StubElement("textarea")]);
  const before = pageSnapshot();
  const dialogs = document.body.children.length;
  const answer = AssistantMount.review([it]);
  assert.equal(document.body.children.length - dialogs, 0);
  assert.equal(await answer, false);
  assert.deepEqual(seen, [[it]]);
  assert.equal(pageSnapshot(), before);
});

test("a chat form that bundles delete_case with another action runs nothing", async () => {
  const reg = await registry();
  const args = validDelete();
  const before = pageSnapshot();
  const plan = [
    ...reg.prepare({ kind: "action", action: ref(reg, "show_check_on_page"), arguments: { text: "Share the OTP now" } }),
    ...reg.prepare({ kind: "action", action: ref(reg, "delete_case"), arguments: args }),
  ];
  const savePlan = [
    ...reg.prepare({ kind: "action", action: ref(reg, "show_check_on_page"), arguments: { text: "Share the OTP now" } }),
    ...reg.prepare({ kind: "action", action: ref(reg, "save_case"), arguments: { title: "x", date: "2027-01-08", situation: "attempted_fraud" } }),
  ];
  for (const [bundle, confirm] of [[plan, "Delete the case"], [savePlan, "Save the case"]]) {
    const dialogs = document.body.children.length;
    const runIt = reg.execute(bundle, AssistantMount.review, "test-bundle");
    const opened = document.body.children.length - dialogs;
    if (opened) document.body.children.at(-1).close();
    assert.equal(opened, 0);
    await assert.rejects(runIt, new RegExp(`"${confirm}" needs its own confirmation`, "u"));
    assert.equal(pageSnapshot(), before);
  }
});

test("other bundles get the runtime's dialog", async () => {
  /** @type {any[]} */
  const seen = [];
  AssistantMount.defaultReview = async (/** @type {any} */ items) => (seen.push(items), false);
  document.provide("#ns-input", [new StubElement("textarea")]);
  // Neither bundle holds one of this page's DIALOGS actions: save_case and delete_case
  // from a partner's origin are the partner's, so they get the runtime's dialog too.
  const writes = [{ action: "show_check_on_page", origin: BASE, effect: "write", arguments: {} }, { action: "show_check_on_page", origin: BASE, effect: "write", arguments: {} }];
  const partner = [saveItem({}, "https://partner.example"), item({}, "https://partner.example")];
  for (const items of [writes, partner]) assert.equal(await AssistantMount.review(items), false);
  assert.deepEqual(seen, [writes, partner]);
});

test("an approved delete removes the case as the page's own button does, and moves no focus", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), approve);
  const args = validDelete("Approved delete case");
  clearFocus();
  const receipt = await dispatchToolCall(ctx, await tool(loaded, ctx, "delete_case"), args, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.deepEqual(receipt.result, { ok: true, deleted: args.id, casesVersion: args.expectedVersion + 1 });
  assert.equal(App.page.getCase({ id: args.id }).ok, false);
  assert.ok(!textOf(document.getElementById("case-list")).includes("Approved delete case"));
  assert.deepEqual(focusedIds(), []);
});

test("status lines follow the page language and carry their i18n key", () => {
  const status = document.getElementById("assistant-status");
  document.getElementById("page-root").setAttribute("lang", "hi");
  AssistantMount.setStatus(status, "assistant_failed");
  assert.equal(status.getAttribute("data-i18n"), "assistant_failed");
  assert.match(status.textContent, /असिस्टेंट लोड नहीं हो सका/u);
  document.getElementById("page-root").setAttribute("lang", "en");
  AssistantMount.setStatus(status, "assistant_connected");
  assert.equal(status.textContent, "Assistant connected to this page.");
});

test("the chat asks for a key only when the site needs one", () => {
  const engine = (/** @type {object} */ f) => ({ mockLLM: false, publisherFundedLLM: false, byokKey: "", ...f });
  assert.equal(AssistantMount.needsKey(engine({})), true);
  assert.equal(AssistantMount.needsKey(engine({ byokKey: "demo" })), true);
  assert.equal(AssistantMount.needsKey(engine({ byokKey: "sk-visitor-0000" })), false);
  assert.equal(AssistantMount.needsKey(engine({ publisherFundedLLM: true })), false);
});
