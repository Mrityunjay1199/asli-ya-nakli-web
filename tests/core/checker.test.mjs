// @ts-check
// Tests for checkMessage() and partnerText() (tasks.md → Task 3).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage, partnerText } from "../../site/js/core/checker.js";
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

/** One positive per kept family in English, Hindi and Hinglish. */
const FAMILIES = {
  impersonation: ["This is a CBI officer, you are under digital arrest", "मैं सीबीआई अधिकारी बोल रहा हूं, आप डिजिटल अरेस्ट में हैं", "Aapke khilaf case darj hua hai, hum aapko arrest kar lenge"],
  kyc_block: ["Your KYC has expired. Your account will be blocked today", "आपका खाता आज ब्लॉक हो जाएगा, तुरंत अपडेट करें", "Aapka account aaj block ho jayega, KYC update karo"],
  disconnection: ["Dear Consumer, your electricity power will be disconnected tonight", "आपकी बिजली आज रात 9 बजे काट दी जाएगी", "Aapki light aaj raat kat jayegi, is number par call karo"],
  parcel: ["Your parcel has been seized by customs, it contains illegal items", "आपका पार्सल पकड़ा गया है, उसमें ड्रग्स मिले हैं", "Aapka parcel customs ne pakad liya hai"],
  request_credentials: ["Please share the 6 digit OTP you just received", "आपके फ़ोन पर एक ओटीपी आया है, वो बता दीजिए", "Sir OTP bata do, refund process ho jayega"],
  investment: ["Join our trading group for guaranteed returns", "हमारे ट्रेडिंग ग्रुप में जुड़ें, पैसा दोगुना होगा", "Trading group join karo, paisa double hoga"],
  job_offer: ["Part time job: earn Rs 3000 daily by liking videos", "घर बैठे पैसे कमाएं, पार्ट टाइम जॉब", "Ghar baithe 5000 roz kamaye"],
  lottery_gift: ["Congratulations, you have won a lottery of 25 lakh", "आपकी 25 लाख की लॉटरी लगी है", "Aapne 25 lakh ki lottery jeeti hai"],
  loan_offer: ["Get an instant loan without documents", "तुरंत लोन पाएं, बिना कागज़", "Turant loan milega, abhi apply karo"],
  sextortion: ["We have your nude video, pay or we will make your video viral", "आपका अश्लील वीडियो हमारे पास है", "Paise do warna video viral kar denge"],
  relative_emergency: ["Your son has been arrested, send money urgently", "आपका बेटा पुलिस की हिरासत में है, तुरंत पैसे भेजें", "Aapka beta police custody mein hai, turant paise bhejo"],
  suspicious_link: ["Click the link to update: http://bit.ly/abc", "इस लिंक पर क्लिक करें", "Is link par click karo aur apk download karo"],
};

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
  assert.equal(fixture.negatives.length, 75);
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
});

test("each refusal reason is a pack key with en and hi text", () => {
  const refusals = [
    checkMessage(/** @type {any} */ (null), rules),
    checkMessage(/** @type {any} */ ("text"), rules),
    checkMessage({ text: 42 }, rules),
    checkMessage({ text: "" }, rules),
    checkMessage({ text: "x".repeat(4001) }, rules),
    checkMessage({ text: "hi", channel: "email" }, rules),
    checkMessage({ text: "hi", number: "98765abc10" }, rules),
    checkMessage({ text: "hi", number: "9".repeat(21) }, rules),
    checkMessage({ text: "hi", header: "XY-BANKALERT-PP" }, rules),
    checkMessage({ text: "hi", header: "XY-BANKALERTS-P" }, rules),
    checkMessage({ text: "hi", numberKind: "mobile" }, rules),
  ];
  const fields = refusals.map((r) => /** @type {any} */ (r).field);
  assert.deepEqual(fields, ["text", "text", "text", "text", "text", "channel", "number", "number", "header", "header", "numberKind"]);
  for (const r of refusals) {
    const x = /** @type {any} */ (r);
    assert.equal(x.ok, false);
    assert.ok(rules.reasons[x.reason]?.en && rules.reasons[x.reason]?.hi, x.reason);
  }
});

