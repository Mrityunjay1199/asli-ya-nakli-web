// @ts-check
// Sender check: phone number classes and SMS headers (design → Checker API, K-016..K-020).
// Pure: no DOM, no network, no clock.

/** @typedef {{en: string, hi: string}} Text */
/** @typedef {{id: string, severity: string, explain: Text, sources: string[]}} SenderSign */
/**
 * @typedef {object} SenderResult
 * @property {true} ok
 * @property {string} kind
 * @property {Text} meaning
 * @property {string} source
 * @property {SenderSign[]} signs
 * @property {Text} cannotTellOwner
 * @property {string} [number]
 * @property {{prefix: string, sender: string, suffix: string | null, suffixMeaning: Text}} [header]
 * @property {string} [lookup]
 */
/** @typedef {{ok: false, reason: string, field: string}} Refusal */

export const NUMBER_MAX = 20;
export const HEADER_MAX = 15;
const KINDS = new Set(["ten_digit"]);
const CHANNELS = new Set(["call", "sms", "whatsapp"]);

/**
 * @param {string} reason
 * @param {string} field
 * @returns {Refusal}
 */
function refuse(reason, field) {
  return { ok: false, reason, field };
}

/**
 * Find a sender Sign definition in the pack.
 * @param {any} rules
 * @param {string} id
 * @returns {SenderSign}
 */
function senderSign(rules, id) {
  const s = rules.senderSigns.find((/** @type {{id: string}} */ x) => x.id === id);
  return { id: s.id, severity: s.severity, explain: s.explain, sources: s.sources };
}

/**
 * Classify a phone number as written (K-020).
 * @param {string} raw
 * @param {any} rules
 * @returns {{ok: true, kind: string, national: string} | Refusal}
 */
export function classifyNumber(raw, rules) {
  if (typeof raw !== "string") return refuse("number_invalid", "number");
  if (raw.trim() === "") return refuse("field_missing", "number");
  if (raw.length > NUMBER_MAX) return refuse("number_too_long", "number");
  const stripped = raw.replace(/[०-९]/gu, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/[\s\-().]/gu, "");
  if (!/^\+?\d+$/u.test(stripped)) return refuse("number_invalid", "number");
  let digits = stripped;
  let national;
  let prefixed = false;
  if (digits.startsWith("+") || digits.startsWith("00")) {
    const rest = digits.startsWith("+") ? digits.slice(1) : digits.slice(2);
    if (rest === "" || rest.startsWith("0")) return refuse("number_invalid", "number");
    if (!rest.startsWith("91")) return { ok: true, kind: "international", national: rest };
    national = rest.slice(2);
    if (national.startsWith("0")) national = national.slice(1);
    if (national === "") return refuse("number_invalid", "number");
    prefixed = true;
  } else if (digits.length === 12 && digits.startsWith("91")) {
    national = digits.slice(2);
    prefixed = true;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    national = digits.slice(1);
    prefixed = true;
  } else {
    national = digits;
  }
  const shortCodes = rules.sender.shortCodes.map((/** @type {{value: string}} */ c) => c.value);
  if (shortCodes.includes(national)) return { ok: true, kind: "short_code", national };
  const len = rules.sender.tenDigit.digits;
  if (national.length === len) {
    for (const s of rules.sender.series) {
      if (national.startsWith(s.prefix)) return { ok: true, kind: s.id, national };
    }
  }
  if (national.startsWith("1800")) return { ok: true, kind: "other_number", national };
  if (national.length === len && (prefixed || !/^[01]/u.test(national))) return { ok: true, kind: "ten_digit", national };
  return { ok: true, kind: "other_number", national };
}

/**
 * Meaning and source of a number class.
 * @param {string} kind
 * @param {string} national
 * @param {any} rules
 * @returns {{meaning: Text, source: string}}
 */
