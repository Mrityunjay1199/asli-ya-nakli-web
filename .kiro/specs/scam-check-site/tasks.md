# Tasks: Asli ya Nakli? scam-check website

One task per run, one commit per task, box checked in that commit, test output in the commit body. A fresh-agent review follows each task commit (AGENTS.md → Work cycle). `CR` = challenge repo `~/Personal/hackathons/agentic-web`, `SK` = `CR/skills/agentify-website`. Tasks marked **(owner)** stop at the owner step and list it in `docs/STATUS.md` → Needs owner.

- [x] 0. Facts for the Rule pack
  - Files: `docs/research/official-facts.md` (new section "Rule pack map"), `docs/DECISIONS.md` (K-rows).
  - For each Sign family of Req 1.4 (including the task/part-time sub-clause of `job_offer`, dropped if no source names it), find an official source (PIB, I4C/cybercrime.gov.in, RBI, DoT/Sanchar Saathi, TRAI) that names it; record source URL and the words it uses. Drop or merge a family with none (K-row). The `job_offer` family must stay (Chakshu category); lottery and loan stay separate.
  - Find sources for (done; see K-016): the 10-digit mobile rule (6–9 start) and the international class (exit condition: if either has none, list it in STATUS → Needs owner), short codes used (1909, 1930, 1963, 14422), and a landline class if one exists.
  - Find whether each calendar window (1909 7 days, Chakshu 30 days, RBI 2027 5 days) states how its days are counted; record it, or record "not stated, day 1 = incident date" (K-011).
  - Record the RBI 2017 cap table (account types per cap, and "lower of transaction value or cap") from the RBI 2017 page.
  - Confirm from the TRAI/PIB source the DND condition for 1909 complaints (registered vs unregistered senders) and record it.
  - Find whether any source requires government service calls to use 1600; if none, the 1600 Sign uses BFSI claim words only (K-row).
  - Find the alert words (KYC, blocked, OTP, ...) in an official source for the -P Sign (exit condition: if none, the Sign is dropped and listed in STATUS → Needs owner).
  - Re-check the Medium facts: 1909 SMS format, header-suffix start date, Sanchar Saathi bank helpline list. Mark each High or keep Medium with the reason.
  - Check: every row in the map has an `https://` official URL fetched this session (list of URLs and HTTP status in the commit body).
  - Covers: Req 1.4, 2.1, facts rule in AGENTS.md.

- [x] 1. Project scaffold and Rule pack
  - Files: `package.json` (`"test": "node --test \"tests/**/*.test.mjs\""`, no dependencies), `site/rules/in.json`, `tests/core/rules.test.mjs`.
  - Pack content as in design, only from the Task 0 map; en and hi text for every result string.
  - Tests: every `source` id resolves to an entry with an `https://` URL that appears in `official-facts.md`; every situation channel exists; each kept family has patterns in en, hi and Hinglish and explanations in en and hi; `version`, `checked` and `timeZone` present; no Site text in the pack contains a Banned word as a whole word (all three languages; "safeguard" does not match; the `bannedWords` field is skipped).
  - Owner: English and Hindi pack strings go to the owner's wording review list in STATUS (approval is needed before Task 12, not before this commit).
  - Covers: Req 1.4, 3.9, 8.4 (list started).

- [ ] 2. Text handling and sender check
  - Files: `site/js/core/text.js`, `site/js/core/sender.js`, `tests/core/text.test.mjs`, `tests/core/sender.test.mjs`.
  - As in design: normalise, matching, quote (±4 words), `checkSender()` with the 7 number classes plus header (exactly one of number, header or `numberKind` per call).
  - Tests: `ten_digit`, `promo_140`, `bfsi_1600` and `service_1601` each bare and with +91, 0091, 91 (12 digits) and 0, with spaces, dashes, brackets and dots (`+91 1600123456` must stay `bfsi_1600`); short codes bare, and `1800110420` also with +91; `international` with + and 00 only; a letter in a number refused; `---`, `+` and `00` alone refused; `+91 0 11 2345 6789` gives `ten_digit`; 21 characters as given refused even if stripping would shorten it; a Delhi landline written `011-2345-6789`, `+91 11 2345 6789` and `91 1123456789` gives `ten_digit`, and bare `1123456789` gives `other_number`; `0092…` and `+92…` give `international`; 1909, 1930, 1963 and 1800110420 as short codes; `18001234567` and `1800123456` give `other_number`; over-limit and empty input refused with `field`; header with each suffix, a header without a suffix (parsed, "no suffix shown", no Sign), malformed header; both number and header in one call refused; `numberKind: "ten_digit"` alone gives `kind: "ten_digit"` with no number; 1600 Sign fires for `call` + bank claim + `ten_digit` and not for `sms`, `whatsapp`, a 1600 number, or no claim; -P Sign fires for an alert word + -P and not for a bank name alone, nor for -S/-T/-G; `cannotTellOwner` in every result; number at 20 chars accepted, 21 refused; header at 15 accepted, 16 refused; header result gives the `prefix` letters with no label or meaning.
  - `text.test.mjs` also covers K-022/K-025: nukta and chandrabindu folding (`बताएँ` = `बताएं`, `ज़ब्त` = `जब्त`) on text and patterns; word-start anchor with mid-word end (`otp bata` matches "otp batao", not "lotp bata"); Devanagari start anchor ("SBI कस्टमर केयर" does not match `कस्टम विभाग`, and "लोनावला" does not match `लोन मिलेगा`); punctuation-start patterns (`.apk`, `https://`); negation before within 3 words and not 4; negation after within 2 words; a clause end stops both; mixed-script `hi` patterns; the offset map returns quotes from the original text.
  - Covers: Req 2.1–2.6.

