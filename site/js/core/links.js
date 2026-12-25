// @ts-check
// Links in a message and their hosts (india-depth design → Core (R3)).
// Pure: no DOM, no network, no clock.
/** @typedef {import("./text.js").Normalised} Normalised */
/** @typedef {{start: number, end: number, hostname: string | null, hosts: string[]}} Link */
// A link starts with a scheme (http, https, hxxp, hxxps) or `www.` (R3.4). The text is
// normalised, so it is already lower-case.
const LINK_START = /(?:h(?:tt|xx)ps?:\/\/|www\.)\S/gu;
// Characters that end a link inside a token, as in text.js widenLink: dashes, ellipsis,
// danda, symbols and emoji. (Zero-width breaks are gone from the normalised text; the
// host reading below handles them in the original text.)
const LINK_BREAK = /^(?:[\u2013\u2014\u2026\u0964\u0965]|\p{So}|\p{Sk}|\p{Extended_Pictographic})$/u;
/** Zero-width breaks: a browser ignores them inside a host, an SMS app may end the link there. */
const ZERO_WIDTH_BREAK = /[\u200B-\u200D\u2060\uFEFF]/u;
// Characters that can follow a link in running text and are trimmed from its end (R3.4),
// as in text.js LINK_TRIM.
const LINK_TRIM = /^(?:[.,;:!?'"*_~>\u0964\u0965\u2026]|\p{Pe}|\p{Pf})$/u;
/** A defanged dot at the end stays whole, so its bracket is not trimmed. */
const DEFANG = new Set(["[.]", "(.)"]);
const WORD_CHAR = /^[\p{L}\p{M}\p{N}]$/u;
/**
 * The end of the link that starts at `start`: up to whitespace or a break character,
 * with trailing text characters trimmed.
 * @param {string} norm
 * @param {number} start
 * @returns {number} exclusive
 */
function linkEnd(norm, start) {
  /** @type {number[]} code point starts */
  const starts = [];
  let end = start;
  while (end < norm.length) {
    const c = String.fromCodePoint(/** @type {number} */ (norm.codePointAt(end)));
    if (/\s/u.test(c) || LINK_BREAK.test(c)) break;
    starts.push(end);
    end += c.length;
  }
  while (starts.length) {
    const at = /** @type {number} */ (starts.at(-1));
    if (DEFANG.has(norm.slice(at - 2, at + 1))) break;
    if (!LINK_TRIM.test(String.fromCodePoint(/** @type {number} */ (norm.codePointAt(at))))) break;
    end = at;
    starts.pop();
  }
  return end;
}
/**
 * Read the host of a link token: `[.]` and `(.)` read as `.`, `hxxp` as `http`, `www.`
 * gets `http://` in front. Lower-case, without port, user-info or a trailing dot; IDN
 * hosts come back in their ASCII (punycode) form. Null when it cannot be parsed.
 * @param {string} token
 * @returns {string | null}
 */
function hostOf(token) {
  let t = token.replace(/\[\.\]|\(\.\)/gu, ".");
  if (/^hxxp/iu.test(t)) t = `http${t.slice(4)}`;
  if (/^www\./iu.test(t)) t = `http://${t}`;
  try {
    const host = new URL(t).hostname.toLowerCase().replace(/\.$/u, "");
    return host === "" ? null : host;
  } catch {
    return null;
  }
}
/**
 * Find the links in normalised text. Offsets are in `n.norm`, so `quoteWithMatch(n, start, end, …)` works.
 * `hostname` is read from the original text; `hosts` also holds the host before a
 * zero-width break inside the link, when there is one.
 * @param {Normalised} n
 * @returns {Link[]}
 */
export function findLinks(n) {
  const norm = n && typeof n.norm === "string" ? n.norm : "";
  /** @type {Link[]} */
  const out = [];
  LINK_START.lastIndex = 0;
  for (let m = LINK_START.exec(norm); m; m = LINK_START.exec(norm)) {
    const start = m.index;
    if (start > 0 && WORD_CHAR.test(norm[start - 1])) continue;
    const end = linkEnd(norm, start);
    LINK_START.lastIndex = Math.max(end, start + 1);
    if (end <= start) continue;
    // The host is read from the original text: normalisation drops marks such as a nukta,
    // which would turn a look-alike host into the real one.
    const o0 = n.map[start];
    const last = n.map[end - 1];
    const original = n.original.slice(o0, last + String.fromCodePoint(/** @type {number} */ (n.original.codePointAt(last))).length);
    // URL parsing refuses a joiner here; read the host again without zero-width characters.
    const hostname = hostOf(original) ?? hostOf(original.replace(new RegExp(ZERO_WIDTH_BREAK.source, "gu"), ""));
    // With a zero-width break inside, the part before it is a second reading of the host.
    const cut = original.search(ZERO_WIDTH_BREAK);
    const hosts = [...new Set([hostname, cut > 0 ? hostOf(original.slice(0, cut)) : null].filter((h) => h !== null))];
    out.push({ start, end, hostname, hosts: /** @type {string[]} */ (hosts) });
  }
  return out;
}
/**
 * Is the host the domain itself or under it (`bank.in`, `sbi.bank.in`)?
 * @param {unknown} hostname
 * @param {unknown} domain
 * @returns {boolean}
 */
export function onBankDomain(hostname, domain) {
  if (typeof hostname !== "string" || typeof domain !== "string" || domain === "") return false;
  return hostname === domain || hostname.endsWith(`.${domain}`);
}
