# Design: india-depth

Follows `AGENTS.md` → Architecture (page → core → rules). Content comes from the Rule pack or `i18n.js`; nothing is copied from other entries. New behaviour goes in new modules; `app.js` (302 lines) and `main.js` (294) gain only a few lines each, and a task that would push either past 300 splits it in the same commit.

## Verified facts (25 Dec 2026, primary source)
RBI circular RBI/2025-26/28, CO.DIT.DCD.No.S81/01-71-110/2025-26, 22 April 2025, "Migration to '.bank.in' domain", https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=12837. Addressed to all commercial banks, primary (urban) co-operative banks, state co-operative banks and district central co-operative banks. Operationalises the exclusive `.bank.in` domain "to combat the increased instances of fraud in digital payments"; IDRBT (authorised by NIXI under MeitY) is the exclusive registrar; banks to migrate "not later than October 31, 2025". The circular's first paragraph names a `fin.in` domain (not used). That some banks have not moved is reported only by secondary sources, so no text claims it. Task 1 records this in `docs/research/official-facts.md` with confidence levels.

## Rule pack (R2.2, R3)
- `sources.rbi_bank_in_2025` (title en + hi, the url above, date 2025-04-22).
- `linkSigns: [{ id: "bank_link_not_bank_in", severity: "medium", claimWords: [...], domain: "bank.in", label: {en, hi}, explain: {en, hi}, sources: ["rbi_bank_in_2025"] }]`. `claims` is untouched, because `findClaims` (`checker.js` ~49) returns every key of `rules.claims` and `tests/core/checker.test.mjs` (~156) pins `["bfsi"]`. A pack test asserts `claimWords` is a subset of `claims.bfsi` and has no bare brand word.
- `label` {en, hi} on every entry of `signs`, `senderSigns` and `linkSigns`; a pack test asserts each has both languages.
- `version` and `checked` move. Strings avoid `bannedWords` (`rules.test.mjs`).

## Core (R3)
`site/js/core/links.js`: `findLinks(n)` works on the normalised text `n` of `checker.js` and returns `{ start, end, hostname }` (the hostname without a port) with offsets in `n` (so `quoteWithMatch(n, start, end, …)` in `text.js` ~224 stays correct). A regex finds tokens that start with a scheme (`http`, `https`, `hxxp`, `hxxps`) or `www.` and run to whitespace; the host of each token is read from a copy of the token where `[.]` and `(.)` become `.` and `hxxp` becomes `http`, through `new URL()` in a try block (`www.` gets `http://` prepended) after trailing text characters are trimmed (the existing `LINK_TRIM` and `widenLink` in `text.js` are reused where they fit), then lower-cased with a trailing dot removed; `null` when it cannot be parsed. `onBankDomain(hostname, domain)` is `hostname === domain || hostname.endsWith("." + domain)`. `checkMessage` loops over `rules.linkSigns` after the text Signs: with a `claimWords` hit (same word matching as claims) and a link whose host is non-null and not on the domain, it adds the Sign with the first such link as its quote. The verdict follows from `severity` already; `partnerText` ignores unknown ids; `forModel` maps `sources`; `Page.lastCheck.signIds` is built from the Signs.

## Page (R1, R2, R4)
- `index.html`: the tagline text is replaced (R1.1); a `<section id="intro">` with the "New here?" box above `#check-section`; `<section id="how-section" class="card">` as the last section of `<main>`, after `#cases-section`; a "Copy summary" button per case.
- `js/page/how.js`: builds the section from `rules.signs`, `rules.linkSigns`, `rules.senderSigns` (label, explanation, sources) and the `cannot_<n>` strings; mounted from `main.js` by one call. `i18n.js` gets `cannot_1` to `cannot_<n>` (en equal to `CANNOT_DO[i]`, hi new).
- `js/core/summary.js`: `caseSummary(caseView, lang, labels, daysText, today)` returns text; the page passes labels from `i18n.js` and `daysText` from `render.js`. `js/page/case-summary.js` holds `Page`'s page-only method `caseSummary({ id })` (reads the case with refs via `caseView(c, today, true)`, returns the text; not registered in `site-actions.js`) so `app.js` grows by one delegating line.
- Copy: the `draft-copy` path (`main.js` ~166) sets only a "copy failed" status today. New code reveals a read-only `<textarea>` with the summary and calls `select()` on failure; `tests/site/stub_element.mjs` (which already has `hidden`) gains `select()` in the same task.
- Examples: `kyc_sms` is unchanged; only its pin in `tests/page/examples.test.mjs` (~17) changes, with a K-row.