- [ ] 3. Message checker
  - Files: `site/js/core/checker.js`, `tests/core/checker.test.mjs`.
  - `checkMessage()` as in design, with `claims`, `senders`, `partnerText` and the fixed `note`.
  - Tests: one positive per kept family in English, Hindi and Hinglish; negatives (an OTP SMS from a -T header that says "never share OTP" / "ओटीपी शेयर न करें", a KYC-due reminder asking to visit the branch, a parcel out-for-delivery SMS, a family chat with "beta", "naukri", "new number", a "कस्टमर केयर" message, "123456 is your OTP. OTP शेयर न करें। -SBI", "OTP batana mat kisi ko", "Dear Customer, please update your KYC at your nearest branch. -HDFC Bank", "आपके लोन खाते की EMI 5 तारीख को है", "Enjoy a gift voucher on your birthday", "Your gas connection will be renewed"); positives that must still fire: "Do not panic. Tell me the OTP now", "Sir aap ghabraiye mat, OTP bata dijiye"; each verdict; quote is a substring of the original text with at most 4 words each side; empty and 4001-char text refused, 4000-char text accepted; no Site text in the result (en and hi) contains a Banned word, also for a message whose own text says "safe" (the quote keeps it); no-signs result has the not-proof note; `partnerText` is null without the job-offer Sign; with it, ≤ 140 chars, built from pack text, and no 3-word run of the visitor's text appears in it (test with a message holding a name, number, email, UPI ID and link); number and header both given → two `senders`; two different job-offer messages with the same Signs give the same `partnerText`; a lottery or loan message gives `partnerText` null; `numberKind: "ten_digit"` with a bank claim on a call gives the 1600 Sign and a verdict other than `no_signs_found`, and is ignored when a number is given; a -P alert Sign alone also changes the verdict; each refusal `reason` is a pack key with en and hi text; `numberKind` alone gives a sender Sign with `quote` null and the `fromWhatYouSaid` note; a government claim alone does not give the 1600 Sign (K-017).
  - Covers: Req 1.1–1.6, 1.8, 2.2, 6.5 (code part).

- [ ] 4. Reporting steps and deadlines
  - Files: `site/js/core/dates.js`, `site/js/core/steps.js`, `tests/core/dates.test.mjs`, `tests/core/steps.test.mjs`.
  - As in design → Dates and `getReportSteps()`.
  - Tests: each of the 5 situations, money-lost order 1930 → cybercrime.gov.in → bank; unknown situation refused; `zeroLiabilityBy` / `limitedLiabilityBy` / relief `reportBy` have date, weekday, days left and passed; for `incidentDate` and `bankMessageDate` each: invalid, after today, and (bank message) before the transaction refused with that `field`; `bankMessageDate` without `incidentDate` refused; 1909 and Chakshu deadline = incident + 6 / + 29 (day 1 = incident date, unless Task 0 recorded another convention); days left 0, positive and negative (passed note, step kept); RBI 2017 on 31 Dec 2026 with a bank message date (Mon–Sat count, Sunday skipped, across the year end) and without one (transaction date used, note shown); RBI 2027 on 1 Jan 2027 (5 calendar days, `appliesTo`, `notCovered` text, relief with every condition); RBI 2017 `appliesTo`, `notCovered` and `limitedCaps`; `scope` text on both rules; `spam_commercial` steps carry the DND note; a transaction on 1 Jan 2028 (no relief); holidays note present; every step has a URL or phone value; no Banned word in any step or note.
  - Covers: Req 3.1–3.9.

