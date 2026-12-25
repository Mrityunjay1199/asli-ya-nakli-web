# Tasks: focused UI redesign

One task per run, one commit per task, box checked in that commit, test output in the commit body, fresh-agent review after each task (AGENTS.md → Work cycle).

- [x] 1. Matched words in the Checker
  - Files: `site/js/core/text.js`, `site/js/core/checker.js`, `tests/core/text.test.mjs`, `tests/core/checker.test.mjs`.
  - Tests: as in design → Matched words; sender Signs `null`/`null`; existing tests unchanged and passing.
  - Covers: Req 2.3.

- [x] 2. Page markup, rendering and look (one task, so no half-styled page is published)
  - Files: `site/index.html`, `site/css/site.css`, `site/css/assistant.css`, `site/js/i18n.js`, `site/js/page/render.js` (or `render-check.js`), `site/js/page/main.js`, `tests/helpers/dom.mjs`, `tests/page/*.test.mjs` (incl. new `css.test.mjs`), `scripts/contrast.mjs`, `scripts/browser-check.mjs`, `docs/STATUS.md` (wording list), `docs/DECISIONS.md`.
  - Tests and checks: as in design → Testing; `npm test`; contrast PASS; browser-check PASS at 360 and 1280 px (details closed and open) and with `--block-runtime`; `check_site.mjs` local PASS; screenshots to the owner; new strings on the wording list.
  - Covers: Req 1.1–1.5, 2.1, 2.2, 2.4, 3.1–3.4, 4.2.

- [x] 3. Final gate and publish
  - Checks: `npm test`, type check, `scripts/build.sh --check`, `check_site.mjs` local and public `Result: PASS` after the deploy, `scripts/headers-check.mjs` PASS, console-check PASS, fresh full review of the spec's commit range with HIGH and MEDIUM fixed; STATUS updated.
  - Covers: Req 4.1, 4.2.
- [x] 4. Whole link in the link Sign (D-020)
  - Files: `site/rules/in.json`, `site/js/core/text.js`, `site/js/core/checker.js`, `tests/core/checker-matched.test.mjs`, `tests/core/rules.test.mjs`, `.kiro/specs/scam-check-site/design.md` (Checker API (pure) section), `docs/DECISIONS.md`, `docs/STATUS.md` (the whole-link choice is settled by D-020).
  - Tests: as in design → Whole link; `npm test`; type check.
  - Covers: Req 5.1.
- [x] 5. First chat message in the page language (D-020)
  - Files: `site/js/i18n.js`, `site/js/page/first-message.js` (new), `site/js/page/review-dialog.js` (new), `site/site.js`, `site/js/page/main.js`, `tests/page/first-message.test.mjs` (new), `tests/helpers/page-ui.mjs` (new), `tests/page/main.test.mjs`, `tests/site/readme.test.mjs`, `README.md`, `scripts/browser-check.mjs`, `docs/STATUS.md` (wording list; remove the Hindi-greeting item from Needs owner).
  - Tests: as in design → First chat message; `npm test`; type check; browser-check PASS (also `--block-runtime`); console-check PASS; screenshot of the Hindi chat at 1280 px.
  - Covers: Req 5.2, 5.3.
- [ ] 6. Final gate for Tasks 4–5 and publish
  - Checks: as Task 3, plus a fresh full review of the Tasks 4–5 commit range with HIGH and MEDIUM fixed; STATUS updated.
  - Covers: Req 4.1, 5.1–5.3.
