# Requirements: peer-ready (examples, shared reads, discoverability)

Follow-up to `scam-check-site` and `ui-redesign`. Start only after `ui-redesign` Task 6 is pushed (same files: `index.html`, `i18n.js`, `main.js`, `docs/STATUS.md`, `docs/DECISIONS.md`).

**Owner decision (chat, 25 Dec 2026):** add what the competition review found missing: (1) one-click examples so a judge sees a verdict in seconds without a key; (2) shared reads so other agent sites can call this site's checker ("callable by peers"); (3) discoverability (README snippet, listing row); (4) `save_case` asks the visitor first; (5) a second agent that owns the case actions. Decision D is answered: the three reads are shared with every site (`"*"`). The owner also named Owed as a partner: **not added**; and a page Content-Security-Policy `<meta>` tag was considered and **not added** (the spec does not ask for it, and a wrong policy can break the chat). See Out of scope. Task 0 records the request as D-021 and the choices below as K-rows.

## Glossary
- **Example**: a built-in sample message the visitor runs with one click.
- **Shared read**: an action another agent site's assistant may call through this site's action bridge.
- **Caller**: the other agent site that runs this site's network in its own visitor's browser.

## R1. One-click examples
1. The check section SHALL show 5 example buttons (`type="button"`) above the message box, labelled in the page language (English or Hindi).
2. WHEN the visitor presses an example, THE page SHALL fill the form (text, channel, header or ten-digit box where the example has them), open "More details" when it uses one, run the check, show the result and move keyboard focus to the result panel. No key and no network request SHALL be needed.
3. The 5 examples SHALL be: (a) a "digital arrest" call, English, channel call; (b) a KYC SMS, English, channel SMS, header `XY-BNKALR-P`; (c) a Hinglish "electricity will be cut tonight" message; (d) text "Bank called me.", channel call, "ordinary 10-digit number" box ticked, no number typed; (e) a plain delivery-OTP message with no scam sign, which shows "no signs found" and its note that this is not proof.
4. Examples SHALL be invented: no `number` field, no run of 10 digits in any text, any link ends in `.example`, headers use the invented form already used in the sample queries.
5. A test SHALL pin each example's verdict and sign ids against the Rule pack. IF a verdict changes because the rules changed, THEN the test fails and a person decides; the Rule pack SHALL NOT be edited to make an example pass. IF example (e) does not return `no_signs_found`, its text is replaced, never the rules.
6. THE assistant section SHALL add one short sentence in both languages saying the checks above work without a key. It does not repeat that the assistant needs a key (`assistant_needs_key` and `assistant_note` already say so). The runtime's own badge and text SHALL stay as they are.
7. WHEN the assistant fails to load, THE examples and every other page function SHALL still work (scam-check-site Req 1.7).

## R2. Shared reads for other agent sites
1. THE site SHALL publish `bridge/bridge-actions.js` sharing exactly three reads: `check_message`, `get_report_steps`, `draft_complaint`. Each SHALL have the same name and input fields as the page's own action, `effect: "read"`, `availability: "bridge"` and `callerOrigins` as the owner decides (decision D; recommended `["*"]`). Descriptions differ from the page's where R2.5 requires.
2. EACH shared read SHALL run the site's own `Page` methods (`checkRead`, `steps`, `draft`) with the Rule pack, so it returns what the page's own action returns for the same input.
3. THE bridge code SHALL NOT call `localStorage` or touch any saved Case or the last check, and SHALL NOT share `get_desk_state`, `get_case`, `show_check_on_page`, `save_case` or `delete_case`. The bridge frame runs on this site's origin and can reach its `localStorage`, so the guard is that no code path in it uses storage; a test with a throwing `localStorage` proves it.
4. THE bridge SHALL make no network request except loading the Rule pack from this site's own origin.
5. THE shared reads' descriptions and schemas SHALL NOT name `website_get_desk_state` or any other tool the caller does not have, and SHALL tell the caller's model: never call a message safe; give the source links from the result; send only the message text, channel, number or header and dates the visitor gave, and no other personal data; use the date the visitor gave, or today's date as it knows it.
6. WHEN this site's network is called by another site, THE front agent SHALL answer with the shared reads, give the source links from the result, and point the visitor to this site's page for saving a Case. The added instructions SHALL name no tool the caller lacks, SHALL say to ignore the existing rules that point to `website_get_desk_state` for today's date and links when called by another site, and `scripts/build.sh --check` SHALL show no new warning compared with before the task.
7. A browser check SHALL load a caller page on a second origin, open this site's bridge, and assert the bridge's catalog lists exactly the three reads and that each returns the same result as the page's own action. `conformance/check_site.mjs` SHALL still end in PASS. (`check_partner.mjs` only shows that the bridge module is named; it cannot list the reads.)

