// @ts-check
// Tests for "How we decide" (india-depth R2.1, R2.3, R2.4; tasks.md → Task 4).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { STRINGS } from "../../site/js/i18n.js";
import { CANNOT_DO } from "../../site/js/page/app.js";
import { renderHow } from "../../site/js/page/how.js";
import { all, plainText, textOf } from "../helpers/dom.mjs";
import { setup } from "../helpers/page-ui.mjs";
import { StubDocument } from "../site/stub_document.mjs";
import { StubElement } from "../site/stub_element.mjs";
const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../../site/index.html", import.meta.url), "utf8");
const LANGS = /** @type {const} */ (["en", "hi"]);
/**
 * The section rendered into a fresh list.
 * @param {"en" | "hi"} lang
 * @param {any} [pack]
 * @returns {any}
 */
function render(lang, pack = rules) {
  const target = new StubElement("div");
  renderHow(new StubDocument(), target, lang, pack);
  return target;
}
/**
 * Every rule box, by its pack id.
 * @param {any} target
 * @returns {Map<string, any>}
 */
function boxes(target) {
  return new Map(all(target, "details").map((d) => [d.getAttribute("data-rule"), d]));
}
const RULES = [...rules.signs, ...rules.linkSigns, ...rules.senderSigns];
/**
 * True when the rendered section shows a rule in full: its label as the summary, its
 * explanation, and one link per source with the source's url and title.
 * @param {any} target
 * @param {any} rule
 * @param {"en" | "hi"} lang
 * @returns {boolean}
 */
function shows(target, rule, lang) {
  const box = boxes(target).get(rule.id);
  if (!box) return false;
  if (plainText(all(box, "summary")[0]) !== rule.label[lang]) return false;
  if (!all(box, "p").some((p) => plainText(p) === rule.explain[lang])) return false;
  const links = all(box, "a").map((a) => [a.getAttribute("href"), plainText(a)].join(" "));
  return rule.sources.every((/** @type {string} */ id) => links.includes(`${rules.sources[id].url} ${rules.sources[id].title[lang]}`));
}
test("the section is the last part of <main>, after the cases section, with an h2 and its intro", () => {
  const main = /<main[\s\S]*?<\/main>/u.exec(html)?.[0] ?? "";
  const at = main.indexOf('<section id="how-section" class="card"');
  assert.ok(at > main.indexOf('<section id="cases-section"'), "after cases");
  assert.equal(main.indexOf("<section", at + 1), -1, "last section");
  const section = main.slice(at);
  assert.match(section, /<h2 id="how-heading" data-i18n="how_heading">How we decide<\/h2>/u);
  assert.match(section, /data-i18n="how_intro"/u);
  assert.match(section, /<div id="how-list"><\/div>/u);
  assert.equal(STRINGS.how_heading.en, "How we decide");
});
test("every Sign, link Sign and sender rule shows its label, explanation and sources, in en and hi", () => {
  for (const lang of LANGS) {
    const out = render(lang);
    assert.equal(boxes(out).size, RULES.length, lang);
    for (const rule of RULES) assert.ok(shows(out, rule, lang), `${rule.id} ${lang}`);
    assert.ok(boxes(out).get("bank_link_not_bank_in"), "the link Sign is listed");
    for (const a of all(out, "a")) {
      assert.match(a.getAttribute("href"), /^https:\/\//u);
      assert.equal(a.getAttribute("rel"), "noopener noreferrer");
    }
  }
});
test("the check fails when a Sign, a sender rule or a source is missing from the section", () => {
  // A renderer that skips a Sign or a sender rule: shows() is false for the skipped one.
  const fewer = { ...rules, signs: rules.signs.slice(1), linkSigns: [], senderSigns: rules.senderSigns.slice(1) };
  const out = render("en", fewer);
  for (const rule of [rules.signs[0], rules.linkSigns[0], rules.senderSigns[0]]) assert.equal(shows(out, rule, "en"), false, rule.id);
  // A rule shown with one source id fewer: shows() is false for it.
  const pack = structuredClone(rules);
  const sign = pack.signs.find((/** @type {any} */ s) => s.id === "impersonation");
  const full = structuredClone(sign);
  sign.sources = sign.sources.slice(1);
  assert.equal(shows(render("en", pack), full, "en"), false);
});
test("the limits are CANNOT_DO item by item, in the page language (R2.3)", () => {
  for (const lang of LANGS) {
    const lis = all(render(lang), "ul").find((u) => u.getAttribute("class") === "how-limits")?.children ?? [];
    assert.deepEqual(
      lis.map(plainText),
      CANNOT_DO.map((_, i) => STRINGS[`cannot_${i + 1}`][lang]),
      lang,
    );
  }
  assert.deepEqual(all(render("en"), "ul").find((u) => u.getAttribute("class") === "how-limits")?.children.map(plainText), CANNOT_DO);
});
test("the section works without the assistant, shows on wire() and follows the language toggle", () => {
  const { doc, ui } = setup();
  const list = doc.getElementById("how-list");
  for (const rule of RULES) assert.ok(shows(list, rule, "en"), rule.id);
  ui.toggleLang();
  for (const rule of RULES) assert.ok(shows(list, rule, "hi"), `${rule.id} hi`);
  assert.ok(textOf(list).includes(STRINGS.cannot_1.hi));
  ui.toggleLang();
  assert.ok(textOf(list).includes(CANNOT_DO[0]));
});
test("no rendered text in the section calls a message safe or genuine", () => {
  for (const lang of LANGS) assert.doesNotMatch(textOf(render(lang)), /\bsafe\b|\bgenuine\b|सुरक्षित|असली है/iu, lang);
});