test("null and empty optional fields count as absent", () => {
  const r = ok({ text: "hello", number: null, header: "", channel: "", numberKind: null });
  assert.deepEqual(r.senders, []);
});

test("no Site text in any result contains a Banned word; the quote keeps the visitor's own words", () => {
  const skip = new Set(["quote", "number", "prefix", "sender", "id", "sources", "source", "verdict", "kind", "lookup", "claims"]);
  const inputs = [
    ...fixture.mustFire.map((/** @type {string} */ text) => ({ text })),
    ...fixture.negatives.map((/** @type {string} */ text) => ({ text })),
    { text: "This is safe and genuine, share the OTP now", number: "+91 98765 01234", channel: "call" },
    { text: "Your KYC is blocked, part time job, click here https://x.example", header: "XY-BNKALR-P" },
    { text: "SBI bank calling", numberKind: "ten_digit", channel: "call" },
    { text: "hello", header: "XY-ABCDEF" },
  ];
  for (const input of inputs) {
    const r = ok(input);
    for (const { path, text } of collectStrings(r, skip)) {
      assert.deepEqual(findBanned(text, banned), [], `${path}: ${text}`);
    }
  }
  const own = ok(inputs[inputs.length - 4]);
  assert.ok(own.signs.some((/** @type {{quote: string}} */ s) => /\bsafe\b/u.test(s.quote)));
});

test("partnerText is null without the job-offer Sign, also for lottery and loan", () => {
  assert.equal(ok({ text: FAMILIES.request_credentials[0] }).partnerText, null);
  assert.equal(ok({ text: FAMILIES.lottery_gift[0] }).partnerText, null);
  assert.equal(ok({ text: FAMILIES.loan_offer[0] }).partnerText, null);
  assert.equal(ok({ text: "See you at 6." }).partnerText, null);
});

test("partnerText is pack text only, at most 140 chars, with no visitor words", () => {
  const text =
    "Hi Ramesh Kumar, part time job: earn Rs 3000 daily. Call 9876543210 or mail ramesh.k@example.com, " +
    "pay joining fee to ramesh@okaxis at https://jobs.example.in and share the OTP";
  const r = ok({ text });
  assert.ok(ids(r).includes("job_offer") && ids(r).includes("request_credentials") && ids(r).includes("suspicious_link"));
  const p = rules.partner.nijama;
  const expected = p.template.en.replace("{extra}", [p.extra.request_credentials, p.extra.suspicious_link].join(p.join));
  assert.equal(r.partnerText, expected);
  assert.ok(r.partnerText.length <= 140);
  const words = text.toLowerCase().split(/\s+/u);
  const out = r.partnerText.toLowerCase();
  for (let i = 0; i + 3 <= words.length; i++) {
    const run = words.slice(i, i + 3).join(" ");
    assert.ok(!out.includes(run), `visitor run "${run}" in partnerText`);
  }
  for (const bit of ["ramesh", "9876543210", "example", "okaxis", "https"]) assert.ok(!out.includes(bit), bit);
  assert.equal(ok({ text: FAMILIES.job_offer[0] }).partnerText, p.template.en.replace("{extra}", ""));
});

test("two job-offer messages with the same Signs give the same partnerText", () => {
  const a = ok({ text: "Earn Rs 5000 per day from home" });
  const b = ok({ text: "Ghar baithe 5000 roz kamaye" });
  assert.deepEqual(ids(a), ids(b));
  assert.equal(a.partnerText, b.partnerText);
  assert.notEqual(a.partnerText, null);
});

test("partnerText() drops extras until the text fits in 140 chars", () => {
  const long = { ...rules, partner: { nijama: { ...rules.partner.nijama, template: { en: `${"x".repeat(100)}{extra}.` } } } };
  const out = /** @type {string} */ (partnerText(["job_offer", "request_credentials", "suspicious_link"], long));
  assert.ok(out.length <= 140, String(out.length));
  assert.equal(out, `${"x".repeat(100)}${rules.partner.nijama.extra.request_credentials}.`);
  assert.equal(partnerText(["lottery_gift"], rules), null);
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
});
