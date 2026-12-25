// @ts-check
// Tests for checkMessage() (tasks.md → Task 3); partner text tests are in checker-partner.test.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { FAMILIES } from "./fixtures/families.mjs";
import { bannedMatchers, collectStrings, findBanned } from "../helpers/banned.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const fixture = JSON.parse(await readFile(new URL("./fixtures/messages.json", import.meta.url), "utf8"));
const banned = bannedMatchers(rules.bannedWords);

/**
 * Run the checker and assert it did not refuse.
 * @param {object} input
 * @returns {any}
 */
function ok(input) {
  const r = /** @type {any} */ (checkMessage(/** @type {any} */ (input), rules));
  assert.equal(r.ok, true, `${JSON.stringify(input)} refused: ${JSON.stringify(r)}`);
  return r;
}

/**
 * Sign ids of a result.
 * @param {any} r
 * @returns {string[]}
 */
const ids = (r) => r.signs.map((/** @type {{id: string}} */ s) => s.id);

/** The descriptive negatives of the Task 3 list, written as whole messages. */
const DESCRIBED_NEGATIVES = [
  { text: "482913 is your OTP for login. Never share OTP with anyone. -SBI", header: "AX-SBIOTP-T" },
  { text: "482913 आपका ओटीपी है। ओटीपी शेयर न करें। -SBI", header: "AX-SBIOTP-T" },
  { text: "Dear Customer, your KYC is due. Please visit your nearest branch with your documents. -SBI" },
  { text: "Your Amazon parcel is out for delivery today and will reach you by 7 pm." },
  { text: "Beta, naukri ka kya hua? Ye mera new number hai, save kar lo." },
  { text: "Aapki shikayat ke liye कस्टमर केयर से 24 घंटे में संपर्क किया जाएगा।" },
];

test("every kept family fires in English, Hindi and Hinglish", () => {
  const kept = rules.signs.map((/** @type {{id: string}} */ s) => s.id).sort();
  assert.deepEqual(Object.keys(FAMILIES).sort(), kept);
  for (const [id, texts] of Object.entries(FAMILIES)) {
    for (const text of texts) assert.ok(ids(ok({ text })).includes(id), `${id}: ${text}`);
  }
});

test("every quoted negative gives no Sign and no_signs_found", () => {
  assert.equal(fixture.negatives.length, 77);
  for (const text of fixture.negatives) {
    const r = ok({ text });
    assert.deepEqual(ids(r), [], text);
    assert.equal(r.verdict, "no_signs_found", text);
  }
  for (const input of DESCRIBED_NEGATIVES) {
    const r = ok(input);
    assert.deepEqual(ids(r), [], input.text);
    assert.equal(r.verdict, "no_signs_found", input.text);
  }
});

test("every must-fire message gives a Sign and a verdict other than no_signs_found", () => {
  assert.equal(fixture.mustFire.length, 76);
  for (const text of fixture.mustFire) {
    const r = ok({ text });
    assert.ok(r.signs.length > 0, text);
    assert.notEqual(r.verdict, "no_signs_found", text);
    assert.equal(r.note, null, text);
  }
});

test("verdicts: high gives do_not_respond, medium alone be_careful, none no_signs_found", () => {
  assert.equal(ok({ text: FAMILIES.request_credentials[0] }).verdict, "do_not_respond");
  const medium = ok({ text: FAMILIES.lottery_gift[0] });
  assert.deepEqual(ids(medium), ["lottery_gift"]);
  assert.equal(medium.verdict, "be_careful");
  const none = ok({ text: "See you at the station at 6." });
  assert.equal(none.verdict, "no_signs_found");
  assert.deepEqual(none.note, rules.notes.noSigns);
  assert.match(none.note.en, /does not prove/u);
  assert.ok(none.note.hi.length > 0);
});

