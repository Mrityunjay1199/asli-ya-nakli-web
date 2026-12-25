// @ts-check
// Matched words on each Sign (ui-redesign Task 1, Req 2.3; Task 4, Req 5.1 whole link).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { isLinkPattern, normalise, quote, quoteWithMatch } from "../../site/js/core/text.js";
import { FAMILIES } from "./fixtures/families.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const fixture = JSON.parse(await readFile(new URL("./fixtures/messages.json", import.meta.url), "utf8"));

/** Input forms of one message that must all keep the identity. */
const FORMS = [
  (/** @type {string} */ t) => t,
  (t) => `  ${t}  `,
  (t) => t.normalize("NFD"),
  (t) => t.normalize("NFC"),
  (t) => t.replace(/ /gu, " \u200B"),
  (t) => t.replace(/ /gu, "\u200D "),
  (t) => `${t}\uFEFF`,
  (t) => `\u{1F600} ${t} \u{1F64F}`,
  (t) => t.replace(/ /gu, "\u00A0"),
  (t) => `\u{1F449}${t.replace(/ /gu, "\u{1F64F}")}\u2614\uFE0F`,
];
/** Link messages and the whole link each must mark (Req 5.1). */
const LINKS = [
  ["Click http://sbi-kyc.example to update", "http://sbi-kyc.example"],
  ["(see www.example.in/abc).", "www.example.in/abc"],
  ["download app.apk now", "app.apk"],
  ["open bit.ly/x1,", "bit.ly/x1"],
  ["\u201Chttps://a.example/\u201D", "https://a.example/"],
  ["*http://x.in*", "http://x.in"],
  ["_http://x.in_", "http://x.in"],
  ["<http://x.in>", "http://x.in"],
  ["Link:https://x.in/a?b=1", "https://x.in/a?b=1"],
  ["https://x.in\u260E\uFE0F call", "https://x.in"],
  ["https://x.in\u{1F64F} now", "https://x.in"],
  ["(http://)", "http://"],
  ["http://", "http://"],
  ["Click the link to update: http://bit.ly/abc", "http://bit.ly/abc"],
  ["KYC update karein\u{1F449}http://sbi-kyc.example", "http://sbi-kyc.example"],
  ["\u{1F517}https://x.in", "https://x.in"],
  ["\u260E\uFE0Fapp.apk now", "app.apk"],
  ["https://x.in\u2014call now", "https://x.in"],
  ["https://x.in\u{1F64F}call", "https://x.in"],
  ["x.apk\u{1F449}now", "x.apk"],
  ["\u0301x.apk now", "x.apk"],
  ["https://x.in\u200Bnext", "https://x.in"],
  ["sbi.update.apk", "sbi.update.apk"],
  ["download app.apk\u200Bnow", "app.apk\u200Bnow"],
  ["open bit.ly\uFEFF/x", "bit.ly"],
  ["http://x.in\u2060next", "http://x.in"],
  ["visit www.\uFEFFevil.in today", "www.\uFEFFevil.in"],
  ["http://x.in.\u0301 now", "http://x.in"],
  ["get x.apk\u093C now", "x.apk\u093C"],
  ["download किसान.apk now", "किसान.apk"],
  ["download cafe\u0301.apk now", "cafe\u0301.apk"],
];

/**
 * @param {string} text
 * @returns {any}
 */
function check(text) {
  const r = /** @type {any} */ (checkMessage({ text }, rules));
  assert.equal(r.ok, true, text);
  return r;
}

test("matched sits in the quote at matchedAt, for every Sign of every fixture and family message in every form", () => {
  const messages = [...fixture.mustFire, ...fixture.negatives, ...Object.values(FAMILIES).flat(), ...LINKS.map(([t]) => t)];
  let count = 0;
  for (const m of messages) {
    for (const form of FORMS) {
      const text = form(m);
      for (const s of check(text).signs) {
        count++;
        assert.ok(s.matched.length > 0, text);
        assert.ok(text.includes(s.matched), `${s.matched} not in ${text}`);
        assert.equal(s.quote.slice(s.matchedAt, s.matchedAt + s.matched.length), s.matched, `${s.id}: ${text}`);
        assert.doesNotMatch(s.quote.slice(s.matchedAt + s.matched.length), /^[\p{M}\u200C\u200D]/u, `${s.id} cut inside a grapheme: ${text}`);
        assert.doesNotMatch(s.matched, /^\p{M}/u, `${s.id} starts with a mark: ${text}`);
      }
    }
  }
  assert.ok(count > 1000, String(count));
});

test("a trailing nukta stays inside matched, decomposed or precomposed, also at the end of the text", () => {
  for (const word of ["पकड\u093C", "पक\u095C"]) {
    for (const [tail, ending] of [["", word], [" लिया है", word], ["\u200B", word], ["ा गया", `${word}ा`]]) {
      const text = `आपका पार्सल कस्टम ने ${word}${tail}`;
      const s = check(text).signs.find((/** @type {any} */ x) => x.id === "parcel");
      assert.ok(s, text);
      assert.ok(s.matched.endsWith(ending), `${JSON.stringify(s.matched)} in ${JSON.stringify(text)}`);
      assert.equal(s.quote.slice(s.matchedAt, s.matchedAt + s.matched.length), s.matched);
    }
  }
});

