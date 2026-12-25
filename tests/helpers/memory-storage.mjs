// @ts-check
// Test helper: an in-memory Storage stand-in that records every key written.
export class MemoryStorage {
  constructor() {
    /** @type {Map<string, string>} */
    this.items = new Map();
    /** @type {Set<string>} */
    this.keysWritten = new Set();
  }

  /**
   * @param {string} key
   * @returns {string | null}
   */
  getItem(key) {
    return this.items.has(key) ? /** @type {string} */ (this.items.get(key)) : null;
  }

  /**
   * @param {string} key
   * @param {string} value
   */
  setItem(key, value) {
    this.keysWritten.add(key);
    this.items.set(key, String(value));
  }
}
