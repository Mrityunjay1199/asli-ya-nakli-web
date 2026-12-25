# Status

**Active spec:** `peer-ready` (D-021): Tasks 0–7 done; next Task 8. Order (D-024): peer-ready Tasks 0–9, then Task 13 preparation. `ui-redesign` done (Tasks 1–6, final reviews with no HIGH, K-066–K-070). Parent `scam-check-site`: Tasks 0–12 done; site live at https://mrityunjay1199.github.io/asli-ya-nakli-web/.
**Next step:** `peer-ready` Task 8 (README section, submission text, wording list). Task 7 kept the `cases_agent` split (K-083: save 1.48×, delete 1.77× the one-agent time; numbers in `docs/research/live-check.md`); `asli_guide` is at 4843 instruction chars, `cases_agent` 3053. Until 18 Jan 2027 17:00 PT run `node scripts/headers-check.mjs` daily.
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 8 Jan (D-025).

## Needs owner
- Wording review (D-014, D-023): one pass at the end over every new and changed string on the wording list below (English and Hindi), including the peer-ready examples, the key sentence, the `save_case` dialog and the caller text.
- Task 13 (D-016, D-024): edit `docs/submission.md`, record the video after peer-ready is published (under 2 minutes, your voice, script in `docs/submission.md`), check the Devpost rules page and add the full rule list to `docs/research/challenge-rules.md`; then the PR row to `cognizant-ai-labs/agentic-web` is opened with your OK on its wording.

## Owner decisions this session
- D-008 keep relative_emergency high; D-009 Rule pack Hindi approved; D-010 no Otari key, live check on OpenRouter; D-011 GitHub Pages hosting.
- D-012 keep Nijama with the new partner text; D-013 Req 6.7 gap accepted as a README limit; D-014 repo public and Pages on now, wording review after; D-015 keep the key; D-016 owner does the Devpost items; D-017 live check also on Vertex Gemini; D-018 Req 6.7 misses of every model accepted as a README limit.

- D-019 UI redesign; D-020 new look approved, whole-link highlight, Hindi first message; D-021 peer-ready; D-022 "AI प्रोवाइडर"; D-023 one wording pass at the end; D-024 order and video after publish; D-025 target 8 Jan.
## Wording review list (owner reviews after hosting, D-014; changes are pushed; approval before submission, Req 8.4)
- Rule pack text (`site/rules/in.json`): approved by the owner (D-009). Changed or added after D-009:
  - `rbiLiability[rbi_2027].oneTimeRelief.conditions`: "45 calendar days" / "45 कैलेंडर दिनों में" (K-044).
  - New reason `storage_unavailable` (K-048): en "This browser cannot save cases right now: its storage is blocked or full." / hi "यह ब्राउज़र अभी केस सेव नहीं कर सकता: इसका स्टोरेज बंद है या भर गया है।"
  - `partner.nijama` template and extras (K-055), English only, sent to Nijama.
