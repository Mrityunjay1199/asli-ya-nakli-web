// @ts-check
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { findAll, findPattern, hasCode } from "../../site/js/core/match.js";
import { clauses, normalise, normPattern, quote, tokens } from "../../site/js/core/text.js";

const pack = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const rules = { negations: pack.negations, codeWords: pack.codeWords, shortCodes: pack.sender.shortCodes };
const NO_GAP_STOP = new Set();

/**
 * Sign ids found in a message (all patterns of each Sign, with its notWith options).
 * @param {string} text
 * @returns {string[]}
 */
function signIds(text) {
  const n = normalise(text);
  return pack.signs
    .filter((/** @type {any} */ s) =>
      findAll(n, [...s.patterns.en, ...s.patterns.hi, ...s.patterns.hinglish], rules, {
        notWith: s.notWith,
        notWithScope: s.notWithScope,
        notWithCode: s.notWithCode,
      }).length > 0,
    )
    .map((/** @type {any} */ s) => s.id);
}

/**
 * Does one pattern match the text under the full rule set?
 * @param {string} text
 * @param {string} pattern
 * @returns {boolean}
 */
function hits(text, pattern) {
  return findAll(normalise(text), [pattern], rules).length > 0;
}

test("normalise: NFC, case, zero-width, curly quotes, nukta, chandrabindu, spaces", () => {
  assert.equal(normalise("OTP\u200B  Bata\tdo").norm, "otp bata do");
  assert.equal(normalise("Don’t").norm, "don't");
  assert.equal(normalise("बताएँ").norm, normalise("बताएं").norm);
  assert.equal(normalise("ज़ब्त").norm, normalise("जब्त").norm);
  assert.equal(normPattern(" पार्सल ज़ब्त "), "पार्सल जब्त");
  assert.ok(hits("आपका पार्सल ज़ब्त हुआ", "पार्सल जब्त"));
  assert.ok(hits("ओटीपी बताएँ", "ओटीपी बताएं"));
  assert.equal(normalise("a\nb").norm, "a\nb");
});

test("tokens drop empty tokens and keep Devanagari marks in words", () => {
  assert.deepEqual(tokens("— OTP, बताइए! -").map((t) => t.w), ["OTP", "बताइए"]);
});

test("clauses: newline, comma with continuers, danda, and the full-stop rule", () => {
  const cut = (/** @type {string} */ t) => clauses(normalise(t).norm, ["woh", "वो"]).map((c) => normalise(t).norm.slice(c.start, c.end).trim());
  assert.deepEqual(cut("a b\nc d"), ["a b", "c d"]);
  assert.deepEqual(cut("otp aaya hai, woh bata do"), ["otp aaya hai, woh bata do"]);
  assert.deepEqual(cut("otp aaya hai, bata do"), ["otp aaya hai", "bata do"]);
  assert.deepEqual(cut("Rs. 500 debited at 9.30 am. Never share OTP."), ["rs. 500 debited at 9.30 am", "never share otp"]);
  assert.deepEqual(cut("ओटीपी आया है। वो बताइए"), ["ओटीपी आया है", "वो बताइए"]);
});

test("word-start anchor, mid-word end, Devanagari anchor, punctuation-start patterns", () => {
  assert.ok(hits("OTP batao jaldi", "otp bata"));
  assert.equal(hits("lotp bata", "otp bata"), false);
  assert.equal(hits("SBI कस्टमर केयर", "कस्टम विभाग"), false);
  assert.equal(hits("लोनावला घूमने चलें", "लोन मिलेगा"), false);
  assert.ok(hits("download app.apk now", ".apk"));
  assert.ok(hits("visit https://x.example", "https://"));
  assert.ok(hits("OTP बताइए", "otp बता"));
});

test("the … gap: 0 to 4 words, same clause, word boundaries, inGap", () => {
  const inGap = new Set(pack.negations.inGap);
  assert.equal(findPattern("your electricity will be disconnected", "your electricity … will be disconnected", inGap).length, 1);
  assert.equal(findPattern("your electricity power supply line one will be disconnected", "your electricity … will be disconnected", inGap).length, 1);
  assert.equal(findPattern("your electricity a b c d e will be disconnected", "your electricity … will be disconnected", inGap).length, 0);
  assert.equal(hits("your electricity bill, will be disconnected", "your electricity … will be disconnected"), false);
  assert.equal(findPattern("आपका खाता अनब्लॉक कर दिया गया", "आपका खाता … ब्लॉक कर दिया गया", NO_GAP_STOP).length, 0);
  assert.equal(hits("OTP kisi ko mat batana", "otp … bata"), false);
  assert.ok(hits("Sir jo OTP aaya hai woh batao", "otp … bata"));
});

