#!/usr/bin/env node
// The skill's "Check without a key" console checks (bundle_and_hosting.md), run in
// headless Chrome: the partner consent card for Nijama, and the delete_case dialog.
// Nothing is sent: the card and the dialog are answered with their decline buttons.
// Usage: node scripts/console-check.mjs [http://localhost:8080/]   (serve the site first)
import { readFile } from "node:fs/promises";
import { partnerText } from "../site/js/core/checker.js";
import { openChrome, sleep } from "./cdp.mjs";

const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: node scripts/console-check.mjs [url]   (serve the site first: scripts/serve.sh)");
  process.exit(0);
}
const url = args.find((a) => /^https?:/u.test(a)) ?? "http://localhost:8080/";
const rules = JSON.parse(await readFile(new URL("../site/rules/in.json", import.meta.url), "utf8"));
const request = /** @type {string} */ (partnerText(["job_offer"], rules));
const { run, navigate, close } = await openChrome({ port: 9334 });
let failed = false;
try {
  await navigate(url);
  for (let i = 0; i < 40 && !(await run("Boolean(window.__nsweb && window.__nsweb.engine)")); i++) await sleep(250);
  // Consent card, as the runtime shows it for a partner call.
  await run(`void window.__nsweb.engine.onConsent({
    kind: "network", peerLabel: "Nijama job-offer checker", peerOrigin: "nijama.tnjobs.site",
    requestText: ${JSON.stringify(request)},
    est: { totalTokens: 200, costText: null },
  }).then((a) => { window.__answer = a; });`, true);
  await sleep(300);
  const card = await run(`(() => { const c = [...document.querySelectorAll("#ns-msgs .ns-consent")].at(-1); return c ? c.textContent : null; })()`);
  await run(`[...[...document.querySelectorAll("#ns-msgs .ns-consent")].at(-1).querySelectorAll("button")].find((b) => /decline/i.test(b.textContent)).click()`);
  await sleep(300);
  const answer = await run("window.__answer");
  console.log("consent card:", JSON.stringify(card));
  console.log("consent answer:", answer);
  if (!card || !card.includes("Nijama job-offer checker") || !card.includes(request) || answer !== "decline") failed = true;
  // The delete_case dialog, for a case saved through the page's own form.
  await run(`(() => {
    const set = (id, v) => { document.getElementById(id).value = v; };
    set("case-title", "Console check case"); set("case-date", document.getElementById("case-date").max);
    set("case-situation", "attempted_fraud"); set("case-refs", "CHK-1");
    document.getElementById("case-form").requestSubmit();
  })()`);
  await sleep(200);
  const state = await run(`(async () => { const { App } = await import("./js/page/app.js"); const s = App.page.getState(); return { id: s.cases.at(-1).id, v: s.casesVersion }; })()`);
  await run(`void window.__nsweb.engine.onActionConfirm([{ action: "delete_case", description: "", origin: location.origin, effect: "irreversible",
    arguments: { id: ${JSON.stringify(state.id)}, expectedVersion: ${state.v} } }]).then((a) => { window.__confirm = a; });`, true);
  await sleep(300);
  const dialog = await run(`(() => { const d = document.querySelector("dialog.assistant-review[open]"); return d ? d.innerText : null; })()`);
  await run(`document.querySelector("dialog.assistant-review[open] .assistant-decline").click()`);
  await sleep(200);
  const confirmed = await run("window.__confirm");
  const still = await run(`(async () => { const { App } = await import("./js/page/app.js"); return App.page.getState().cases.some((c) => c.title === "Console check case"); })()`);
  console.log("delete_case dialog:", JSON.stringify(dialog));
  console.log("dialog answer:", confirmed, "| case kept:", still);
  if (!dialog || !dialog.includes("Console check case") || !dialog.includes("CHK-1") || confirmed !== false || !still) failed = true;
} finally {
  await close();
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exit(failed ? 1 : 0);
