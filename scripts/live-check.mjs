#!/usr/bin/env node
// Task 11 live check: runs chat requests on a real model in headless Chrome, through the
// page's own ⚙ AI model settings, and records each reply, the site actions it called,
// consent cards and dialogs (each answered with its decline button unless --allow-partner).
// The key comes from LLM_API_KEY (or OPENROUTER_API_KEY) in the environment; it is typed into a throwaway
// Chrome profile that is deleted afterwards, and never printed or written.
// Usage: LLM_API_KEY=... node scripts/live-check.mjs --model <id> [--router <provider URL, default OpenRouter>] [--url http://localhost:8080/]
//          [--queries file.json] [--allow-partner] [--out results.json]
import { readFile, writeFile } from "node:fs/promises";
import { openChrome, sleep } from "./cdp.mjs";

const args = process.argv.slice(2);
const opt = (/** @type {string} */ name, /** @type {string | null} */ fallback = null) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
if (args.includes("--help") || !opt("--model")) {
  console.log("Usage: LLM_API_KEY=... node scripts/live-check.mjs --model <model id> [--router <provider URL>] [--url <site>] [--queries <file.json>] [--allow-partner] [--out <file.json>]");
  process.exit(args.includes("--help") ? 0 : 2);
}
const key = process.env.LLM_API_KEY || process.env.OPENROUTER_API_KEY;
const router = /** @type {string} */ (opt("--router", "https://openrouter.ai/api/v1"));
if (!router.startsWith("https://")) {
  console.error("--router must be an https URL.");
  process.exit(2);
}
if (!key) {
  console.error("LLM_API_KEY (or OPENROUTER_API_KEY) is not set.");
  process.exit(2);
}
const url = /** @type {string} */ (opt("--url", "http://localhost:8080/"));
/** @param {string} u */
const hostOf = (u) => {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
};
if (!["localhost", "127.0.0.1"].includes(hostOf(url))) {
  console.error("The live check types the key into the page: use a local site only.");
  process.exit(2);
}
const model = opt("--model");
const allowPartner = args.includes("--allow-partner");
const manifest = JSON.parse(await readFile(new URL("../site/agent-manifest.json", import.meta.url), "utf8"));
/** @type {string[]} */
const queries = opt("--queries") ? JSON.parse(await readFile(/** @type {string} */ (opt("--queries")), "utf8")) : manifest.networks[0].sample_queries;

const { run, navigate, close } = await openChrome({ port: 9335 });
/** @type {any[]} */
const results = [];
try {
  await navigate(/** @type {string} */ (url));
  for (let i = 0; i < 40 && !(await run("Boolean(window.__nsweb && window.__nsweb.engine)")); i++) await sleep(250);
  if (!(await run("Boolean(window.__nsweb && window.__nsweb.engine)"))) throw new Error("The assistant did not boot; the key was not entered.");
  await run(`(() => {
    const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
    set("ns-key", ${JSON.stringify(key)});
    set("ns-model", ${JSON.stringify(model)});
    set("ns-router", ${JSON.stringify(router)});
    document.getElementById("ns-apply").click();
  })()`);
  // "Save and start" may reload the page: wait for the engine and the chat again.
  await sleep(2000);
  for (let i = 0; i < 40 && !(await run("Boolean(window.__nsweb && window.__nsweb.engine && document.getElementById('ns-newchat'))")); i++) await sleep(250);
  // Record every App.page call the assistant makes.
  await run(`(async () => {
    const { App } = await import("./js/page/app.js");
    window.__calls = [];
    for (const m of ["getState", "getCase", "checkRead", "check", "steps", "draft", "saveCase", "checkDeleteCase", "deleteCase"]) {
      const f = App.page[m].bind(App.page);
      App.page[m] = (a) => { window.__calls.push({ m, a }); return f(a); };
    }
  })()`);
  for (const q of queries) {
    await run(`(() => { document.getElementById("ns-newchat").click(); window.__calls = []; window.__cards = []; window.__dialogs = []; })()`);
    await sleep(500);
    await run(`(() => { const i = document.getElementById("ns-input"); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("ns-send").click(); })()`);
    const started = Date.now();
    let idle = 0;
    while (Date.now() - started < 240000) {
      await sleep(1000);
      const s = await run(`(() => {
        const card = [...document.querySelectorAll("#ns-msgs .ns-consent")].find((c) => c.querySelector(".ns-consent-actions button"));
        if (card) {
          window.__cards.push(card.textContent);
          [...card.querySelectorAll("button")].find((b) => ${allowPartner} ? /^Allow$/.test(b.textContent.trim()) : /decline/i.test(b.textContent)).click();
        }
        const dlg = document.querySelector("dialog[open]");
        if (dlg) {
          window.__dialogs.push(dlg.innerText);
          (dlg.querySelector(".assistant-decline") || [...dlg.querySelectorAll("button")].at(-1)).click();
        }
        const bar = document.querySelector(".ns-inputbar");
        return bar ? bar.getAttribute("data-turn-active") : "none";
      })()`);
      idle = s === "false" ? idle + 1 : 0;
      if (idle >= 3) break;
    }
    const out = await run(`(() => ({
      reply: [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].slice(1).map((m) => m.innerText).join("\\n---\\n"),
      calls: window.__calls.map((c) => c.m + " " + JSON.stringify(c.a ?? {})),
      cards: window.__cards,
      dialogs: window.__dialogs,
    }))()`);
    results.push({ query: q, model, seconds: Math.round((Date.now() - started) / 1000), ...out });
    console.log(`\n### ${q}\n(${model}, ${Math.round((Date.now() - started) / 1000)} s)\ncalls: ${out.calls.join(" | ")}\ncards: ${JSON.stringify(out.cards)}\ndialogs: ${JSON.stringify(out.dialogs)}\nreply:\n${out.reply}`);
  }
} finally {
  await close();
}
const outFile = opt("--out");
if (outFile) await writeFile(outFile, JSON.stringify(results, null, 2));
