// @ts-check
// Case store over a Storage-like object (design → Page, K-008). Cases live under one
// key only. The storage is read on every call, so a change made in another tab counts.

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
 * Is this a well-formed stored record?
 * @param {any} data
 * @returns {data is StoreData}
 */
function valid(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    Number.isInteger(data.version) &&
    Number.isInteger(data.nextId) &&
    Array.isArray(data.cases)
  );
}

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
    const raw = this.getStorage().getItem(CASES_KEY);
    if (raw === null) return { version: 0, nextId: 1, cases: [] };
    try {
      const data = JSON.parse(raw);
      if (valid(data)) return data;
    } catch {
      // Unreadable data: start from an empty store.
    }
    return { version: 0, nextId: 1, cases: [] };
  }

  /**
   * @param {StoreData} data
   */
  write(data) {
    this.getStorage().setItem(CASES_KEY, JSON.stringify(data));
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
