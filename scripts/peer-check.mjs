#!/usr/bin/env node
// @ts-check
// Browser proof that another site can call this site's shared reads (peer-ready R2.7).
// It serves a caller page on a second origin (this script's own HTTP server, default
// http://127.0.0.1:8099), opens it in headless Chrome, and from there uses the runtime's
// own client code, registerRemoteActions in runtime/action-transport.js, the call a peer
// network's engine makes: it opens the site's bridge/action-bridge.html in a hidden frame,
// requests the catalog, and each call opens its own hidden frame. The check asserts the
// catalog is exactly the three reads and that each result equals a local Page's own result
// (real clock, the site's rules/in.json, forModel). The frame uses the real clock too, so
// the inputs carry explicit dates; a pair that differs while today changed is run again once.
// Usage: node scripts/peer-check.mjs [site URL, default http://localhost:8080/] [--caller-port 8099]
//   (serve the site first: scripts/serve.sh)
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forModel } from "../site/js/model-result.js";
import { Page } from "../site/js/page/app.js";
import { openChrome, sleep } from "./cdp.mjs";
const USAGE = "Usage: node scripts/peer-check.mjs [site URL, default http://localhost:8080/] [--caller-port 8099]   (serve the site first: scripts/serve.sh)";
const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log(USAGE);
  process.exit(0);
}
const portAt = args.indexOf("--caller-port");
const callerPort = portAt >= 0 ? Number(args[portAt + 1]) : 8099;
if (!Number.isInteger(callerPort) || callerPort < 1024 || callerPort > 65535) {
  console.error(USAGE);
  process.exit(2);
}
// Any other argument is a mistake (e.g. a URL without its scheme): refuse it rather than
// silently checking the default site.
const urls = args.filter((a, i) => /^https?:\/\//u.test(a) && args[i - 1] !== "--caller-port");
const unknown = args.filter((a, i) => a !== "--caller-port" && args[i - 1] !== "--caller-port" && !urls.includes(a));
if (urls.length > 1 || unknown.length) {
  console.error(USAGE);
  process.exit(2);
}
const site = (urls[0] ?? "http://localhost:8080/").replace(/\/?$/u, "/");
/** Chrome's debugging port for this script; other checks use other ports. */
const CHROME_PORT = 9481;
const SHARED = ["check_message", "draft_complaint", "get_report_steps"];
/** Fixed inputs with explicit dates (the frame's Page uses the real clock). */
const CALLS = /** @type {const} */ ([
  ["check_message", { text: "Your KYC is pending, your account will be blocked today. Share OTP", channel: "sms", header: "XY-BNKALR-P" }],
  ["check_message", { text: "" }],
  ["get_report_steps", { situation: "money_lost", incidentDate: "2026-12-24" }],
  ["draft_complaint", { kind: "ucc_1909", sender: "XX-OFFERS-P", date: "2026-12-24" }],
]);
const runtimeDir = fileURLToPath(new URL("../site/runtime/", import.meta.url));
const callerOrigin = `http://127.0.0.1:${callerPort}`;
if (new URL(site).origin === callerOrigin) {
  console.error("The caller origin must differ from the site's origin.");
  process.exit(2);
}
// The caller page: the runtime's client, with the popup fallback turned into an error so a
// blocked frame fails at once instead of waiting for a click that never comes.
const CALLER_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Peer check caller</title>
<script type="module">
import { ActionRegistry } from "./runtime/actions.js";
import { registerRemoteActions, setActionWindowPrompt } from "./runtime/action-transport.js";
setActionWindowPrompt(() => Promise.reject(new Error("The hidden frame failed and the runtime asked for a popup.")));
const registry = new ActionRegistry();
let scope = null;
let seq = 0;
window.__peer = {
  async load(base, manifest) {
    scope = { base, network: manifest.networks[0].name };
    await registerRemoteActions(registry, scope, manifest);
    return { catalog: registry.catalog(scope), issues: registry.discoveryIssues };
  },
  async call(name, args) {
    const entry = [...registry.entries.values()].find((e) => e.base === scope.base && e.name === name);
    if (!entry) throw new Error("Not in the catalog: " + name);
    return entry.execute(args, { requestId: "peer-check-" + ++seq, slyData: {} });
  },
};
window.__ready = true;
</script></head><body><p>Peer check caller</p></body></html>`;
const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".html": "text/html", ".txt": "text/plain", ".md": "text/plain" };
// Serves the caller page and site/runtime/ (read in place, never written) on the second origin.
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", callerOrigin);
  if (url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(CALLER_HTML);
    return;
  }
  const file = path.resolve(runtimeDir, `.${decodeURIComponent(url.pathname.replace(/^\/runtime/u, ""))}`);
  if (!url.pathname.startsWith("/runtime/") || !file.startsWith(runtimeDir)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": `${TYPES[/** @type {keyof typeof TYPES} */ (path.extname(file))] ?? "application/octet-stream"}; charset=utf-8`, "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve, reject) => server.once("error", reject).listen(callerPort, "127.0.0.1", () => resolve(null)));
let failed = false;
/** @param {boolean} ok @param {string} line */
const report = (ok, line) => {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"} ${line}`);
};
/** @param {unknown} v JSON as Chrome returns it by value */
const asJson = (v) => JSON.parse(JSON.stringify(v ?? null));
/**
 * The first path where two JSON values differ.
 * @param {any} a @param {any} b @param {string} [at]
 * @returns {{at: string, a: any, b: any}}
 */
