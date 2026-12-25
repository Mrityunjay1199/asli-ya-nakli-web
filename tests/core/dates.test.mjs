// @ts-check
// Tests for site/js/core/dates.js (tasks.md → Task 4).
import assert from "node:assert/strict";
import test from "node:test";
import { addDays, addWorkingDays, dateInfo, daysBetween, parseIso, weekday, windowEnd } from "../../site/js/core/dates.js";

test("parseIso accepts real YYYY-MM-DD dates only", () => {
  assert.equal(parseIso("2026-12-31"), Date.UTC(2026, 11, 31));
  assert.equal(parseIso("2028-02-29"), Date.UTC(2028, 1, 29));
  for (const bad of ["2027-02-29", "2026-02-30", "2026-13-01", "2026-00-10", "2026-1-5", "26-01-05", "2026-01-05T00:00", " 2026-01-05", "", null, undefined, 20260105, "0050-01-01"]) {
    assert.equal(parseIso(bad), null, String(bad));
  }
});

test("addDays, daysBetween and weekday across the year end", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-01-01", -1), "2026-12-31");
  assert.equal(daysBetween("2026-12-25", "2027-01-01"), 7);
  assert.equal(daysBetween("2027-01-01", "2026-12-25"), -7);
  assert.equal(weekday("2026-12-31"), "Thursday");
  assert.equal(weekday("2027-01-03"), "Sunday");
});

test("windowEnd counts the first date as day 1", () => {
  assert.equal(windowEnd("2027-01-01", 7), "2027-01-07");
  assert.equal(windowEnd("2026-12-25", 30), "2027-01-23");
  assert.equal(windowEnd("2027-01-01", 1), "2027-01-01");
  assert.equal(windowEnd("2028-02-25", 7), "2028-03-02");
  assert.equal(windowEnd("2028-02-01", 30), "2028-03-01");
});

test("addWorkingDays counts Monday to Saturday after the given date", () => {
  assert.equal(addWorkingDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addWorkingDays("2026-12-31", 2), "2027-01-02");
  assert.equal(addWorkingDays("2026-12-31", 3), "2027-01-04");
  assert.equal(addWorkingDays("2027-01-02", 1), "2027-01-04");
  assert.equal(addWorkingDays("2027-01-03", 1), "2027-01-04");
  assert.equal(addWorkingDays("2028-02-26", 3), "2028-03-01");
});

test("dateInfo gives weekday, days left and passed", () => {
  assert.deepEqual(dateInfo("2027-01-07", "2027-01-07"), { date: "2027-01-07", weekday: "Thursday", daysLeft: 0, passed: false });
  assert.deepEqual(dateInfo("2027-01-07", "2027-01-05"), { date: "2027-01-07", weekday: "Thursday", daysLeft: 2, passed: false });
  assert.deepEqual(dateInfo("2027-01-07", "2027-01-08"), { date: "2027-01-07", weekday: "Thursday", daysLeft: -1, passed: true });
});
