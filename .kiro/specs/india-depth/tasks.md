# Tasks: india-depth

Start only after `peer-ready` Task 9 is pushed. Each task: one commit, box checked in it, tests run, then a fresh-agent review (AGENTS.md).

- [x] 0. Record the decision
  - Files: `docs/DECISIONS.md`, `docs/STATUS.md`.
  - Done when: after `git pull`, the next free D-entry (read `docs/DECISIONS.md` after `git pull`; D-025 was the latest when this spec was reviewed) records the owner's request of 25 Dec 2026 (items 1 to 4; ideas only, nothing copied; `fin.in`, shorteners and a demo companion site left out), and K-rows record: link rule in its own `linkSigns` array with bank-only words and `claims` untouched; one link rule backed by the RBI circular; Sign severity `medium`, never "fake", says nothing about whether banks moved; the `kyc_sms` pin change; `CANNOT_DO` stays the single limits source on the page and in `get_desk_state`; summary is page-only. STATUS names this spec as active.
  - Requirements: all (record).

- [x] 1. Facts and Rule pack
  - Files: `docs/research/official-facts.md`, `site/rules/in.json`, `tests/core/rules.test.mjs`, `tests/core/checker.test.mjs` (confirm the `["bfsi"]` pin still holds).
  - Done when: the verified facts of the design are in `official-facts.md` with their confidence; the pack has `sources.rbi_bank_in_2025`, `linkSigns` (text limited to R3.6; `claims` untouched), a `label` en + hi on every Sign, `version` and `checked` updated; the rules tests pass (R3.1, R2.2); every new Hindi text is on the wording list.
  - Requirements: R2.2, R3.1, R3.6.

- [x] 2. Link check in the Checker
  - Files: `site/js/core/links.js`, `site/js/core/checker.js`, `tests/core/links.test.mjs`, `tests/core/checker.test.mjs`; regression runs of `tests/core/fixtures/families.mjs` and `tests/core/checker-partner.test.mjs` unchanged.
  - Done when: R3.2 to R3.5 and R3.7 hold, proved by the table-driven tests of the design (every case of R3.3, SBI Life, HDFC Life and Axis Mutual Fund give no Sign); `findLinks` returns offsets in the normalised text and a test shows the quote; no output says safe or genuine.
  - Requirements: R3.2 to R3.5, R3.7.

- [x] 3. The Sign on the page and through the assistant
  - Files: `tests/page/examples.test.mjs` (the `kyc_sms` pin, with a K-row), `tests/page/main.test.mjs` (example-button count and `EXAMPLES[1]` stay), `tests/site/actions.test.mjs`, `site/js/i18n.js` only if the result panel needs a string.
  - Done when: the new Sign is added after the text Signs and before the sender Signs, so the `kyc_sms` pin becomes `["kyc_block","suspicious_link","bank_link_not_bank_in","alert_on_promo_header"]`; the `kyc_sms` example shows the new Sign with the quoted link and its source on the page and through `check_message`; a `.bank.in` link still gets `suspicious_link` and no Bank link Sign.
  - Requirements: R1.2, R3.5, R3.7.

- [x] 4. "How we decide"
  - Files: `site/index.html`, `site/js/page/how.js`, `site/js/page/main.js`, `site/js/i18n.js` (`cannot_<n>`), `site/css/site.css`, `tests/page/how.test.mjs`, `tests/page/i18n.test.mjs`, `tests/page/app.test.mjs`.
  - Done when: R2.1, R2.3 and R2.4 hold (`CANNOT_DO` compared item by item); works with the assistant absent; `browser-check.mjs` passes on desktop and 390 px; screenshot for the owner.
  - Also: `main.js` stays at or under 300 lines (split in this commit if not).
  - Requirements: R2.1, R2.3, R2.4.

- [x] 5. First-impression text
  - Files: `site/index.html`, `site/js/i18n.js`, `site/css/site.css`, `tests/page/i18n.test.mjs`, `tests/page/main.test.mjs`.
  - Done when: R1.1 and R1.3 hold (the tagline is replaced, not duplicated); the sentence and the "New here?" box show in both languages; screenshot for the owner; no wording copied from other entries.
  - Also: `main.js` stays at or under 300 lines.
  - Requirements: R1.1, R1.3.

- [x] 6. Case summary
  - Files: `site/js/core/summary.js`, `site/js/page/case-summary.js`, `site/js/page/app.js` (one delegating line), `site/js/page/render-cases.js`, `site/js/page/main.js`, `site/js/i18n.js`, `tests/site/stub_element.mjs` (`select()` stub), `tests/core/summary.test.mjs`, `tests/page/cases.test.mjs`, `tests/page/main.test.mjs`, `tests/site/actions.test.mjs`.
  - Done when: R4.1 to R4.3 hold; the summary has the "as of" date; the blocked-clipboard path shows a selected text box (test); refs are in the summary and in no `getState`, new action or shared read (tests); `app.js` (302 lines now) is split in this commit by moving a coherent part into its own module, and `main.js` stays at or under 300 lines.
  - Requirements: R4.

- [ ] 7. README, submission text and wording list
  - Files: `README.md`, `docs/submission.md`, `docs/STATUS.md`, `tests/site/readme.test.mjs`.
  - Done when: the README describes the link rule with its limits (addressee banks, `suspicious_link` still applies, unparseable links, `bank.in` itself, and that an official link inside advice in a message that names a bank also gets the Sign) and "How we decide", without clashing with `peer-ready`'s three-reads section; `docs/submission.md` mentions them; every new or changed string, including the new Sign's Hindi text, is on the wording list; nothing is submitted.
  - Requirements: R3 (docs), wording.

- [ ] 8. Final gate and publish
  - Files: `docs/STATUS.md`, records as the repo uses.
  - Done when: full `npm test`, type check, `build.sh --check`, `check.sh`, `browser-check.mjs`, `console-check.mjs`, `peer-check.mjs` pass; a fresh full review of the spec's commit range has no HIGH or MEDIUM finding; pushed; Pages updated; `headers-check.mjs` and `check_partner.mjs` on the public URL pass; the owner's items are in `docs/STATUS.md` → Needs owner.
  - Requirements: all.
