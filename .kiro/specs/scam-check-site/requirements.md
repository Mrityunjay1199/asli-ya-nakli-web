# Requirements: Asli ya Nakli? scam-check website

## Introduction

Asli ya Nakli? ("Real or Fake?") is an open agentic website for people in India who got a suspicious call, SMS or WhatsApp message. It checks the message and the sender against official Indian rules (TRAI, DoT, RBI, MHA/I4C), explains the verdict, gives the official reporting steps with their deadlines, and drafts the complaint text. An assistant runs in the visitor's browser on the visitor's own LLM key and calls the site's own functions. It can ask a partner agentic website (Nijama, Tamil Nadu job-offer scams) after the visitor agrees.

Entry for the Open Agentic Web Challenge (Cognizant). Deadline: 11 Jan 2027, 16:00 UTC (21:30 IST). Challenge rules used here: `docs/research/challenge-rules.md`.

Facts used by the site: `docs/research/official-facts.md`. A fact that is not in that file, with a source, must not appear in the site.

## Glossary

- **Checker**: site code (not the model) that decides the verdict.
- **Rule pack**: the data file with India's rules, patterns and sources (`site/rules/in.json`).
- **Sign**: one scam signal found in a message, with the quoted text that triggered it.
- **Case**: a saved record in the visitor's browser of one incident, its reference numbers and deadlines.
- **Partner**: another open agentic website whose agent network this site's assistant may call.
- **Partner text**: the text the Checker builds for a partner request from Rule pack templates and the found Sign ids only, with no visitor text, at most 140 characters.
- **Today**: the current date in India (Asia/Kolkata), passed to the Checker by the page.
- **Banned words**: words that call a message safe or genuine, listed per language in the Rule pack (en "safe", "genuine", "legit", "trusted"; hi "सुरक्षित", "असली है"; Hinglish "safe hai", "asli hai"), matched as whole words. **Site text** is every string the site writes (Rule pack text, page strings, step labels, notes, fixed draft text); quotes of the visitor's own text, the Rule pack's own `bannedWords` list and the network instructions (which name the words to forbid them) are not Site text.

## Requirement 1: Check a message without AI

**User story:** As a person who got a suspicious message, I want to paste it and see a verdict, so that I know whether to respond, even without an LLM key.

1. WHEN the visitor submits message text, THE Checker SHALL return one verdict: `do_not_respond`, `be_careful` or `no_signs_found`.
2. THE site SHALL NOT use any Banned word in Site text.
3. WHEN the Checker finds a Sign, THE site SHALL show the quoted text that triggered it (the matched words plus up to 4 words on each side, from the visitor's own text), a plain explanation and the official source link.
4. THE Checker SHALL detect each of these Sign families that `official-facts.md` backs with a source naming it: digital arrest or impersonation of police/CBI/ED/customs/TRAI/DoT/RBI; KYC or account block; electricity, gas or SIM disconnection; courier or parcel with illegal items; request for OTP, PIN, CVV or password; screen-sharing or remote-access app; investment or trading group; job offer, including task or part-time jobs paying for likes or reviews (`job_offer`); lottery, gift or prize; loan offer; sextortion; relative or friend in an emergency asking for money; suspicious link. A family with no such source SHALL be left out or merged into a sourced one, with a K-row in `docs/DECISIONS.md`. The `job_offer` family (sourced by the Chakshu category "job/gift/lottery/loan offers") SHALL be kept, as the partner trigger; lottery and loan stay separate families that do not trigger the partner.
5. THE Checker SHALL detect Signs in English, Hindi (Devanagari) and Hinglish (Hindi in Latin script) text.
6. WHEN a message has no Sign, THE site SHALL say no scam signs were found and that this does not prove who sent the message.
7. WHEN the assistant is not configured or fails to boot, THE page SHALL still check messages, check senders, give steps, make drafts and keep cases.
8. WHEN the message text is empty or longer than 4000 characters, THE Checker SHALL refuse with `{ok:false, reason, field:"text"}`.

## Requirement 2: Check the sender

**User story:** As a recipient, I want to know what the sender's number or SMS header says about it, so that I can spot a fake "bank" call.

1. WHEN the visitor gives a phone number, THE Checker SHALL classify it as exactly one of: `promo_140`, `bfsi_1600`, `service_1601`, `ordinary_mobile`, `international`, `short_code`, `other_number`. Each class except the fallback `other_number` SHALL have a source in `official-facts.md`. IF Task 0 finds no source for `ordinary_mobile` or `international`, THEN that class and the Signs that depend on it SHALL be left out and the gap listed in STATUS → Needs owner.
2. WHEN the channel is `call` AND the message or the visitor's description claims to be a bank, insurer, mutual fund or other BFSI body (matched by the Rule pack's BFSI claim words; government is added only if Task 0 finds a source requiring government service calls to use 1600) AND the number is `ordinary_mobile` (classified from the number, or stated by the visitor as "an ordinary mobile number" when they do not give it), THE Checker SHALL add a Sign saying that service and transaction calls from these institutions come from the 1600 series, with the source.
3. WHEN the visitor gives an SMS header, THE Checker SHALL parse the `XY-ABCDEF-S` form, name the suffix meaning (-P promotional, -S service, -T transactional, -G government), and give the TRAI header lookup link. WHEN the header has no suffix (`XY-ABCDEF`), THE Checker SHALL parse it, say no suffix is shown, and add no suffix Sign.
4. WHEN a message contains an alert word from the Rule pack (for example KYC, blocked, OTP) AND the header suffix is -P, THE Checker SHALL add a Sign saying the message reads as an alert but the header marks it promotional. IF Task 0 finds no official source for the alert words, THEN this Sign SHALL be left out and the gap listed in STATUS → Needs owner.
5. THE Checker SHALL include in every sender result that the site cannot tell who owns a number or header.
6. WHEN a number is longer than 20 characters or a header longer than 15, THE Checker SHALL refuse with `{ok:false, reason, field}`.

