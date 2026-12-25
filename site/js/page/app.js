// @ts-check
// App.page: page state and operations (design → Page). The page's own forms and the
// assistant's site actions call these same methods. Operations refuse by returning
// {ok: false, reason, field}, change nothing on refusal and never move focus.
import { checkMessage } from "../core/checker.js";
import { addDays, dateInfo, weekday } from "../core/dates.js";
import { draftComplaint } from "../core/drafts.js";
import { getReportSteps } from "../core/steps.js";
import { CaseStore, StorageUnavailable } from "./cases.js";

export const TITLE_MAX = 80;
export const REFS_MAX = 5;
export const REF_MAX = 40;

/** What the site cannot do (design → Network). */
export const CANNOT_DO = [
  "Identify who owns a phone number or SMS header.",
  "File a complaint or a police report for the visitor.",
  "Recover lost money.",
  "Give legal advice.",
];

/** @typedef {{ok: false, reason: string, field: string}} Refusal */
/** @typedef {import("./cases.js").StoredDeadline} StoredDeadline */
/** @typedef {import("./cases.js").StorageLike} StorageLike */
/** @typedef {{result(r: any): void, cases(state: any): void}} View */

/** @type {View} */
const NO_VIEW = { result() {}, cases() {} };

/**
 * @param {string} reason
 * @param {string} field
 * @returns {Refusal}
 */
function refuse(reason, field) {
  return { ok: false, reason, field };
}

/**
 * Keep only the named keys of a plain input object.
 * @param {unknown} input
 * @param {string[]} keys
 * @returns {Record<string, unknown>}
 */
function pick(input, keys) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return {};
  const src = /** @type {Record<string, unknown>} */ (input);
  return Object.fromEntries(keys.filter((k) => Object.hasOwn(src, k)).map((k) => [k, src[k]]));
}

/**
 * A date with its weekday and a readable label, such as "Thu, Jan 7, 2027".
 * @param {string} iso
 * @returns {{iso: string, weekday: string, label: string}}
 */
function dayOf(iso) {
  const label = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
  return { iso, weekday: weekday(iso), label };
}

export class Page {
  /**
   * @param {{now?: () => number, storage?: () => StorageLike, view?: View, doc?: () => any}} [options]
   *   doc: the page document, read for its static links (default globalThis.document)
   */
  constructor(options = {}) {
    this.doc = options.doc ?? (() => /** @type {any} */ (globalThis).document);
    this.now = options.now ?? Date.now;
    this.store = new CaseStore(options.storage ?? (() => /** @type {StorageLike} */ (globalThis.localStorage)));
    this.view = options.view ?? NO_VIEW;
    /** @type {any} */
    this.rules = null;
    /** @type {{verdict: string, signIds: string[]} | null} */
    this.lastCheck = null;
  }

  /**
   * Give the page the Rule pack (fetched once at boot by the page script).
   * @param {any} rules
   */
  setRules(rules) {
    this.rules = rules;
  }

  /**
   * Set the renderer the page script uses (render.js).
   * @param {View} view
   */
  setView(view) {
    this.view = view;
  }

  /** @returns {any} */
  pack() {
    if (!this.rules) throw new Error("The Rule pack is not loaded yet.");
    return this.rules;
  }

