// @ts-check
// The assistant's first chat message in the page language (ui-redesign Task 5, Req 5.2).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { GREETING, greet, localiseSetup } from "../../site/js/page/first-message.js";
import { setup } from "../helpers/page-ui.mjs";
import { StubElement } from "../site/stub_element.mjs";
const root = (/** @type {string} */ p) => new URL(`../../${p}`, import.meta.url);
const manifest = JSON.parse(await readFile(root("site/agent-manifest.json"), "utf8"));
const ui = await readFile(root("site/runtime/ui.js"), "utf8");
const DEVANAGARI = /[\u0900-\u097F]/u;
const OLD_GREETING = "Tell me about the call, SMS or WhatsApp message, in English, Hindi or Hinglish. I can check it against official rules, give the reporting steps with deadlines, write the complaint text, and save or delete a case. For a job offer, I can also ask the Nijama job-offer checker about known job-scam patterns, if you agree.";
/**
 * A page from index.html with the runtime's first chat message holding `text`, and that
 * message added to the data-i18n nodes the toggle rewrites (as in the browser, where
 * querySelectorAll finds it once it has the key).
 * @param {string} text
 */
function page(text) {
  const p = setup();
  const bubble = new StubElement("div");
  bubble.textContent = text;
  p.doc.provide("#ns-msgs .ns-msg.bot", [bubble]);
  const doc = /** @type {any} */ (p.doc);
  const refresh = () => doc.provide("[data-i18n]", bubble.getAttribute("data-i18n") === null ? p.nodes : [...p.nodes, bubble]);
  return { ...p, doc, bubble, refresh };
}
test("GREETING keeps its English text and comes from i18n", async () => {
  assert.equal(GREETING, OLD_GREETING);
  assert.equal(STRINGS.assistant_greeting.en, OLD_GREETING);
  const { AssistantMount } = await import("../../site/site.js");
  assert.equal(AssistantMount.GREETING, OLD_GREETING);
});
test("the setup copy is the runtime's own message on an https or localhost page", () => {
  const title = manifest.networks[0].description;
  assert.match(ui, /export const AI_MODEL_SETTINGS_LABEL = "AI model settings";/u);
  assert.ok(ui.includes('[canConnectOtari && "Connect with Otari (US or EU)", canConnect && "Connect with OpenRouter"].filter(Boolean).join(" or ")'));
  assert.ok(ui.includes("${escapeHtml(title)}\\n\\n${escapeHtml(needsByok ? setupMessage"));
  const template = /\? `(To start, connect an AI provider\.[^`]*)`/u.exec(ui)?.[1];
  assert.ok(template);
  const message = template
    .replace("${AI_MODEL_SETTINGS_LABEL}", "AI model settings")
    .replace("${connectNames}", "Connect with Otari (US or EU) or Connect with OpenRouter");
  assert.equal(STRINGS.assistant_setup.en, `${title}\n\n${message}`);
});
test("greet() gives the greeting in the page language, with its key and lang", () => {
  const p = page("Runtime text");
  p.ui.toggleLang();
  assert.equal(greet(p.doc), true);
  assert.equal(p.bubble.textContent, STRINGS.assistant_greeting.hi);
  assert.match(p.bubble.textContent, DEVANAGARI);
  assert.equal(p.bubble.getAttribute("data-i18n"), "assistant_greeting");
  assert.equal(p.bubble.getAttribute("lang"), "hi");
  const en = page("Runtime text");
  greet(en.doc);
  assert.equal(en.bubble.textContent, OLD_GREETING);
  assert.equal(en.bubble.getAttribute("lang"), "en");
});
test("the runtime's setup message is taken over in English and Hindi", () => {
  for (const hi of [false, true]) {
    const p = page(STRINGS.assistant_setup.en);
    if (hi) p.ui.toggleLang();
    assert.equal(localiseSetup(p.doc), true);
    assert.equal(p.bubble.textContent, STRINGS.assistant_setup[hi ? "hi" : "en"]);
    assert.equal(p.bubble.getAttribute("data-i18n"), "assistant_setup");
    assert.equal(p.bubble.getAttribute("lang"), hi ? "hi" : "en");
  }
});
test("any other runtime text stays as the runtime wrote it, with no key", () => {
  const other = "Check a suspicious call...\n\nTo start, add an AI provider key. In ⚙ AI model settings, choose a provider.";
  const p = page(other);
  p.ui.toggleLang();
  assert.equal(localiseSetup(p.doc), false);
  assert.equal(p.bubble.textContent, other);
  assert.equal(p.bubble.getAttribute("data-i18n"), null);
  assert.equal(p.bubble.getAttribute("lang"), null);
});
test("the page's language toggle switches the taken-over message, text and lang, and nothing else gains a lang", () => {
  const p = page(STRINGS.assistant_setup.en);
  localiseSetup(p.doc);
  p.refresh();
  const toggle = p.doc.getElementById("lang-toggle");
  for (const lang of /** @type {const} */ (["hi", "en", "hi"])) {
    p.ui.toggleLang();
    assert.equal(p.bubble.textContent, STRINGS.assistant_setup[lang]);
    assert.equal(p.bubble.getAttribute("lang"), lang);
    assert.equal(toggle.getAttribute("lang"), lang === "en" ? "hi" : "en");
    assert.equal(p.doc.getElementById("check-heading").getAttribute("lang"), null);
  }
});
