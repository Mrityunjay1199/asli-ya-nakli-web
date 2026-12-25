// @ts-check
// The site actions (tasks.md → Task 9; skill "Test every action"): registration, the read
// tool through runAgent, reads that change nothing, refusals with pack English text.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { dispatchToolCall, runAgent } from "../../site/runtime/runner.js";
import { App, CALL_BUDGET, approve, arrangeCase, clearFocus, context, focusedIds, load, pageSnapshot, registry, rules, run, scope, TODAY, tool } from "./harness.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

test("every agentTools name is a registered local-only action with no TODO; writes and irreversible actions say to run only when asked", async () => {
  const loaded = await load();
  const reg = await registry();
  const byName = new Map(reg.catalog({ base: "http://localhost:8080", network: "asli_ya_nakli" }).map((/** @type {any} */ e) => [e.name, e]));
  assert.deepEqual([...byName.keys()].sort(), [...loaded.manifest.actions.agentTools].sort());
  const effects = Object.fromEntries([...byName].map(([n, e]) => [n, e.effect]));
  assert.deepEqual(effects, {
    get_desk_state: "read", get_case: "read", check_message: "read", show_check_on_page: "write",
    get_report_steps: "read", draft_complaint: "read", save_case: "irreversible", delete_case: "irreversible",
  });
  for (const [name, e] of byName) {
    assert.equal(e.availability, "local-only", name);
    assert.ok(!JSON.stringify([e.description, e.inputSchema]).includes("TODO"), name);
    if (e.effect !== "read") assert.ok(e.description.includes("only when the visitor asks"), name);
  }
  assert.match(byName.get("delete_case").description, /first call website_get_desk_state and wait for its result/u);
  for (const n of ["save_case", "delete_case"]) assert.match(byName.get(n).description, /The browser asks the visitor to confirm\./u, n);
  for (const n of ["get_report_steps", "draft_complaint", "check_message", "get_case", "get_desk_state"]) assert.match(byName.get(n).description, /Call it/u, n);
  assert.match(byName.get("check_message").inputSchema.properties.channel.description, /call for a phone call/u);
  assert.match(byName.get("check_message").inputSchema.properties.numberKind.description, /does not give the number/u);
});

test("the front agent reads the desk state through a website tool, within the call budget", async (t) => {
  const loaded = await load();
  const reg = await registry();
  const model = new ScriptedModel([{ tool: "website_get_desk_state", arguments: {} }, { text: "Here is what I found." }]);
  const ctx = context(loaded, reg, model, approve);
  const result = await runAgent(ctx, ctx.frontMan, "What is today's date?", null, []);
  assert.ok(model.toolNames(0).includes("website_get_desk_state"));
  const receipt = model.toolResults(1)[0];
  assert.equal(receipt.status, "succeeded");
  assert.equal(receipt.result.today.iso, TODAY);
  assert.match(result.text, /found/u);
  const sent = model.calls[0];
  const prompt = sent.messages[0].content.length;
  const tools = JSON.stringify(sent.tools).length;
  t.diagnostic(`Each model call sends ${prompt} characters of system prompt and ${tools} of tool definitions.`);
  assert.ok(prompt + tools <= CALL_BUDGET, `${prompt + tools} > ${CALL_BUDGET}`);
});

