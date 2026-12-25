// @ts-check
// Tests for page strings and the static page (tasks.md → Task 7).
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { dateText, STRINGS, t } from "../../site/js/i18n.js";
import { CANNOT_DO } from "../../site/js/page/app.js";
import { bannedMatchers, findBanned } from "../helpers/banned.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const html = await readFile(new URL("../../site/index.html", import.meta.url), "utf8");
const DEVANAGARI = /[\u0900-\u097F]/u;
/** Strings that are the same word in both languages, or the toggle that names the other language. */
const SAME_IN_HI = new Set(["channel_sms", "channel_whatsapp", "lang_toggle"]);

/**
 * Every .js file under site/js.
 * @param {URL} dir
 * @returns {Promise<string[]>}
 */
async function jsFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const url = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
    if (e.isDirectory()) out.push(...(await jsFiles(url)));
    else if (e.name.endsWith(".js")) out.push(url.pathname);
  }
  return out;
}

const sources = await Promise.all((await jsFiles(new URL("../../site/js/", import.meta.url))).map(async (p) => ({ p, text: await readFile(p, "utf8") })));

test("every i18n key has English and Hindi text", () => {
  for (const [key, v] of Object.entries(STRINGS)) {
    assert.ok(v.en.trim() && v.hi.trim(), key);
    if (!SAME_IN_HI.has(key)) assert.match(v.hi, DEVANAGARI, `${key} hi`);
    assert.deepEqual(Object.keys(v).sort(), ["en", "hi"], key);
  }
  assert.equal(STRINGS.lang_toggle.en, "हिंदी");
  assert.equal(STRINGS.lang_toggle.hi, "English");
});

test("no Banned word in any i18n string", () => {
  const banned = bannedMatchers(rules.bannedWords);
  for (const [key, v] of Object.entries(STRINGS)) {
    for (const lang of /** @type {const} */ (["en", "hi"])) assert.deepEqual(findBanned(v[lang], banned), [], `${key}.${lang}: ${v[lang]}`);
  }
});

test("every data-i18n element in index.html names a key and holds its English text", () => {
  const found = [...html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</gu)];
  assert.ok(found.length > 40);
  for (const [, key, text] of found) {
    assert.ok(STRINGS[key], key);
    assert.equal(text, STRINGS[key].en, key);
  }
});

