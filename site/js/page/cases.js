// @ts-check
// Case store over a Storage-like object (design → Page, K-008). Cases live under one
// key only. The storage is read on every call, so a change made in another tab counts.
import { parseIso } from "../core/dates.js";

export const CASES_KEY = "asli-ya-nakli.cases.v1";

/** @typedef {{id: string, date: string, rule: string, source: string}} StoredDeadline */
/**
 * @typedef {object} StoredCase
 * @property {string} id
 * @property {string} title
 * @property {string} date
 * @property {string} situation
 * @property {string[]} refs
 * @property {StoredDeadline[]} deadlines
 */
/** @typedef {{version: number, nextId: number, cases: StoredCase[]}} StoreData */
/** @typedef {{getItem(key: string): string | null, setItem(key: string, value: string): void}} StorageLike */

/**
 * Is this a well-formed stored record (cases checked one by one in `cleanCase`)?
 * @param {any} data
 * @returns {data is StoreData}
 */
function valid(data) {
  return data !== null && typeof data === "object" && Number.isInteger(data.version) && Number.isInteger(data.nextId) && Array.isArray(data.cases);
}

/**
 * Is this a well-formed stored case? Malformed ones (edited by hand, or from a
 * future version) are skipped so they cannot break every read.
 * @param {any} c
 * @returns {c is StoredCase}
 */
function cleanCase(c) {
  const str = (/** @type {unknown} */ v) => typeof v === "string";
  return (
    c !== null &&
    typeof c === "object" &&
    str(c.id) &&
    str(c.title) &&
    str(c.situation) &&
    str(c.date) &&
    parseIso(c.date) !== null &&
    Array.isArray(c.refs) &&
    c.refs.every(str) &&
    Array.isArray(c.deadlines) &&
    c.deadlines.every((/** @type {any} */ d) => d && str(d.id) && parseIso(d.date) !== null && str(d.rule) && str(d.source))
  );
}

/** Thrown by `write` when the storage refuses the data (blocked or full). */
export class StorageUnavailable extends Error {}

export class CaseStore {
  /**
   * @param {() => StorageLike} getStorage called on each use, so the page can pass
   *   `() => globalThis.localStorage` and loading under Node still works
   */
  constructor(getStorage) {
    this.getStorage = getStorage;
  }

  /**
   * Read the stored data. Missing or unreadable data reads as an empty store.
   * @returns {StoreData}
   */
  read() {
    try {
      const raw = this.getStorage().getItem(CASES_KEY);
      const data = raw === null ? null : JSON.parse(raw);
      if (valid(data)) return { ...data, cases: data.cases.filter(cleanCase) };
    } catch {
      // Blocked storage or unreadable data: read as an empty store.
    }
    return { version: 0, nextId: 1, cases: [] };
  }

  /**
   * @param {StoreData} data
   * @throws {StorageUnavailable} when the storage is blocked or full
   */
  write(data) {
    try {
      this.getStorage().setItem(CASES_KEY, JSON.stringify(data));
    } catch (e) {
      throw new StorageUnavailable(String(e));
    }
  }

  /**
   * Can the storage be read now? A blocked storage throws on read; a full one is
   * found only by `write`.
   * @returns {boolean}
   */
  readable() {
    try {
      this.getStorage().getItem(CASES_KEY);
      return true;
    } catch {
      return false;
    }
  }

  /** @returns {number} */
  version() {
    return this.read().version;
  }

  /** @returns {StoredCase[]} copies */
  list() {
    return structuredClone(this.read().cases);
  }

  /**
   * @param {string} id
   * @returns {StoredCase | undefined} a copy
   */
  get(id) {
    const c = this.read().cases.find((x) => x.id === id);
    return c ? structuredClone(c) : undefined;
  }

  /**
   * Add a case and bump the version.
   * @param {Omit<StoredCase, "id">} fields
   * @returns {{saved: StoredCase, version: number}}
   */
  add(fields) {
    const data = this.read();
    const saved = { id: `case-${data.nextId}`, ...structuredClone(fields) };
    const next = { version: data.version + 1, nextId: data.nextId + 1, cases: [...data.cases, saved] };
    this.write(next);
    return { saved: structuredClone(saved), version: next.version };
  }

  /**
   * Remove one case (the caller checked it exists) and bump the version.
   * @param {string} id
   * @returns {number} the new version
   */
  remove(id) {
    const data = this.read();
    const next = { ...data, version: data.version + 1, cases: data.cases.filter((c) => c.id !== id) };
    this.write(next);
    return next.version;
  }

  /**
   * Remove every case and bump the version.
   * @returns {number} the new version
   */
  clear() {
    const data = this.read();
    const next = { ...data, version: data.version + 1, cases: [] };
    this.write(next);
    return next.version;
  }
}
