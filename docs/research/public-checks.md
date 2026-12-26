# Public checks
Each run checks the published site, https://mrityunjay1199.github.io/asli-ya-nakli-web/, after GitHub Pages served the commit named. Commands from the repo root.
## 26 Dec 2026, commit 70d153a (final check before submission; Codex review fixes K-098, K-099)
| Check | Command | Result |
|---|---|---|
| Stage 1 conformance | `node conformance/check_site.mjs https://mrityunjay1199.github.io/asli-ya-nakli-web/` (challenge repo at 3655714, no key) | PASS, 26 PASS lines; the real model request was skipped (no key) |
| Headers | `node scripts/headers-check.mjs` | 81 files checked, 0 failed, PASS |
| Callable by other sites | `check_partner.mjs .../asli_ya_nakli` | OK |
| Nijama partner | `check_partner.mjs https://nijama.tnjobs.site/nijama --origin https://mrityunjay1199.github.io` | OK |
| Shared reads in a browser | `node scripts/peer-check.mjs https://mrityunjay1199.github.io/asli-ya-nakli-web/` | PASS: catalog is exactly check_message, draft_complaint, get_report_steps, and each equals the page's own result |
| Runtime copy | `diff -r site/runtime <challenge>/skills/agentify-website/runtime` | identical |
| Repo | `npm test`; `tsc -p jsconfig.json`; `scripts/build.sh --check` | 296 pass; clean; up to date |
| Live model (Vertex Gemini 3.5 Flash-Lite, on the PC, local site) | `scripts/live-check-vertex.sh --allow-partner --approve-dialogs` with a job offer and a save | Job offer: the Nijama card showed exactly the Rule pack partner text, Nijama answered; save: the "Save this case?" dialog, then saved |

## 25 Dec 2026, commit 631d0b0 (peer-ready and india-depth published)
| Check | Command | Result |
|---|---|---|
| Headers (status 200 and `Access-Control-Allow-Origin: *` on every file) | `node scripts/headers-check.mjs` | 81 files checked, 0 failed, Result: PASS |
| Layout, text size, tap targets, examples, first chat message (360, 390, 1000, 1200, 1280 px; en and hi) | `node scripts/browser-check.mjs <url>` | Result: PASS |
| Challenge conformance (scripted model) | `node ~/Personal/hackathons/agentic-web/conformance/check_site.mjs <url> --scripted-only` | Result: PASS (26 PASS; no real model request) |
| Another origin calls the three shared reads | `node scripts/peer-check.mjs <url>` | Result: PASS |
| This site as a partner | `check_partner.mjs <url>asli_ya_nakli` | OK: can be called from other sites |
| Nijama as a partner | `check_partner.mjs https://nijama.tnjobs.site/nijama` | OK: can be called from other sites |
| KYC SMS example shows the bank-link Sign; "How we decide" has 15 rules | headless Chrome on the public page | yes; yes |
Not verified: a real model request on the public page (the conformance check is scripted only).
## 25 Dec 2026, commit 169d330 (Task 13 preparation, docs only)
GitHub Pages run for 169d330 finished with success; `agent-manifest.json` returned 200, and `js/i18n.js`, `agent-manifest.json`, `index.html` and `rules/in.json` on the public site have the same SHA-1 as the local files.
| Check | Command | Result |
|---|---|---|
| Headers (status 200 and `Access-Control-Allow-Origin: *` on every file) | `node scripts/headers-check.mjs` | 81 files checked, 0 failed, Result: PASS |
| Layout, text size, tap targets, examples, first chat message (360, 390, 1000, 1200, 1280 px; en and hi) | `node scripts/browser-check.mjs <url>` | Result: PASS |
| Challenge conformance (scripted model) | `node ~/Personal/hackathons/agentic-web/conformance/check_site.mjs <url> --scripted-only` | Result: PASS (26 PASS; no real model request) |
| Local checks (293 unit tests, type check, build check, conformance on http://localhost:8080/) | `scripts/check.sh` | tests 293, pass 293, fail 0; Result: PASS (scripted only) |
| Another origin calls the three shared reads | `node scripts/peer-check.mjs <url>` | Result: PASS |
| This site as a partner | `check_partner.mjs <url>asli_ya_nakli` | OK: can be called from other sites |
| Nijama as a partner | `check_partner.mjs https://nijama.tnjobs.site/nijama` | OK: can be called from other sites |
Not verified: a real model request on the public page (both conformance runs are scripted only); the KYC Sign and "How we decide" spot check from the earlier run was not repeated.
