#!/usr/bin/env node
// Checks that every text/background colour pair used by site/css/site.css has a WCAG
// contrast ratio of at least 4.5:1, and input borders at least 3:1 (Req 8.2, ui-redesign Req 3.3).
// Usage: node scripts/contrast.mjs
import { readFile } from "node:fs/promises";

const css = (await readFile(new URL("../site/css/site.css", import.meta.url), "utf8")) + (await readFile(new URL("../site/css/assistant.css", import.meta.url), "utf8"));
const manifest = JSON.parse(await readFile(new URL("../site/agent-manifest.json", import.meta.url), "utf8"));
const vars = {
  ...Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/giu)].map((m) => [m[1], m[2]])),
  // Literal colours in assistant.css and the manifest theme (the runtime sets it inline as --ns-primary).
  "lit-white": "#ffffff", "lit-badge-bg": "#e8eef7", "lit-blue": "#0b4a8b", "lit-consent-bg": "#fffbeb",
  "theme-primary": manifest.theme.primary,
};

/** Text colour on background colour, as used in the stylesheet. */
const PAIRS = [
  ["fg", "card", "text", 4.5],
  ["fg", "page", "text", 4.5],
  ["fg", "panel", "text", 4.5],
  ["fg", "mark", "text", 4.5],
  ["fg", "high-bg", "text", 4.5],
  ["fg", "medium-bg", "text", 4.5],
  ["fg", "none-bg", "text", 4.5],
  ["muted", "card", "notes", 4.5],
  ["muted", "page", "notes", 4.5],
  ["muted", "panel", "notes", 4.5],
  ["muted", "high-bg", "notes", 4.5],
  ["muted", "medium-bg", "notes", 4.5],
  ["muted", "none-bg", "notes", 4.5],
  ["primary", "card", "links, secondary buttons", 4.5],
  ["primary", "page", "links, secondary buttons", 4.5],
  ["primary", "panel", "links, secondary buttons", 4.5],
  ["primary-fg", "primary", "buttons, header", 4.5],
  ["danger", "card", "errors", 4.5],
  ["danger", "panel", "passed deadlines in panels", 4.5],
  ["danger", "page", "load status", 4.5],
  ["danger-fg", "danger", "delete buttons", 4.5],
  ["high", "high-bg", "do-not-respond banner and icon", 4.5],
  ["medium", "medium-bg", "be-careful banner and icon", 4.5],
  ["none", "none-bg", "no-signs banner and icon", 4.5],
  ["input", "card", "input borders (non-text)", 3],
  ["ns-fg", "ns-bg", "chat text", 4.5],
  ["ns-fg", "ns-msgbg", "bot messages", 4.5],
  ["ns-muted", "ns-bg", "chat muted text", 4.5],
  ["ns-muted", "ns-panelbg", "agents panel muted text", 4.5],
  ["ns-muted", "ns-msgbg", "muted text in messages", 4.5],
  ["lit-white", "ns-primary", "Send button, visitor messages", 4.5],
  ["lit-white", "ns-accent", "Send while steering", 4.5],
  ["lit-white", "theme-primary", "manifest theme colour (set inline)", 4.5],
  ["ns-border", "ns-bg", "chat input borders (non-text)", 3],
  ["lit-blue", "lit-badge-bg", "model badge", 4.5],
  ["lit-blue", "lit-consent-bg", "consent card done line", 4.5],
  ["ns-fg", "lit-consent-bg", "consent card text", 4.5],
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
for (const [fg, bg, use, min] of PAIRS) {
  if (!vars[fg] || !vars[bg]) throw new Error(`Missing colour --${fg} or --${bg}`);
  const [a, b] = [luminance(vars[fg]), luminance(vars[bg])].sort((x, y) => y - x);
  const ratio = (a + 0.05) / (b + 0.05);
  const ok = ratio >= /** @type {number} */ (min);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${ratio.toFixed(2)}:1  --${fg} on --${bg}  (${use})`);
}
process.exit(failed ? 1 : 0);
