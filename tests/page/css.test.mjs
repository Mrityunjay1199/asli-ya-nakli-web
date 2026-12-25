// @ts-check
// The site's own styles use no green; the no-signs verdict is neutral grey (ui-redesign Req 2.1).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const site = await readFile(new URL("../../site/css/site.css", import.meta.url), "utf8");
const assistant = await readFile(new URL("../../site/css/assistant.css", import.meta.url), "utf8");

/**
 * Hue (degrees) and saturation (0-1) of a #rrggbb colour.
 * @param {string} hex
 */
function hs(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s };
}

test("the css files hold no control characters (a stray escape drops a rule)", () => {
  for (const [name, css] of [["site.css", site], ["assistant.css", assistant]]) {
    assert.doesNotMatch(css, /[\u0000-\u0009\u000B-\u001F\u007F]/u, name);
    assert.match(css, /^\/\*/u, `${name} starts with a comment`);
  }
});

test("the manifest theme colour is the page's primary blue (the runtime sets it inline)", async () => {
  const manifest = JSON.parse(await readFile(new URL("../../site/agent-manifest.json", import.meta.url), "utf8"));
  const primary = /--primary:\s*(#[0-9a-f]{6})/u.exec(site)?.[1];
  assert.equal(manifest.theme.primary, primary);
});

test("no green colour and no --ok token in the site's css", () => {
  for (const [name, raw] of [["site.css", site], ["assistant.css", assistant]]) {
    const css = raw.replace(/\/\*[\s\S]*?\*\//gu, "");
    assert.doesNotMatch(css, /--ok\b/u, name);
    assert.doesNotMatch(css, /\b(green|lime|teal|seagreen|forestgreen|olive)\b|\bhsla?\(/iu, name);
    for (const m of css.matchAll(/\brgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/giu)) {
      const hex = `#${[m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, "0")).join("")}`;
      const { h, s } = hs(hex);
      assert.ok(!(h >= 90 && h <= 160 && s > 0.2), `${name}: green ${m[0]}`);
    }
    for (const [hex3] of css.matchAll(/#[0-9a-f]{3}\b/giu)) {
      const { h, s } = hs(`#${[...hex3.slice(1)].map((c) => c + c).join("")}`);
      assert.ok(!(h >= 90 && h <= 160 && s > 0.2), `${name}: green ${hex3}`);
    }
    for (const [hex] of css.matchAll(/#[0-9a-f]{6}\b/giu)) {
      const { h, s } = hs(hex);
      assert.ok(!(h >= 90 && h <= 160 && s > 0.2), `${name}: green ${hex}`);
    }
  }
});

test("the no-signs verdict uses the neutral tokens only", () => {
  const rule = /\.verdict-no_signs_found\s*\{([^}]*)\}/u.exec(site)?.[1] ?? "";
  assert.match(rule, /background:\s*var\(--none-bg\)/u);
  assert.match(rule, /color:\s*var\(--none\)/u);
  assert.doesNotMatch(rule, /#[0-9a-f]{3,6}/iu);
});

test("assistant.css overrides the runtime's green and teal status colours with the primary blue", () => {
  for (const sel of [".ns-anode.done .ns-adot", ".ns-consent-done", ".ns-llmbadge.real", ".ns-row.k-tool_call", ".ns-row.k-mcp_call"]) {
    const body = new RegExp(`#agent-app ${sel.replace(/\./gu, "\\.")} \\{([^}]*)\\}`, "u").exec(assistant)?.[1] ?? "";
    assert.match(body, /var\(--primary\)/u, sel);
  }
});
