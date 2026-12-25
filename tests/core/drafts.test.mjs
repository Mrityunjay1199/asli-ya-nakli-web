// @ts-check
// Tests for draftComplaint() (tasks.md → Task 5).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { formatDate } from "../../site/js/core/dates.js";
import { draftComplaint } from "../../site/js/core/drafts.js";
import { bannedMatchers, collectStrings, findBanned } from "../helpers/banned.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const banned = bannedMatchers(rules.bannedWords);
const TODAY = "2027-01-10";

/**
 * Run draftComplaint with today set.
 * @param {object} input
 * @returns {any}
 */
const draft = (input) => draftComplaint(/** @type {any} */ ({ today: TODAY, ...input }), rules);

/**
 * Run draftComplaint and assert it did not refuse.
 * @param {object} input
 * @returns {any}
 */
function ok(input) {
  const r = draft(input);
  assert.equal(r.ok, true, `${JSON.stringify(input)} refused: ${JSON.stringify(r)}`);
  return r;
}

test("formatDate gives dd/mm/yy and dd/mm/yyyy", () => {
  assert.equal(formatDate("2027-01-05", "dd/mm/yy"), "05/01/27");
  assert.equal(formatDate("2027-01-05", "dd/mm/yyyy"), "05/01/2027");
});

test("1909 draft: exact text for a 10-digit number and for a header, date as dd/mm/yy", () => {
  const num = ok({ kind: "ucc_1909", sender: "9876501234", date: "2027-01-05" });
  assert.equal(num.text, "The UCC, 9876501234, 05/01/27");
  assert.equal(num.sendTo, "1909");
  assert.equal(num.kind, "ucc_1909");
  assert.equal(num.source, "trai_ucc_faq");
  assert.deepEqual(num.note, rules.drafts.ucc_1909.note);
  assert.equal(ok({ kind: "ucc_1909", sender: " XY-OFFERS-P ", date: "2026-12-31" }).text, "The UCC, XY-OFFERS-P, 31/12/26");
});

test("the 1909 draft carries the DND note; the Chakshu draft does not", () => {
  const ucc = ok({ kind: "ucc_1909", sender: "9876501234", date: "2027-01-05" });
  assert.deepEqual(ucc.notes, [{ id: "dndUnregistered", ...rules.notes.dndUnregistered }]);
  assert.deepEqual(ok({ kind: "chakshu", summary: "Caller said my SIM will be blocked.", date: "2027-01-05" }).notes, []);
});

test("Chakshu draft holds only the given details plus the fixed format", () => {
  const withSender = ok({ kind: "chakshu", sender: "+91 98765 01234", summary: "Caller said my SIM will be blocked.", date: "2027-01-05" });
  assert.equal(withSender.text, "Suspected fraud communication received on 05/01/2027 from +91 98765 01234. Caller said my SIM will be blocked.");
  assert.equal(withSender.sendTo, "https://sancharsaathi.gov.in/sfc/");
  const noSender = ok({ kind: "chakshu", summary: "Caller asked for OTP", date: "2027-01-05", sender: "" });
  assert.equal(noSender.text, "Suspected fraud communication received on 05/01/2027. Caller asked for OTP");
  const fixed = rules.drafts.chakshu.format.replace(/\{\w+\}/gu, "");
  assert.equal(noSender.text.length, fixed.length + "05/01/2027".length + "Caller asked for OTP".length);
});

test("visitor text holding slot names stays as typed", () => {
  const r = ok({ kind: "chakshu", sender: "{summary}", summary: "He said {date} and {sender}", date: "2027-01-05" });
  assert.equal(r.text, "Suspected fraud communication received on 05/01/2027 from {summary}. He said {date} and {sender}");
  assert.equal(ok({ kind: "ucc_1909", sender: "{date}", date: "2027-01-05" }).text, "The UCC, {date}, 05/01/27");
});

test("fields a kind does not use are ignored; sender whitespace is collapsed; a 1909 sender with a comma is refused", () => {
  const base = { kind: "ucc_1909", sender: "9876501234", date: "2027-01-05" };
  for (const summary of ["a".repeat(501), 5]) assert.equal(ok({ ...base, summary }).text, "The UCC, 9876501234, 05/01/27");
  assert.equal(ok({ ...base, sender: "98765\n01234" }).text, "The UCC, 9876501234, 05/01/27");
  assert.equal(ok({ ...base, sender: "+91 98765 01234" }).text, "The UCC, +919876501234, 05/01/27");
  assert.equal(ok({ ...base, sender: "XY OFFERS" }).text, "The UCC, XY OFFERS, 05/01/27");
  for (const sender of ["a, 01/01/27", "a，b", "a،b", "a﹐b", "a‚b", "a、b", "a﹑b", "a⸴b"]) assert.deepEqual(draft({ ...base, sender }), { ok: false, reason: "value_invalid", field: "sender" }, sender);
  const ch = ok({ kind: "chakshu", sender: "XY-\tBNK", summary: "Line one\nLine two", date: "2027-01-05" });
  assert.equal(ch.text, "Suspected fraud communication received on 05/01/2027 from XY- BNK. Line one\nLine two");
  assert.equal(ok({ ...base, sender: "$& $1 $`" }).text, "The UCC, $& $1 $`, 05/01/27");
});

