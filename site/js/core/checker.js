// @ts-check
// Message checker: Signs, verdict, senders and partner text (design → Checker API).
// Pure: no DOM, no network, no clock.
import { findAll } from "./match.js";
import { findLinks, onBankDomain } from "./links.js";
import { checkSender } from "./sender.js";
import { isLinkPattern, normalise, quoteWithMatch } from "./text.js";

/** @typedef {{en: string, hi: string}} Text */
/** @typedef {{id: string, severity: string, quote: string | null, matched: string | null, matchedAt: number | null, explain: Text, sources: string[], note?: Text}} Sign */
/**
 * @typedef {object} CheckResult
 * @property {true} ok
 * @property {"do_not_respond" | "be_careful" | "no_signs_found"} verdict
 * @property {Sign[]} signs
 * @property {string[]} claims
 * @property {any[]} senders
 * @property {string | null} partnerText
 * @property {Text | null} note
 */
/** @typedef {{ok: false, reason: string, field: string}} Refusal */

export const TEXT_MAX = 4000;
export const PARTNER_MAX = 140;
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
 * Is an optional field absent (null, undefined or "")?
 * @param {unknown} v
 * @returns {boolean}
 */
function absent(v) {
  return v === null || v === undefined || v === "";
}
/**
 * Claim keys whose words appear in the text as whole words (no negation: "not from the bank" still names a bank).
 * @param {import("./text.js").Normalised} n
 * @param {any} rules
 * @returns {string[]}
 */
function findClaims(n, rules) {
  return Object.entries(rules.claims)
    .filter(([, words]) => findAll(n, /** @type {string[]} */ (words), rules, { negate: false, wholeEnd: true }).length > 0)
    .map(([key]) => key);
}

/**
 * Link Signs (R3.2): a `claimWords` word, matched as claim words are, and a link whose
 * host is known and not on the entry's domain. The quote is the first such link.
 * @param {import("./text.js").Normalised} n
 * @param {any} rules
 * @returns {Sign[]}
 */
function linkSigns(n, rules) {
  /** @type {Sign[]} */
  const out = [];
  const links = findLinks(n);
  for (const s of rules.linkSigns ?? []) {
    const off = links.find((l) => l.hosts.some((h) => !onBankDomain(h, s.domain)));
    if (!off || !findAll(n, s.claimWords, rules, { negate: false, wholeEnd: true }).length) continue;
    const q = quoteWithMatch(n, off.start, off.end, 4, true);
    out.push({ id: s.id, severity: s.severity, quote: q.quote, matched: q.matched, matchedAt: q.matchedAt, explain: s.explain, sources: s.sources });
  }
  return out;
}
/**
 * Build the partner text for Nijama from pack text only (K-013): the template plus
 * an extra for each other found Sign that has one. Null without the job-offer Sign,
 * or if the text would be over 140 chars (a pack test keeps it under).
 * @param {unknown} signIds
 * @param {any} rules
 * @returns {string | null}
 */
export function partnerText(signIds, rules) {
  if (!Array.isArray(signIds)) return null;
  const p = rules.partner.nijama;
  if (!signIds.includes(p.sign)) return null;
  const extras = Object.entries(p.extra)
    .filter(([id]) => signIds.includes(id))
    .map(([, text]) => /** @type {string} */ (text));
  const out = p.template.en.replace("{extra}", extras.join(p.join));
  return out.length > PARTNER_MAX ? null : out;
}
/**
 * Every request text partnerText can produce: the template with each combination of
 * extras. The page refuses any other text to a partner (site.js consent check), because
 * the runtime sends the model's whole request.
 * @param {any} rules
 * @returns {string[]}
 */
export function partnerTexts(rules) {
  const p = rules.partner.nijama;
  const keys = Object.keys(p.extra);
  /** @type {Set<string>} */
  const out = new Set();
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    const ids = [p.sign, ...keys.filter((_, i) => mask & (2 ** i))];
    const text = partnerText(ids, rules);
    if (text) out.add(text);
  }
  return [...out];
}
/**
 * Check a message and its sender.
 * @param {{text?: unknown, number?: any, numberKind?: any, header?: any, channel?: any}} input
 * @param {any} rules
 * @returns {CheckResult | Refusal}
 */
export function checkMessage(input, rules) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return refuse("value_invalid", "text");
  const { text } = input;
  if (text === undefined || text === null) return refuse("text_empty", "text");
  if (typeof text !== "string") return refuse("value_invalid", "text");
  if (text.trim() === "") return refuse("text_empty", "text");
  if ([...text].length > TEXT_MAX) return refuse("text_too_long", "text");
  const channel = absent(input.channel) ? undefined : input.channel;
  if (channel !== undefined && !CHANNELS.has(channel)) return refuse("value_invalid", "channel");

  const n = normalise(text);
  /** @type {Sign[]} */
  const signs = [];
  for (const s of rules.signs) {
    const found = findAll(n, [...s.patterns.en, ...s.patterns.hi, ...s.patterns.hinglish], rules, {
      notWith: s.notWith,
      notWithScope: s.notWithScope,
      notWithCode: s.notWithCode,
    });
    if (!found.length) continue;
    // A wholeToken Sign shows its first link, not a phrase like "click the link" (Req 5.1).
    const links = s.wholeToken === true ? found.filter((f) => isLinkPattern(f.pattern)) : [];
    const first = (links.length ? links : found).reduce((a, b) => (b.start < a.start ? b : a));
    const q = quoteWithMatch(n, first.start, first.end, 4, links.length > 0);
    signs.push({ id: s.id, severity: s.severity, quote: q.quote, matched: q.matched, matchedAt: q.matchedAt, explain: s.explain, sources: s.sources });
  }

  signs.push(...linkSigns(n, rules));
  const claims = findClaims(n, rules);
  const alert = findAll(n, rules.alertWords, rules).length > 0;
  const shared = { channel, claims, alert };
  const number = absent(input.number) ? undefined : input.number;
  const header = absent(input.header) ? undefined : input.header;
  const numberKind = number === undefined && !absent(input.numberKind) ? input.numberKind : undefined;
  /** @type {{given: string | null, input: object}[]} */
  const asks = [];
  if (number !== undefined) asks.push({ given: number, input: { number, ...shared } });
  else if (numberKind !== undefined) asks.push({ given: null, input: { numberKind, ...shared } });
  if (header !== undefined) asks.push({ given: header, input: { header, ...shared } });

  const senders = [];
  for (const ask of asks) {
    const r = /** @type {any} */ (checkSender(ask.input, rules));
    if (!r.ok) return r;
    senders.push(r);
    for (const s of r.signs) {
      /** @type {Sign} */
      const sign = { id: s.id, severity: s.severity, quote: ask.given, matched: null, matchedAt: null, explain: s.explain, sources: s.sources };
      if (ask.given === null) sign.note = rules.notes.fromWhatYouSaid;
      signs.push(sign);
    }
  }

  const verdict = signs.some((s) => s.severity === "high") ? "do_not_respond" : signs.length ? "be_careful" : "no_signs_found";
  return {
    ok: true,
    verdict,
    signs,
    claims,
    senders,
    partnerText: partnerText(signs.map((s) => s.id), rules),
    note: verdict === "no_signs_found" ? rules.notes.noSigns : null,
  };
}
