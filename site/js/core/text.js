// @ts-check
// Text handling for the Checker (design → Checker API → Text, K-028).
// Pure: no DOM, no network, no clock.

/** @typedef {{norm: string, map: number[], original: string}} Normalised */
/** @typedef {{start: number, end: number}} Span */
/** @typedef {{w: string, start: number, end: number}} Token */

const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/u;
const CURLY = /[\u2018\u2019\u02BC]/u;
const NUKTA = "\u093C";
const CHANDRABINDU = "\u0901";
const ANUSVARA = "\u0902";
const WORD_CHAR = /[\p{L}\p{M}\p{N}]/u;
const DEV_DIGITS = "०१२३४५६७८९";

/**
 * Is this character a word character (Unicode letter, mark or digit)?
 * @param {string | undefined} ch
 * @returns {boolean}
 */
export function isWordChar(ch) {
  return ch !== undefined && ch !== "" && WORD_CHAR.test(ch);
}

/**
 * Does the text end with a word character (whole code point, so astral letters count)?
 * @param {string} text
 * @returns {boolean}
 */
export function endsWithWordChar(text) {
  return /[\p{L}\p{M}\p{N}]$/u.test(text);
}

/**
 * Normalise text for matching and keep a map from each normalised character back
 * to its index in the raw text, so quotes are cut from exactly what was typed.
 * Each raw code point is decomposed (NFD), so precomposed and decomposed forms match.
 * Non-strings normalise to empty text.
 * @param {unknown} text
 * @returns {Normalised}
 */
export function normalise(text) {
  const original = typeof text === "string" ? text : "";
  /** @type {string[]} */
  const out = [];
  /** @type {number[]} */
  const map = [];
  let lastWasSpace = false;
  for (let i = 0; i < original.length; ) {
    const cp = /** @type {number} */ (original.codePointAt(i));
    const raw = String.fromCodePoint(cp);
    const at = i;
    i += raw.length;
    if (ZERO_WIDTH.test(raw)) continue;
    if (raw !== "\n" && /\s/u.test(raw)) {
      if (!lastWasSpace) {
        out.push(" ");
        map.push(at);
      }
      lastWasSpace = true;
      continue;
    }
    for (let ch of raw.normalize("NFD")) {
      if (ch === NUKTA) continue;
      if (CURLY.test(ch)) ch = "'";
      else if (ch === CHANDRABINDU) ch = ANUSVARA;
      const d = DEV_DIGITS.indexOf(ch);
      if (d !== -1) ch = String(d);
      const lower = ch.toLowerCase();
      out.push(lower);
      for (let u = 0; u < lower.length; u++) map.push(at);
      lastWasSpace = false;
    }
  }
  return { norm: out.join(""), map, original };
}

/**
 * Normalise a pattern or phrase from the Rule pack (same rules as text, trimmed).
 * @param {string} pattern
 * @returns {string}
 */
export function normPattern(pattern) {
  return normalise(pattern).norm.trim();
}

/**
 * Split text into whitespace tokens with leading and trailing non-word characters
 * removed. Tokens left empty are dropped. Offsets are within `text`, plus `base`.
 * @param {string} text
 * @param {number} [base]
 * @param {number} [limit] stop after this many tokens
 * @returns {Token[]}
 */
export function tokens(text, base = 0, limit = Infinity) {
  /** @type {Token[]} */
  const out = [];
  const re = /\S+/gu;
  for (let m = re.exec(text); m && out.length < limit; m = re.exec(text)) {
    let s = m.index;
    let e = m.index + m[0].length;
    while (s < e && !isWordChar(text[s])) s++;
    while (e > s && !isWordChar(text[e - 1])) e--;
    if (e > s) out.push({ w: text.slice(s, e), start: base + s, end: base + e });
  }
  return out;
}

/**
 * The first word after a position, or "".
 * @param {string} text
 * @param {number} from
 * @returns {string}
 */
function nextWord(text, from) {
  const t = tokens(text.slice(from), 0, 1);
  return t.length ? t[0].w : "";
}

/**
 * Clause spans of normalised text. The ending character belongs to no clause.
 * @param {string} norm
 * @param {string[]} continuers words after a comma that keep the clause open
 * @returns {Span[]}
 */
export function clauses(norm, continuers) {
  /** @type {Span[]} */
  const out = [];
  let start = 0;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    let ends = false;
    if (ch === "\n" || ch === "।" || ch === "!" || ch === "?" || ch === ";") ends = true;
    else if (ch === ",") ends = !continuers.includes(nextWord(norm, i + 1));
    else if (ch === ".") {
      const rest = norm.slice(i + 1);
      ends = /^\s*$/u.test(rest) || /^\s+[^\p{Nd}\s]/u.test(rest);
    }
    if (ends) {
      out.push({ start, end: i });
      start = i + 1;
    }
  }
  out.push({ start, end: norm.length });
  return out.filter((c) => c.end > c.start && norm.slice(c.start, c.end).trim() !== "");
}

