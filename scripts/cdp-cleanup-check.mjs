#!/usr/bin/env node
// Checks that scripts/cdp.mjs leaves no Chrome profile behind when its process is
// stopped by SIGINT, SIGTERM or SIGHUP mid-run (K-059). Needs google-chrome and a site
// on http://localhost:8080/ (scripts/serve.sh). Usage: node scripts/cdp-cleanup-check.mjs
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
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  for (let round = 0; round < 3; round++) {
    const child = spawn(process.execPath, [new URL(import.meta.url).pathname, "--child"], { stdio: ["ignore", "pipe", "inherit"] });
    await new Promise((r) => child.stdout.on("data", (d) => String(d).includes("ready") && r(null)));
    const done = new Promise((r) => child.once("exit", (code) => r(code)));
    child.kill(/** @type {NodeJS.Signals} */ (sig));
    const code = await done;
    await new Promise((r) => setTimeout(r, 1500));
    const left = profiles() - before;
    console.log(`${sig} round ${round + 1}: exit ${code}, profiles left ${left}`);
    if (left !== 0) failed = true;
  }
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exit(failed ? 1 : 0);
