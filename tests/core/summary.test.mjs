// @ts-check
// Tests for site/js/core/summary.js (india-depth Task 6, R4.1, R4.2).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { caseSummary } from "../../site/js/core/summary.js";
const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
/** Labels a page would pass, in a made-up language, so the test sees each one is used. */
const labels = {
  date: "DATE",
  situation: "WHAT",
  deadlines: "DEADLINES as of {date}",
  refs: "REFS",
  source: "SOURCE:",
  situations: { money_lost: "Lost money" },
  deadlineNames: { rbi_zero_liability: "Tell the bank", rbi_one_time_relief: "Relief" },
  weekdays: { Monday: "Mon", Tuesday: "Tue", Thursday: "Thu", Saturday: "Sat", Sunday: "Sun" },
  sources: rules.sources,
};
const view = {
  title: "UPI fraud",
  date: "2027-01-05",
  situation: "money_lost",
  deadlines: [
    { id: "rbi_zero_liability", date: "2027-01-09", daysLeft: 2, source: "rbi_2026_167" },
    { id: "rbi_one_time_relief", date: "2027-01-04", daysLeft: -3, source: "rbi_2026_167" },
  ],
  refs: ["NCRP-31", "BANK 77"],
};
/** @type {[number, string][]} */
let asked = [];
/**
 * @param {number} n
 * @param {string} lang
 */
const days = (n, lang) => {
  asked.push([n, lang]);
  return `${n} days (${lang})`;
};
test("the summary has the title, date, what happened, each deadline with days left as of today and its source, then the refs", () => {
  asked = [];
  const r = caseSummary(view, "en", labels, days, "2027-01-07");
  assert.ok(r.ok);
  const src = rules.sources.rbi_2026_167;
  assert.equal(
    r.text,
    [
      "UPI fraud",
      "DATE: Tue, 05/01/2027",
      "WHAT: Lost money",
      "",
      "DEADLINES as of Thu, 07/01/2027:",
      "- Tell the bank: Sat, 09/01/2027 (2 days (en))",
      `  SOURCE: ${src.title.en} ${src.url}`,
      "- Relief: Mon, 04/01/2027 (-3 days (en))",
      `  SOURCE: ${src.title.en} ${src.url}`,
      "",
      "REFS:",
      "- NCRP-31",
      "- BANK 77",
    ].join("\n"),
  );
  assert.deepEqual(asked, [
    [2, "en"],
    [-3, "en"],
  ]);
});
test("the \"as of\" date is today's date with its weekday", () => {
  const later = caseSummary(view, "en", labels, days, "2027-01-10");
  assert.ok(later.ok && later.text.includes("DEADLINES as of Sun, 10/01/2027:"));
});
test("Hindi picks the Hindi source title and passes hi to the days text", () => {
  asked = [];
  const r = caseSummary(view, "hi", labels, days, "2027-01-09");
  assert.ok(r.ok);
  assert.ok(r.text.includes(rules.sources.rbi_2026_167.title.hi));
  assert.ok(!r.text.includes(rules.sources.rbi_2026_167.title.en));
  assert.deepEqual(asked.map(([, lang]) => lang), ["hi", "hi"]);
});
test("no deadlines and no refs leave those parts out; the refs are kept as typed", () => {
  const r = caseSummary({ ...view, deadlines: [], refs: [] }, "en", labels, days, "2027-01-09");
  assert.ok(r.ok);
  assert.equal(r.text, "UPI fraud\nDATE: Tue, 05/01/2027\nWHAT: Lost money");
  const odd = caseSummary({ ...view, title: "Call {date}", refs: ["{date}"] }, "en", labels, days, "2027-01-09");
  assert.ok(odd.ok && odd.text.startsWith("Call {date}\n") && odd.text.endsWith("- {date}"));
});
test("a bad today is refused", () => {
  assert.deepEqual(caseSummary(view, "en", labels, days, "2027-02-30"), { ok: false, reason: "date_invalid", field: "today" });
});
