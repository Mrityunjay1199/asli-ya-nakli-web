#!/usr/bin/env node
// Checks that every text/background colour pair used by site/css/site.css has a WCAG
// contrast ratio of at least 4.5:1 (Req 8.2). Usage: node scripts/contrast.mjs
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../site/css/site.css", import.meta.url), "utf8");
const vars = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/giu)].map((m) => [m[1], m[2]]));

/** Text colour on background colour, as used in the stylesheet. */
const PAIRS = [
  ["fg", "bg", "body text"],
  ["muted", "bg", "notes, privacy line, footer"],
  ["fg", "panel", "text in result panels"],
  ["muted", "panel", "notes in result panels"],
  ["primary", "bg", "links, secondary buttons, language toggle"],
  ["primary", "panel", "links in result panels"],
  ["primary-fg", "primary", "buttons, header"],
  ["danger-fg", "danger", "delete buttons"],
  ["danger", "bg", "errors, passed deadlines"],
  ["danger", "panel", "passed deadlines in panels"],
  ["high", "panel", "do-not-respond verdict"],
  ["medium", "panel", "be-careful verdict"],
  ["ok", "panel", "no-signs verdict"],
];

/**
 * Relative luminance of a #rrggbb colour (WCAG 2.x).
 * @param {string} hex
 * @returns {number}
 */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

let failed = 0;
for (const [fg, bg, use] of PAIRS) {
  if (!vars[fg] || !vars[bg]) throw new Error(`Missing colour --${fg} or --${bg}`);
  const [a, b] = [luminance(vars[fg]), luminance(vars[bg])].sort((x, y) => y - x);
  const ratio = (a + 0.05) / (b + 0.05);
  const ok = ratio >= 4.5;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${ratio.toFixed(2)}:1  --${fg} on --${bg}  (${use})`);
}
process.exit(failed ? 1 : 0);