test("each missing required field is refused with its field", () => {
  assert.deepEqual(draft({ kind: "ucc_1909", date: "2027-01-05" }), { ok: false, reason: "field_missing", field: "sender" });
  assert.deepEqual(draft({ kind: "ucc_1909", sender: "   ", date: "2027-01-05" }), { ok: false, reason: "field_missing", field: "sender" });
  assert.deepEqual(draft({ kind: "ucc_1909", sender: "9876501234" }), { ok: false, reason: "field_missing", field: "date" });
  assert.deepEqual(draft({ kind: "chakshu", date: "2027-01-05" }), { ok: false, reason: "field_missing", field: "summary" });
  assert.deepEqual(draft({ kind: "chakshu", summary: "x", date: "" }), { ok: false, reason: "field_missing", field: "date" });
});

test("invalid and future dates are refused with field date", () => {
  for (const date of ["2027-02-30", "05/01/2027", "2027-1-5", 20270105]) {
    assert.deepEqual(draft({ kind: "ucc_1909", sender: "9876501234", date }), { ok: false, reason: "date_invalid", field: "date" }, String(date));
  }
  assert.deepEqual(draft({ kind: "chakshu", summary: "x", date: "2027-01-11" }), { ok: false, reason: "date_future", field: "date" });
  assert.deepEqual(draft({ kind: "ucc_1909", sender: "9876501234", date: "2027-01-11" }), { ok: false, reason: "date_future", field: "date" });
  assert.equal(ok({ kind: "chakshu", summary: "x", date: TODAY }).text.includes("10/01/2027"), true);
});

test("over-limit fields refused; values at the limit accepted", () => {
  assert.equal(ok({ kind: "ucc_1909", sender: "9".repeat(20), date: "2027-01-05" }).text, `The UCC, ${"9".repeat(20)}, 05/01/27`);
  assert.deepEqual(draft({ kind: "ucc_1909", sender: "9".repeat(21), date: "2027-01-05" }), { ok: false, reason: "field_too_long", field: "sender" });
  assert.ok(ok({ kind: "chakshu", summary: "a".repeat(500), date: "2027-01-05" }).text.endsWith("a".repeat(500)));
  assert.deepEqual(draft({ kind: "chakshu", summary: "a".repeat(501), date: "2027-01-05" }), { ok: false, reason: "field_too_long", field: "summary" });
  assert.deepEqual(draft({ kind: "chakshu", summary: "x", sender: "9".repeat(21), date: "2027-01-05" }), { ok: false, reason: "field_too_long", field: "sender" });
  assert.ok(ok({ kind: "chakshu", summary: "😀".repeat(500), date: "2027-01-05" }).ok);
  assert.deepEqual(draft({ kind: "chakshu", summary: "😀".repeat(501), date: "2027-01-05" }), { ok: false, reason: "field_too_long", field: "summary" });
  assert.ok(ok({ kind: "chakshu", summary: "x", sender: "9".repeat(20), date: "2027-01-05" }).text.includes(`from ${"9".repeat(20)}.`));
  assert.deepEqual(draft({ kind: "ucc_1909", sender: `${"9".repeat(20)}\n`, date: "2027-01-05" }), { ok: false, reason: "field_too_long", field: "sender" });
});

test("bad kind, input, today and field types are refused; each reason is a pack key", () => {
  const refusals = [
    [draftComplaint(/** @type {any} */ (null), rules), "kind:value_invalid"],
    [draft({ kind: "police" }), "kind:value_invalid"],
    [draft({}), "kind:value_invalid"],
    [draftComplaint({ kind: "chakshu", summary: "x", date: "2027-01-05" }, rules), "today:date_invalid"],
    [draft({ kind: "chakshu", summary: 42, date: "2027-01-05" }), "summary:value_invalid"],
    [draft({ kind: "ucc_1909", sender: ["9876501234"], date: "2027-01-05" }), "sender:value_invalid"],
  ];
  for (const [r, want] of refusals) {
    const x = /** @type {any} */ (r);
    assert.equal(`${x.field}:${x.reason}`, want);
    assert.ok(rules.reasons[x.reason].en && rules.reasons[x.reason].hi, x.reason);
  }
});

test("no Banned word in draft text or notes, and the text never says it was sent", () => {
  const drafts = [
    ok({ kind: "ucc_1909", sender: "9876501234", date: "2027-01-05" }),
    ok({ kind: "chakshu", sender: "XY-BNKALR-P", summary: "KYC block message", date: "2027-01-05" }),
    ok({ kind: "chakshu", summary: "Caller asked for OTP", date: "2027-01-05" }),
  ];
  for (const d of drafts) {
    for (const { path, text } of collectStrings(d, new Set(["kind", "sendTo", "source", "id"]))) {
      assert.deepEqual(findBanned(text, banned), [], `${path}: ${text}`);
    }
    assert.doesNotMatch(d.text, /\b(sent|submitted|filed|registered|reported)\b/iu, d.text);
    assert.match(d.note.en, /does not send/u);
  }
});
