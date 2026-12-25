// @ts-check
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkSender, classifyNumber, parseHeader } from "../../site/js/core/sender.js";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));

/**
 * @param {string} n
 * @returns {string}
 */
function kindOf(n) {
  const r = classifyNumber(n, rules);
  assert.ok(r.ok, `${n} refused: ${JSON.stringify(r)}`);
  return r.kind;
}

test("each 10-digit class, bare and with every prefix and separator", () => {
  const cases = { ten_digit: "9876501234", promo_140: "1401234567", bfsi_1600: "1600123456", service_1601: "1601123456" };
  for (const [kind, n] of Object.entries(cases)) {
    const spaced = `${n.slice(0, 5)} ${n.slice(5)}`;
    for (const form of [n, `+91${n}`, `+91 ${spaced}`, `0091 ${n}`, `91${n}`, `0${n}`, `(0${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`, `0${n.slice(0, 5)}.${n.slice(5)}`]) {
      assert.equal(kindOf(form), kind, form);
    }
  }
  assert.equal(kindOf("+91 1600123456"), "bfsi_1600");
});

test("landlines and level-1 numbers", () => {
  for (const n of ["011-2345-6789", "+91 11 2345 6789", "91 1123456789", "+91 0 11 2345 6789"]) assert.equal(kindOf(n), "ten_digit", n);
  assert.equal(kindOf("1123456789"), "other_number");
  assert.equal(kindOf("18001234567"), "other_number");
  assert.equal(kindOf("1800123456"), "other_number");
  assert.equal(kindOf("12345"), "other_number");
});

test("short codes", () => {
  for (const n of ["1909", "1930", "1963", "1800110420", "+91 1800110420"]) assert.equal(kindOf(n), "short_code", n);
});

test("international only with + or 00", () => {
  for (const n of ["+92 3001234567", "0092 3001234567", "+1 2025550123"]) assert.equal(kindOf(n), "international", n);
  assert.notEqual(kindOf("923001234567"), "international");
});

test("bad numbers are refused with field number", () => {
  for (const n of ["98765a1234", "---", "+", "00", "", "   "]) {
    const r = classifyNumber(n, rules);
    assert.equal(r.ok, false, n);
    assert.equal(/** @type {any} */ (r).field, "number");
  }
  assert.equal(classifyNumber("98765-01234---------", rules).ok, true);
  const r21 = classifyNumber("98765 01234          ", rules);
  assert.equal(r21.ok, false);
  assert.equal(/** @type {any} */ (r21).reason, "number_too_long");
});

test("headers: each suffix, no suffix, malformed, length limit", () => {
  for (const s of ["P", "S", "T", "G"]) {
    const r = /** @type {any} */ (checkSender({ header: `VM-HDFCBK-${s}` }, rules));
    assert.equal(r.ok, true);
    assert.equal(r.kind, "header");
    assert.equal(r.header.suffix, s);
    assert.deepEqual(r.header.suffixMeaning, rules.sender.headerSuffixes[s]);
    assert.equal(r.header.prefix, "VM");
    assert.equal(r.lookup, "https://smsheader.trai.gov.in/");
    assert.deepEqual(Object.keys(r.header).sort(), ["prefix", "sender", "suffix", "suffixMeaning"]);
  }
  const none = /** @type {any} */ (checkSender({ header: "AD-SBIBNK", alert: true }, rules));
  assert.equal(none.header.suffix, null);
  assert.deepEqual(none.meaning, rules.sender.headerSuffixes.none);
  assert.deepEqual(none.signs, []);
  for (const h of ["SBIBNK", "A-SBIBNK-P", "AD-SBI-P", "AD-SBIBNK-X"]) assert.equal(parseHeader(h).ok, false, h);
  assert.equal(parseHeader("AD-SBIBNK-P    ").ok, true);
  assert.equal(parseHeader("AD-SBIBNK-P     ").ok, false);
});

test("exactly one of number, header or numberKind", () => {
  assert.deepEqual(checkSender({}, rules), { ok: false, reason: "sender_missing", field: "number" });
  assert.equal(checkSender({ number: "9876501234", header: "VM-HDFCBK-T" }, rules).ok, false);
  assert.equal(checkSender({ number: "9876501234", numberKind: "ten_digit" }, rules).ok, false);
  const r = /** @type {any} */ (checkSender({ numberKind: "ten_digit" }, rules));
  assert.equal(r.kind, "ten_digit");
  assert.equal(r.number, undefined);
  assert.equal(checkSender({ numberKind: "mobile" }, rules).ok, false);
  assert.equal(checkSender({ number: "9876501234", channel: "email" }, rules).ok, false);
});

test("1600 Sign: call + BFSI claim + ten_digit only", () => {
  const ids = (/** @type {any} */ input) => /** @type {any} */ (checkSender(input, rules)).signs.map((/** @type {{id: string}} */ s) => s.id);
  assert.deepEqual(ids({ number: "9876501234", channel: "call", claims: ["bfsi"] }), ["bfsi_not_1600"]);
  assert.deepEqual(ids({ numberKind: "ten_digit", channel: "call", claims: ["bfsi"] }), ["bfsi_not_1600"]);
  assert.deepEqual(ids({ number: "011-2345-6789", channel: "call", claims: ["bfsi"] }), ["bfsi_not_1600"]);
  for (const input of [
    { number: "9876501234", channel: "sms", claims: ["bfsi"] },
    { number: "9876501234", channel: "whatsapp", claims: ["bfsi"] },
    { number: "1600123456", channel: "call", claims: ["bfsi"] },
    { number: "9876501234", channel: "call", claims: [] },
    { number: "9876501234", channel: "call", claims: ["government"] },
  ]) assert.deepEqual(ids(input), [], JSON.stringify(input));
});