test("each quote is a substring of the original text", () => {
  const all = [...fixture.mustFire, ...Object.values(FAMILIES).flat()];
  for (const text of all) {
    for (const s of ok({ text }).signs) {
      assert.equal(typeof s.quote, "string", text);
      assert.ok(s.quote.length > 0 && text.includes(s.quote), `${s.quote} not in ${text}`);
    }
  }
});

test("a quote holds at most 4 words on each side of the match", () => {
  const en = ok({ text: "one two three four five six please send the otp now seven eight nine ten eleven" });
  assert.equal(en.signs[0].quote, "three four five six please send the otp now seven eight nine");
  const hi = ok({ text: "एक दो तीन चार पांच छह इस लिंक पर क्लिक करें सात आठ नौ दस" });
  assert.equal(hi.signs[0].quote, "तीन चार पांच छह इस लिंक पर क्लिक करें सात");
});

test("text limits: empty and 4001 chars refused, 4000 accepted", () => {
  assert.deepEqual(checkMessage({ text: "" }, rules), { ok: false, reason: "text_empty", field: "text" });
  assert.deepEqual(checkMessage({ text: "   \n " }, rules), { ok: false, reason: "text_empty", field: "text" });
  assert.deepEqual(checkMessage({ text: "a".repeat(4001) }, rules), { ok: false, reason: "text_too_long", field: "text" });
  assert.equal(ok({ text: "a ".repeat(2000) }).verdict, "no_signs_found");
  assert.equal(ok({ text: "😀".repeat(4000) }).verdict, "no_signs_found");
  assert.deepEqual(checkMessage({ text: "😀".repeat(4001) }, rules), { ok: false, reason: "text_too_long", field: "text" });
});

test("each refusal reason is a pack key with en and hi text", () => {
  const refusals = [
    checkMessage(/** @type {any} */ (null), rules),
    checkMessage(/** @type {any} */ ("text"), rules),
    checkMessage(/** @type {any} */ (["text"]), rules),
    checkMessage({ text: 42 }, rules),
    checkMessage({}, rules),
    checkMessage({ text: "" }, rules),
    checkMessage({ text: "x".repeat(4001) }, rules),
    checkMessage({ text: "hi", channel: "email" }, rules),
    checkMessage({ text: "hi", number: "98765abc10" }, rules),
    checkMessage({ text: "hi", number: "9".repeat(21) }, rules),
    checkMessage({ text: "hi", header: "XY-BANKALERT-PP" }, rules),
    checkMessage({ text: "hi", header: "XY-BANKALERTS-PP" }, rules),
    checkMessage({ text: "hi", numberKind: "mobile" }, rules),
  ];
  const got = refusals.map((r) => `${/** @type {any} */ (r).field}:${/** @type {any} */ (r).reason}`);
  assert.deepEqual(got, [
    "text:value_invalid", "text:value_invalid", "text:value_invalid", "text:value_invalid", "text:text_empty", "text:text_empty",
    "text:text_too_long", "channel:value_invalid", "number:number_invalid", "number:number_too_long", "header:header_invalid",
    "header:header_too_long", "numberKind:value_invalid",
  ]);
  for (const r of refusals) {
    const x = /** @type {any} */ (r);
    assert.equal(x.ok, false);
    assert.ok(rules.reasons[x.reason]?.en && rules.reasons[x.reason]?.hi, x.reason);
  }
});

test("null and empty optional fields count as absent; other numberKind values are refused", () => {
  assert.deepEqual(ok({ text: "hello", number: null, header: "", channel: "", numberKind: null }).senders, []);
  assert.deepEqual(ok({ text: "hello", numberKind: "" }).senders, []);
  for (const numberKind of [false, 0, 1, "mobile"]) {
    assert.deepEqual(checkMessage({ text: "hello", numberKind }, rules), { ok: false, reason: "value_invalid", field: "numberKind" }, String(numberKind));
  }
});

