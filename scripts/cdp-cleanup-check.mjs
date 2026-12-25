#!/usr/bin/env node
// Checks that scripts/cdp.mjs leaves no Chrome profile behind when its process is
// stopped by SIGINT, SIGTERM or SIGHUP mid-run (K-059). Needs google-chrome and a site
// on http://localhost:8080/ (scripts/serve.sh). Also signals twice and during start-up.
// Usage: node scripts/cdp-cleanup-check.mjs
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { tmpdir } from "node:os";

if (process.argv.includes("--child")) {
  const { openChrome } = await import("./cdp.mjs");
  const { navigate } = await openChrome({ port: 9340 });
  await navigate("http://localhost:8080/");
  console.log("ready");
  await new Promise((r) => setTimeout(r, 60000));
  process.exit(0);
}
const profiles = () => readdirSync(tmpdir()).filter((n) => n.startsWith("asli-chrome-")).length;
const before = profiles();
let failed = false;
const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
/**
 * One round: signal the child (after "ready", or after a fixed delay during start-up),
 * optionally twice, and count the profiles left.
 * @param {string} sig
 * @param {{delay?: number, twice?: boolean}} how
 */
async function round(sig, { delay, twice = false }) {
  const child = spawn(process.execPath, [new URL(import.meta.url).pathname, "--child"], { stdio: ["ignore", "pipe", "inherit"] });
  const done = new Promise((r) => child.once("exit", (code) => r(code)));
  const ready = delay === undefined ? new Promise((r) => child.stdout.on("data", (d) => String(d).includes("ready") && r("ready"))) : sleep(delay).then(() => "delay");
  const how = await Promise.race([ready, done.then(() => "exited"), sleep(30000).then(() => "timeout")]);
  if (how === "exited" || how === "timeout") return `${how} before the signal`;
  child.kill(/** @type {NodeJS.Signals} */ (sig));
  if (twice) {
    await sleep(50);
    child.kill(/** @type {NodeJS.Signals} */ (sig));
  }
  const code = await Promise.race([done, sleep(10000).then(() => "timeout")]);
  await sleep(1500);
  const left = profiles() - before;
  return left === 0 && code !== "timeout" ? `exit ${code}, 0 profiles left` : `FAIL: exit ${code}, ${left} profiles left`;
}
const rounds = [
  ...["SIGINT", "SIGTERM", "SIGHUP"].flatMap((sig) => [{ sig }, { sig }, { sig, twice: true }]),
  { sig: "SIGINT", delay: 100 },
  { sig: "SIGINT", delay: 500 },
  { sig: "SIGINT", delay: 500, twice: true },
];
for (const r of rounds) {
  const out = await round(r.sig, r);
  console.log(`${r.sig}${r.twice ? " twice" : ""}${r.delay !== undefined ? ` at ${r.delay} ms` : " after navigate"}: ${out}`);
  if (!out.includes(", 0 profiles left")) failed = true;
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exit(failed ? 1 : 0);
