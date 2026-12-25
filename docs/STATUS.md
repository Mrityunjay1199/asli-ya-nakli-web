# Status

**Active spec:** `scam-check-site`. Requirements, design and tasks written and reviewed by fresh agents (6 rounds; HIGH and MEDIUM findings fixed).
**Next step:** finish Task 3 (message checker). Draft pushed, not yet tested or reviewed: `site/js/core/checker.js` (`checkMessage`, `partnerText`) and `tests/core/fixtures/messages.json` (the 151 quoted Task 3 messages: 75 negatives, 76 must-fire). Still to do: `tests/core/checker.test.mjs` per the Task 3 test list, run, commit with the box checked, fresh review, fix HIGH/MEDIUM. Tasks 0–2 done.
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 10 Jan.

## Needs owner
- Coming later: confirm making the repo public at Task 12 (D-011); approve wording written after D-009 (page, network, dialogs) before Task 12; Devpost items and video at Task 13.
## Owner decisions this session
- D-008 keep relative_emergency high; D-009 Rule pack Hindi approved; D-010 no Otari key, live check on OpenRouter; D-011 GitHub Pages hosting.
## Wording review list (owner approves before hosting, Req 8.4)
- Rule pack text (`site/rules/in.json`): approved by the owner (D-009). New page, network and dialog text is added here as it is written.
- Changed after D-009: `rbiLiability[rbi_2027].oneTimeRelief.conditions` now says "45 calendar days" / "45 कैलेंडर दिनों में" (was "45 days" / "45 दिन में"), to match the RBI text (K-044).
- `site/js/page/app.js` `CANNOT_DO` (English, read by the assistant): "Identify who owns a phone number or SMS header.", "File a complaint or a police report for the visitor.", "Recover lost money.", "Give legal advice."
- Assistant text (Task 9): `site/site.js` GREETING and DIALOGS.delete_case; the `assistant_*` strings in `site/js/i18n.js`; the network instructions and the six sample queries in `site/asli_ya_nakli.hocon`; action descriptions in `site/site-actions.js` (read by the model).
- Partner text (Task 10): link text `related_label`, `nijama_link` (en, hi); consent-card label "Nijama job-offer checker"; the how-to-work line on partnerText in `site/asli_ya_nakli.hocon`; the added GREETING sentence about Nijama.
- Page text: every string in `site/js/i18n.js` (en and hi), shown in `site/index.html` (Task 7).
- New pack reason `storage_unavailable` (K-048): en "This browser cannot save cases right now: its storage is blocked or full." / hi "यह ब्राउज़र अभी केस सेव नहीं कर सकता: इसका स्टोरेज बंद है या भर गया है।"

## Machines
- Laptop: `~/Personal/asli-ya-nakli-web`. PC: WSL `~/Personal/asli-ya-nakli-web` (to set up when the PC is back online).
- Challenge repo (runtime, build and conformance scripts): clone of `cognizant-ai-labs/agentic-web` at `~/Personal/hackathons/agentic-web` (commit `183e406`, 2026-12-24).
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`), outside the repo.

## Working tree
Task 3 draft committed as WIP (box unchecked); nothing uncommitted.
