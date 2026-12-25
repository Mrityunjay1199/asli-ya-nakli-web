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