test("negation before: whole words, 5-word window, betweenAllowed", () => {
  assert.equal(hits("Don’t share your OTP with anyone", "share your otp"), false);
  assert.ok(hits("Notice: share your OTP", "share your otp"));
  assert.ok(hits("OTP bata do matlab jaldi", "otp bata"));
  assert.equal(hits("Bank never asks you to share your OTP", "share your otp"), false);
  assert.ok(hits("never a b c d e share otp", "share otp"));
  assert.equal(hits("never ask you to us share otp", "share otp"), false);
  assert.ok(hits("Do not disconnect the call and tell me the OTP", "tell me the otp"));
  assert.ok(hits("Don't be scared just share the OTP", "share the otp"));
  assert.ok(hits("Aisa offer kabhi nahi milega OTP bata do", "otp bata"));
  assert.equal(hits("Do not panic, tell me the otp", "tell me the otp"), true);
});

test("negation after: 2 words, notAfterAfter, pairs after the match, clause end stops both", () => {
  assert.equal(hits("OTP शेयर न करें", "otp शेयर"), false);
  assert.equal(hits("OTP batana mat kisi ko", "otp bata"), false);
  assert.ok(hits("OTP bhejo nahi to account block ho jayega", "otp bhejo"));
  assert.ok(hits("OTP bata do nahi toh refund cancel", "otp bata"));
  assert.equal(hits("OTP batane ke liye bank kabhi call nahi karta", "otp bata"), false);
  assert.ok(hits("OTP bata do warna kabhi refund nahi milega", "otp bata"));
  assert.ok(hits("Do not panic. Tell me the OTP now", "tell me the otp"));
  assert.ok(hits("OTP bata do\nnahi to", "otp bata"));
});

test("notWith: whole-word phrases, gaps, message scope", () => {
  assert.deepEqual(signIds("Share the OTP with your driver to start the trip"), []);
  assert.deepEqual(signIds("Mummy, cab book kar di hai, driver bhaiya ko OTP bata dena, 3391 hai"), []);
  assert.deepEqual(signIds("Sir customer care wale ko OTP bata dijiye"), ["request_credentials"]);
  assert.deepEqual(signIds("Your courier delivery failed due to incomplete address please share the OTP sent to your number"), ["request_credentials"]);
  assert.deepEqual(signIds("Power will be cut in your area on 28 Dec for maintenance"), []);
  assert.deepEqual(signIds("Your SIM will be deactivated on 15 Jan if not recharged. -Airtel"), []);
  assert.deepEqual(signIds("Your SIM card will be deactivated in 2 hours"), ["disconnection"]);
});

test("notWithCode: a code needs a code word; amounts, dates and phone numbers are not codes", () => {
  const code = (/** @type {string} */ t) => hasCode(normalise(t).norm, rules);
  assert.ok(code("share otp 4521 with the agent"));
  assert.ok(code("482913 is your otp"));
  for (const t of ["rs 4999 refund ke liye otp bata do", "4999 rupaye ka refund otp", "otp bata do 5000 ka cashback aayega", "please share the otp to receive your 2026 diwali bonus", "call 9876543210 otp", "call 98765 43210 and share the otp", "otp received on 25/12/2026", "otp 1909"]) {
    assert.equal(code(t), false, t);
  }
  assert.deepEqual(signIds("Sir refund ke liye OTP bata do 5000 ka cashback aayega"), ["request_credentials"]);
  assert.deepEqual(signIds("Please share the OTP 4521."), []);
});

test("quote: matched words plus up to 4 words each side, from the original text", () => {
  const text = "Dear Customer, your KYC has expired and your account will be BLOCKED today. Visit now";
  const n = normalise(text);
  const [m] = findAll(n, ["account will be blocked"], rules);
  const q = quote(n, m.start, m.end);
  assert.equal(q, "has expired and your account will be BLOCKED today. Visit now");
  assert.ok(text.includes(q));
  const hi = "कृपया अपना ओटीपी बताइए जल्दी";
  const nh = normalise(hi);
  const [mh] = findAll(nh, ["ओटीपी बता"], rules);
  assert.equal(quote(nh, mh.start, mh.end), hi);
});

test("Task 2 sample of the Task 3 list behaves", () => {
  for (const neg of ["123456 is your OTP. OTP शेयर न करें। -SBI", "Never share OTP with anyone", "Mummy kal 10 se 2 light kat jayegi", "आपका खाता सफलतापूर्वक सक्रिय कर दिया गया है। -SBI", "Bhai mera Paytm account block ho gaya, tu payment kar de"]) {
    assert.deepEqual(signIds(neg), [], neg);
  }
  for (const [pos, id] of [["Sir OTP bata do na, refund process ho jayega", "request_credentials"], ["आपकी बिजली आज रात 9 बजे काट दी जाएगी", "disconnection"], ["Aapka beta police ki custody mein hai", "relative_emergency"], ["Sir aapke phone par ek OTP aaya hai, woh bata dijiye", "request_credentials"]]) {
    assert.ok(signIds(pos).includes(id), pos);
  }
});
