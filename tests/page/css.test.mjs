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

test("no green colour and no --ok token in the site's css", () => {
  for (const [name, css] of [["site.css", site], ["assistant.css", assistant]]) {
    assert.doesNotMatch(css, /--ok\b/u, name);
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

test("assistant.css overrides the runtime's four green status colours", () => {
  for (const sel of [".ns-anode.done .ns-adot", ".ns-consent-done", ".ns-llmbadge.real", ".ns-row.k-tool_call"]) {
    assert.ok(assistant.includes(`#agent-app ${sel} {`), sel);
  }
});
