// @ts-check
// Test helper: finds Banned words (requirements glossary) in Site text.
// Latin words match on \b boundaries; Devanagari words match between whitespace,
// punctuation or the ends of the string, because \b does not work on Devanagari.

const DEVANAGARI = /[\u0900-\u097F]/u;

/**
 * Escape a string for use inside a RegExp.
 * @param {string} s
 * @returns {string}
 */
function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Build one matcher per banned word.
 * @param {{en: string[], hi: string[], hinglish: string[]}} bannedWords
 * @returns {{word: string, re: RegExp}[]}
 */
export function bannedMatchers(bannedWords) {
  const words = [...bannedWords.en, ...bannedWords.hi, ...bannedWords.hinglish];
  return words.map((word) => {
    const body = escape(word).replace(/ /g, "\\s+");
    const re = DEVANAGARI.test(word)
      ? new RegExp(`(^|[\\s\\p{P}])${body}($|[\\s\\p{P}])`, "u")
      : new RegExp(`\\b${body}\\b`, "iu");
    return { word, re };
  });
}

/**
 * Return the banned words found in a text.
 * @param {string} text
 * @param {{word: string, re: RegExp}[]} matchers
 * @returns {string[]}
 */
export function findBanned(text, matchers) {
  return matchers.filter((m) => m.re.test(text)).map((m) => m.word);
}

/**
 * Collect every string under a value, with its path, skipping the given keys.
 * @param {unknown} value
 * @param {Set<string>} skipKeys
 * @param {string} [path]
 * @returns {{path: string, text: string}[]}
 */
export function collectStrings(value, skipKeys, path = "") {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => collectStrings(v, skipKeys, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => (skipKeys.has(k) ? [] : collectStrings(v, skipKeys, path ? `${path}.${k}` : k)));
  }
  return [];
}