test("claim words match whole words only", () => {
  const call = { number: "9876501234", channel: "call" };
  const bankrupt = ok({ text: "He went bankrupt last year", ...call });
  assert.deepEqual(bankrupt.claims, []);
  assert.ok(!ids(bankrupt).includes("bfsi_not_1600"));
  for (const text of ["Calling from SBI net banking", "Calling from your bank", "Calling about bank accounts", "बैंकिंग विभाग से बोल रहा हूं",
    "Invest in mutual funds now", "HDFCBank: your account", "ICICIBank calling", "बैंको से बात हुई"]) {
    assert.deepEqual(ok({ text, ...call }).claims, ["bfsi"], text);
  }
});

test("no Site text in any result contains a Banned word; the quote keeps the visitor's own words", () => {
  const skip = new Set(["quote", "number", "prefix", "sender", "id", "sources", "source", "verdict", "kind", "lookup", "claims"]);
  const own = { text: "This is safe and genuine, share the OTP now", number: "+91 98765 01234", channel: "call" };
  const inputs = [
    ...fixture.mustFire.map((/** @type {string} */ text) => ({ text })),
    ...fixture.negatives.map((/** @type {string} */ text) => ({ text })),
    own,
    { text: "Your KYC is blocked, part time job, click here https://x.example", header: "XY-BNKALR-P" },
    { text: "SBI bank calling", numberKind: "ten_digit", channel: "call" },
    { text: "hello", header: "XY-ABCDEF" },
    ...Object.values(FAMILIES).flat().map((text) => ({ text })),
    ...["XY-ABCDEF-S", "XY-ABCDEF-T", "XY-ABCDEF-G"].map((header) => ({ text: "hello", header })),
    ...["1401234567", "1600123456", "1601123456", "1909", "+44 20 7946 0000", "12345", "9876501234"].map((number) => ({ text: "hello", number })),
  ];
  for (const input of inputs) {
    const r = ok(input);
    for (const { path, text } of collectStrings(r, skip)) {
      assert.deepEqual(findBanned(text, banned), [], `${path}: ${text}`);
    }
  }
  assert.ok(ok(own).signs.some((/** @type {{quote: string}} */ s) => /\bsafe\b/u.test(s.quote)));
});

test("number and header together give two senders", () => {
  const r = ok({ text: "Your KYC is pending", number: "9876501234", header: "XY-BNKALR-S" });
  assert.equal(r.senders.length, 2);
  assert.deepEqual(r.senders.map((/** @type {{kind: string}} */ s) => s.kind), ["ten_digit", "header"]);
  for (const s of r.senders) assert.deepEqual(s.cannotTellOwner, rules.sender.cannotTellOwner);
});

test("numberKind with a bank claim on a call gives the 1600 Sign with a null quote and the note", () => {
  const r = ok({ text: "Hello, I am calling from SBI bank about your card", numberKind: "ten_digit", channel: "call" });
  assert.ok(r.claims.includes("bfsi"));
  const s = r.signs.find((/** @type {{id: string}} */ x) => x.id === "bfsi_not_1600");
  assert.ok(s);
  assert.equal(s.quote, null);
  assert.deepEqual(s.note, rules.notes.fromWhatYouSaid);
  assert.equal(s.sources[0], rules.senderSigns.find((/** @type {{id: string}} */ x) => x.id === "bfsi_not_1600").sources[0]);
  assert.notEqual(r.verdict, "no_signs_found");
  assert.equal(r.senders[0].kind, "ten_digit");
  assert.equal(r.senders[0].number, undefined);
});

test("numberKind is ignored when a number is given", () => {
  const r = ok({ text: "I am calling from SBI bank", number: "1600123456", numberKind: "ten_digit", channel: "call" });
  assert.equal(r.senders.length, 1);
  assert.equal(r.senders[0].kind, "bfsi_1600");
  assert.ok(!ids(r).includes("bfsi_not_1600"));
  const given = ok({ text: "I am calling from SBI bank", number: "98765 01234", channel: "call" });
  const s = given.signs.find((/** @type {{id: string}} */ x) => x.id === "bfsi_not_1600");
  assert.equal(s.quote, "98765 01234");
  assert.equal(s.note, undefined);
});

