# Tasks: peer-ready

Start only after `ui-redesign` Task 6 is pushed. Each task: one commit, box checked in it, tests run, then a fresh-agent review (AGENTS.md).

- [ ] 0. Record the decision
  - Files: `docs/DECISIONS.md`, `docs/STATUS.md`.
  - Done when: after `git pull`, D-021 (owner chat 25 Dec 2026: examples, shared reads, discoverability; Owed declined by Kiro with the reason of this spec, owner may reverse) and K-rows for these choices are added: bridge shares three reads and supersedes K-014; reads run `Page` methods with throwing storage; examples are invented and pinned; Owed not added. STATUS names this spec as active and lists the owner items below.
  - Requirements: all (record).

- [ ] 1. Examples data and pins
  - Files: `site/js/page/examples.js`, `site/js/i18n.js` (labels, en + hi), `tests/page/examples.test.mjs`.
  - Done when: the 5 examples of R1.3 exist, are invented (R1.4), each verdict and sign ids pinned by a test against the real Rule pack (R1.5), labels exist in both languages, no copy says safe.
  - Requirements: R1.3, R1.4, R1.5.

- [ ] 2. Examples on the page
  - Files: `site/index.html` (examples container, `tabindex="-1"` on `#check-result`), `site/js/page/main.js`, `site/css/site.css`, `site/js/i18n.js` (`assistant_keyless`), `tests/page/main.test.mjs`, `tests/page/i18n.test.mjs`.
  - Done when: a click fills, checks and puts focus on the result (R1.2); the sentence of R1.6 shows in both languages; the page works with the assistant absent (R1.7); `scripts/browser-check.mjs` and `scripts/console-check.mjs` pass on desktop and at 390 px width; screenshots are in the hand-over for the owner.
  - Requirements: R1.1, R1.2, R1.6, R1.7.

- [ ] 3. Move `forModel` and the action schemas into shared modules
  - Files: `site/js/model-result.js`, `site/js/action-schemas.js`, `site/site-actions.js`, `tests/site/actions.test.mjs`.
  - Done when: schemas are functions of the pack with a date-hint parameter; no behaviour change for the page's actions (the page keeps its own date-hint wording); the existing action tests pass unchanged; `site-actions.js` imports both modules.
  - Requirements: R2.1, R2.5 (groundwork).

- [ ] 4a. Shared reads through the bridge **(needs owner: decision D)**
  - Files: `site/bridge/bridge-actions.js`, `jsconfig.json`, `README.md` (replace "This site shares none"), `tests/site/bridge.test.mjs`, `tests/site/readme.test.mjs` (replace the "shares none" and "no bridge-actions.js" assertions), `.kiro/specs/scam-check-site/design.md` (the two "shares no actions" lines), `docs/DECISIONS.md` (K-row superseding K-014).
  - Done when: R2.1 to R2.5 hold, proved by the tests of the design; `scripts/build.sh --check` is clean and regenerated files are committed, never edited by hand; `npm test` and the type check pass with no stale "shares none" left (`grep -rn "shares none\|shares no\|No action is shared\|Share no actions" README.md tests .kiro/specs docs` is empty, except the K-014 row in `docs/DECISIONS.md`, which stays as history and is explained by the new row that supersedes it (`scam-check-site/design.md` line 38 and line 223 are edited)).
  - Requirements: R2.1 to R2.5, R3.1 (replacement part).

- [ ] 4b. Caller paragraph in the network
  - Files: `site/asli_ya_nakli.hocon` (and the files `build.sh` regenerates), `tests/site/network.test.mjs`.
  - Done when: R2.6 holds; `scripts/build.sh --check` before and after shows no new warning and the instruction size is reported in the commit body; the paragraph names no tool the caller lacks and says to ignore the desk-state date rule and the `partner_rules` link rule when called by another site (`site/asli_ya_nakli.hocon` lines 54 and 90 to 91 name `website_get_desk_state`); a test asserts both, and the K-054 grounding lines that `tests/site/network.test.mjs` pins stay intact when trimming.
  - Requirements: R2.6.

- [ ] 5. Prove a real call in a browser
  - Files: `scripts/peer-check.mjs`, `docs/research/peer-check.md`.
  - Done when: R2.7 holds on two local origins (catalog is exactly the three reads, results equal the page's own for inputs with explicit dates) and `scripts/check.sh` ends in PASS; output saved in `docs/research/peer-check.md`.
  - Requirements: R2.7.

- [ ] 6. README section, submission text and wording list
  - Files: `README.md`, `docs/submission.md`, `docs/STATUS.md`, `tests/site/readme.test.mjs`.
  - Done when: R3.1 (new section) and R3.2 are written; a README test fails without the new section; every new or changed string is on the wording list (R3.3); nothing is submitted.
  - Requirements: R3.1 to R3.3.

- [ ] 7. Final gate and publish
  - Files: `docs/research/peer-check.md` (public result), `docs/STATUS.md`, `docs/progress` records as the repo uses.
  - Done when: full `npm test`, type check, `build.sh --check`, `check.sh`, `browser-check.mjs`, `console-check.mjs`, `peer-check.mjs` pass; a fresh full review of the spec's commit range has no HIGH or MEDIUM finding; pushed; Pages is updated; `headers-check.mjs` and `check_partner.mjs` on the public URL pass.
  - Requirements: all.
