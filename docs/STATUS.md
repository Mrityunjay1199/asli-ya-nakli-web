# Status

**Active spec:** `scam-check-site`. Tasks 0–10 done, each reviewed by a fresh agent with HIGH and MEDIUM findings fixed.
**Next step:** finish Task 11 when OpenRouter's daily free-model limit resets: run every request on two free models with the current instructions, plus one job-offer run with `--allow-partner` (to-do list and command in `docs/research/live-check.md`), then check the box. Task 12 files (workflow, README) are prepared; going public waits for the owner.
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 10 Jan.

## Needs owner
- Task 10 partner: Nijama refuses text that names no job, so the partner text now says "A job offer for paid online tasks… Is this a known job-scam pattern?" (K-055). Confirm keeping the Nijama call with this wording.
- Task 11 / Req 6.7: free models still add their own judgement ("scam", "fake") and advice despite the grounding rules (`docs/research/live-check.md`). Decide: keep trying stronger wording and other models, or accept it as a documented README limit (a D-entry).
- Task 12: confirm making the repo public (D-004, D-011), then turn on Settings → Pages → Source "GitHub Actions" (until then every push to main fails the Pages workflow at configure-pages; expected), and approve the wording list below (Req 8.4).
- Key hygiene: one killed live-check run left a Chrome profile holding the OpenRouter key in `/tmp` on the laptop; it was deleted the same day and never left the machine (K-059). Choose: 1) keep the key (recommended: it stayed on this laptop), or 2) rotate it on openrouter.ai and update `secrets/.env`.
- Task 13: Devpost items, video narration, PR wording, final Devpost rule check.

## Owner decisions this session
- D-008 keep relative_emergency high; D-009 Rule pack Hindi approved; D-010 no Otari key, live check on OpenRouter; D-011 GitHub Pages hosting.

## Wording review list (owner approves before hosting, Req 8.4)
- Rule pack text (`site/rules/in.json`): approved by the owner (D-009). Changed or added after D-009:
  - `rbiLiability[rbi_2027].oneTimeRelief.conditions`: "45 calendar days" / "45 कैलेंडर दिनों में" (K-044).
  - New reason `storage_unavailable` (K-048): en "This browser cannot save cases right now: its storage is blocked or full." / hi "यह ब्राउज़र अभी केस सेव नहीं कर सकता: इसका स्टोरेज बंद है या भर गया है।"
  - `partner.nijama` template and extras (K-055), English only, sent to Nijama.
- Page text: every string in `site/js/i18n.js` (en and hi), shown in `site/index.html` (Tasks 7, 9, 10), including the assistant section and the Nijama footer link.
- `site/js/page/app.js` `CANNOT_DO` (English, read by the assistant).
- `README.md` and `docs/submission.md` (published when the repo goes public / submitted).
- Assistant: `site/site.js` GREETING (with the Nijama sentence) and DIALOGS.delete_case; the network instructions, the Nijama how-to line, the consent label "Nijama job-offer checker" and the six sample queries in `site/asli_ya_nakli.hocon`; action descriptions in `site/site-actions.js` (read by the model).

## Checks
- `npm test`; type check `node ~/Personal/SuperTools/node_modules/typescript/bin/tsc -p jsconfig.json`; `scripts/build.sh --check`.
- With `scripts/serve.sh` running: `scripts/check.sh` (also conformance), `node scripts/browser-check.mjs [--block-runtime]`, `node scripts/console-check.mjs`.

## Machines
- Laptop: `~/Personal/asli-ya-nakli-web`. PC: WSL `~/Personal/asli-ya-nakli-web` (to set up when the PC is back online).
- Challenge repo (runtime, build and conformance scripts): clone of `cognizant-ai-labs/agentic-web` at `~/Personal/hackathons/agentic-web` (commit `183e406`, 2026-12-24).
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`), outside the repo.

## Working tree
Everything committed and pushed.
