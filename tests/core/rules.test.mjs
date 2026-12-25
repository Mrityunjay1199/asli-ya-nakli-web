// @ts-check
// Checks the Rule pack (site/rules/in.json) against docs/research/official-facts.md.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { bannedMatchers, collectStrings, findBanned } from "../helpers/banned.mjs";

const pack = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const facts = await readFile(new URL("../../docs/research/official-facts.md", import.meta.url), "utf8");

const DEVANAGARI = /[\u0900-\u097F]/u;
const LATIN = /[a-z]/u;

/** Keys whose strings are matching data or ids, not Site text. */
const NOT_SITE_TEXT = new Set(["bannedWords", "patterns", "claims", "alertWords", "negations", "source", "sources", "id", "url", "value", "alt", "sign", "count", "sendTo"]);

/**
 * Every value of a "source" key anywhere in the pack, with its path.
 * @param {unknown} value
 * @param {string} path
 * @returns {{path: string, id: string}[]}
 */
function sourceRefs(value, path = "") {
  if (Array.isArray(value)) return value.flatMap((v, i) => sourceRefs(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      k === "source" && typeof v === "string"
        ? [{ path, id: v }]
        : k === "sources" && Array.isArray(v) && path !== ""
          ? v.map((id) => ({ path, id }))
          : sourceRefs(v, path ? `${path}.${k}` : k),
    );
  }
  return [];
}

/**
 * The Sign families marked "Kept" in the facts file's family table, with their source ids.
 * @returns {Map<string, string[]>}
 */
function keptFamilies() {
  const rows = [...facts.matchAll(/^\| `([a-z_]+)` \| [^|]+ \| Kept[^|]*\| ([^\n]*)\|$/gmu)];
  return new Map(rows.map((m) => [m[1], [...m[2].matchAll(/`([a-z0-9_]+)`/gu)].map((x) => x[1])]));
}

test("pack has version, checked date and time zone", () => {
  assert.match(pack.version, /^\d+\.\d+\.\d+$/u);
  assert.match(pack.checked, /^\d{4}-\d{2}-\d{2}$/u);
  assert.equal(pack.timeZone, "Asia/Kolkata");
  assert.equal(pack.country, "IN");
});