- [ ] 5. Complaint drafts
  - Files: `site/js/core/drafts.js`, `tests/core/drafts.test.mjs`.
  - Tests: exact 1909 text for a 10-digit number and a header sender, date as dd/mm/yy; invalid and future `date` refused with `field: "date"`; the 1909 draft carries the DND note; Chakshu text holds only given details; refusal for each missing field and each over-limit field, value at the limit accepted; no Banned word; text never says it was sent.
  - Covers: Req 4.1, 4.2, 4.4.

- [ ] 6. Page state and case store
  - Files: `site/js/page/app.js`, `site/js/page/cases.js`, `tests/page/app.test.mjs`, `tests/page/cases.test.mjs`, DOM stand-ins copied from `SK/templates/tests/` to `tests/site/` (noted in `docs/SOURCES.md`).
  - Tests: `App.page` reads (`checkRead`, `steps`, `draft`) return the same results as the core functions and change nothing; `checkDeleteCase` refuses an unknown id and a stale version, and `deleteCase` refuses the same cases; `saveCase` stores the deadline dates `getReportSteps` gives for that situation and date; a Case saved on day D and read on D+2 shows `daysLeft` 2 lower; today and yesterday computed in Asia/Kolkata through the injectable `now()` (18:29 and 18:31 UTC give two different dates); `links.nijama` is null; `getState` has no refs; `getCase` has them; save validates every limit and bumps `casesVersion`; stale `deleteCase` / `deleteAllCases` refused; refusals change nothing; Cases stored only under `asli-ya-nakli.cases.v1`; `lastCheck` changes only through `check()`; case title at 80 chars and 5 refs of 40 chars accepted, 81 chars, a 6th ref or a 41-char ref refused with `field`.
  - Covers: Req 5.1–5.6 (logic).

- [ ] 7. Page HTML, text and rendering
  - Files: `site/index.html`, `site/css/site.css`, `site/js/i18n.js`, `site/js/page/render.js`, `tests/page/render.test.mjs`, `tests/page/i18n.test.mjs`.
  - Forms for check (with a "number not given: ordinary 10-digit number" option), steps (situation, incident date, bank message date), drafts with copy buttons, cases (save, delete and delete all, each with a confirm dialog); Hindi toggle; Rule pack `checked` date shown; privacy line from design; rendering by `textContent` only.
  - Tests: a rendered Sign shows its quote, explanation (en and hi) and source as an `https://` link; the no-signs note; the header lookup link; each step's URL or phone and its deadline date, weekday and days left; refusal reasons shown from pack text in en and hi; every i18n key in en and hi, and every page string from i18n; no Banned word in any i18n string; the privacy line (Req 8.5) is on the page in en and hi; the Hindi toggle changes every i18n string and the shown Rule pack text; copy button writes the draft to the clipboard stand-in and makes no network call; delete asks first and decline changes nothing; no `<script src>` outside the site's origin; no `innerHTML` in `site/js/`.
  - Manual check, result in the commit body: served locally in Chrome at 360 px width (no horizontal scroll), body text ≥ 16px and targets ≥ 44×44 px from computed styles, contrast of each text colour pair ≥ 4.5:1 (computed by a small script in `scripts/`), and the page fully usable with `runtime/` absent.
  - Owner: page wording (en and hi) added to the wording review list.
  - Covers: Req 1.3, 1.6, 1.7, 2.3, 3.7, 3.9, 4.3, 5.3, 5.5, 8.1–8.3, 8.5.

- [ ] 8. Runtime copy and scripts
  - Files: `site/runtime/` (copied unchanged from `SK/runtime`), `docs/SOURCES.md` (CR commit, copy date), `scripts/build.sh`, `scripts/serve.sh`, `scripts/check.sh`.
  - Checks: `diff -r SK/runtime site/runtime` empty; each script runs with `--help` or a dry run; `npm test` still passes.
  - Covers: Req 6.1 (runtime present).

