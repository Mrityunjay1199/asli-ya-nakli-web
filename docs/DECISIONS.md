# Decisions

Accepted entries are final until superseded. To change one, add a new entry that says `Supersedes D-xxx`. Never edit an accepted entry in place.

- **D-entries:** owner decisions.
- **K-rows:** decisions an agent took on its own; the owner reviews them at the end of a spec.

Entries shared by all three repos (web, helpline, radar) carry the same id in each repo.

## Owner decisions

| ID | Decision | Why | Date | Status |
|---|---|---|---|---|
| D-001 | Product: **"Asli ya Nakli?" ("Real or Fake?")**, a scam-check service for suspicious calls, SMS and WhatsApp messages in India, entered in three hackathons: Cognizant Open Agentic Web (web), Twilio Voice AI (helpline), Nebius AI Builder (radar) | A real problem with a clear audience scores better on impact and idea than a fictional business; one theme reused across three entries | 2026-12-25 | Accepted |
| D-002 | **India-focused, English first**, with Hindi (and Hinglish replies) for visitors; submission material in English | Judges are global and rules ask for English; the audience is Indian | 2026-12-25 | Accepted |
| D-003 | **Three separate repos**, one per hackathon, under GitHub account `Mrityunjay1199`: `asli-ya-nakli-web`, `asli-ya-nakli-helpline`, `asli-ya-nakli-radar`. Shared code is copied with its source version noted, never linked | Owner prefers segregated projects | 2026-12-25 | Accepted |
| D-004 | Repos stay **private until submission**, MIT licence | Licence required by the hackathons; public only when ready | 2026-12-25 | Accepted |
| D-005 | **Zero investment:** only free credits and free tiers (Twilio promo code, Nebius Builder Program credits, OpenRouter free tier, free hosting) | Owner's budget | 2026-12-25 | Accepted |
| D-006 | **Spec-driven work** with a decision log and independent reviews; one lean `AGENTS.md` per repo that any agent can follow; work continues on the PC or the laptop with GitHub as the hand-off | Owner wants clean structure that any agent can pick up | 2026-12-25 | Accepted |
| D-007 | Twilio entry is **Track 1: The Voice AI Agent** (chosen on the promo-code form) | A hotline that does real work | 2026-12-25 | Accepted |

## Kiro decisions (review pending)