// Whole-link widening (ui-redesign Req 5.1): the trim, stop and break sets.
const LINK_TRIM = /^(?:[.,;:!?'"*_~>\u0964\u0965\u2026\u2013\u2014\u200B\u2060\uFEFF]|\p{Pe}|\p{Pf}|\p{So}|\p{Sk}|\p{Extended_Pictographic})$/u;
const LINK_STOP_EXTRA = /^(?:[<(\[{=]|\p{Ps}|\p{Pi})$/u;
const LINK_BREAK = /^(?:[\u2013\u2014\u2026\u0964\u0965\u200B\u2060\uFEFF]|\p{So}|\p{Sk}|\p{Extended_Pictographic})$/u;
/** Code points that belong to the character before them: marks, ZWJ, skin-tone modifiers. */
const CLUSTER_TAIL = /^(?:\p{M}|\u200D|[\u{1F3FB}-\u{1F3FF}])$/u;
const SPACE = /^\s$/u;
/**
 * Is this a link pattern: does it hold a character that is neither a word character
 * nor whitespace (`http://`, `www.`, `.apk`)?
 * @param {string} pattern
 * @returns {boolean}
 */
export function isLinkPattern(pattern) {
  return [...pattern].some((c) => !isWordChar(c) && !SPACE.test(c));
}
/**
 * The code point that ends at `i` (surrogate pairs read whole), with its start.
 * @param {string} text
 * @param {number} i
 * @returns {{c: string, at: number}}
 */
function codePointBefore(text, i) {
  const at = i >= 2 && /[\uDC00-\uDFFF]/u.test(text[i - 1]) && /[\uD800-\uDBFF]/u.test(text[i - 2]) ? i - 2 : i - 1;
  return { c: String.fromCodePoint(/** @type {number} */ (text.codePointAt(at))), at };
}
/**
 * Widen a link match [m0, m1) of `text` to the whole link (Req 5.1), never inside it.
 * @param {string} text
 * @param {number} m0
 * @param {number} m1 exclusive
 * @returns {{t0: number, t1: number}}
 */
function widenLink(text, m0, m1) {
  let t0 = m0;
  while (t0 > 0) {
    let k = codePointBefore(text, t0);
    while (CLUSTER_TAIL.test(k.c) && k.at > 0) k = codePointBefore(text, k.at);
    if (CLUSTER_TAIL.test(k.c) || SPACE.test(k.c) || (k.c !== "." && (LINK_TRIM.test(k.c) || LINK_STOP_EXTRA.test(k.c)))) break;
    t0 = k.at;
  }
  /** @type {number[]} cluster starts from m1 on, for the trim */
  const starts = [];
  let t1 = m1;
  while (t1 < text.length) {
    const c = String.fromCodePoint(/** @type {number} */ (text.codePointAt(t1)));
    if (!CLUSTER_TAIL.test(c)) {
      if (SPACE.test(c) || LINK_BREAK.test(c)) break;
      starts.push(t1);
    }
    t1 += c.length;
  }
  while (starts.length) {
    const at = /** @type {number} */ (starts.at(-1));
    if (!LINK_TRIM.test(String.fromCodePoint(/** @type {number} */ (text.codePointAt(at))))) break;
    t1 = at;
    starts.pop();
  }
  return { t0, t1 };
}
/**
 * Cut a quote from the original text: the matched span plus up to `around` words on
 * each side, with the matched words themselves and their offset in the quote. The
 * matched words end where the next normalised character starts (or at the end of the
 * text), so a combining mark that normalisation dropped, such as a nukta, stays inside;
 * trailing spaces, U+200B, U+2060 and U+FEFF are left out (ZWJ and ZWNJ belong to
 * the letter before them and stay). `around` should be at least 1. With `wholeToken`
 * (a link match), the matched words grow to the whole link (Req 5.1); the quote does not change.
 * @param {Normalised} n
 * @param {number} normStart
 * @param {number} normEnd exclusive
 * @param {number} [around]
 * @param {boolean} [wholeToken]
 * @returns {{quote: string, matched: string, matchedAt: number}}
 */
export function quoteWithMatch(n, normStart, normEnd, around = 4, wholeToken = false) {
  const { original, map } = n;
  if (!Number.isInteger(normStart) || !Number.isInteger(normEnd) || normStart < 0 || normStart >= normEnd || normEnd > map.length) {
    return { quote: "", matched: "", matchedAt: 0 };
  }
  const m0 = map[normStart];
  const m1 = normEnd < map.length ? map[normEnd] : original.length;
  let s = m0;
  const last = map[normEnd - 1];
  // Same end as before, so quotes do not change; with around >= 1 the word loop runs past m1.
  // A link grows from lastEnd, not m1: m1 may lie past a dropped zero-width break character.
  const lastEnd = last + String.fromCodePoint(/** @type {number} */ (original.codePointAt(last))).length;
  let e = lastEnd;
  const isSpace = (/** @type {string} */ c) => /\s/u.test(c);
  for (let k = 0; k < around; ) {
    let p = s;
    while (p > 0 && isSpace(original[p - 1])) p--;
    if (p === 0) break;
    const tokEnd = p;
    while (p > 0 && !isSpace(original[p - 1])) p--;
    s = p;
    if ([...original.slice(p, tokEnd)].some(isWordChar)) k++;
  }
  for (let k = 0; k < around; ) {
    let p = e;
    while (p < original.length && isSpace(original[p])) p++;
    if (p === original.length) break;
    const tokStart = p;
    while (p < original.length && !isSpace(original[p])) p++;
    e = p;
    if ([...original.slice(tokStart, p)].some(isWordChar)) k++;
  }
  const raw = original.slice(s, e);
  const lead = raw.length - raw.trimStart().length;
  const { t0, t1 } = wholeToken ? widenLink(original, m0, lastEnd) : { t0: m0, t1: m1 };
  return { quote: raw.trim(), matched: original.slice(t0, Math.min(t1, e)).replace(/[\s\u200B\u2060\uFEFF]+$/u, ""), matchedAt: t0 - s - lead };
}

/**
 * Cut a quote from the original text: the matched span plus up to `around` words
 * on each side. Kept as the stable API the sibling repos copy.
 * @param {Normalised} n
 * @param {number} normStart
 * @param {number} normEnd exclusive
 * @param {number} [around]
 * @returns {string}
 */
export function quote(n, normStart, normEnd, around = 4) {
  return quoteWithMatch(n, normStart, normEnd, around).quote;
}