  /**
   * Today in the pack's time zone (Asia/Kolkata), from the injectable clock.
   * @returns {string} YYYY-MM-DD
   */
  todayIso() {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: this.pack().timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(
      new Date(this.now()),
    );
    const get = (/** @type {string} */ type) => /** @type {{value: string}} */ (parts.find((p) => p.type === type)).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  /**
   * Run a store change; a blocked or full storage becomes a refusal.
   * @template T
   * @param {() => T} change
   * @returns {T | Refusal}
   */
  storeChange(change) {
    try {
      return change();
    } catch (e) {
      if (e instanceof StorageUnavailable) return refuse("storage_unavailable", "cases");
      throw e;
    }
  }

  /**
   * A stored case with each deadline's weekday, days left and passed worked out for today.
   * @param {import("./cases.js").StoredCase} c
   * @param {string} today
   * @param {boolean} withRefs
   * @returns {object}
   */
  caseView(c, today, withRefs) {
    const deadlines = c.deadlines.map((d) => ({ ...d, ...dateInfo(d.date, today), label: dayOf(d.date).label }));
    const day = dayOf(c.date);
    const out = { id: c.id, title: c.title, date: c.date, dateWeekday: day.weekday, dateLabel: day.label, situation: c.situation, deadlines };
    return withRefs ? { ...out, refs: c.refs } : out;
  }

  /**
   * The href of a static link on the page, or null (no page, or no such link).
   * @param {string} id
   * @returns {string | null}
   */
  link(id) {
    try {
      return this.doc()?.getElementById(id)?.getAttribute("href") ?? null;
    } catch {
      return null;
    }
  }

  /** @returns {any} plain JSON copy of the page state; case refs left out (K-008) */
  getState() {
    const rules = this.pack();
    const today = this.todayIso();
    return {
      today: { ...dayOf(today), yesterday: dayOf(addDays(today, -1)) },
      rulesVersion: rules.version,
      rulesChecked: rules.checked,
      lastCheck: this.lastCheck ? structuredClone(this.lastCheck) : null,
      cases: this.store.list().map((c) => this.caseView(c, today, false)),
      casesVersion: this.store.version(),
      cannotDo: [...CANNOT_DO],
      links: { nijama: this.link("nijama-link") },
    };
  }

  /**
   * One case with its refs, for when the visitor asks about it.
   * @param {unknown} input {id}
   */
  getCase(input) {
    const { id } = pick(input, ["id"]);
    const c = typeof id === "string" ? this.store.get(id) : undefined;
    if (!c) return refuse("case_unknown", "id");
    return { ok: true, case: this.caseView(c, this.todayIso(), true) };
  }

  /**
   * Run the Checker without touching the page.
   * @param {unknown} input {text, number, numberKind, header, channel}
   */
  checkRead(input) {
    return checkMessage(pick(input, ["text", "number", "numberKind", "header", "channel"]), this.pack());
  }

  /**
   * Run the Checker, render the result panel and remember the verdict.
   * @param {unknown} input
   */
  check(input) {
    const r = this.checkRead(input);
    if (!r.ok) return r;
    this.lastCheck = { verdict: r.verdict, signIds: r.signs.map((s) => s.id) };
    this.view.result(r);
    return r;
  }

  /**
   * Reporting steps for a situation (pure read).
   * @param {unknown} input {situation, incidentDate, bankMessageDate}
   */
  steps(input) {
    return getReportSteps({ ...pick(input, ["situation", "incidentDate", "bankMessageDate"]), today: this.todayIso() }, this.pack());
  }

  /**
   * A complaint draft (pure read).
   * @param {unknown} input {kind, sender, date, summary}
   */
  draft(input) {
    return draftComplaint({ ...pick(input, ["kind", "sender", "date", "summary"]), today: this.todayIso() }, this.pack());
  }

  /**
   * Validate and save a case with the deadlines the site computes for it.
   * @param {unknown} input {title, date, refs, situation}
   */
  saveCase(input) {
    const { title, date, refs, situation } = pick(input, ["title", "date", "refs", "situation"]);
    if (title === undefined || title === null || (typeof title === "string" && title.trim() === "")) return refuse("field_missing", "title");
    if (typeof title !== "string") return refuse("value_invalid", "title");
    if ([...title].length > TITLE_MAX) return refuse("field_too_long", "title");
    /** @type {string[]} */
    let list = [];
    if (refs !== undefined && refs !== null) {
      if (!Array.isArray(refs)) return refuse("value_invalid", "refs");
      for (const ref of refs) {
        if (typeof ref !== "string") return refuse("value_invalid", "refs");
        if ([...ref].length > REF_MAX) return refuse("field_too_long", "refs");
      }
      list = refs.map((r) => r.trim()).filter((r) => r !== "");
      if (list.length > REFS_MAX) return refuse("too_many_refs", "refs");
    }
    if (date === undefined || date === null || date === "") return refuse("field_missing", "date");
    const today = this.todayIso();
    const steps = /** @type {any} */ (getReportSteps({ situation, incidentDate: date, today }, this.pack()));
    if (!steps.ok) return steps.field === "incidentDate" ? refuse(steps.reason, "date") : steps;
    /** @type {StoredDeadline[]} */
    const deadlines = steps.steps
      .filter((/** @type {any} */ s) => s.deadline)
      .map((/** @type {any} */ s) => ({ id: s.channelId, date: s.deadline.date, rule: s.deadline.rule, source: s.deadline.source }));
    if (steps.rbi) {
      const { rbi } = steps;
      const add = (/** @type {string} */ id, /** @type {{date: string} | undefined} */ d) => d && deadlines.push({ id, date: d.date, rule: rbi.rule, source: rbi.source });
      add("rbi_zero_liability", rbi.zeroLiabilityBy);
      add("rbi_limited_liability", rbi.limitedLiabilityBy);
      add("rbi_one_time_relief", rbi.oneTimeRelief?.reportBy);
    }
    const added = this.storeChange(() =>
      this.store.add({ title: title.trim(), date: /** @type {string} */ (date), situation: /** @type {string} */ (situation), refs: list, deadlines }),
    );
    if ("ok" in added) return added;
    this.view.cases(this.getState());
    return { ok: true, case: this.caseView(added.saved, today, true), casesVersion: added.version };
  }

  /**
   * Read-only check for deleteCase, also used by the confirmation dialog.
   * @param {unknown} input {id, expectedVersion}
   */
  checkDeleteCase(input) {
    const { id, expectedVersion } = pick(input, ["id", "expectedVersion"]);
    if (expectedVersion !== this.store.version()) return refuse("cases_changed", "expectedVersion");
    const c = typeof id === "string" ? this.store.get(id) : undefined;
    if (!c) return refuse("case_unknown", "id");
    return { ok: true, case: this.caseView(c, this.todayIso(), true) };
  }

  /**
   * Delete one case after the check passes.
   * @param {unknown} input {id, expectedVersion}
   */
  deleteCase(input) {
    const check = this.checkDeleteCase(input);
    if (!check.ok) return check;
    const casesVersion = this.storeChange(() => this.store.remove(/** @type {any} */ (check).case.id));
    if (typeof casesVersion !== "number") return casesVersion;
    this.view.cases(this.getState());
    return { ok: true, deleted: /** @type {any} */ (check).case.id, casesVersion };
  }

  /**
   * Delete every case (page-only button; no site action).
   * @param {unknown} input {expectedVersion}
   */
  deleteAllCases(input) {
    const { expectedVersion } = pick(input, ["expectedVersion"]);
    if (expectedVersion !== this.store.version()) return refuse("cases_changed", "expectedVersion");
    const casesVersion = this.storeChange(() => this.store.clear());
    if (typeof casesVersion !== "number") return casesVersion;
    this.view.cases(this.getState());
    return { ok: true, casesVersion };
  }
}

/** The one page object the page script and site-actions.js share. */
export const App = { page: new Page() };