| ID | Decision | Why | Spec | Review |
|---|---|---|---|---|
| K-001 | Partner site: **Nijama** (`https://nijama.tnjobs.site/nijama`) for job-offer scams; `check_partner.mjs` said callable on 2026-12-25 | A real Indian agentic site already listed; shows a real cross-site call | scam-check-site | Pending |
| K-002 | **Plain JavaScript ES modules + JSDoc + `// @ts-check`**, no build step, no runtime npm dependencies | The challenge runtime is plain JS for a static host; the same core copies into the Node repos | scam-check-site | Pending |
| K-003 | Published files live in `site/`; tests, scripts and docs stay outside it | Nothing private or dev-only gets published | scam-check-site | Pending |
| K-004 | Default model in the network: hosted Otari `alibaba/qwen3.8-flash`, as in the challenge template; visitors may pick OpenRouter | The judges' check and examples use it; it makes tool calls | scam-check-site | Pending |
| K-005 | Hosting (GitHub Pages or Cloudflare Pages) decided at the hosting task; both are free | GitHub Pages needs the repo public; Cloudflare Pages needs an account | scam-check-site | Pending |
| K-006 | RBI 2017 working days counted **Monday to Saturday**, from the day after the bank's message | RBI counts by the home branch's schedule, which the site cannot know; skipping only Sundays never shows a date later than the bank's | scam-check-site | Pending |
| K-007 | Verdicts `do_not_respond` / `be_careful` / `no_signs_found`, plus a Banned-words list per language tested over every Checker result | The site must never call a message safe; three levels map to "high sign", "any sign", "none" | scam-check-site | Pending |
| K-008 | Cases in **localStorage** under one key; refs left out of `get_desk_state`, read only through `get_case`; "delete all" is page-only | No server; keeps reference numbers away from the model and partners by default | scam-check-site | Pending |
| K-009 | Recommend **Cloudflare Pages** over GitHub Pages; no page-wide CSP | Cloudflare can send the sandbox-worker CSP and serve `site/` from a private repo; a fixed connect-src would block visitor-chosen providers | scam-check-site | Pending |
| K-010 | `check_message` returns `partnerText` (masked, ≤ 140 chars); the assistant sends only that to Nijama | The runtime does not filter partner requests, so code must prepare a safe text | scam-check-site | Pending |
| K-011 | Calendar-day windows count the incident date as day 1 (deadline = incident + N − 1) unless a source states another convention | The sources do not say whether day 0 or day 1; this choice can only show an earlier date | scam-check-site | Pending |
| K-012 | RBI one-time relief applies to transactions 1 Jan 2027 to 31 Dec 2027 | Para 76U: "up to one year from the effective date" (1 Jan 2027) | scam-check-site | Pending |
| K-013 | Supersedes K-010: `partnerText` is built only from Rule pack templates and the found Sign ids, with no visitor text; `mask()` dropped | Masking leaves names in; a template sends no visitor data at all | scam-check-site | Pending |
| K-014 | Share no actions through `bridge/bridge-actions.js` for now | Other sites can still run the network; sharing `check_message` is optional and adds review surface; revisit after Task 12 if time allows | scam-check-site | Pending |
| K-015 | Drop the screen-sharing / remote-access Sign family | No fetchable official page names it (only media reports of an I4C social-media post; the RBI booklet blocks scripts); re-add if an official page is found | scam-check-site | Pending |
| K-016 | Number class `ordinary_mobile` becomes `ten_digit` (standard 10-digit Indian number, mobile or landline) | The numbering plan does not split mobile from landline by first digit; TRAI's 1600 directions speak of "standard 10-digit numbers" | scam-check-site | Pending |
| K-017 | The 1600 Sign uses BFSI claim words only | 1600 is open to government, but the mandates cover only RBI-, SEBI-, PFRDA- and IRDAI-regulated entities | scam-check-site | Pending |
| K-018 | Show the operator and area letters of an SMS header raw, without naming them | No official URL gives the letter meanings; the -P/-S/-T/-G suffix is sourced | scam-check-site | Pending |
| K-019 | Number classes are decided on the written form: `0`/`+91`/`91` + 10 digits → `ten_digit` (landlines like 011… included); bare numbers starting with 1 (1800…) → `other_number`; `00` + another country code → `international` | Bare level-1 numbers are short codes or free-phone, but STD landlines also start with 1 once the 0 is removed | scam-check-site | Pending |
| K-020 | Supersedes K-019: number classes are decided on the national part (after `+91`, `0091`, `91` or `0` is removed), so `+91 1600…` stays `bfsi_1600`; prefixed 10 digits → `ten_digit` (landlines like 011… included); bare `1…` other than the series and short codes → `other_number`; `+`/`00` + another code → `international` | K-019 matched the series only on bare numbers, so a real 1600 number written with +91 got the 1600 Sign | scam-check-site | Pending |
| K-021 | Sign severities: `high` for impersonation, KYC/block, disconnection, parcel, credential request, investment, job offer, sextortion, relative emergency; `medium` for lottery/gift, loan offer, suspicious link, and both sender Signs. Patterns are request or threat phrases (e.g. "share the otp"), not bare words like "otp" or "courier" | High signs ask for money, credentials or act under threat; medium ones are common in real promotions too. Bare words would flag genuine OTP and delivery SMS | scam-check-site | Pending |
| K-022 | Pattern matching: start-of-word anchor only (Latin `\b`, Devanagari after space/punctuation), nukta and chandrabindu folded, and a match ignored after a pack negation word within 3 words | Hinglish stems ("otp bata") must match "otp batao"; genuine OTP SMS say "never share OTP"; Devanagari spellings vary | scam-check-site | Pending |
| K-023 | `site/rules/in.json` is exempt from the ~300-line file rule | It is data, and the design needs one copyable pack for the sibling repos | scam-check-site | Pending |
| K-024 | A Sign has `sources: [...]` instead of one `source` | Explanations draw on more than one official release; every sentence keeps a link | scam-check-site | Pending |
| K-025 | Supersedes the negation part of K-022: negations split into `before` (within 3 words) and `after` (within 2 words), both limited to the same clause, and also applied to alert words; no bare "kabhi"/"na" before a match | Hindi and Hinglish put the negation after the verb ("OTP शेयर न करें"); a negation in an earlier sentence ("Do not panic. Tell me the OTP") must not hide a scam line | scam-check-site | Pending |
| K-026 | `relative_emergency` and `suspicious_link` accept some false positives on real messages ("met with an accident", any https link) | These Signs only add caution; narrowing them further would miss the scam wording the sources describe | scam-check-site | Pending |
| K-027 | Supersedes K-025: before-negation window 5 words (whole phrase inside), after-negation 2 words, with `notAfterBefore` ("don't worry") and `notAfterAfter` ("nahi to", "वरना") exceptions; `.` ends a clause only before a space or the end; Signs may list `notWith` words (delivery agent, driver) | Bank safety SMS put "never" 4–5 words before "share your OTP"; delivery and ride OTP messages must not fire; Hinglish "na" and "nahi to" are not negations | scam-check-site | Pending |
| K-028 | Supersedes the matching parts of K-022, K-025 and K-027 with one rule set (design → Text): whole-word negations with a 5-word before-window cut by `windowStops`, a 2-word after-window, `pairs` for split negations, curly-quote folding, newline clause ends, a `…` gap of 0–4 words in patterns, `notWith` and `notWithCode` per Sign | One place to implement; review found scams hidden by negations aimed at another verb and real OTP messages that name the code or the courier | scam-check-site | Pending |
| K-029 | Amends K-028: before-negations need only `betweenAllowed` words between them and the match (replaces `windowStops`/`notAfterBefore`); `pairs` count only after the match; a `.` ends a clause unless a digit follows; codes for `notWithCode` exclude amounts and longer numbers; `notWith` uses phrases ("with the delivery"); real operator notices (non-payment, unused SIM) excluded from `disconnection` | Fifth review found scams hidden by negations aimed at another verb, courier scams hidden by bare "delivery", amounts read as codes, and real operator notices flagged high | scam-check-site | Pending |