function firstDiff(a, b, at = "") {
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return firstDiff(a[k], b[k], `${at}.${k}`);
    }
  }
  return { at, a, b };
}
const { run, navigate, close } = await openChrome({ port: CHROME_PORT });
try {
  console.log(`site: ${new URL(site).origin} (${site})`);
  console.log(`caller: ${callerOrigin}/ (this script's server, runtime from site/runtime/)`);
  const manifestRes = await fetch(new URL("agent-manifest.json", site));
  const packRes = await fetch(new URL("rules/in.json", site));
  if (!manifestRes.ok || !packRes.ok) throw new Error(`site files: manifest HTTP ${manifestRes.status}, rules HTTP ${packRes.status}`);
  const manifest = await manifestRes.json();
  const pack = await packRes.json();
  const page = new Page({ storage: () => { throw new Error("The check has no storage."); }, doc: () => null });
  page.setRules(pack);
  await navigate(`${callerOrigin}/`);
  for (let i = 0; i < 40 && !(await run("window.__ready === true")); i++) await sleep(250);
  const base = site.replace(/\/$/u, "");
  const loaded = await run(`window.__peer.load(${JSON.stringify(base)}, ${JSON.stringify(manifest)}).catch((e) => ({ error: String(e.message || e) }))`);
  if (loaded.error) {
    report(false, `catalog: ${loaded.error}`);
  } else {
    const names = loaded.catalog.map((/** @type {any} */ e) => e.name).sort();
    report(JSON.stringify(names) === JSON.stringify(SHARED), `catalog is exactly ${SHARED.join(", ")}: got ${names.join(", ") || "(none)"}`);
    report(loaded.catalog.every((/** @type {any} */ e) => e.effect === "read" && e.availability === "bridge"), "every shared action is a read with availability bridge");
    report(loaded.issues.length === 0, `no discovery issues${loaded.issues.length ? `: ${JSON.stringify(loaded.issues)}` : ""}`);
    const own = { check_message: (/** @type {any} */ a) => page.checkRead(a), get_report_steps: (/** @type {any} */ a) => page.steps(a), draft_complaint: (/** @type {any} */ a) => page.draft(a) };
    for (const [name, input] of CALLS) {
      let note = "";
      for (let attempt = 1; attempt <= 2; attempt++) {
        const before = page.todayIso();
        const got = asJson(await run(`window.__peer.call(${JSON.stringify(name)}, ${JSON.stringify(input)}).catch((e) => ({ bridgeError: String(e.message || e) }))`));
        const want = asJson(forModel(own[name](input), pack));
        const after = page.todayIso();
        let same = true;
        try {
          assert.deepStrictEqual(got, want);
        } catch {
          same = false;
        }
        if (!same && before !== after && attempt === 1) {
          note = " (today changed during the call; run again)";
          continue;
        }
        const summary = got.bridgeError ? `bridge error: ${got.bridgeError}` : got.ok === false ? `refusal ${got.reason}${got.field ? ` (${got.field})` : ""}` : got.verdict ? `ok, verdict ${got.verdict}` : "ok";
        report(same, `${name} ${JSON.stringify(input)} equals the page's own result: ${summary}${note}`);
        if (!same) {
          const d = firstDiff(got, want);
          console.log(`  first difference at ${d.at || "(top)"}: bridge ${JSON.stringify(d.a)?.slice(0, 300)} | page ${JSON.stringify(d.b)?.slice(0, 300)}`);
        }
        break;
      }
    }
  }
} catch (e) {
  report(false, `run: ${e instanceof Error ? e.message : String(e)}`);
} finally {
  await close();
  server.close();
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exitCode = failed ? 1 : 0;