test("every page string comes from i18n: no other text in the HTML", () => {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gu, "")
    .replace(/(<[^>]*data-i18n="[^"]+"[^>]*>)[^<]*/gu, "$1")
    .replace(/<[^>]+>/gu, "")
    .replace(/<!doctype html>/iu, "");
  assert.equal(body.trim(), "");
  for (const [whole] of html.matchAll(/\s(aria-label|placeholder|title|alt)="[^"]*"/gu)) assert.fail(`untranslated attribute ${whole}`);
});

test("every i18n key the page code uses exists, including the built ones", () => {
  for (const { p, text } of sources) {
    for (const [, key] of text.matchAll(/\bt\("([a-z0-9_]+)"/gu)) assert.ok(STRINGS[key], `${p}: ${key}`);
  }
  const built = [
    ...["do_not_respond", "be_careful", "no_signs_found"].map((v) => `verdict_${v}`),
    ...Object.keys(rules.situations).map((s) => `situation_${s}`),
    ...Object.keys(rules.drafts).map((k) => `kind_${k}`),
    ...rules.channels.filter((/** @type {any} */ c) => c.windowDays).map((/** @type {any} */ c) => `deadline_${c.id}`),
    ...["rbi_zero_liability", "rbi_limited_liability", "rbi_one_time_relief"].map((d) => `deadline_${d}`),
    ...["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d) => `weekday_${d}`),
  ];
  for (const key of built) assert.ok(STRINGS[key], key);
  for (const s of Object.keys(rules.situations)) assert.ok(html.includes(`value="${s}"`), s);
});

test("the privacy line (Req 8.5) is on the page in English and Hindi", () => {
  assert.ok(html.includes('data-i18n="privacy"'));
  assert.match(STRINGS.privacy.en, /assistant/u);
  assert.match(STRINGS.privacy.en, /case list, a case's details when you ask about it, your last check/u);
  assert.match(STRINGS.privacy.en, /AI provider you chose/u);
  assert.match(STRINGS.privacy.hi, /AI प्रोवाइडर/u);
  assert.match(STRINGS.privacy.hi, /पिछली जाँच/u);
});
test("Hindi says \"AI प्रोवाइडर\" for the provider everywhere, never \"AI कंपनी\" (D-022)", () => {
  for (const key of ["privacy", "assistant_note", "assistant_needs_key", "assistant_setup"]) assert.match(STRINGS[key].hi, /AI प्रोवाइडर/u, key);
  for (const [key, v] of Object.entries(STRINGS)) assert.doesNotMatch(v.hi, /AI कंपनी/u, key);
});

test("t() fills slots and refuses unknown keys; dateText gives weekday and dd/mm/yyyy", () => {
  assert.equal(t("days_left", "en", { n: 3 }), "3 days left");
  assert.equal(t("days_left", "hi", { n: 3 }), "3 दिन बाक़ी");
  assert.equal(t("report_by", "en", { date: "{n}" }), "Report by {n}");
  assert.throws(() => t("nope", "en"), /Unknown page string/u);
  assert.equal(dateText({ date: "2027-01-11", weekday: "Monday" }, "en"), "Monday, 11/01/2027");
  assert.equal(dateText({ date: "2027-01-11", weekday: "Monday" }, "hi"), "सोमवार, 11/01/2027");
});

test("no script from another origin; no innerHTML in site/js", () => {
  for (const [, src] of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/gu)) assert.doesNotMatch(src, /^(https?:)?\/\//u, src);
  assert.doesNotMatch(html, /<link[^>]*href="(https?:)?\/\//u);
  for (const { p, text } of sources) {
    assert.doesNotMatch(text, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/u, p);
  }
});

test("the case list is not a live region (a language switch would read it all again)", () => {
  assert.match(html, /<div id="case-list"><\/div>/u);
});

test("the page works without the runtime: page code never imports runtime/", () => {
  for (const { p, text } of sources) assert.doesNotMatch(text, /runtime\//u, p);
  assert.doesNotMatch(html, /src="[^"]*runtime\//u);
});

test("first screen: message box, closed More details with the optional fields, then Check; privacy note after the form", () => {
  const form = /<form id="check-form"[\s\S]*?<\/form>/u.exec(html)?.[0] ?? "";
  const details = /<details id="check-more">([\s\S]*?)<\/details>/u.exec(form)?.[1] ?? "";
  assert.ok(details, "check-more details");
  assert.match(details, /<summary data-i18n="more_details">/u);
  for (const id of ["check-channel", "check-number", "check-number-kind", "check-header"]) assert.ok(details.includes(`id="${id}"`), id);
  for (const id of ["check-text", "check-button"]) assert.ok(!details.includes(`id="${id}"`), id);
  assert.ok(form.indexOf('id="check-text"') < form.indexOf('<details id="check-more"'));
  assert.ok(form.indexOf("</details>") < form.indexOf('id="check-button"'));
  assert.doesNotMatch(form, /<details id="check-more" open/u);
  const section = /<section id="check-section"[\s\S]*?<\/section>/u.exec(html)?.[0] ?? "";
  const iPriv = section.indexOf('id="privacy"');
  assert.ok(iPriv > section.indexOf("</form>") && iPriv < section.indexOf('id="check-result"'));
});

test("the logo is an inline aria-hidden SVG with no text, link or external source", () => {
  const svg = /<svg[\s\S]*?<\/svg>/u.exec(html)?.[0] ?? "";
  assert.match(svg, /^<svg[^>]*aria-hidden="true"[^>]*focusable="false"/u);
  assert.doesNotMatch(svg, /<(title|desc|text|use|image)\b|\shref=|\ssrc=/u);
  assert.equal(svg.replace(/<[^>]+>/gu, "").trim(), "");
});
test("examples sit above the message box; the result panel can take focus; the keyless sentence is in the assistant section (peer-ready R1)", () => {
  const check = html.slice(html.indexOf('id="check-section"'), html.indexOf('id="check-result"') + 80);
  assert.ok(check.indexOf('id="examples"') < check.indexOf('id="check-text"'));
  assert.match(html, /<div id="examples" class="examples" role="group" aria-labelledby="examples-heading" tabindex="-1">/u);
  assert.match(html, /<div id="examples-list" class="examples-list"><\/div>/u, "the buttons come from examples.js, not the markup");
  assert.match(html, /id="check-result" class="panel" tabindex="-1"/u);
  const assistant = html.slice(html.indexOf('id="assistant"'));
  assert.ok(assistant.includes('data-i18n="assistant_keyless"'));
  assert.match(STRINGS.assistant_keyless.hi, /[\u0900-\u097F]/u);
});
test("How we decide strings: both languages; cannot_<n> English equals CANNOT_DO item by item, Hindi present (india-depth R2.3)", () => {
  for (const key of ["how_heading", "how_intro", "how_signs_heading", "how_sender_heading", "how_limits_heading"]) {
    assert.ok(STRINGS[key]?.en.trim(), key);
    assert.match(STRINGS[key].hi, DEVANAGARI, key);
  }
  CANNOT_DO.forEach((item, i) => {
    const key = `cannot_${i + 1}`;
    assert.equal(STRINGS[key]?.en, item, key);
    assert.match(STRINGS[key].hi, DEVANAGARI, key);
    assert.notEqual(STRINGS[key].hi, item, key);
  });
  assert.equal(STRINGS[`cannot_${CANNOT_DO.length + 1}`], undefined, "no limit beyond CANNOT_DO");
  assert.ok(html.includes('data-i18n="how_heading"') && html.includes('data-i18n="how_intro"'));
});
test("first impression (india-depth R1.1, R1.3): the tagline is replaced, not duplicated; the New here? line sits above the check form and points to the examples", () => {
  const header = /<header[\s\S]*?<\/header>/u.exec(html)?.[0] ?? "";
  assert.equal([...html.matchAll(/data-i18n="tagline"/gu)].length, 1, "one tagline");
  assert.ok(header.includes('data-i18n="tagline"'), "tagline in the header");
  assert.doesNotMatch(html, /against official Indian rules, and see where to report it/u, "the old tagline is gone");
  assert.match(STRINGS.tagline.en, /verdict/u);
  assert.match(STRINGS.tagline.en, /why/u);
  assert.match(STRINGS.tagline.en, /suspicious call/u);
  assert.match(STRINGS.tagline.en, /where to report/u);
  assert.match(STRINGS.tagline.en, /by when/u);
  assert.match(STRINGS.tagline.hi, /नतीजा/u);
  assert.match(STRINGS.tagline.hi, /वजह/u);
  assert.match(STRINGS.tagline.hi, /कहाँ/u);
  assert.match(STRINGS.tagline.hi, /कब तक/u);
  assert.match(STRINGS.tagline.hi, /संदिग्ध कॉल/u);
  const intro = /<section id="intro"[\s\S]*?<\/section>/u.exec(html)?.[0] ?? "";
  assert.ok(intro, "intro section");
  assert.ok(html.indexOf('<section id="intro"') < html.indexOf('<section id="check-section"'));
  assert.ok(html.indexOf("<main>") < html.indexOf('<section id="intro"'), "inside main");
  assert.match(intro, /<strong data-i18n="intro_new">/u);
  assert.match(intro, /<a href="#examples" data-i18n="intro_link">/u);
  assert.match(html, /<div id="examples" /u, "the link target exists");
  for (const key of ["tagline", "intro_new", "intro_link"]) {
    assert.ok(STRINGS[key].en.trim(), key);
    assert.match(STRINGS[key].hi, DEVANAGARI, key);
    for (const lang of /** @type {const} */ (["en", "hi"])) assert.doesNotMatch(STRINGS[key][lang], /\b(safe|genuine)\b|सुरक्षित|असली/iu, `${key}.${lang}`);
  }
});
