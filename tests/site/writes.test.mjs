// @ts-check
// The actions that change the page, show_check_on_page (write) and save_case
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

test("show_check_on_page replaces the shown check and the last check, and moves no focus", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), approve);
  byId("check-text").value = "Congratulations, you have won a lottery";
  byId("check-form").dispatch("submit", {});
  assert.deepEqual(App.page.lastCheck?.signIds, ["lottery_gift"]);
  byId("check-text").value = "typed by the visitor";
  clearFocus();
  const receipt = await dispatchToolCall(ctx, await tool(loaded, ctx, "show_check_on_page"), { text: "Your parcel has been seized by customs", channel: "call" }, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.equal(receipt.result.verdict, "do_not_respond");
  assert.deepEqual(App.page.lastCheck, { verdict: "do_not_respond", signIds: ["parcel"] });
  const shown = textOf(byId("check-result"));
  assert.ok(shown.includes(rules.signs.find((/** @type {any} */ s) => s.id === "parcel").explain.en));
  assert.ok(!shown.includes(rules.signs.find((/** @type {any} */ s) => s.id === "lottery_gift").explain.en));
  assert.equal(byId("check-text").value, "typed by the visitor", "the visitor's own form keeps what they typed");
  assert.deepEqual(focusedIds(), []);
  assert.deepEqual((await run(reg, "get_desk_state")).lastCheck, { verdict: "do_not_respond", signIds: ["parcel"] });
});

test("a refused show_check_on_page keeps the shown result", async () => {
  const reg = await registry();
  App.page.check({ text: "Tell me OTP fast" });
  const before = pageSnapshot();
  const r = await run(reg, "show_check_on_page", { text: "x".repeat(4001) });
  assert.equal(r.ok, false);
  assert.equal(pageSnapshot(), before);
});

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

test("show_check_on_page runs without asking; save_case asks once, with its own arguments", async () => {
  const loaded = await load();
  const reg = await registry();
  /** @type {any[]} */
  const asked = [];
  const ctx = context(loaded, reg, new ScriptedModel([]), async (/** @type {any[]} */ items) => (asked.push(items), true));
  await dispatchToolCall(ctx, await tool(loaded, ctx, "show_check_on_page"), { text: "Share the OTP now" }, null, []);
  assert.equal(asked.length, 0);
  const args = { title: "Asked first", date: TODAY, situation: "attempted_fraud" };
  const receipt = await dispatchToolCall(ctx, await tool(loaded, ctx, "save_case"), args, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.equal(asked.length, 1);
  assert.equal(asked[0].length, 1);
  assert.deepEqual({ action: asked[0][0].action, effect: asked[0][0].effect, arguments: asked[0][0].arguments }, { action: "save_case", effect: "irreversible", arguments: args });
});