## Requirement 3: Reporting steps and deadlines

**User story:** As a victim or target, I want the right place to report and the deadline, so that I act in time.

1. THE site SHALL give reporting steps for these situations: money lost; fraud attempted but no money lost; unwanted commercial call or SMS; international call showing a +91 number; unknown mobile connection in my name.
2. WHEN money was lost, THE steps SHALL put first, in this order: call 1930, report at cybercrime.gov.in, call the bank's official helpline.
3. WHEN money was lost AND the visitor gives the transaction date, THE site SHALL pick the RBI rule by the transaction date and show the rule, its conditions, its source, and that it covers unauthorised electronic transactions only (zero liability needs a third-party breach without the customer's negligence; the bank decides whether a case qualifies):
   - transaction on or after 1 Jan 2027: zero liability for a third-party breach reported to the bank within 5 calendar days of the transaction; the one-time relief with all its conditions from `official-facts.md`; the rule covers commercial banks other than small finance banks, payments banks, RRBs and local area banks, and for those the site SHALL say it has not checked their rule and to ask the bank;
   - earlier transaction: zero liability within 3 working days and limited liability within 4 to 7 working days, counted from the day after the visitor received the bank's message about it (the visitor gives that date; the transaction date is used when it is not given, and the site says so); the rule covers scheduled commercial banks (including RRBs), small finance banks and payments banks, and for other banks the site SHALL say it has not checked their rule and to ask the bank.
4. WHEN the site counts working days, THE site SHALL count Monday to Saturday (so the date shown is not later than a branch schedule that skips Sundays and some Saturdays) and SHALL say that bank holidays are not known to the site and to report earlier.
5. WHEN fraud was attempted, THE site SHALL give Chakshu with its 30-day window.
6. WHEN the message is unwanted commercial communication, THE site SHALL give the 1909 complaint with its 7-day window and the DND condition recorded in `official-facts.md` (complaints about registered senders need a DND preference; unregistered senders can be reported without one).
7. THE site SHALL compute each calendar-day deadline counting the incident date as day 1 (deadline = incident date + N − 1), unless `official-facts.md` records another convention for that window, and show the date, its weekday and the days left from Today; WHEN the deadline has passed, THE site SHALL say so and still show the step.
8. WHEN the incident date or the bank message date is not a valid date or is after Today, or the bank message date is before the transaction date, THE site SHALL refuse with `{ok:false, reason, field}` naming that field.
9. Every step SHALL carry an official URL or phone number from the Rule pack.

## Requirement 4: Complaint drafts

**User story:** As a visitor, I want the complaint text written for me, so that I can paste or send it quickly.

1. THE site SHALL draft a 1909 SMS complaint in the format from the Rule pack, and a Chakshu description.
2. THE drafts SHALL contain only details the visitor gave plus the fixed format text.
3. THE site SHALL offer a copy button for each draft and SHALL NOT send anything itself.
4. WHEN a draft field is longer than its limit in the design, THE site SHALL refuse with `{ok:false, reason, field}`.

## Requirement 5: Saved cases

**User story:** As a visitor, I want to keep my reference numbers and deadlines, so that I can follow up.

1. WHEN the visitor saves a Case, THE site SHALL store what happened, the date, reference numbers (for example an NCRP acknowledgement) and the deadlines computed by the site.
2. THE site SHALL store Cases only in the visitor's browser (localStorage).
3. WHEN the visitor deletes a Case, THE site SHALL ask for confirmation first.
4. THE site SHALL NOT put Case reference numbers in a partner request or in the state the assistant reads by default.
5. WHEN the visitor chooses "delete all cases", THE site SHALL ask for confirmation, then remove every Case.
6. WHEN a Case title is longer than 80 characters, or it has more than 5 reference numbers or one longer than 40 characters, THE site SHALL refuse with `{ok:false, reason, field}` and store nothing.

## Requirement 6: Assistant

**User story:** As a visitor, I want to describe what happened in my own words and language, so that I get help without filling forms.

1. THE site SHALL embed the open agentic web runtime with a chat, and an interface to choose the LLM provider, model and key.
2. THE network instructions SHALL tell the assistant to take verdicts, sender checks, steps and drafts only from the site's actions and not to state any rule, number or deadline that no action returned.
3. THE network instructions SHALL tell the assistant to reply in the visitor's language: English, Hindi or Hinglish.
4. THE network instructions SHALL list what the site cannot do: identify a number's owner, file a complaint or police report, recover money, give legal advice.
5. WHEN the Checker finds the job-offer Sign, THE Checker SHALL return a Partner text, and THE network instructions SHALL tell the assistant to ask Nijama only after the visitor agrees on the consent card, sending the Partner text and nothing else.
6. THE network SHALL list 4–6 sample queries in English that the site can answer, including one it must decline.
7. WHEN the live check (Task "Live model check") runs each sample query, THE replies SHALL follow 6.2–6.4 and the decline query SHALL be declined.

## Requirement 7: Conformance and hosting

**User story:** As the entrant, I want the site to pass Stage 1, so that it is judged.

1. THE site SHALL publish `agent-manifest.json`, the `.network.json`, `agent-mcp.json`, `links.json` and the `.well-known` files, each served with `Access-Control-Allow-Origin: *`.
2. THE site SHALL be served over HTTPS at a public URL from submission until the end of judging (18 Jan 2027, 17:00 PT).
3. WHEN `node conformance/check_site.mjs <url>` from the challenge repo runs on the public URL, THE result SHALL be `Result: PASS`.
4. THE site SHALL load no third-party scripts and SHALL NOT put any key, token or personal data in a published file.
5. WHERE the host can set response headers, THE site SHALL serve `runtime/sandbox-worker.js` with the Content-Security-Policy the challenge skill gives; otherwise the README SHALL list it as a limit.
6. The site SHALL be listed in the challenge repo's `docs/agentic_websites.md` by pull request.

## Requirement 8: Language and accessibility

1. THE page SHALL be English first, with a Hindi toggle that switches every string in `js/i18n.js` and the Rule pack text shown on the page (the runtime's own chat and settings text stays English).
2. THE page SHALL use body text of at least 16px, tap targets of at least 44×44 CSS px, and text contrast of at least 4.5:1.
3. WHEN the viewport is 360 CSS px wide, THE page SHALL show every control without horizontal scrolling.
4. WHEN hosting starts, THE owner SHALL have approved the Hindi and English Site text and the network instructions.
5. THE page SHALL say that, when the visitor chats with the assistant, their messages and the page data the assistant reads (case list, a case's details when asked, last check) go to the LLM provider they chose.

## Requirement 9: Submission

1. THE repo SHALL be public with the MIT license at submission, with a README giving setup, test and hosting steps.
2. THE Devpost submission SHALL meet the submission rules in `docs/research/challenge-rules.md` (video under 2 minutes, the entrant explaining the project, not AI-generated), after the owner confirms the full list on the Devpost rules page.
3. THE README SHALL describe the Rule pack and Checker as a component other countries can copy.
