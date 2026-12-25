# Status

**Active spec:** `ui-redesign` (Tasks 1–2 done and reviewed; Task 3 final gate in progress). Parent `scam-check-site`: Tasks 0–12 done; site live at https://mrityunjay1199.github.io/asli-ya-nakli-web/ (public conformance PASS, 25 Dec 2026); each task reviewed by a fresh agent with HIGH and MEDIUM findings fixed.
**Next step:** finish `ui-redesign` Task 3: run a fresh full review of the spec range (`git diff 289ce9f^..HEAD`; the review sub-agent hit a usage limit), fix HIGH/MEDIUM, check the box, push. Already done on 049aa9d: npm test 206/206, tsc, build --check, contrast 37 ok, browser-check 360/1000/1280 + --block-runtime PASS, console-check PASS, public deploy, headers-check 69/69, public check_site --scripted-only PASS, public browser-check PASS. Then show the owner the new look; then `scam-check-site` Task 13 (owner, D-016). Until 18 Jan 2027 17:00 PT run `node scripts/headers-check.mjs` daily.
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 10 Jan.

## Needs owner
- UI redesign (owner said the UI looks childish, 25 Dec): options offered: 1) sober "official service" redesign (big paste box, verdict banner, sign cards, tabs, assistant side panel; same rules, text and accessibility) (recommended); 2) redesign like a site the owner names; 3) remove Nijama. A redesign is a new spec; start only on the owner's go.
- Wording review (D-014): the site is public; read the wording list below and send changes, which will be pushed.
- Task 13 (D-016): edit `docs/submission.md`, record the video (under 2 minutes, your voice), check the Devpost rules page and add the full rule list to `docs/research/challenge-rules.md`; then the PR row to `cognizant-ai-labs/agentic-web` is opened with your OK on its wording.

## Owner decisions this session
- D-008 keep relative_emergency high; D-009 Rule pack Hindi approved; D-010 no Otari key, live check on OpenRouter; D-011 GitHub Pages hosting.
- D-012 keep Nijama with the new partner text; D-013 Req 6.7 gap accepted as a README limit; D-014 repo public and Pages on now, wording review after; D-015 keep the key; D-016 owner does the Devpost items; D-017 live check also on Vertex Gemini; D-018 Req 6.7 misses of every model accepted as a README limit.

## Wording review list (owner reviews after hosting, D-014; changes are pushed; approval before submission, Req 8.4)
- Rule pack text (`site/rules/in.json`): approved by the owner (D-009). Changed or added after D-009:
  - `rbiLiability[rbi_2027].oneTimeRelief.conditions`: "45 calendar days" / "45 कैलेंडर दिनों में" (K-044).
  - New reason `storage_unavailable` (K-048): en "This browser cannot save cases right now: its storage is blocked or full." / hi "यह ब्राउज़र अभी केस सेव नहीं कर सकता: इसका स्टोरेज बंद है या भर गया है।"
  - `partner.nijama` template and extras (K-055), English only, sent to Nijama.
- UI redesign (ui-redesign spec): new string `more_details` en "More details (optional)" / hi "और जानकारी (ज़रूरी नहीं)"; the privacy line moved under the check form; the new look itself (screenshots in the Task 2 hand-over).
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
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`; Vertex: `GCP_PROJECT`, `GCP_LOCATION`, `GCP_MODEL`, `GOOGLE_APPLICATION_CREDENTIALS` pointing to the helpline service-account file), outside the repo.

## Working tree
Everything committed and pushed.