function numberMeaning(kind, national, rules) {
  const series = rules.sender.series.find((/** @type {{id: string}} */ s) => s.id === kind);
  if (series) return { meaning: series.meaning, source: series.source };
  if (kind === "short_code") {
    const c = rules.sender.shortCodes.find((/** @type {{value: string}} */ x) => x.value === national);
    return { meaning: c.meaning, source: c.source };
  }
  if (kind === "ten_digit") return { meaning: rules.sender.tenDigit.meaning, source: rules.sender.tenDigit.sources[0] };
  if (kind === "international") return { meaning: rules.sender.international.meaning, source: rules.sender.international.source };
  return { meaning: rules.sender.otherNumber.meaning, source: rules.sender.otherNumber.source };
}

/**
 * Parse an SMS header in the XY-ABCDEF-S or XY-ABCDEF form.
 * @param {string} raw
 * @returns {{ok: true, prefix: string, sender: string, suffix: string | null} | Refusal}
 */
export function parseHeader(raw) {
  if (typeof raw !== "string") return refuse("header_invalid", "header");
  if (raw.trim() === "") return refuse("field_missing", "header");
  if (raw.length > HEADER_MAX) return refuse("header_too_long", "header");
  const m = /^([A-Za-z]{2})-([A-Za-z0-9]{6})(?:-([PSTGpstg]))?$/u.exec(raw.trim());
  if (!m) return refuse("header_invalid", "header");
  return { ok: true, prefix: m[1].toUpperCase(), sender: m[2].toUpperCase(), suffix: m[3] ? m[3].toUpperCase() : null };
}

/**
 * Check one sender: a number, an SMS header, or a described number kind.
 * @param {{number?: string | null, header?: string | null, numberKind?: string | null, channel?: string | null, claims?: unknown, alert?: boolean}} input
 * @param {any} rules
 * @returns {SenderResult | Refusal}
 */
export function checkSender(input, rules) {
  if (input === null || typeof input !== "object") return refuse("sender_missing", "number");
  /** @type {{number?: string, header?: string, numberKind?: string, channel?: string, claims?: unknown, alert?: boolean}} */
  const inp = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== null && v !== undefined && v !== ""));
  const given = ["number", "header", "numberKind"].filter((k) => inp[/** @type {"number"} */ (k)] !== undefined);
  if (given.length === 0) return refuse("sender_missing", "number");
  if (given.length > 1) return refuse("sender_one_only", given[1]);
  if (inp.channel !== undefined && !CHANNELS.has(inp.channel)) return refuse("value_invalid", "channel");
  const claims = Array.isArray(inp.claims) ? inp.claims : [];
  /** @type {SenderSign[]} */
  const signs = [];
  const base = { ok: /** @type {true} */ (true), cannotTellOwner: rules.sender.cannotTellOwner };

  if (inp.header !== undefined) {
    const h = parseHeader(inp.header);
    if (!h.ok) return h;
    const sfx = rules.sender.headerSuffixes;
    if (h.suffix === "P" && inp.alert) signs.push(senderSign(rules, "alert_on_promo_header"));
    return {
      ...base,
      kind: "header",
      meaning: h.suffix ? sfx[h.suffix] : sfx.none,
      source: sfx.source,
      header: { prefix: h.prefix, sender: h.sender, suffix: h.suffix, suffixMeaning: h.suffix ? sfx[h.suffix] : sfx.none },
      lookup: rules.sender.headerLookup.url,
      signs,
    };
  }

  /** @type {string} */
  let kind;
  /** @type {string} */
  let national = "";
  if (inp.numberKind !== undefined) {
    if (!KINDS.has(inp.numberKind)) return refuse("value_invalid", "numberKind");
    kind = inp.numberKind;
  } else {
    const c = classifyNumber(/** @type {string} */ (inp.number), rules);
    if (!c.ok) return c;
    kind = c.kind;
    national = c.national;
  }
  if (inp.channel === "call" && claims.includes("bfsi") && kind === "ten_digit") signs.push(senderSign(rules, "bfsi_not_1600"));
  const { meaning, source } = numberMeaning(kind, national, rules);
  /** @type {SenderResult} */
  const result = { ...base, kind, meaning, source, signs };
  if (inp.number !== undefined) result.number = inp.number;
  return result;
}