- UI redesign (ui-redesign spec): new string `more_details` en "More details (optional)" / hi "और जानकारी (ज़रूरी नहीं)"; the privacy line moved under the check form; the new look itself (screenshots in the Task 2 hand-over).
- First chat message in Hindi (ui-redesign Task 5, D-020): new strings in `site/js/i18n.js` `assistant_greeting` (en = the old GREETING, unchanged; hi new) and `assistant_setup` (en = the runtime's own setup message; hi new, button names in English). Changed: `assistant_note` last sentence en "The chat's buttons, settings and status messages are in English." / hi "चैट के बटन, सेटिंग और स्थिति संदेश अंग्रेज़ी में हैं।" (was "The chat and settings are in English."). Changed (D-022): "AI कंपनी" → "AI प्रोवाइडर" in `privacy`, `assistant_note` and `assistant_needs_key` (Hindi); `assistant_setup` already used it.
- peer-ready examples (Task 1, review fixes: no real bank named, delivery text "Keep your delivery OTP ready and give it only to the agent at your door."): labels in `site/js/i18n.js` `examples_heading`, `example_digital_arrest`, `example_kyc_sms`, `example_electricity`, `example_bank_call`, `example_delivery_otp` (en + hi); the five example texts in `site/js/page/examples.js` (English and Hinglish, not translated).
- peer-ready key sentence (Task 2): `assistant_keyless` en "The checks above work without a key." / hi "ऊपर की जाँच बिना key के भी काम करती है।" (assistant section).
- peer-ready shared reads (Task 4a): descriptions in `site/bridge/bridge-actions.js` (read by callers' models; the caller note "Never call a message safe, genuine, legit or trusted: give the site's verdict. Give the source links from the result. Send only the message text, channel, number or header, the visitor's short summary and dates the visitor gave, and no other personal data." and the date hint); README line "This site shares three reads with every site: …".
- peer-ready network text (Task 4b, `site/asli_ya_nakli.hocon`, read by the model): new "When another site calls you, you have no case tools: answer with the check, steps and draft tools and their source links, and ignore \"from today's date in the desk state\" and \"always give its link\". Cases are saved at https://mrityunjay1199.github.io/asli-ya-nakli-web/"; trimmed lines (K-080).
- peer-ready `save_case` dialog (Task 6, `site/site.js` DIALOGS.save_case, English only like the delete dialog): title "Save this case?", sentence "Saved in this browser only. You can delete it later.", buttons "Save the case" / "Do not save", detail labels "Case", "Date it happened", "What happened" (value = the page's `situation_*` text), "Reference numbers" (a count). Changed: `save_case` description gains "The browser asks the visitor to confirm." (read by the model); README limit now starts "The `write` action `show_check_on_page` runs without…" and the actions table row reads "`save_case` | irreversible | saves a case in this browser after the visitor confirms in a dialog". Changed: `assistant_note` "You confirm before it deletes anything." → "You confirm before it saves or deletes a case." / hi "कुछ भी हटाने से पहले यह आपसे पूछता है।" → "केस सेव करने या हटाने से पहले यह आपसे पूछता है।"
- peer-ready `cases_agent` (Task 7, `site/asli_ya_nakli.hocon`, read by the model, K-083): new agent `cases_agent` (description "Saves or deletes a case in this browser. It cannot see the chat, so give every detail the visitor gave.", its `request` description and instructions); new `asli_guide` line "- To save or delete a case, ask cases_agent once. It cannot see this chat: first ask the visitor for anything missing, then give every detail (title, date as YYYY-MM-DD, what happened, reference numbers; or the case to delete). Ask for a delete only when the visitor does."; caller paragraph gains "not cases_agent,"; intro now ends "against official rules and report them."; `cruse_rules` trimmed (no chart or html lines, no price sentence, "when the tool is called"). README: the `cases_agent` lines under "How it is built" and the paragraph after the actions table.
- Page text: every string in `site/js/i18n.js` (en and hi), shown in `site/index.html` (Tasks 7, 9, 10), including the assistant section and the Nijama footer link.
- `site/js/page/app.js` `CANNOT_DO` (English, read by the assistant).
- `README.md` and `docs/submission.md` (published when the repo goes public / submitted).
- Assistant: `site/js/i18n.js` `assistant_greeting` (with the Nijama sentence), `site/site.js` DIALOGS.delete_case; the network instructions, the Nijama how-to line, the consent label "Nijama job-offer checker" and the six sample queries in `site/asli_ya_nakli.hocon`; action descriptions in `site/site-actions.js` (read by the model).

## Checks
- `npm test`; type check `node ~/Personal/SuperTools/node_modules/typescript/bin/tsc -p jsconfig.json`; `scripts/build.sh --check`.
- With `scripts/serve.sh` running: `scripts/check.sh` (also conformance), `node scripts/browser-check.mjs [--block-runtime]`, `node scripts/console-check.mjs`.

## Machines
- Laptop: `~/Personal/asli-ya-nakli-web`. PC: WSL `~/Personal/asli-ya-nakli-web` (to set up when the PC is back online).
- Challenge repo (runtime, build and conformance scripts): clone of `cognizant-ai-labs/agentic-web` at `~/Personal/hackathons/agentic-web` (commit `183e406`, 2026-12-24).
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`; Vertex: `GCP_PROJECT`, `GCP_LOCATION`, `GCP_MODEL`, `GOOGLE_APPLICATION_CREDENTIALS` pointing to the helpline service-account file), outside the repo.

## Working tree
Everything committed and pushed.
