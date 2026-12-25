#!/usr/bin/env node
// Checks every git-tracked file under site/ on the hosted site: HTTP 200 and
// Access-Control-Allow-Origin: * (Req 7.1, 7.2). Run daily during judging.
// Usage: node scripts/headers-check.mjs [https://mrityunjay1199.github.io/asli-ya-nakli-web/]
import { execFileSync } from "node:child_process";

const arg = process.argv[2];
if (arg === "--help") {
  console.log("Usage: node scripts/headers-check.mjs [site URL]");
  process.exit(0);
}
const base = (arg ?? "https://mrityunjay1199.github.io/asli-ya-nakli-web/").replace(/\/?$/u, "/");
const root = new URL("..", import.meta.url).pathname;
const files = execFileSync("git", ["ls-files", "site"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean).map((f) => f.slice(5));
let bad = 0;
for (const f of ["", ...files]) {
  const res = await fetch(base + f, { method: "HEAD" });
  const acao = res.headers.get("access-control-allow-origin");
  if (res.status !== 200 || acao !== "*") {
    bad++;
    console.log(`FAIL ${res.status} ACAO=${acao} ${f || "/"}`);
  }
}
console.log(`${files.length + 1} files checked, ${bad} failed`);
console.log(bad ? "Result: FAIL" : "Result: PASS");
process.exit(bad ? 1 : 0);