test("every source has an https URL that is in official-facts.md", () => {
  for (const [id, s] of Object.entries(pack.sources)) {
    assert.match(s.url, /^https:\/\//u, id);
    assert.ok(facts.includes(s.url), `${id}: ${s.url} is not in official-facts.md`);
    assert.ok(facts.includes(`\`${id}\``), `${id} is not named in the Rule pack map`);
    assert.ok(s.title.en.length > 0 && DEVANAGARI.test(s.title.hi), id);
  }
});

test("every source reference resolves", () => {
  const refs = sourceRefs(pack);
  assert.ok(refs.length > 40);
  for (const { path, id } of refs) assert.ok(id in pack.sources, `${path}: unknown source ${id}`);
});

test("every situation names existing channels, and each channel has a value", () => {
  const ids = new Set(pack.channels.map((/** @type {{id: string}} */ c) => c.id));
  for (const [situation, list] of Object.entries(pack.situations)) {
    assert.ok(list.length > 0, situation);
    for (const id of list) assert.ok(ids.has(id), `${situation}: ${id}`);
  }
  assert.deepEqual(Object.keys(pack.situations).sort(), ["attempted_fraud", "intl_call_plus91", "money_lost", "spam_commercial", "unknown_connection"]);
  assert.deepEqual(pack.situations.money_lost, ["cyber_1930", "ncrp_portal", "bank_helpline"]);
  for (const c of pack.channels) {
    assert.ok(c.kind === "phone" ? /^\d+$/u.test(c.value) : /^https:\/\//u.test(c.value), c.id);
  }
});

test("reporting windows match the facts", () => {
  const byId = Object.fromEntries(pack.channels.map((/** @type {{id: string}} */ c) => [c.id, c]));
  assert.equal(byId.chakshu.windowDays, 30);
  assert.equal(byId.ucc_1909.windowDays, 7);
  const [r2017, r2027] = pack.rbiLiability;
  assert.deepEqual([r2017.zeroWithin, r2017.limitedWithin, r2017.transactionsTo], [3, 7, "2026-12-31"]);
  assert.deepEqual(r2017.limitedCaps.map((/** @type {{cap: number}} */ c) => c.cap), [5000, 10000, 25000]);
  assert.deepEqual([r2027.zeroWithin, r2027.transactionsFrom], [5, "2027-01-01"]);
  assert.deepEqual(
    [r2027.oneTimeRelief.maxGrossLoss, r2027.oneTimeRelief.percent, r2027.oneTimeRelief.cap, r2027.oneTimeRelief.within, r2027.oneTimeRelief.transactionsTo],
    [50000, 85, 25000, 5, "2027-12-31"],
  );
});

test("the pack ships exactly the Sign families kept in the facts file, with the same sources", () => {
  const kept = keptFamilies();
  assert.equal(kept.size, 12);
  assert.deepEqual(pack.signs.map((/** @type {{id: string}} */ s) => s.id).sort(), [...kept.keys()].sort());
  for (const sign of pack.signs) {
    assert.ok(sign.sources.length > 0, sign.id);
    assert.deepEqual([...sign.sources].sort(), [...(kept.get(sign.id) ?? [])].sort(), sign.id);
  }
});

test("wholeToken is set only on suspicious_link, and is true (ui-redesign Req 5.1)", () => {
  const flagged = pack.signs.filter((/** @type {{wholeToken?: boolean}} */ s) => "wholeToken" in s);
  assert.deepEqual(flagged.map((/** @type {{id: string, wholeToken: boolean}} */ s) => [s.id, s.wholeToken]), [["suspicious_link", true]]);
});
test("each Sign has patterns in en, hi and Hinglish and explanations in en and hi", () => {
  for (const sign of pack.signs) {
    assert.ok(["high", "medium"].includes(sign.severity), sign.id);
    for (const lang of ["en", "hi", "hinglish"]) assert.ok(sign.patterns[lang].length > 0, `${sign.id} ${lang}`);
    for (const p of [...sign.patterns.en, ...sign.patterns.hinglish]) {
      assert.ok(LATIN.test(p) && !DEVANAGARI.test(p) && p === p.toLowerCase(), `${sign.id}: ${p}`);
    }
    for (const p of sign.patterns.hi) assert.ok(DEVANAGARI.test(p), `${sign.id}: ${p}`);
    assert.ok(sign.explain.en.length > 0 && DEVANAGARI.test(sign.explain.hi), sign.id);
  }
  for (const s of pack.senderSigns) assert.equal(s.severity, "medium", s.id);
});

test("each channel with a window names a window source whose Rule pack map row states that window", () => {
  const windowed = pack.channels.filter((/** @type {{windowDays?: number}} */ c) => c.windowDays);
  assert.deepEqual(windowed.map((/** @type {{id: string}} */ c) => c.id).sort(), ["chakshu", "ucc_1909"]);
  for (const c of windowed) {
    assert.ok(c.sources.includes(c.windowSource), c.id);
    assert.equal(c.sources[0], c.windowSource, `${c.id}: the first link shown is the window source`);
    const row = facts.split("\n").find((line) => line.startsWith(`| \`${c.windowSource}\` |`));
    assert.ok(row, c.windowSource);
    assert.match(row, new RegExp(`\\b${c.windowDays}[- ]days?\\b`, "u"), `${c.id}: ${row}`);
  }
});
test("the partner trigger and its extras name existing Signs", () => {
  const ids = new Set(pack.signs.map((/** @type {{id: string}} */ s) => s.id));
  const nijama = pack.partner.nijama;
  assert.equal(nijama.sign, "job_offer");
  for (const id of Object.keys(nijama.extra)) assert.ok(ids.has(id), id);
  assert.ok(nijama.template.en.includes("{extra}"));
});

test("every en/hi text pair has both languages", () => {
  const pairs = collectStrings(pack, NOT_SITE_TEXT).filter((s) => /\.(en|hi)$/u.test(s.path));
  assert.ok(pairs.length > 50);
  for (const { path, text } of pairs) {
    assert.ok(text.trim().length > 0, path);
    if (path.endsWith(".hi")) assert.ok(DEVANAGARI.test(text), path);
    const twin = path.endsWith(".en") ? path.replace(/\.en$/u, ".hi") : path.replace(/\.hi$/u, ".en");
    if (path.startsWith("partner.")) continue;
    assert.ok(pairs.some((p) => p.path === twin), `${path} has no ${twin}`);
  }
});

test("no Site text in the pack contains a Banned word", () => {
  const matchers = bannedMatchers(pack.bannedWords);
  const texts = collectStrings(pack, NOT_SITE_TEXT);
  for (const { path, text } of texts) assert.deepEqual(findBanned(text, matchers), [], `${path}: ${text}`);
});

test("Banned-word matching is whole-word in Latin and Devanagari", () => {
  const matchers = bannedMatchers(pack.bannedWords);
  assert.deepEqual(findBanned("This is safe.", matchers), ["safe"]);
  assert.deepEqual(findBanned("A safeguard for you", matchers), []);
  assert.deepEqual(findBanned("Ye message safe hai", matchers), ["safe", "safe hai"]);
  assert.deepEqual(findBanned("यह संदेश सुरक्षित है।", matchers), ["सुरक्षित"]);
  assert.deepEqual(findBanned("असुरक्षित", matchers), []);
  assert.deepEqual(findBanned("ये असली है", matchers), ["असली है"]);
});

test("draft formats and reasons are present", () => {
  assert.equal(pack.drafts.ucc_1909.format, "The UCC, {sender}, {date}");
  assert.equal(pack.drafts.ucc_1909.dateFormat, "dd/mm/yy");
  for (const key of ["text_empty", "text_too_long", "number_invalid", "header_invalid", "date_invalid", "date_future", "case_unknown", "cases_changed"]) {
    assert.ok(pack.reasons[key]?.en && pack.reasons[key]?.hi, key);
  }
});
test("every Sign, sender rule and link rule has a label in English and Hindi (india-depth R2.2)", () => {
  for (const s of [...pack.signs, ...pack.senderSigns, ...pack.linkSigns]) {
    assert.ok(s.label?.en?.length > 0 && DEVANAGARI.test(s.label.hi), s.id);
  }
});
test("the link rule: one bank-link Sign, bank words only, sources resolve, claims untouched (india-depth R3.1, K-085)", () => {
  assert.deepEqual(pack.linkSigns.map((/** @type {any} */ s) => s.id), ["bank_link_not_bank_in"]);
  const [l] = pack.linkSigns;
  assert.equal(l.severity, "medium");
  assert.equal(l.domain, "bank.in");
  assert.deepEqual(l.sources, ["rbi_bank_in_2025"]);
  for (const id of l.sources) assert.ok(pack.sources[id], id);
  assert.deepEqual(l.claimWords, ["bank", "banks", "banking", "hdfcbank", "icicibank", "axisbank", "sbibank", "बैंक", "बैंकों", "बैंको", "बैंकिंग"]);
  for (const w of l.claimWords) assert.ok(pack.claims.bfsi.includes(w), `${w} is a bfsi claim word`);
  assert.deepEqual(pack.claims.bfsi, ["bank", "banks", "banking", "hdfcbank", "icicibank", "axisbank", "sbibank", "sbi", "hdfc", "icici", "axis", "insurance", "mutual fund", "mutual funds", "credit card", "credit cards", "बैंक", "बैंकों", "बैंको", "बैंकिंग", "बीमा", "इंश्योरेंस"], "claims.bfsi is not changed");
  for (const w of ["sbi", "hdfc", "icici", "axis", "insurance", "mutual fund", "credit card", "बीमा"]) assert.ok(!l.claimWords.includes(w), w);
  assert.deepEqual(Object.keys(pack.claims), ["bfsi", "government"], "claims is not changed by the link rule");
  assert.match(l.explain.en, /31 October 2025/u);
  assert.match(l.explain.en, /does not show the link is fake/u);
  assert.doesNotMatch(l.explain.en, /have (not )?moved|has (not )?moved/u);
  assert.match(l.explain.hi, /31 अक्टूबर 2025/u);
  assert.doesNotMatch(l.explain.hi, /असली|सुरक्षित/u);
});