test("the 1600 Sign needs a call and a BFSI claim; a government claim alone does not give it", () => {
  const gov = ok({ text: "This is a government office calling about your pension", number: "9876501234", channel: "call" });
  assert.deepEqual(gov.claims, ["government"]);
  assert.ok(!ids(gov).includes("bfsi_not_1600"));
  const sms = ok({ text: "I am from SBI bank", number: "9876501234", channel: "sms" });
  assert.ok(!ids(sms).includes("bfsi_not_1600"));
});

test("a -P alert Sign alone changes the verdict", () => {
  const promo = ok({ text: "Your KYC update is pending", header: "XY-BNKALR-P" });
  assert.deepEqual(ids(promo), ["alert_on_promo_header"]);
  assert.equal(promo.signs[0].quote, "XY-BNKALR-P");
  assert.equal(promo.verdict, "be_careful");
  assert.equal(ok({ text: "Your KYC update is pending" }).verdict, "no_signs_found");
  assert.equal(ok({ text: "Your KYC update is pending", header: "XY-BNKALR-T" }).verdict, "no_signs_found");
});

test("each Sign carries id, severity, explain in en and hi, and https-backed sources", () => {
  const r = ok({ text: "CBI officer here. Share the OTP, click here, you have won a lottery" });
  for (const s of r.signs) {
    assert.ok(["high", "medium"].includes(s.severity), s.id);
    assert.ok(s.explain.en && s.explain.hi, s.id);
    assert.ok(s.sources.length > 0, s.id);
    for (const src of s.sources) assert.match(rules.sources[src].url, /^https:\/\//u, src);
  }
  assert.equal(new Set(ids(r)).size, r.signs.length);
  const twice = ok({ text: "Please share the OTP now. Also tell me the OTP again" });
  assert.deepEqual(ids(twice), ["request_credentials"]);
  assert.match(twice.signs[0].quote, /^Please share the OTP/u);
});
test("the Bank link Sign alone gives be_careful; its quote is the link; claims stay as before", () => {
  // suspicious_link matches http://, https:// and www., so a defanged hxxps link shows the new Sign alone.
  const r = ok({ text: "Your bank statement is ready at hxxps://statement-view[.]example" });
  assert.deepEqual(ids(r), ["bank_link_not_bank_in"]);
  assert.equal(r.verdict, "be_careful");
  assert.equal(r.note, null);
  assert.deepEqual(r.claims, ["bfsi"]);
  const s = r.signs[0];
  assert.equal(s.matched, "hxxps://statement-view[.]example");
  assert.equal(s.quote, "statement is ready at hxxps://statement-view[.]example");
  assert.equal(s.quote.slice(s.matchedAt, s.matchedAt + s.matched.length), s.matched);
  assert.deepEqual(Object.keys(s).sort(), ["explain", "id", "matched", "matchedAt", "quote", "severity", "sources"]);
  assert.equal(r.partnerText, null);
});
test("the Bank link Sign joins other Signs after the text Signs and before the sender Signs", () => {
  const text = "Share the OTP. Your bank KYC is pending, update at https://kyc.example";
  const r = ok({ text, header: "XY-BNKALR-P" });
  const got = ids(r);
  assert.ok(got.includes("request_credentials") && got.includes("bank_link_not_bank_in") && got.includes("alert_on_promo_header"), got.join());
  assert.equal(got.indexOf("bank_link_not_bank_in"), got.length - 2);
  assert.equal(got.at(-1), "alert_on_promo_header");
  assert.equal(r.verdict, "do_not_respond");
  assert.equal(r.signs[got.indexOf("bank_link_not_bank_in")].matched, "https://kyc.example");
  const onDomain = ok({ text: "Your bank KYC is pending, update at https://sbi.bank.in/kyc" });
  assert.ok(!ids(onDomain).includes("bank_link_not_bank_in"));
});