test("-P Sign: alert word + -P only", () => {
  const ids = (/** @type {any} */ input) => /** @type {any} */ (checkSender(input, rules)).signs.map((/** @type {{id: string}} */ s) => s.id);
  assert.deepEqual(ids({ header: "XY-BNKALR-P", alert: true, claims: ["bfsi"] }), ["alert_on_promo_header"]);
  assert.deepEqual(ids({ header: "XY-BNKALR-P", alert: false, claims: ["bfsi"] }), []);
  for (const s of ["S", "T", "G"]) assert.deepEqual(ids({ header: `XY-BNKALR-${s}`, alert: true }), []);
});

test("every result says the site cannot tell the owner, and has a sourced meaning", () => {
  for (const input of [{ number: "9876501234" }, { number: "1909" }, { number: "+92 3001234567" }, { number: "12345" }, { header: "VM-HDFCBK-T" }, { numberKind: "ten_digit" }]) {
    const r = /** @type {any} */ (checkSender(input, rules));
    assert.deepEqual(r.cannotTellOwner, rules.sender.cannotTellOwner, JSON.stringify(input));
    assert.ok(r.meaning.en && r.meaning.hi, JSON.stringify(input));
    assert.ok(r.source in rules.sources, JSON.stringify(input));
  }
});

test("odd input is refused, never thrown", () => {
  for (const input of [null, undefined, 5, "9876501234"]) {
    const r = /** @type {any} */ (checkSender(/** @type {any} */ (input), rules));
    assert.equal(r.ok, false, String(input));
  }
  assert.equal(/** @type {any} */ (checkSender({ number: /** @type {any} */ (9876501234) }, rules)).reason, "number_invalid");
  assert.deepEqual(/** @type {any} */ (checkSender({ number: "9876501234", channel: "call", claims: /** @type {any} */ ("xbfsix") }, rules)).signs, []);
  assert.equal(checkSender({ number: "9876501234", claims: /** @type {any} */ (5) }, rules).ok, true);
  assert.equal(checkSender({ number: null, header: "VM-HDFCBK-T" }, rules).ok, true);
  assert.equal(checkSender({ number: "", header: "VM-HDFCBK-T" }, rules).ok, true);
});

test("number edge cases", () => {
  for (const n of ["+91", "0091", "+0 1234567890", "0000000000"]) assert.equal(classifyNumber(n, rules).ok, false, n);
  assert.equal(kindOf("९८७६५०१२३४"), "ten_digit");
  assert.equal(kindOf("+91 1800 123 456"), "other_number");
  assert.equal(kindOf("16001"), "other_number");
  const r21 = /** @type {any} */ (classifyNumber("98765 01234          ", rules));
  assert.equal(r21.field, "number");
  const h16 = /** @type {any} */ (parseHeader("AD-SBIBNK-P     "));
  assert.deepEqual([h16.reason, h16.field], ["header_too_long", "header"]);
});

test("more sender boundaries", () => {
  assert.equal(kindOf("0123456789"), "other_number");
  const ids = (/** @type {any} */ input) => /** @type {any} */ (checkSender(input, rules)).signs.map((/** @type {{id: string}} */ s) => s.id);
  assert.deepEqual(ids({ number: "1401234567", channel: "call", claims: ["bfsi"] }), []);
  assert.deepEqual(ids({ number: "+92 3001234567", channel: "call", claims: ["bfsi"] }), []);
  assert.deepEqual(classifyNumber("", rules), { ok: false, reason: "field_missing", field: "number" });
  assert.equal(/** @type {any} */ (parseHeader("vm-hdfcbk-t")).prefix, "VM");
  assert.equal(/** @type {any} */ (checkSender({ number: "9876501234" }, rules)).number, "9876501234");
  assert.deepEqual(parseHeader(/** @type {any} */ (5)), { ok: false, reason: "header_invalid", field: "header" });
});

test("12-digit 91 rule and header details", () => {
  assert.equal(kindOf("923001234567"), "other_number");
  for (const sfx of ["P", "S", "T", "G"]) {
    assert.deepEqual(/** @type {any} */ (checkSender({ header: `VM-HDFCBK-${sfx}` }, rules)).meaning, rules.sender.headerSuffixes[sfx]);
  }
  const low = /** @type {any} */ (checkSender({ header: "vm-hdfcbk-p", alert: true }, rules));
  assert.deepEqual([low.header.prefix, low.header.sender, low.header.suffix], ["VM", "HDFCBK", "P"]);
  assert.deepEqual(low.signs.map((/** @type {{id: string}} */ x) => x.id), ["alert_on_promo_header"]);
  assert.equal(parseHeader("V1-HDFCBK-T").ok, false);
  assert.equal(parseHeader("VM-123456-T").ok, true);
});
