// @ts-check
// The one-click examples (peer-ready Task 1, R1.3-R1.5).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { STRINGS } from "../../site/js/i18n.js";
import { EXAMPLES } from "../../site/js/page/examples.js";
import { bannedMatchers, findBanned } from "../helpers/banned.mjs";
const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
/** Each example's verdict and Sign ids, in the Checker's order. A change here is a person's decision. */
const PINNED = {
  digital_arrest: { verdict: "do_not_respond", signs: ["impersonation", "parcel"] },
  kyc_sms: { verdict: "do_not_respond", signs: ["kyc_block", "suspicious_link", "bank_link_not_bank_in", "alert_on_promo_header"] }, // K-088
  electricity: { verdict: "do_not_respond", signs: ["disconnection"] },
  bank_call: { verdict: "be_careful", signs: ["bfsi_not_1600"] },
  delivery_otp: { verdict: "no_signs_found", signs: [] },
};
/**
 * The check input of an example, as the page builds it.
 * @param {import("../../site/js/page/examples.js").Example} e
 */
const input = (e) => ({ text: e.text, channel: e.channel, header: e.header, numberKind: e.numberKind });
test("the five examples of R1.3, in order", () => {
  assert.deepEqual(EXAMPLES.map((e) => e.id), Object.keys(PINNED));
  assert.equal(EXAMPLES[0].channel, "call");
  assert.match(EXAMPLES[0].text, /digital arrest/iu);
  assert.deepEqual([EXAMPLES[1].channel, EXAMPLES[1].header], ["sms", "XY-BNKALR-P"]);
  assert.match(EXAMPLES[1].text, /KYC/u);
  assert.match(EXAMPLES[2].text, /bijli .*kat jayegi/u);
  assert.deepEqual([EXAMPLES[3].text, EXAMPLES[3].channel, EXAMPLES[3].numberKind], ["Bank called me.", "call", "ten_digit"]);
  assert.match(EXAMPLES[4].text, /OTP/u);
});
test("each example's verdict and Signs are pinned against the Rule pack", () => {
  for (const e of EXAMPLES) {
    const r = /** @type {any} */ (checkMessage(input(e), rules));
    assert.equal(r.ok, true, e.id);
    assert.equal(r.verdict, PINNED[/** @type {keyof typeof PINNED} */ (e.id)].verdict, e.id);
    assert.deepEqual(r.signs.map((/** @type {any} */ s) => s.id), PINNED[/** @type {keyof typeof PINNED} */ (e.id)].signs, e.id);
  }
});
test("the no-signs example shows its note that this is not proof", () => {
  const r = /** @type {any} */ (checkMessage(input(EXAMPLES[4]), rules));
  assert.deepEqual(r.note, rules.notes.noSigns);
});
test("examples are invented: no number field, no 10-digit run, links end in .example, no real bank, invented header", () => {
  for (const e of EXAMPLES) {
    assert.ok(!("number" in e), e.id);
    assert.doesNotMatch(e.text.replace(/[\s-]/gu, ""), /\d{10}/u, e.id);
    for (const [link] of e.text.matchAll(/(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?:\/\S*)?/giu)) assert.match(link, /\.example(?:\/\S*)?$/u, `${e.id}: ${link}`);
    assert.doesNotMatch(e.text, /\b(sbi|hdfc|icici|axis|kotak|paytm|phonepe)\b/iu, e.id);
    if (e.header) assert.match(e.header, /^XY-[A-Z]+-[PSTG]$/u, e.id);
  }
});
test("every example has a label in English and Hindi, and no label or text says safe", () => {
  const banned = bannedMatchers(rules.bannedWords);
  for (const e of EXAMPLES) {
    const label = STRINGS[`example_${e.id}`];
    assert.ok(label?.en && /[\u0900-\u097F]/u.test(label.hi), e.id);
    for (const t of [label.en, label.hi, e.text]) assert.deepEqual(findBanned(t, banned), [], `${e.id}: ${t}`);
  }
  assert.ok(STRINGS.examples_heading.en && STRINGS.examples_heading.hi);
});
