// @ts-check
// Matched words on each Sign (ui-redesign Task 1, Req 2.3).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { normalise, quote, quoteWithMatch } from "../../site/js/core/text.js";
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
  const messages = [...fixture.mustFire, ...fixture.negatives, ...Object.values(FAMILIES).flat()];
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
