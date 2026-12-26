// @ts-check
// The action that changes the page from the chat, save_case
// (irreversible since peer-ready R4.1; its dialog is tested in save-dialog.test.mjs) (tasks.md
// → Task 9; skill "Test every action"): each changes state and the visible page, refuses
// without changing anything, moves no focus, and stores what the page's own form stores.
// The calls here approve the confirmation, as a visitor pressing "Save the case" does.
import assert from "node:assert/strict";
import test from "node:test";
import { dispatchToolCall } from "../../site/runtime/runner.js";
import { textOf } from "../helpers/dom.mjs";
import { App, approve, clearFocus, context, document, focusedIds, load, pageSnapshot, registry, rules, run, storage, TODAY, tool } from "./harness.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const byId = (/** @type {string} */ id) => document.getElementById(id);



test("save_case stores the case and its deadlines, shows it in the list, and moves no focus", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), approve);
  const v0 = App.page.getState().casesVersion;
  clearFocus();
  const args = { title: "  Spam SMS from XY-OFFERS-P  ", date: "2027-01-08", situation: "spam_commercial", refs: [" UCC-1 ", "UCC-2"] };
  const receipt = await dispatchToolCall(ctx, await tool(loaded, ctx, "save_case"), args, null, []);
  assert.equal(receipt.status, "succeeded");
  const r = receipt.result;
  assert.equal(r.ok, true);
  assert.equal(r.casesVersion, v0 + 1);
  assert.equal(r.case.title, "Spam SMS from XY-OFFERS-P");
  assert.equal(r.case.refs, undefined, "refs go back to the model only through get_case");
  assert.deepEqual(App.page.getCase({ id: r.case.id }).case.refs, ["UCC-1", "UCC-2"]);
  assert.deepEqual(r.case.deadlines.map((/** @type {any} */ d) => [d.id, d.date, d.daysLeft]), [["ucc_1909", "2027-01-14", 5]]);
  assert.match(r.case.deadlines[0].source.url, /^https:\/\//u);
  assert.ok(textOf(byId("case-list")).includes("Spam SMS from XY-OFFERS-P"));
  assert.equal(byId("delete-all").hidden, false);
  assert.deepEqual(focusedIds(), []);
});

test("save_case at every limit is accepted; each refused rule changes nothing", async () => {
  const reg = await registry();
  const ok = await run(reg, "save_case", { title: "t".repeat(80), date: TODAY, situation: "money_lost", refs: Array(5).fill("r".repeat(40)) });
  assert.equal(ok.ok, true);
  const smallest = await run(reg, "save_case", { title: "t", date: TODAY, situation: "intl_call_plus91" });
  assert.equal(smallest.ok, true);
  const before = pageSnapshot();
  for (const args of [
    { title: "t".repeat(81), date: TODAY, situation: "money_lost" },
    { title: "t", date: TODAY, situation: "money_lost", refs: Array(6).fill("r") },
    { title: "t", date: TODAY, situation: "money_lost", refs: ["r".repeat(41)] },
    { title: " ", date: TODAY, situation: "money_lost" },
    { title: "t", date: "2027-01-10", situation: "money_lost" },
    { title: "t", date: "09/01/2027", situation: "money_lost" },
  ]) {
    const r = await run(reg, "save_case", args);
    assert.equal(r.ok, false, JSON.stringify(args));
  }
  assert.equal(pageSnapshot(), before);
});

test("save_case stores the same record as the page's own form", async () => {
  const reg = await registry();
  const fields = { title: "Fake courier call", date: "2027-01-07", situation: "attempted_fraud", refs: ["CHK-1", "CHK-2"] };
  const viaAction = await run(reg, "save_case", fields);
  byId("case-title").value = fields.title;
  byId("case-date").value = fields.date;
  byId("case-situation").value = fields.situation;
  byId("case-refs").value = fields.refs.join("\n");
  byId("case-form").dispatch("submit", {});
  const stored = JSON.parse(/** @type {string} */ (storage.getItem("asli-ya-nakli.cases.v1"))).cases;
  const a = stored.find((/** @type {any} */ c) => c.id === viaAction.case.id);
  const b = stored.at(-1);
  assert.notEqual(a.id, b.id);
  assert.deepEqual({ ...a, id: "" }, { ...b, id: "" });
});

test("no website action runs without asking except reads; save_case asks once, with its own arguments", async () => {
  const loaded = await load();
  const reg = await registry();
  /** @type {any[]} */
  const asked = [];
  const ctx = context(loaded, reg, new ScriptedModel([]), async (/** @type {any[]} */ items) => (asked.push(items), true));
  await dispatchToolCall(ctx, await tool(loaded, ctx, "check_message"), { text: "Share the OTP now" }, null, []);
  assert.equal(asked.length, 0, "a read runs without a dialog");
  const effects = reg.catalog({ base: "http://localhost:8080", network: "asli_ya_nakli" }).map((/** @type {any} */ e) => e.effect);
  assert.ok(!effects.includes("write"), "no action is a plain write");
  const args = { title: "Asked first", date: TODAY, situation: "attempted_fraud" };
  const receipt = await dispatchToolCall(ctx, await tool(loaded, ctx, "save_case"), args, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.equal(asked.length, 1);
  assert.equal(asked[0].length, 1);
  assert.deepEqual({ action: asked[0][0].action, effect: asked[0][0].effect, arguments: asked[0][0].arguments }, { action: "save_case", effect: "irreversible", arguments: args });
});
