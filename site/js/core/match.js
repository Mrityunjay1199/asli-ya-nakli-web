// @ts-check
// Pattern matching over normalised text (design → Checker API → Text, K-028..K-035).
// Pure: no DOM, no network, no clock.
import { clauses, endsWithWordChar, isWordChar, normPattern, tokens } from "./text.js";

/** @typedef {import("./text.js").Normalised} Normalised */
/** @typedef {import("./text.js").Span} Span */
/**
 * @typedef {object} Negations
 * @property {string[]} before
 * @property {string[]} after
 * @property {string[]} notAfterAfter
 * @property {string[]} betweenAllowed
 * @property {string[][]} pairs
 * @property {string[]} continuers
 * @property {string[]} inGap
 */
/**
 * The Rule pack fields matching reads.
 * @typedef {object} MatchRules
 * @property {Negations} negations
 * @property {string[]} codeWords
 * @property {{shortCodes: {value: string}[]}} sender
 */

const GAP = "…";
const MAX_GAP = 4;

/** @type {Map<string, string[]>} */
const PARTS = new Map();

/**
 * Split a normalised pattern into its parts around `…`.
 * @param {string} pattern
 * @returns {string[]}
 */
function parts(pattern) {
  let ps = PARTS.get(pattern);
  if (!ps) {
    ps = normPattern(pattern).split(GAP).map((p) => p.trim()).filter(Boolean);
    PARTS.set(pattern, ps);
  }
  return ps;
}

/**
 * Does `part` start at `pos` of `text`, with a word-start anchor when it starts with a word character?
 * @param {string} text
 * @param {number} pos
 * @param {string} part
 * @returns {boolean}
 */
function startsAt(text, pos, part) {
  if (!text.startsWith(part, pos)) return false;
  return !isWordChar(part[0]) || pos === 0 || !endsWithWordChar(text.slice(0, pos));
}

/**
 * Match the pattern parts at `pos`. Returns the end of the match or -1.
 * @param {string} text clause text
 * @param {number} pos
 * @param {string[]} ps
 * @param {Set<string>} inGap
 * @param {boolean} wholeEnd the last part must end at a word end (no extension)
 * @returns {number}
 */
function matchParts(text, pos, ps, inGap, wholeEnd) {
  if (!startsAt(text, pos, ps[0])) return -1;
  let end = pos + ps[0].length;
  if (ps.length === 1) {
    if (wholeEnd) return isWordChar(text[end]) ? -1 : end;
    while (isWordChar(text[end])) end++;
    return end;
  }
  if (isWordChar(text[end])) return -1;
  const after = tokens(text.slice(end), end, MAX_GAP + 1);
  for (let skip = 0; skip <= MAX_GAP && skip < after.length; skip++) {
    if (after.slice(0, skip).some((t) => inGap.has(t.w))) break;
    const next = after[skip].start;
    const rest = matchParts(text, next, ps.slice(1), inGap, wholeEnd);
    if (rest !== -1) return rest;
  }
  return -1;
}

/**
 * All matches of a pattern in a clause text, as [start, end) offsets within the text.
 * @param {string} text
 * @param {string} pattern
 * @param {Set<string>} inGap
 * @param {boolean} [wholeEnd]
 * @returns {{start: number, end: number}[]}
 */
export function findPattern(text, pattern, inGap, wholeEnd = false) {
  const ps = parts(pattern);
  if (!ps.length) return [];
  /** @type {{start: number, end: number}[]} */
  const out = [];
  for (let i = text.indexOf(ps[0]); i !== -1; i = text.indexOf(ps[0], i + 1)) {
    const end = matchParts(text, i, ps, inGap, wholeEnd);
    if (end !== -1) out.push({ start: i, end });
  }
  return out;
}

/**
 * Do the words of `phrase` appear consecutively in `words` at index `i`?
 * @param {string[]} words
 * @param {number} i
 * @param {string[]} phrase
 * @returns {boolean}
 */
function phraseAt(words, i, phrase) {
  return phrase.every((w, k) => words[i + k] === w);
}

/**
 * Index of the first token that starts at or after `pos` (tokens are sorted).
 * @param {import("./text.js").Token[]} toks
 * @param {number} pos
 * @returns {number}
 */
