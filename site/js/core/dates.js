// @ts-check
// Calendar dates as YYYY-MM-DD strings (design → Dates). Pure: no clock; today is passed in.
// Arithmetic runs on UTC midnights, so time zones and daylight saving never shift a date.

const DAY_MS = 86400000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** @typedef {{date: string, weekday: string, daysLeft: number, passed: boolean}} DateInfo */

/**
 * Parse a YYYY-MM-DD string that names a real calendar date. Returns the UTC
 * milliseconds of its midnight, or null.
 * @param {unknown} iso
 * @returns {number | null}
 */
export function parseIso(iso) {
  if (typeof iso !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return ms;
}

/**
 * Format UTC milliseconds as YYYY-MM-DD.
 * @param {number} ms
 * @returns {string}
 */
function toIso(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * The date `n` calendar days after `iso` (n may be negative).
 * @param {string} iso a valid date
 * @param {number} n
 * @returns {string}
 */
export function addDays(iso, n) {
  return toIso(/** @type {number} */ (parseIso(iso)) + n * DAY_MS);
}

/**
 * Whole days from `from` to `to` (positive when `to` is later).
 * @param {string} from a valid date
 * @param {string} to a valid date
 * @returns {number}
 */
export function daysBetween(from, to) {
  return Math.round((/** @type {number} */ (parseIso(to)) - /** @type {number} */ (parseIso(from))) / DAY_MS);
}

/**
 * English weekday name of a date.
 * @param {string} iso a valid date
 * @returns {string}
 */
export function weekday(iso) {
  return WEEKDAYS[new Date(/** @type {number} */ (parseIso(iso))).getUTCDay()];
}

/**
 * The n-th working day after `iso`, counting Monday to Saturday (K-006); `iso` itself is not counted.
 * @param {string} iso a valid date
 * @param {number} n at least 1
 * @returns {string}
 */
export function addWorkingDays(iso, n) {
  let date = iso;
  for (let counted = 0; counted < n; ) {
    date = addDays(date, 1);
    if (weekday(date) !== "Sunday") counted++;
  }
  return date;
}

/**
 * The last day of a calendar-day window that counts `iso` as day 1 (K-011).
 * @param {string} iso a valid date
 * @param {number} days window length
 * @returns {string}
 */
export function windowEnd(iso, days) {
  return addDays(iso, days - 1);
}

/**
 * A deadline date with its weekday and the days left from today.
 * @param {string} date a valid date
 * @param {string} today a valid date
 * @returns {DateInfo}
 */
export function dateInfo(date, today) {
  const daysLeft = daysBetween(today, date);
  return { date, weekday: weekday(date), daysLeft, passed: daysLeft < 0 };
}

/**
 * Format a date as "dd/mm/yy" or "dd/mm/yyyy" (the pack's draft formats).
 * @param {string} iso a valid date
 * @param {string} format "dd/mm/yy" or "dd/mm/yyyy"
 * @returns {string}
 */
export function formatDate(iso, format) {
  const [y, m, d] = iso.split("-");
  return format === "dd/mm/yy" ? `${d}/${m}/${y.slice(2)}` : `${d}/${m}/${y}`;
}