test("each read gives the page's own result for the model and leaves the page as it was", async () => {
  const reg = await registry();
  const saved = arrangeCase();
  App.page.check({ text: "Earlier check: you have won a lottery" });
  const before = pageSnapshot();
  clearFocus();
  const check = await run(reg, "check_message", { text: "Share the OTP now, click here http://x.example", number: "9876501234", channel: "call" });
  assert.equal(check.verdict, "do_not_respond");
  const sign = check.signs.find((/** @type {any} */ s) => s.id === "request_credentials");
  const src = rules.sources[rules.signs.find((/** @type {any} */ s) => s.id === "request_credentials").sources[0]];
  assert.deepEqual(sign.sources[0], { title: src.title.en, url: src.url }, "source ids become links");
  const tenSrc = rules.sources[rules.sender.tenDigit.sources[0]];
  assert.deepEqual(check.senders[0].source, { title: tenSrc.title.en, url: tenSrc.url });
  const steps = await run(reg, "get_report_steps", { situation: "money_lost", incidentDate: "2027-01-08" });
  assert.deepEqual(steps.steps.map((/** @type {any} */ s) => s.value), ["1930", "https://cybercrime.gov.in/", rules.channels.find((/** @type {any} */ c) => c.id === "bank_helpline").value]);
  assert.match(steps.rbi.source.url, /^https:\/\//u);
  const draft = await run(reg, "draft_complaint", { kind: "ucc_1909", sender: "XY-OFFERS-P", date: TODAY });
  assert.equal(draft.text, "The UCC, XY-OFFERS-P, 09/01/27");
  const one = await run(reg, "get_case", { id: saved.id });
  assert.deepEqual(one.case.refs, ["CHK-778812", "SBI-REF-11"]);
  await run(reg, "get_desk_state");
  assert.equal(pageSnapshot(), before);
  assert.deepEqual(focusedIds(), []);
});

test("check_message gives the Bank link Sign for the kyc_sms example, and none for a .bank.in link (india-depth R3.5, R3.7)", async () => {
  const { EXAMPLES } = await import("../../site/js/page/examples.js");
  const reg = await registry();
  const kyc = /** @type {any} */ (EXAMPLES.find((e) => e.id === "kyc_sms"));
  const check = await run(reg, "check_message", { text: kyc.text, channel: kyc.channel, header: kyc.header });
  assert.deepEqual(check.signs.map((/** @type {any} */ s) => s.id), ["kyc_block", "suspicious_link", "bank_link_not_bank_in", "alert_on_promo_header"]);
  const sign = check.signs.find((/** @type {any} */ s) => s.id === "bank_link_not_bank_in");
  const pack = rules.linkSigns.find((/** @type {any} */ s) => s.id === "bank_link_not_bank_in");
  const src = rules.sources.rbi_bank_in_2025;
  assert.deepEqual(sign.sources, [{ title: src.title.en, url: src.url }], "the source id becomes a link");
  assert.deepEqual(sign.explain, pack.explain);
  assert.equal(sign.severity, "medium");
  assert.equal(sign.matched, "http://bank-kyc.example", "matched is the whole link");
  assert.equal(sign.quote.slice(sign.matchedAt, sign.matchedAt + sign.matched.length), sign.matched);
  const official = await run(reg, "check_message", { text: "Your bank KYC is due, update at https://www.sbi.bank.in/kyc" });
  const ids = official.signs.map((/** @type {any} */ s) => s.id);
  assert.ok(ids.includes("suspicious_link"), "a .bank.in link still gets suspicious_link");
  assert.ok(!ids.includes("bank_link_not_bank_in"), "and no Bank link Sign");
});
test("no read but get_case returns a case's reference numbers", async () => {
  const reg = await registry();
  arrangeCase({ refs: ["NCRP-31501270099", "PRIVATE-REF-7"] });
  const reads = [
    await run(reg, "get_desk_state"),
    await run(reg, "check_message", { text: "hello" }),
    await run(reg, "get_report_steps", { situation: "attempted_fraud", incidentDate: TODAY }),
    await run(reg, "draft_complaint", { kind: "chakshu", summary: "x", date: TODAY }),
  ];
  for (const r of reads) for (const ref of ["NCRP-31501270099", "PRIVATE-REF-7"]) assert.ok(!JSON.stringify(r).includes(ref), ref);
});

test("the case summary is page-only: no action or shared read returns it or calls it, and getState has no refs (india-depth R4.2)", async () => {
  const reg = await registry();
  const refs = ["NCRP-SUMMARY-55", "PRIVATE-SUM-8"];
  const saved = arrangeCase({ refs });
  const names = reg.catalog(scope()).map((/** @type {any} */ e) => e.name);
  assert.ok(!names.some((/** @type {string} */ n) => /summary/iu.test(n)), names.join(" "));
  const real = App.page.caseSummary;
  let calls = 0;
  App.page.caseSummary = (/** @type {any[]} */ ...args) => (calls++, real.apply(App.page, args));
  try {
    const state = await run(reg, "get_desk_state");
    const reads = [
      state,
      await run(reg, "get_case", { id: saved.id }),
      await run(reg, "check_message", { text: "hello" }),
      await run(reg, "get_report_steps", { situation: "money_lost", incidentDate: TODAY }),
      await run(reg, "draft_complaint", { kind: "chakshu", summary: "x", date: TODAY }),
    ];
    // The writes too: a save, a check shown on the page and a delete (approved dialogs).
    const other = arrangeCase({ title: "Other", refs: ["OTHER-REF-1"] });
    const writes = [
      await run(reg, "save_case", { title: "Saved by the model", date: TODAY, situation: "attempted_fraud", refs: ["MODEL-REF-9"] }),
      await run(reg, "show_check_on_page", { text: "share the OTP now" }),
    ];
    const deleted = await run(reg, "delete_case", { id: other.id, expectedVersion: (await run(reg, "get_desk_state")).casesVersion });
    const marker = STRINGS.summary_deadlines.en.split("(")[0].trim();
    for (const r of [...reads, ...writes, deleted]) assert.ok(!JSON.stringify(r).includes(marker) && !JSON.stringify(r).includes(STRINGS.summary_refs.en), "no action returns a summary");
    for (const r of writes) for (const ref of [...refs, "MODEL-REF-9"]) assert.ok(!JSON.stringify(r).includes(ref), ref);
    for (const ref of refs) assert.ok(!JSON.stringify(state).includes(ref), ref);
    for (const ref of refs) assert.ok(!JSON.stringify(App.page.getState()).includes(ref), ref);
    assert.equal(calls, 0, "no action calls caseSummary");
  } finally {
    App.page.caseSummary = real;
  }
  const r = /** @type {any} */ (App.page.caseSummary({ id: saved.id }, "en"));
  for (const ref of refs) assert.ok(r.text.includes(ref), "the page's own summary has the refs");
  const bridge = await readFile(new URL("../../site/bridge/bridge-actions.js", import.meta.url), "utf8");
  const actions = await readFile(new URL("../../site/site-actions.js", import.meta.url), "utf8");
  for (const src of [bridge, actions]) assert.ok(!/caseSummary|case-summary|summary\.js/u.test(src));
});
test("each action's refusal carries the pack's English text, its code and field, and changes nothing", async () => {
  const reg = await registry();
  const c = arrangeCase();
  const v = App.page.getState().casesVersion;
  const cases = [
    ["check_message", { text: "   " }, "text_empty", "text"],
    ["show_check_on_page", { text: "x".repeat(4001) }, "text_too_long", "text"],
    ["check_message", { text: "hi", number: "98765abc10" }, "number_invalid", "number"],
    ["get_report_steps", { situation: "money_lost", incidentDate: "2027-01-10" }, "date_future", "incidentDate"],
    ["get_report_steps", { situation: "money_lost", bankMessageDate: "2027-01-05" }, "bank_date_needs_incident", "incidentDate"],
    ["draft_complaint", { kind: "ucc_1909", date: TODAY }, "field_missing", "sender"],
    ["save_case", { title: "t".repeat(81), date: TODAY, situation: "attempted_fraud" }, "field_too_long", "title"],
    ["save_case", { title: "t", date: "2027-02-30", situation: "attempted_fraud" }, "date_invalid", "date"],
    ["save_case", { title: "t", date: TODAY, situation: "attempted_fraud", refs: Array(6).fill("r") }, "too_many_refs", "refs"],
    ["get_case", { id: "case-99" }, "case_unknown", "id"],
    ["delete_case", { id: c.id, expectedVersion: v + 1 }, "cases_changed", "expectedVersion"],
    ["delete_case", { id: "case-99", expectedVersion: v }, "case_unknown", "id"],
  ];
  const before = pageSnapshot();
  for (const [name, args, code, field] of cases) {
    const r = await run(reg, /** @type {string} */ (name), /** @type {object} */ (args));
    assert.deepEqual(r, { ok: false, reason: rules.reasons[/** @type {string} */ (code)].en, code, field }, `${name} ${JSON.stringify(args)}`);
  }
  assert.equal(pageSnapshot(), before);
});

test("values at the site's limits pass the schema, also in emoji; save_case returns no refs", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), approve);
  const call = async (/** @type {string} */ name, /** @type {object} */ args) => (await dispatchToolCall(ctx, await tool(loaded, ctx, name), args, null, [])).result;
  assert.equal((await call("check_message", { text: "😀".repeat(4000) })).ok, true);
  assert.equal((await call("draft_complaint", { kind: "chakshu", summary: "😀".repeat(500), date: TODAY })).ok, true);
  const saved = await call("save_case", { title: "😀".repeat(80), date: TODAY, situation: "attempted_fraud", refs: Array(5).fill("😀".repeat(40)) });
  assert.equal(saved.ok, true);
  assert.equal(saved.case.refs, undefined);
  assert.deepEqual((await call("check_message", { text: "" })).code, "text_empty");
});

test("arguments outside the schema run nothing", async () => {
  const loaded = await load();
  const reg = await registry();
  const ctx = context(loaded, reg, new ScriptedModel([]), approve);
  const before = pageSnapshot();
  const bad = [
    ["check_message", { text: "x", channel: "email" }],
    ["check_message", { text: "x", extra: 1 }],
    ["get_report_steps", { situation: "lost" }],
    ["draft_complaint", { kind: "police" }],
    ["save_case", { title: "t", date: TODAY, situation: "x" }],
  ];
  for (const [name, args] of bad) {
    await assert.rejects(dispatchToolCall(ctx, await tool(loaded, ctx, /** @type {string} */ (name)), args, null, []), /Invalid arguments|Unexpected arguments/u, String(name));
  }
  assert.equal(pageSnapshot(), before);
});
