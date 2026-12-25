// @ts-check
// Tests for page strings and the static page (tasks.md → Task 7).
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { dateText, STRINGS, t } from "../../site/js/i18n.js";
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
  for (const [, key] of html.matchAll(/data-i18n-aria-label="([^"]+)"/gu)) assert.ok(STRINGS[key], key);
});

test("every page string comes from i18n: no other text in the HTML", () => {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gu, "")
    .replace(/(<[^>]*data-i18n="[^"]+"[^>]*>)[^<]*/gu, "$1")
    .replace(/<[^>]+>/gu, "")
    .replace(/<!doctype html>/iu, "");
  assert.equal(body.trim(), "");
  const attrs = [...html.matchAll(/\s(aria-label|placeholder|title|alt)="([^"]*)"/gu)];
  for (const [whole, name] of attrs) {
    if (name === "aria-label") continue;
    assert.fail(`untranslated attribute ${whole}`);
  }
  for (const tag of html.matchAll(/<[^>]*\saria-label="[^"]*"[^>]*>/gu)) assert.match(tag[0], /data-i18n-aria-label=/u);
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
  assert.match(STRINGS.privacy.hi, /AI कंपनी/u);
  assert.match(STRINGS.privacy.hi, /पिछली जाँच/u);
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

test("the page works without the runtime: page code never imports runtime/", () => {
  for (const { p, text } of sources) assert.doesNotMatch(text, /runtime\//u, p);
  assert.doesNotMatch(html, /src="[^"]*runtime\//u);
});