## Tests
- `tests/core/links.test.mjs`: host table (user-info trick, subdomain trick, `bank.in.example`, port, trailing dot, upper case, `www.` only, `[.]`, `(.)`, `hxxp`, punycode look-alike, a real `.bank.in` link followed by `,` `)` `!` `"` `।` or `.` (no Sign), unparseable link, link without claim word, claim word without link, `.bank.in` link, `bank.in` itself, "SBI Life", "HDFC Life", "Axis Mutual Fund", Hindi bank word); offsets point into `n`; no result contains "safe" or "genuine".
- `tests/core/checker.test.mjs` (extend; the existing `["bfsi"]` pin stays true): `be_careful` for the new Sign alone; combined with others; quote is the link; `tests/core/fixtures/families.mjs` and `tests/core/checker-partner.test.mjs` pass unchanged (regression).
- `tests/core/rules.test.mjs`: every `linkSigns` source resolves; `claimWords` rule; every sign has `label` en and hi.
- `tests/page/how.test.mjs`, `tests/page/i18n.test.mjs` (both languages for every new key; `cannot_n` equals `CANNOT_DO`), `tests/page/app.test.mjs` (limits), `tests/page/main.test.mjs` (summary copy and blocked-clipboard path; the example-button count and `EXAMPLES[1]` use stay), `tests/page/cases.test.mjs`, `tests/core/summary.test.mjs` (deadlines, "as of" date, refs, en and hi), `tests/page/examples.test.mjs` (the `kyc_sms` pin includes the new Sign).
- `tests/site/actions.test.mjs` and the bridge test of `peer-ready`: no new action or shared read returns a summary or refs; `check_message` returns the new Sign for the `kyc_sms` text; a `.bank.in` link still gets `suspicious_link` and no Bank link Sign.
- `tests/site/readme.test.mjs`: README states the link rule and its limits (R3.4 to R3.6, the addressee note, the `suspicious_link` note, unparseable links).
- Scripts: `build.sh --check`, type check, `check.sh`, `browser-check.mjs`, `console-check.mjs`, `peer-check.mjs`; after publish `headers-check.mjs`.

## Risks
| Risk | Mitigation |
|---|---|
| A real bank not on `.bank.in` gets a Sign | Severity medium; text never says fake, says nothing about whether banks moved; README limits |
| A legitimate official link inside advice ("report at https://cybercrime.gov.in if your bank account ...") gets the Sign | Medium severity and R3.6 wording limit the harm; a test row records the behaviour; README limit |
| Insurers or fund houses trigger the rule | No bare brand words; tests for SBI Life, HDFC Life, Axis Mutual Fund |
| Host tricks fool the parser | `new URL()` plus table-driven tests |
| Quote offsets wrong after normalisation | `findLinks` runs on `n`; offset test |
| New Hindi text wrong | Owner reviews (wording list); text limited to R3.6 |
| "How we decide" drifts from the pack | Generated from the pack; test lists every id and source |
| Limits differ between page and assistant | `CANNOT_DO` single source; item-by-item test |
| Refs leak to the assistant through the summary | Page-only method, not an action; tests |
| Merge conflicts with `peer-ready` | Start after its Task 9; `git pull` first; README sentences must not clash with its three-reads section |