test("a word ending in ZWJ or ZWNJ keeps it inside matched", () => {
  for (const j of ["\u200D", "\u200C"]) {
    const s = check(`please share OTP${j} now`).signs.find((/** @type {any} */ x) => x.id === "request_credentials");
    assert.equal(s.matched, `share OTP${j}`);
  }
});

test("the matched occurrence is marked, not an earlier copy of the same words", () => {
  const text = "don't share OTP. ok, share OTP now";
  const s = check(text).signs.find((/** @type {any} */ x) => x.id === "request_credentials");
  assert.ok(s);
  assert.equal(s.matched, "share OTP");
  assert.equal(s.matchedAt, s.quote.lastIndexOf("share OTP"));
  assert.ok(s.quote.indexOf("share OTP") < s.matchedAt);
});

test("sender Signs carry matched and matchedAt null", () => {
  const r = check("I am calling from SBI bank");
  const call = /** @type {any} */ (checkMessage({ text: "I am calling from SBI bank", numberKind: "ten_digit", channel: "call" }, rules));
  const promo = /** @type {any} */ (checkMessage({ text: "Your KYC update is pending", header: "XY-BNKALR-P" }, rules));
  assert.deepEqual(r.signs, []);
  for (const s of [...call.signs, ...promo.signs]) {
    assert.equal(s.matched, null, s.id);
    assert.equal(s.matchedAt, null, s.id);
  }
});

test("quote() is quoteWithMatch().quote, and bad spans give empty results", () => {
  const n = normalise("one two three four five six please send the otp now seven eight");
  const i = n.norm.indexOf("please send the otp");
  const q = quoteWithMatch(n, i, i + "please send the otp".length);
  assert.equal(q.quote, quote(n, i, i + "please send the otp".length));
  assert.equal(q.quote, "three four five six please send the otp now seven eight");
  assert.equal(q.matched, "please send the otp");
  assert.equal(q.matchedAt, "three four five six ".length);
  assert.deepEqual(quoteWithMatch(n, 5, 5), { quote: "", matched: "", matchedAt: 0 });
  assert.deepEqual(quoteWithMatch(n, 0, 9999), { quote: "", matched: "", matchedAt: 0 });
});
test("the link Sign marks the whole link (Req 5.1)", () => {
  for (const [text, link] of LINKS) {
    const s = check(text).signs.find((/** @type {any} */ x) => x.id === "suspicious_link");
    assert.ok(s, text);
    assert.equal(s.matched, link, JSON.stringify(text));
    assert.equal(s.quote.slice(s.matchedAt, s.matchedAt + s.matched.length), s.matched, text);
  }
});
test("a link match is preferred over an earlier phrase match, and the quote is cut around it", () => {
  const s = check("Click the link to update: http://bit.ly/abc").signs.find((/** @type {any} */ x) => x.id === "suspicious_link");
  assert.equal(s.quote, "the link to update: http://bit.ly/abc");
  assert.equal(s.matchedAt, "the link to update: ".length);
  const sbi = check("Your SBI KYC is pending. Click http://sbi-kyc.example to update and share OTP").signs.find((/** @type {any} */ x) => x.id === "suspicious_link");
  assert.equal(sbi.quote, "KYC is pending. Click http://sbi-kyc.example to update and");
  assert.equal(sbi.matched, "http://sbi-kyc.example");
});
test("without a link pattern the link Sign keeps Req 2.3, and widening never changes the quote", () => {
  const here = check("Click here!Your account").signs.find((/** @type {any} */ x) => x.id === "suspicious_link");
  assert.equal(here.matched, "Click here");
  const hi = check("इस लिंक पर क्लिक करें").signs.find((/** @type {any} */ x) => x.id === "suspicious_link");
  assert.equal(hi.matched, "इस लिंक");
  for (const [text] of LINKS) {
    const n = normalise(text);
    for (const p of ["http://", "https://", "www.", "bit.ly", ".apk"]) {
      const i = n.norm.indexOf(p);
      if (i === -1) continue;
      assert.equal(quoteWithMatch(n, i, i + p.length, 4, true).quote, quote(n, i, i + p.length), text);
    }
  }
});
test("a Sign without wholeToken is not widened", () => {
  const s = check("Your account will be blocked.Click now").signs.find((/** @type {any} */ x) => x.id === "kyc_block");
  assert.ok(s);
  assert.equal(s.matched, "account will be blocked");
});
test("isLinkPattern: patterns with a non-word, non-space character", () => {
  assert.deepEqual(["http://", "https://", "www.", "bit.ly", ".apk", "click the link", "इस लिंक", "part-time job"].map(isLinkPattern), [true, true, true, true, true, false, false, true]);
});