- [ ] 9. Network, manifest and actions
  - Files: `site/asli_ya_nakli.hocon`, `site/agent-manifest.json`, `site/links.json`, `site/site-actions.js`, `site/site.js`, assistant section in `site/index.html` and `site/css/site.css`, generated files from the build, `tests/site/*.test.mjs` (the skill's `agentified.test.mjs` split into files under 300 lines), `docs/DECISIONS.md` (K-row for the split).
  - Eight actions as in the design table; refusals carry pack English text, not codes (tested for each action and the `delete_case` dialog); `metadata.sample_queries` copied to the manifest's `sample_queries`; `delete_case` dialog with title, date and refs; network without the partner and without `{partner_rules}`; sample queries as in design.
  - Owner: GREETING, DIALOGS, assistant-section text, network instructions and sample queries added to the wording review list.
  - Checks: `scripts/build.sh --check` clean (any warning kept is explained in the commit body); `npm test`; every item of "Test every action" in `SK/references/site_actions.md` for these actions, including `get_case` and the `delete_case` dialog; per-call prompt under 16,000 chars; `tests/site/network.test.mjs` over the built `.network.json` asserts the grounding, never-safe, language and cannot-do lines and 4–6 sample queries including the decline; no Banned word in GREETING, DIALOGS or the assistant section; `check_site.mjs http://localhost:8080/ --local-site --scripted-only` ends `Result: PASS`; page still works when `runtime/` fails to load; the Task 7 accessibility check re-run with the assistant section added.
  - Covers: Req 6.1–6.4, 6.6, 7.1 (files exist).

- [ ] 10. Partner Nijama
  - Files: `site/asli_ya_nakli.hocon` (partner tool, `{partner_rules}` with `website_get_desk_state`, `link_labels`, how-to-work line), `site/agent-manifest.json` (`allowed_peers`, `peer_policy`), `site/index.html` + `site/js/i18n.js` (static "Related checker" link to Nijama), `site/js/page/app.js` (`links.nijama`), rebuilt generated files, `tests/site/partner.test.mjs`.
  - Checks: `check_partner.mjs https://nijama.tnjobs.site/nijama --origin http://localhost:8080` and `check_partner.mjs` on this site's own network URL, output in the commit body; test that the partner tool is listed only on `asli_guide`, that the instructions name `partnerText`, and that `get_desk_state` returns the Nijama link with no check rendered; consent-card console check from `SK/references/bundle_and_hosting.md` names Nijama; build `--check` clean; what Nijama does with the request and which partners it calls, from the `check_partner.mjs` output, written into the design's Partner section.
  - Owner: the link text (en and hi), the `link_labels` label and the how-to-work line added to the wording review list.
  - Covers: Req 6.5.

- [ ] 11. Live model check **(owner: an Otari key for the default model, or accept that the judges' model is untested; keys stay in `secrets/.env`)**
  - Files: `docs/research/live-check.md` (results only, no key, no personal data).
  - Run `check_site.mjs http://localhost:8080/ --local-site` with `CONFORMANCE_OTARI_API_KEY` exported from `~/Personal/hackathons/secrets/.env` inside the command, never printed (the check uses the key of the manifest's router, Otari; an OpenRouter key does not move it). Then run each sample query in a browser: if no agent-driven browser is available, give the owner one query at a time to type, with the localhost key-cookie warning from the skill.
  - Also run one job-offer message (not a sample query): the consent card names Nijama and its request text equals `check_message`'s `partnerText`; decline gives an answer without the partner; one `save_case` request and one `delete_case` request reaching its dialog; the reply never presents a partner "no signs" answer as a verdict on the visitor's message; a second consent card for TNJobs Pay, if shown, is noted.
  - Models: Otari `alibaba/qwen3.8-flash` and one OpenRouter free model chosen in settings. Record model, date and pass/fail per query (English, plus one Hindi and one Hinglish run); the decline query declines; no rule, number or deadline in a reply that no action returned.
  - Covers: Req 6.5 (live), 6.7.

- [ ] 12. Hosting and public conformance **(owner: Cloudflare account or making the repo public, per D-004/K-005; approve the wording list, Req 8.4)**
  - Files: `site/_headers` (Cloudflare) or `.github/workflows/pages.yml` + `site/.nojekyll` (GitHub Pages), `README.md` (setup, test, hosting, network URL, the skill's limits list, the partner-text limit, the Rule pack as a reusable component).
  - Checks: curl shows `Access-Control-Allow-Origin: *` on every public file and both `.well-known` files; sandbox-worker CSP header present (or the limit stated, GitHub Pages); `node CR/conformance/check_site.mjs <url>` ends `Result: PASS`; secret scan of `site/` clean; no third-party script tags; each README claim has a test, listed in the commit body; README lists the skill's limits, including that `save_case` and `show_check_on_page` (writes) run without a dialog.
  - Covers: Req 7.1–7.5, 8.4, 9.1, 9.3.

- [ ] 13. Listing and submission **(owner: make the repo public (D-004), PR wording, Devpost text, video narration, final Devpost rule check)**
  - Files: PR to `cognizant-ai-labs/agentic-web` adding a row to `docs/agentic_websites.md`; `docs/submission.md` (Devpost description draft, screenshot list, video script under 2 minutes).
  - Checks: re-run `check_partner.mjs` for Nijama (remove the partner if it fails, as in design); conformance PASS on the final URL; the owner's confirmed Devpost rule list added to `docs/research/challenge-rules.md`; `gh repo view --json visibility` shows PUBLIC and `LICENSE` is MIT; a STATUS line asks any later session to curl the site daily until 18 Jan 2027 17:00 PT (Req 7.2).
  - Covers: Req 7.6, 9.1, 9.2.
