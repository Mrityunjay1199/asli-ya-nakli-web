// @ts-check
// Tests for the partner text of checkMessage() and partnerText() (tasks.md → Task 3).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage, partnerText } from "../../site/js/core/checker.js";
import { FAMILIES } from "./fixtures/families.mjs";

const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));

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

test("partnerText() with every extra fits in 140 chars; never longer; bad input gives null", () => {
  const p = rules.partner.nijama;
  const all = /** @type {string} */ (partnerText([p.sign, ...Object.keys(p.extra)], rules));
  assert.ok(all.length <= 140, String(all.length));
  const long = { ...rules, partner: { nijama: { ...p, template: { en: `${"x".repeat(141)}{extra}` } } } };
  assert.equal(partnerText([p.sign], long), null);
  assert.equal(partnerText(["lottery_gift"], rules), null);
  assert.equal(partnerText(null, rules), null);
});
