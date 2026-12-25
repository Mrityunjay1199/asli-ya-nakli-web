// @ts-check
// The Nijama partner (tasks.md → Task 10; Req 6.5).
import assert from "node:assert/strict";
import test from "node:test";
import { App, load, registry, rules, run } from "./harness.mjs";
import { partnerText } from "../../site/js/core/checker.js";

const NIJAMA = "https://nijama.tnjobs.site/nijama";

test("the partner tool is listed only on asli_guide, with its consent-card label and its origin allowed", async () => {
  const { config, manifest, network } = await load();
  const agents = config.tools.filter((/** @type {any} */ a) => (a.tools || []).includes(NIJAMA)).map((/** @type {any} */ a) => a.name);
  assert.deepEqual(agents, ["asli_guide"]);
  assert.equal(network.classifyTool(NIJAMA).kind, "remote");
  assert.equal(config.link_labels[NIJAMA], "Nijama job-offer checker");
  assert.deepEqual(manifest.allowed_peers, ["https://nijama.tnjobs.site"]);
  assert.equal(manifest.peer_policy.mode, "closed");
});

test("the instructions say to send exactly partnerText and to treat the answer as general guidance", async () => {
  const ins = (await load()).network.getAgentSpec("asli_guide").instructions;
  assert.ok(ins.includes("When a check result has a partnerText, you may ask nijama about it: send exactly that partnerText and nothing else."));
  assert.ok(ins.includes("never as a verdict on the visitor's message"));
});

test("get_desk_state gives the Nijama page link with no check rendered", async () => {
  const reg = await registry();
  assert.equal(App.page.lastCheck, null);
  const state = await run(reg, "get_desk_state");
  assert.deepEqual(state.links, { nijama: "https://nijama.tnjobs.site/" });
});

test("a job-offer check gives a partnerText with no visitor text; other checks give none", async () => {
  const reg = await registry();
  const job = await run(reg, "check_message", { text: "Hi Priya, part time job, earn Rs 3000 daily. WhatsApp 9876501234" });
  assert.equal(job.partnerText, "A job offer for paid online tasks. Is this a known job-scam pattern?");
  for (const bit of ["Priya", "9876501234", "3000"]) assert.ok(!job.partnerText.includes(bit));
  assert.equal((await run(reg, "check_message", { text: "You have won a lottery" })).partnerText, null);
});

test("every partnerText the pack can build is one of the texts checked against Nijama's rules (K-055)", () => {
  // Recorded 25 Dec 2026 with Nijama's check_offer_text rules: each is read as a job
  // offer (do_not_pay: task_work; the OTP one also asks_secrets). A change here needs a
  // new check against Nijama before it ships.
  const checked = [
    "A job offer for paid online tasks. Is this a known job-scam pattern?",
    "A job offer for paid online tasks that asks you to share an OTP or PIN. Is this a known job-scam pattern?",
    "A job offer for paid online tasks that has a link. Is this a known job-scam pattern?",
    "A job offer for paid online tasks that asks you to share an OTP or PIN and that has a link. Is this a known job-scam pattern?",
  ];
  const built = [[], ["request_credentials"], ["suspicious_link"], ["request_credentials", "suspicious_link"]].map((x) => partnerText(["job_offer", ...x], rules));
  assert.deepEqual(built, checked);
  for (const t of built) assert.ok(/** @type {string} */ (t).length <= 140);
});
