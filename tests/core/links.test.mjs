// @ts-check
// Tests for findLinks(), onBankDomain() and the Bank link Sign (india-depth Task 2; R3.2 to R3.5, R3.7).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { checkMessage } from "../../site/js/core/checker.js";
import { findLinks, onBankDomain } from "../../site/js/core/links.js";
import { normalise } from "../../site/js/core/text.js";
const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
const ID = "bank_link_not_bank_in";
/**
 * Run the checker and assert it did not refuse.
 * @param {string} text
 * @returns {any}
 */
function check(text) {
  const r = /** @type {any} */ (checkMessage({ text }, rules));
  assert.equal(r.ok, true, `${text} refused: ${JSON.stringify(r)}`);
  return r;
}
/**
 * The Bank link Sign of a result, or undefined.
 * @param {any} r
 * @returns {any}
 */
const bankSign = (r) => r.signs.find((/** @type {{id: string}} */ s) => s.id === ID);
/** [name, message, host of the first link (or null), Sign expected, the link the Sign quotes] */
const TABLE = /** @type {[string, string, string | null, boolean, string | null][]} */ ([
  ["zero-width non-joiner before .in", "Your bank: https://sbi.bank\u200C.in/kyc", "sbi.bank.in", true, "https://sbi.bank\u200C.in/kyc"],
  ["zero-width joiner before .in", "Your bank: https://sbi.bank\u200D.in/kyc", "sbi.bank.in", true, "https://sbi.bank\u200D.in/kyc"],
  ["zero-width joiner inside the host", "Your bank: https://evil\u200D.example/kyc", "evil.example", true, "https://evil\u200D.example/kyc"],
  ["nukta inside bank (look-alike host)", "Your bank: https://x.ba\u093Cnk.in/kyc", "x.xn--bank-rej.in", true, "https://x.ba\u093Cnk.in/kyc"],
  ["power bank: any bank word counts (R3.1 as written, K-093)", "Power bank sale https://shop.example", "shop.example", true, "https://shop.example"],
  ["user-info trick", "Your bank account is on hold, verify at https://x.bank.in@evil.example now", "evil.example", true, "https://x.bank.in@evil.example"],
  ["subdomain trick", "Your bank KYC: https://sbi.bank.in.evil.example/kyc", "sbi.bank.in.evil.example", true, "https://sbi.bank.in.evil.example/kyc"],
  ["bank.in.example", "Bank notice: https://bank.in.example", "bank.in.example", true, "https://bank.in.example"],
  ["port on .bank.in", "Bank login at https://sbi.bank.in:8443/login", "sbi.bank.in", false, null],
  ["port off the domain", "Bank login at https://evil.example:8443/login", "evil.example", true, "https://evil.example:8443/login"],
  ["trailing dot in the host", "Your bank site https://sbi.bank.in./home", "sbi.bank.in", false, null],
  ["upper case", "Your BANK site HTTPS://SBI.BANK.IN/Home", "sbi.bank.in", false, null],
  ["upper case off the domain", "Your BANK site HTTPS://SBI-KYC.EXAMPLE/Home", "sbi-kyc.example", true, "HTTPS://SBI-KYC.EXAMPLE/Home"],
  ["www. only, on the domain", "Visit your bank at www.sbi.bank.in", "www.sbi.bank.in", false, null],
  ["www. only, off the domain", "Visit your bank at www.sbi-kyc.example today", "www.sbi-kyc.example", true, "www.sbi-kyc.example"],
  ["[.] reads as .", "Bank update: hxxps://evil[.]example/kyc", "evil.example", true, "hxxps://evil[.]example/kyc"],
  ["[.] on the domain", "Bank update: https://sbi[.]bank[.]in", "sbi.bank.in", false, null],
  ["(.) reads as .", "Bank update: https://evil(.)example", "evil.example", true, "https://evil(.)example"],
  ["hxxp reads as http", "Bank update: hxxp://evil.example/x", "evil.example", true, "hxxp://evil.example/x"],
  ["hxxp on the domain", "Bank update: hxxp://sbi.bank.in/x", "sbi.bank.in", false, null],
  ["punycode look-alike of bank.in", "Your bank: https://sbi.b\u0430nk.in/login", "sbi.xn--bnk-6cd.in", true, "https://sbi.b\u0430nk.in/login"],
  ["punycode under .bank.in", "Your bank: https://xn--sbi-xyz.bank.in", "xn--sbi-xyz.bank.in", false, null],
  ["real link then ,", "Your bank site is https://sbi.bank.in, please check", "sbi.bank.in", false, null],
  ["real link then )", "Your bank (https://sbi.bank.in) wrote", "sbi.bank.in", false, null],
  ["real link then !", "Your bank site https://sbi.bank.in!", "sbi.bank.in", false, null],
  ["real link then \"", "Your bank said \"https://sbi.bank.in\"", "sbi.bank.in", false, null],
  ["real link then ।", "आपके बैंक की साइट https://sbi.bank.in।", "sbi.bank.in", false, null],
  ["real link then .", "Your bank site is https://sbi.bank.in.", "sbi.bank.in", false, null],
  ["off-domain link then .", "Your bank site is https://evil.example.", "evil.example", true, "https://evil.example"],
  ["unparseable link", "Your bank: https://[bad", null, false, null],
  ["link without a claim word", "Your parcel is waiting: https://parcel.example/track", "parcel.example", false, null],
  [".bank.in link", "Your bank statement is ready at https://www.hdfc.bank.in/statement", "www.hdfc.bank.in", false, null],
  ["bank.in itself", "Read about banks at https://bank.in", "bank.in", false, null],
  ["SBI Life", "SBI Life policy renewal: https://sbilife-renew.example", "sbilife-renew.example", false, null],
  ["HDFC Life", "HDFC Life premium due, pay at https://hdfclife-pay.example", "hdfclife-pay.example", false, null],
  ["Axis Mutual Fund", "Axis Mutual Fund NAV update https://axismf-nav.example", "axismf-nav.example", false, null],
  ["Hindi bank word", "आपका बैंक खाता बंद होगा, यहाँ देखें https://kyc-update.example", "kyc-update.example", true, "https://kyc-update.example"],
  ["claim word inside the link counts", "Update now at http://bank-kyc.example", "bank-kyc.example", true, "http://bank-kyc.example"],
  ["first off-domain link is quoted", "Bank: https://sbi.bank.in then https://one.example and https://two.example", "sbi.bank.in", true, "https://one.example"],
  // Design risk row: an official link inside advice also gets the Sign; medium severity and R3.6 wording limit the harm.
  ["official link inside advice", "report at https://cybercrime.gov.in if your bank account is misused", "cybercrime.gov.in", true, "https://cybercrime.gov.in"],
]);
test("the host table: each message gives the Bank link Sign only when it should", () => {
  for (const [name, text, host, fires, link] of TABLE) {
    const links = findLinks(normalise(text));
    assert.equal(links.length > 0 ? links[0].hostname : null, host, `${name}: host`);
    const s = bankSign(check(text));
    assert.equal(Boolean(s), fires, `${name}: Sign`);
    if (!s) continue;
    assert.equal(s.matched, link, `${name}: matched`);
    assert.ok(s.quote.includes(link), `${name}: quote ${s.quote}`);
    assert.equal(s.quote.slice(s.matchedAt, s.matchedAt + s.matched.length), s.matched, `${name}: matchedAt`);
    assert.equal(s.severity, "medium");
    assert.deepEqual(s.sources, ["rbi_bank_in_2025"]);
    assert.deepEqual(s.explain, rules.linkSigns[0].explain);
  }
});
test("claim word without a link, and no claim word nor link, give no Bank link Sign", () => {
  assert.equal(bankSign(check("Your bank account will be blocked today")), undefined);
  assert.equal(bankSign(check("See you at the station at 6.")), undefined);
});
test("findLinks offsets point into the normalised text and the quote holds the link", () => {
  const text = "Dear  Customer, your BANK\u200B account: HTTPS://Evil.Example/Kyc, now";
  const n = normalise(text);
  const links = findLinks(n);
  assert.equal(links.length, 1);
  const { start, end, hostname } = links[0];
  assert.equal(n.norm.slice(start, end), "https://evil.example/kyc");
  assert.equal(hostname, "evil.example");
  assert.equal(text.slice(n.map[start], n.map[end - 1] + 1), "HTTPS://Evil.Example/Kyc");
  const s = bankSign(check(text));
  assert.equal(s.matched, "HTTPS://Evil.Example/Kyc");
  assert.ok(s.quote.includes("HTTPS://Evil.Example/Kyc"));
});
test("findLinks: link starts, trims and bad input", () => {
  /** @param {string} t */
  const spans = (t) => {
    const n = normalise(t);
    return findLinks(n).map((l) => n.norm.slice(l.start, l.end));
  };
  assert.deepEqual(spans("a http://a.example b https://b.example c hxxp://c.example d hxxps://d.example e www.e.example"),
    ["http://a.example", "https://b.example", "hxxp://c.example", "hxxps://d.example", "www.e.example"]);
  assert.deepEqual(spans("ftp://a.example a.example/x xhttps://b.example http:// www."), []);
  assert.deepEqual(spans("(see https://a.example/x?y=1);"), ["https://a.example/x?y=1"]);
  assert.deepEqual(spans("https://a.example/x… more"), ["https://a.example/x"]);
  assert.deepEqual(spans("go to www.a.example—now"), ["www.a.example"]);
  assert.deepEqual(findLinks(/** @type {any} */ (null)), []);
  assert.deepEqual(findLinks(/** @type {any} */ ({})), []);
});
test("onBankDomain: the domain itself and its subdomains only", () => {
  assert.equal(onBankDomain("bank.in", "bank.in"), true);
  assert.equal(onBankDomain("sbi.bank.in", "bank.in"), true);
  assert.equal(onBankDomain("www.sbi.bank.in", "bank.in"), true);
  for (const h of ["bank.in.example", "sbi.bank.in.evil.example", "xbank.in", "bank.com", "in"]) assert.equal(onBankDomain(h, "bank.in"), false, h);
  assert.equal(onBankDomain(null, "bank.in"), false);
  assert.equal(onBankDomain("bank.in", ""), false);
  assert.equal(onBankDomain("bank.in", undefined), false);
});
test("no result text for the table says safe or genuine", () => {
  for (const [name, text] of TABLE) {
    const r = check(text);
    const own = new Set(["quote", "matched"]);
    const site = JSON.stringify(r, (k, v) => (own.has(k) ? undefined : v));
    assert.doesNotMatch(site, /\bsafe\b|\bgenuine\b/iu, name);
  }
});
test("a zero-width break inside a link: the part before it is also judged (K-093)", () => {
  const n = normalise("Your bank: https://evil.example\u200B.bank.in");
  const [l] = findLinks(n);
  assert.deepEqual(l.hosts.sort(), ["evil.example", "evil.example.bank.in"]);
  const r = /** @type {any} */ (checkMessage({ text: "Your bank: https://evil.example\u200B.bank.in" }, rules));
  assert.ok(r.signs.some((/** @type {any} */ s) => s.id === "bank_link_not_bank_in"));
  const cut = /** @type {any} */ (checkMessage({ text: "Your bank: https://x.bank\u200B.in" }, rules));
  assert.ok(cut.signs.some((/** @type {any} */ s) => s.id === "bank_link_not_bank_in"), "an app that ends the link at the break opens x.bank");
});
test("a tab inside a link ends it (recorded limit, K-093)", () => {
  const r = /** @type {any} */ (checkMessage({ text: "Your bank: https://x.ba\tnk.in" }, rules));
  assert.ok(r.signs.some((/** @type {any} */ s) => s.id === "bank_link_not_bank_in"));
});
