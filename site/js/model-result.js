// @ts-check
// Results as the model sees them (moved from site-actions.js, peer-ready Task 3), so the
// page's actions and the bridge's shared reads give the same shape. No DOM, no storage.
/**
 * Prepare a result for the model: refusal codes become pack English text, source ids
 * become {title, url}.
 * @param {any} value
 * @param {any} pack
 * @returns {any}
 */
export function forModel(value, pack) {
  if (value && value.ok === false && typeof value.reason === "string" && pack.reasons[value.reason]) {
    return { ok: false, reason: pack.reasons[value.reason].en, code: value.reason, field: value.field };
  }
  const link = (/** @type {string} */ id) => (pack.sources[id] ? { title: pack.sources[id].title.en, url: pack.sources[id].url } : id);
  /** @param {any} v @param {string} [key] @returns {any} */
  const walk = (v, key) => {
    if (key === "sources" && Array.isArray(v) && v.every((x) => typeof x === "string")) return v.map(link);
    if (key === "source" && typeof v === "string") return link(v);
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(value);
}