function firstAtOrAfter(toks, pos) {
  let lo = 0;
  let hi = toks.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (toks[mid].start < pos) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Is the match [start, end) in clause text negated (K-028 rules a, b, c)?
 * @param {string} text clause text
 * @param {number} start
 * @param {number} end
 * @param {Negations} neg
 * @param {import("./text.js").Token[]} [toks] tokens of `text`, if already computed
 * @returns {boolean}
 */
export function isNegated(text, start, end, neg, toks = tokens(text)) {
  const firstAfter = firstAtOrAfter(toks, start);
  const before = toks.slice(Math.max(0, firstAfter - 5), firstAfter).filter((t) => t.end <= start).map((t) => t.w);
  const allowed = new Set(neg.betweenAllowed.map(normPattern));
  for (const raw of neg.before) {
    const ph = normPattern(raw).split(" ");
    for (let i = 0; i + ph.length <= before.length; i++) {
      if (phraseAt(before, i, ph) && before.slice(i + ph.length).every((w) => allowed.has(w))) return true;
    }
  }
  const fromEnd = firstAtOrAfter(toks, end);
  const after = toks.slice(fromEnd, fromEnd + 12).map((t) => t.w);
  const notAfter = new Set(neg.notAfterAfter.map(normPattern));
  for (const raw of neg.after) {
    const ph = normPattern(raw).split(" ");
    for (let i = 0; i < 2; i++) {
      if (phraseAt(after, i, ph) && !notAfter.has(after[i + ph.length] ?? "")) return true;
    }
  }
  const w10 = after.slice(0, 10);
  for (const [a, b] of neg.pairs) {
    const ia = w10.indexOf(normPattern(a));
    if (ia === -1) continue;
    if (w10.slice(0, ia).some((w) => notAfter.has(w))) continue;
    if (w10.slice(ia + 1).includes(normPattern(b))) return true;
  }
  return false;
}

/**
 * Does the clause hold a code (K-028, K-030, K-031)?
 * @param {string} text clause text
 * @param {MatchRules} rules
 * @returns {boolean}
 */
export function hasCode(text, rules) {
  const short = new Set(rules.sender.shortCodes.map((c) => c.value));
  const codeWords = new Set(rules.codeWords.map(normPattern));
  const re = /[0-9]+/gu;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const run = m[0];
    if (run.length < 4 || run.length > 8 || short.has(run)) continue;
    const pre = text.slice(0, m.index);
    const post = text.slice(m.index + run.length);
    if (/[/:\-.]$/u.test(pre) || /^[/:-]/u.test(post) || /^\.[0-9]/u.test(post)) continue;
    const before = /([0-9]+) $/u.exec(pre);
    const after = /^ ([0-9]+)/u.exec(post);
    if ((before && before[1].length + run.length === 10) || (after && after[1].length + run.length === 10)) continue;
    if (/(^|[^\p{L}\p{M}\p{N}])(rs\.?|inr|रु\.?)\s?$/u.test(pre) || /₹\s?$/u.test(pre)) continue;
    if (/^\s?(rupees|rupaye|rs|रुपये|रुपए|रु)(?![\p{L}\p{M}\p{N}])/u.test(post)) continue;
    const near = [...tokens(pre).slice(-2), ...tokens(post).slice(0, 3)].map((t) => t.w);
    if (near.some((w) => codeWords.has(w))) return true;
  }
  return false;
}

/**
 * Is a `notWith` entry present in the scope text, as whole words?
 * @param {string} scope
 * @param {string[]} notWith
 * @param {Set<string>} inGap
 * @returns {boolean}
 */
export function notWithHit(scope, notWith, inGap) {
  return notWith.some((entry) => findPattern(scope, entry, inGap, true).length > 0);
}

/**
 * Find the non-negated matches of a list of patterns, clause by clause.
 * @param {Normalised} n
 * @param {string[]} patterns
 * @param {MatchRules} rules
 * @param {{notWith?: string[], notWithScope?: string, notWithCode?: boolean, negate?: boolean, wholeEnd?: boolean}} [opts]
 *   wholeEnd: a pattern must end at a word end (claim words: "bank" does not match "bankrupt")
 * @returns {{start: number, end: number, pattern: string}[]} offsets in n.norm
 */
export function findAll(n, patterns, rules, opts = {}) {
  const neg = rules.negations;
  const inGap = new Set(neg.inGap.map(normPattern));
  const negate = opts.negate ?? true;
  const notWith = opts.notWith ?? [];
  const spans = clauses(n.norm, neg.continuers.map(normPattern));
  const texts = spans.map((cl) => n.norm.slice(cl.start, cl.end));
  if (opts.notWithScope === "message" && texts.some((t) => notWithHit(t, notWith, inGap))) return [];
  /** @type {{start: number, end: number, pattern: string}[]} */
  const out = [];
  spans.forEach((cl, k) => {
    const text = texts[k];
    if (opts.notWithScope !== "message" && notWith.length && notWithHit(text, notWith, inGap)) return;
    if (opts.notWithCode && hasCode(text, rules)) return;
    const toks = tokens(text);
    for (const pattern of patterns) {
      for (const m of findPattern(text, pattern, inGap, opts.wholeEnd)) {
        if (negate && isNegated(text, m.start, m.end, neg, toks)) continue;
        out.push({ start: cl.start + m.start, end: cl.start + m.end, pattern });
      }
    }
  });
  return out;
}