## R3. Discoverability
1. THE README SHALL have a section "Call this site from your agent site": the network URL, the three reads, the lines to add to the caller's `allowed_peers`, tools and `link_labels` (as `check_partner.mjs` prints them), and the note that the caller needs the current `runtime/`. The README line "This site shares none" SHALL be replaced to match, K-014 SHALL be superseded by a new K-row (the row itself stays as history), and `tests/site/readme.test.mjs` SHALL assert the new text and the new file.
2. `docs/submission.md` SHALL say in its listing row and description that the site is callable by other sites and name the three reads.
3. EVERY new or changed published string SHALL be on the wording list in `docs/STATUS.md` for the owner's review (scam-check-site Req 8.4). Nothing SHALL be submitted or listed before the owner approves it.

## R4. `save_case` asks first
1. THE action `save_case` SHALL be marked `irreversible`, so the runtime opens the site's own dialog before it runs. (A saved case can be deleted, but marking it `irreversible` is the only way the challenge runtime asks; when unsure the skill says to choose `irreversible`.)
2. THE dialog SHALL show the case title, date, what happened and the number of reference numbers, with buttons named after what they do, and the sentence "Saved in this browser only. You can delete it later." (it SHALL NOT reuse the delete dialog's "cannot be undone"). WHEN the site would refuse the call (invalid input, storage blocked), no dialog opens and the model gets the site's reason, as `delete_case` does.
3. THE page's own "Save the case" button SHALL NOT change: it is the visitor's own action and needs no extra dialog.
4. THE README limit SHALL begin, after the list marker, "The `write` action `show_check_on_page` runs without showing the visitor a dialog first, which the spec does not allow;" (rest of the sentence unchanged), and `tests/site/readme.test.mjs` SHALL pin that start. `save_case` is no longer in that sentence.
5. `scripts/check.sh` SHALL show conformance P4 as PASS or INFO, never WARN or FAIL, after the change.

## R5. A second agent owns the case actions
1. THE network SHALL have two agents: the front agent `asli_guide` and `cases_agent`. `cases_agent` alone lists `website_save_case` and `website_delete_case`, plus the reads it needs (`website_get_case`, `website_get_desk_state`). `asli_guide` keeps the other tools, including `website_get_case` and `website_get_desk_state`, and delegates to `cases_agent` with a `request` text. `cases_agent` uses the shared `{grounding_rules}` and its instructions name only its own four tools.
2. THE front agent SHALL ask the visitor for anything missing, then hand over once with every detail in one request, because `cases_agent` cannot see the chat. `cases_agent` SHALL say what is missing instead of guessing, and its answer goes to the front agent, not the visitor.
3. WHEN another site calls this network, only the three shared reads are available and `cases_agent` gets no tool. THE "when another site calls you" paragraph (R2.6) SHALL therefore say to answer with the shared reads and not to hand over to `cases_agent`, and SHALL NOT say the specialists "work only on this site's own page". A test asserts both.
4. THE added time per case action SHALL be measured as the mean seconds of 3 runs, whole turn, same model, one save and one delete, first on the single-agent network (dialogs approved by the script) and then on the two-agent network, and recorded in `docs/research/live-check.md`. IF a case action takes more than twice as long as before, THEN the split is dropped: only `scripts/live-check.mjs`, `docs/research/live-check.md` and `docs/STATUS.md` are committed, and the numbers go to Needs owner. WHEN no model key is available for the measurement, THEN the split is not made and that is recorded in Needs owner.
5. EVERY `website_*` tool in `actions.agentTools` SHALL be listed by exactly the agents that need it, no tool by both agents except the two reads of R5.1, and `scripts/build.sh --check` SHALL show no new warning.

## Out of scope
- **Owed as a second partner.** `check_partner.mjs` says it is callable, but it answers only from two made-up demo banks, so for a real visitor who lost money it would return a fictional answer. The owner may reverse this; it would be its own task.
- A page Content-Security-Policy `<meta>` tag (not in the challenge spec; risk of blocking an LLM router or Nijama; to be reconsidered only with a test of the chat on each provider).
- Shared writes. New Rule pack content. Opening the listing pull request (the owner's, scam-check-site Task 13).

## Needs owner
- **D (answered, owner chat 25 Dec 2026): yes, share the three reads with every site (`"*"`).** They return only public rule text applied to the message the caller already holds; the other five actions stay unshared.
- Wording review of the example texts, both languages, and the new sentence in R1.6.
