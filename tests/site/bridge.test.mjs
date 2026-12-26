// @ts-check
// The reads shared with other agent sites through the action bridge (peer-ready Task 4a, R2.1-R2.5).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test, { afterEach } from "node:test";
import { forModel } from "../../site/js/model-result.js";
import { CaseStore } from "../../site/js/page/cases.js";
import { Page } from "../../site/js/page/app.js";
const root = (/** @type {string} */ p) => new URL(`../../${p}`, import.meta.url);
const pack = JSON.parse(await readFile(root("site/rules/in.json"), "utf8"));
const NOW = Date.UTC(2027, 0, 9, 12, 0);
const SHARED = ["check_message", "get_report_steps", "draft_complaint"];
const UNSHARED = ["get_desk_state", "get_case", "save_case", "delete_case", "show_check_on_page"];
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => {
  while (cleanups.length) /** @type {() => void} */ (cleanups.pop())();
});
/**
 * Register the bridge's reads with fetch serving only the Rule pack, recording each URL.
 * @param {{now?: () => number}} [options]
 */
async function load(options = { now: () => NOW }) {
  /** @type {string[]} */
  const fetched = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = /** @type {any} */ (async (/** @type {URL | string} */ url) => {
    fetched.push(String(url));
    if (!String(url).endsWith("/site/rules/in.json")) throw new Error(`unexpected request ${url}`);
    return { ok: true, status: 200, json: async () => JSON.parse(await readFile(new URL(String(url)), "utf8")) };
  });
  /** @type {any[]} */
  const defs = [];
  const { BridgeActions } = await import("../../site/bridge/bridge-actions.js");
  await BridgeActions.registerActions({ register: (/** @type {any} */ d) => defs.push(d) }, options);
  // The stub stays until restore(), so requests made while a read runs are recorded too.
  cleanups.push(() => void (globalThis.fetch = realFetch));
  return { defs, fetched, byName: Object.fromEntries(defs.map((d) => [d.name, d])) };
}
/** The page's own action definitions, from site-actions.js with the pack already loaded. */
async function pageActions() {
  const { App } = await import("../../site/js/page/app.js");
  App.page.setRules(pack);
  const { registerActions } = await import("../../site/site-actions.js");
  /** @type {any[]} */
  const defs = [];
  await registerActions({ register: (/** @type {any} */ d) => defs.push(d) });
  return Object.fromEntries(defs.map((d) => [d.name, d]));
}
test("the bridge shares exactly the three reads, open to every site", async () => {
  const { defs } = await load();
  assert.deepEqual(defs.map((d) => d.name), SHARED);
  for (const d of defs) {
    assert.equal(d.effect, "read", d.name);
    assert.equal(d.availability, "bridge", d.name);
    assert.deepEqual(d.callerOrigins, ["*"], d.name);
  }
  for (const name of UNSHARED) assert.ok(!defs.some((d) => d.name === name), name);
});
test("each shared read has the page action's name and input fields", async () => {
  const { byName } = await load();
  const own = await pageActions();
  for (const name of SHARED) {
    const a = byName[name].inputSchema;
    const b = own[name].inputSchema;
    assert.deepEqual(Object.keys(a.properties), Object.keys(b.properties), name);
    assert.deepEqual(a.required, b.required, name);
    for (const [k, v] of Object.entries(a.properties)) assert.deepEqual(/** @type {any} */ (v).enum, b.properties[k].enum, `${name}.${k}`);
  }
});
test("each shared read returns what the page's own Page method returns, refusals included", async () => {
  const { byName } = await load();
  const page = new Page({ now: () => NOW });
  page.setRules(pack);
  const pageOwn = await pageActions();
  const cases = [
    ["check_message", { text: "Your KYC is pending, your account will be blocked today. Share OTP", channel: "sms", header: "XY-BNKALR-P" }, (/** @type {any} */ a) => page.checkRead(a)],
    ["check_message", { text: "" }, (/** @type {any} */ a) => page.checkRead(a)],
    ["get_report_steps", { situation: "money_lost", incidentDate: "2027-01-08" }, (/** @type {any} */ a) => page.steps(a)],
    ["get_report_steps", { situation: "money_lost", incidentDate: "2027-02-01" }, (/** @type {any} */ a) => page.steps(a)],
    ["draft_complaint", { kind: "ucc_1909", sender: "XX-OFFERS-P", date: "2027-01-09" }, (/** @type {any} */ a) => page.draft(a)],
    ["draft_complaint", { kind: "chakshu", date: "2027-01-09" }, (/** @type {any} */ a) => page.draft(a)],
  ];
  let refusals = 0;
  for (const [name, input, own] of /** @type {[string, any, (a: any) => any][]} */ (cases)) {
    const got = await byName[name].execute(input);
    assert.deepEqual(got, forModel(own(input), pack), `${name} ${JSON.stringify(input)}`);
    if (name === "check_message") assert.deepEqual(got, await pageOwn[name].execute(input), `page action ${name}`);
    if (got.ok === false) refusals++;
  }
  assert.ok(refusals >= 2, "refusals are covered");
});
test("the bridge's check_message returns the Bank link Sign for the kyc_sms example, like the page action (india-depth R3.7)", async () => {
  const { byName } = await load();
  const own = await pageActions();
  const { EXAMPLES } = await import("../../site/js/page/examples.js");
  const kyc = /** @type {any} */ (EXAMPLES.find((e) => e.id === "kyc_sms"));
  const input = { text: kyc.text, channel: kyc.channel, header: kyc.header };
  const got = await byName.check_message.execute(input);
  const sign = got.signs.find((/** @type {any} */ s) => s.id === "bank_link_not_bank_in");
  const src = pack.sources.rbi_bank_in_2025;
  assert.deepEqual(sign.sources, [{ title: src.title.en, url: src.url }]);
  assert.equal(sign.matched, "http://bank-kyc.example");
  assert.deepEqual(sign.explain, pack.linkSigns.find((/** @type {any} */ s) => s.id === "bank_link_not_bank_in").explain);
  assert.deepEqual(got, await own.check_message.execute(input), "same result as the page's own action");
});
test("no shared read touches storage: CaseStore is never read or written, localStorage never reached (R2.3, K-072)", async () => {
  let getter = 0;
  const calls = { read: 0, write: 0 };
  const had = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const { read, write } = CaseStore.prototype;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { getter++; throw new Error("storage touched"); } });
  CaseStore.prototype.read = function (...a) { calls.read++; return read.apply(this, a); };
  CaseStore.prototype.write = function (...a) { calls.write++; return write.apply(this, /** @type {any} */ (a)); };
  try {
    const { byName } = await load();
    assert.equal((await byName.check_message.execute({ text: "share the OTP now" })).ok, true);
    assert.equal((await byName.get_report_steps.execute({ situation: "attempted_fraud" })).ok, true);
    assert.equal((await byName.draft_complaint.execute({ kind: "chakshu", summary: "Caller asked for OTP", date: "2027-01-09" })).ok, true);
    assert.deepEqual(calls, { read: 0, write: 0 });
    assert.equal(getter, 0);
  } finally {
    CaseStore.prototype.read = read;
    CaseStore.prototype.write = write;
    if (had) Object.defineProperty(globalThis, "localStorage", had);
    else delete (/** @type {any} */ (globalThis)).localStorage;
  }
});
test("the module's registerActions export, which the runtime calls, registers the three reads", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = /** @type {any} */ (async (/** @type {URL | string} */ url) => ({ ok: true, status: 200, json: async () => JSON.parse(await readFile(new URL(String(url)), "utf8")) }));
  cleanups.push(() => void (globalThis.fetch = realFetch));
  const mod = await import("../../site/bridge/bridge-actions.js");
  /** @type {any[]} */
  const defs = [];
  await mod.registerActions({ register: (/** @type {any} */ d) => defs.push(d) });
  assert.deepEqual(defs.map((d) => d.name), SHARED);
});
test("the bridge's only request is the Rule pack, from this site", async () => {
  const { fetched, byName } = await load();
  await byName.check_message.execute({ text: "share the OTP now" });
  assert.deepEqual(fetched.map((u) => new URL(u).pathname.split("/").slice(-2).join("/")), ["rules/in.json"]);
  const src = await readFile(root("site/bridge/bridge-actions.js"), "utf8");
  assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gmu, ""), /localStorage|sessionStorage|indexedDB|XMLHttpRequest|WebSocket|sendBeacon/u);
  assert.equal(src.match(/\bfetch\(/gu)?.length, 1);
});
test("descriptions and schemas name no tool the caller lacks, and tell the caller's model the rules (R2.5)", async () => {
  const { defs } = await load();
  for (const d of defs) {
    const text = JSON.stringify({ description: d.description, inputSchema: d.inputSchema });
    assert.doesNotMatch(text, /website_/u, d.name);
    for (const name of UNSHARED) assert.ok(!text.includes(name), `${d.name} names ${name}`);
    assert.match(d.description, /Never call a message safe/u, d.name);
    assert.match(d.description, /Give the source links from the result/u, d.name);
    assert.match(d.description, /no other personal data/u, d.name);
  }
  assert.match(JSON.stringify(defs[0].inputSchema), /whole and unshortened.*Never a single word\./u, "the shared check asks for the whole account too");
  assert.match(JSON.stringify(defs[1].inputSchema), /today's date as you know it/u);
  assert.match(JSON.stringify(defs[2].inputSchema), /today's date as you know it/u);
});
test("the build names the bridge module, and the page's agentTools still list the three reads", async () => {
  const bridge = JSON.parse(await readFile(root("site/bridge/agent-manifest.json"), "utf8"));
  assert.equal(bridge.actions.module, "./bridge-actions.js");
  const manifest = JSON.parse(await readFile(root("site/agent-manifest.json"), "utf8"));
  for (const name of SHARED) assert.ok(manifest.actions.agentTools.includes(name), name);
});
