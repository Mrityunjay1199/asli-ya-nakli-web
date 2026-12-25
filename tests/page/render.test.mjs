// @ts-check
// Tests for the result, steps, draft and case renderers (tasks.md → Task 7).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { draftComplaint } from "../../site/js/core/drafts.js";
import { getReportSteps } from "../../site/js/core/steps.js";
import { SummaryCopy } from "../../site/js/page/case-summary.js";
import { renderCases } from "../../site/js/page/render-cases.js";
import { quoteNode, renderCheck, renderDraft, renderSteps } from "../../site/js/page/render.js";
import { StubDocument } from "../site/stub_document.mjs";
import { StubElement } from "../site/stub_element.mjs";
import { STRINGS } from "../../site/js/i18n.js";
import { all, plainText, textOf } from "../helpers/dom.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const doc = new StubDocument();

/**
 * Render into a fresh panel.
 * @param {(target: any) => void} fn
 * @returns {any}
 */
function panel(fn) {
  const target = new StubElement("div");
  target.hidden = true;
  fn(target);
  return target;
}

test("a rendered Sign shows its quote, its explanation in en and hi, and its source as an https link", () => {
  const r = /** @type {any} */ (checkMessage({ text: "Sir aap ghabraiye mat, OTP bata dijiye abhi" }, rules));
  const sign = r.signs[0];
  for (const lang of /** @type {const} */ (["en", "hi"])) {
    const out = panel((tg) => renderCheck(doc, tg, r, lang, rules));
    assert.equal(out.hidden, false);
    const text = textOf(out);
    assert.ok(plainText(all(out, "q")[0]) === sign.quote, "quote");
    assert.ok(text.includes(sign.explain[lang]), `explain ${lang}`);
    const links = all(out, "a");
    const src = rules.sources[sign.sources[0]];
    const a = links.find((l) => l.attributes.href === src.url);
    assert.ok(a, "source link");
    assert.match(a.attributes.href, /^https:\/\//u);
    assert.equal(a.textContent, src.title[lang]);
    assert.equal(a.attributes.rel, "noopener noreferrer");
  }
  const q = all(panel((tg) => renderCheck(doc, tg, r, "en", rules)), "q")[0];
  assert.equal(plainText(q), sign.quote, "the quote is text, never markup");
  assert.equal(all(q, "mark")[0].textContent, sign.matched, "the matched words are marked");
});

test("visitor text with markup is shown as text", () => {
  const r = /** @type {any} */ (checkMessage({ text: "<img src=x onerror=alert(1)> share the OTP now <b>x</b>" }, rules));
  const out = panel((tg) => renderCheck(doc, tg, r, "en", rules));
  assert.ok(plainText(all(out, "q")[0]).includes("<img src=x onerror=alert(1)>"));
  assert.equal(all(out, "img").length, 0);
});

test("the no-signs note in en and hi", () => {
  const r = /** @type {any} */ (checkMessage({ text: "See you at the station at 6." }, rules));
  for (const lang of /** @type {const} */ (["en", "hi"])) {
    const text = textOf(panel((tg) => renderCheck(doc, tg, r, lang, rules)));
    assert.ok(text.includes(rules.notes.noSigns[lang]), lang);
  }
});

test("a header result shows the header, its suffix meaning, the lookup link and the cannot-tell-owner line", () => {
  const r = /** @type {any} */ (checkMessage({ text: "Your KYC update is pending", header: "XY-BNKALR-P" }, rules));
  const out = panel((tg) => renderCheck(doc, tg, r, "en", rules));
  const text = textOf(out);
  assert.ok(text.includes("XY-BNKALR-P"));
  assert.ok(text.includes(rules.sender.headerSuffixes.P.en));
  assert.ok(text.includes(rules.sender.cannotTellOwner.en));
  assert.ok(all(out, "a").some((a) => a.attributes.href === rules.sender.headerLookup.url));
});

test("each step shows its URL or phone, and its deadline date, weekday and days left", () => {
  const r = /** @type {any} */ (getReportSteps({ situation: "spam_commercial", incidentDate: "2027-01-05", today: "2027-01-10" }, rules));
  for (const lang of /** @type {const} */ (["en", "hi"])) {
    const out = panel((tg) => renderSteps(doc, tg, r, lang, rules));
    const text = textOf(out);
    assert.ok(all(out, "a").some((a) => a.attributes.href === "tel:1909"));
    assert.ok(text.includes("11/01/2027"));
    assert.ok(text.includes(lang === "en" ? "Monday" : "सोमवार"));
    assert.ok(text.includes(lang === "en" ? "1 day left" : "1 दिन बाक़ी"));
    assert.ok(text.includes(rules.notes.dndUnregistered[lang]));
  }
  const lost = /** @type {any} */ (getReportSteps({ situation: "money_lost", incidentDate: "2026-12-31", bankMessageDate: "2026-12-31", today: "2027-01-02" }, rules));
  const out = panel((tg) => renderSteps(doc, tg, lost, "en", rules));
  const hrefs = all(out, "a").map((a) => a.attributes.href);
  assert.ok(hrefs.includes("tel:1930") && hrefs.includes("https://cybercrime.gov.in/"));
  const text = textOf(out);
  for (const bit of ["Monday, 04/01/2027", "Friday, 08/01/2027", "₹5,000", "₹25,000", rules.notes.holidays.en, lost.rbi.notCovered.en]) assert.ok(text.includes(bit), bit);
  const passed = /** @type {any} */ (getReportSteps({ situation: "attempted_fraud", incidentDate: "2026-12-02", today: "2027-01-10" }, rules));
  const ptext = textOf(panel((tg) => renderSteps(doc, tg, passed, "en", rules)));
  assert.ok(ptext.includes("passed 10 days ago") && ptext.includes(rules.notes.passed.en));
  const one = /** @type {any} */ (getReportSteps({ situation: "attempted_fraud", incidentDate: "2026-12-11", today: "2027-01-10" }, rules));
  assert.ok(textOf(panel((tg) => renderSteps(doc, tg, one, "en", rules))).includes("passed 1 day ago"));
  assert.ok(textOf(panel((tg) => renderSteps(doc, tg, /** @type {any} */ (getReportSteps({ situation: "attempted_fraud", incidentDate: "2026-12-12", today: "2027-01-10" }, rules)), "en", rules))).includes("Today is the last day"));
});

test("a draft shows its text, where to send it and its notes", () => {
  const r = /** @type {any} */ (draftComplaint({ kind: "ucc_1909", sender: "XY-OFFERS-P", date: "2027-01-05", today: "2027-01-10" }, rules));
  const out = panel((tg) => renderDraft(doc, tg, r, "hi", rules));
  assert.equal(all(out, "pre")[0].textContent, "The UCC, XY-OFFERS-P, 05/01/27");
  assert.ok(all(out, "a").some((a) => a.attributes.href === "tel:1909"));
  const text = textOf(out);
  assert.ok(text.includes(rules.drafts.ucc_1909.note.hi) && text.includes(rules.notes.dndUnregistered.hi));
  const ch = /** @type {any} */ (draftComplaint({ kind: "chakshu", summary: "x", date: "2027-01-05", today: "2027-01-10" }, rules));
  assert.ok(all(panel((tg) => renderDraft(doc, tg, ch, "en", rules)), "a").some((a) => a.attributes.href === "https://sancharsaathi.gov.in/sfc/"));
});

test("the case list shows titles, dates and deadlines, and no refs", () => {
  const state = {
    casesVersion: 1,
    cases: [{ id: "case-1", title: "Fake KYC call", date: "2027-01-08", dateWeekday: "Friday", situation: "spam_commercial", deadlines: [{ id: "ucc_1909", date: "2027-01-14", weekday: "Thursday", daysLeft: 4, passed: false, source: "pib_tcccpr_2025" }] }],
  };
  /** @type {string[]} */
  const asked = [];
  const summary = new SummaryCopy(/** @type {any} */ ({}), () => undefined);
  const out = panel((tg) => renderCases(doc, tg, state, "en", rules, (id) => asked.push(id), summary));
  const text = textOf(out);
  assert.ok(text.includes("Fake KYC call") && text.includes("Friday, 08/01/2027") && text.includes("1909 complaint: Thursday, 14/01/2027 (4 days left)"));
  assert.ok(all(out, "a").some((a) => a.attributes.href === rules.sources.pib_tcccpr_2025.url), "each case deadline links its source");
  assert.deepEqual(all(out, "button").map((b) => b.textContent), [STRINGS.summary_button.en, STRINGS.delete_button.en]);
  assert.equal(all(out, "textarea")[0].hidden, true, "the summary box stays hidden until a copy fails");
  all(out, "button")[1].dispatch("click");
  assert.deepEqual(asked, ["case-1"]);
  assert.equal(textOf(panel((tg) => renderCases(doc, tg, { casesVersion: 0, cases: [] }, "hi", rules, () => {}, summary))), "कोई केस सेव नहीं है।");
});

test("the verdict banner shows the verdict words, an aria-hidden icon and a class per verdict", () => {
  const cases = [
    ["Share the OTP now", "do_not_respond", "!"],
    ["Congratulations, you have won a lottery", "be_careful", "!"],
    ["See you at the station at 6.", "no_signs_found", "ⓘ"],
  ];
  for (const [text, verdict, icon] of cases) {
    const r = /** @type {any} */ (checkMessage({ text }, rules));
    assert.equal(r.verdict, verdict);
    for (const lang of /** @type {const} */ (["en", "hi"])) {
      const out = panel((tg) => renderCheck(doc, tg, r, lang, rules));
      const banner = out.children[0];
      assert.equal(banner.attributes.class, `verdict verdict-${verdict}`);
      const iconEl = all(banner, "span")[0];
      assert.equal(iconEl.textContent, icon);
      assert.equal(iconEl.attributes["aria-hidden"], "true");
      assert.equal(all(banner, "h3")[0].textContent, STRINGS[`verdict_${verdict}`][lang]);
      if (verdict === "no_signs_found") assert.ok(textOf(banner).includes(rules.notes.noSigns[lang]));
    }
  }
});

test("each Sign is a card; a sender Sign's quote has no mark", () => {
  const r = /** @type {any} */ (checkMessage({ text: "I am calling from SBI bank, share the OTP", numberKind: "ten_digit", channel: "call" }, rules));
  const out = panel((tg) => renderCheck(doc, tg, r, "en", rules));
  const cards = all(out, "li");
  assert.deepEqual(cards.map((c) => c.attributes.class), r.signs.map((/** @type {any} */ s) => `sign-card sign-${s.severity}`));
  const senderCard = cards.find((c) => c.attributes.class === "sign-card sign-medium");
  assert.ok(senderCard, "the 1600 sender Sign is rendered as a card");
  assert.equal(all(senderCard, "mark").length, 0, "a sender Sign has no mark");
  const sender = { quote: "98765 01234", matched: null, matchedAt: null };
  const q = quoteNode(doc, sender);
  assert.equal(q.textContent, "98765 01234");
  assert.equal(all(q, "mark").length, 0);
  const wrong = quoteNode(doc, { quote: "abc def", matched: "xyz", matchedAt: 0 });
  assert.equal(all(wrong, "mark").length, 0);
  assert.equal(plainText(wrong), "abc def");
  const repeated = /** @type {any} */ (checkMessage({ text: "don't share OTP. ok, share OTP now" }, rules)).signs[0];
  const rq = quoteNode(doc, repeated);
  assert.equal(plainText(rq), repeated.quote);
  assert.equal(rq.children.length, 3);
  assert.equal(rq.children[0], repeated.quote.slice(0, repeated.matchedAt));
});
