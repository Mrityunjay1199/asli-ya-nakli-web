# Requirements: india-depth (first impression, how we decide, bank links, case summary)

Follow-up to `peer-ready`. Start only after `peer-ready` Task 9 is pushed (same files: `index.html`, `i18n.js`, `main.js`, `rules/in.json`, `README.md`, `docs/STATUS.md`, `docs/DECISIONS.md`).

**Owner decision (chat, 25 Dec 2026):** after a review of 315 live entries in the challenge list, add four things: (1) a sharper promise and a "New here?" box at the top; (2) a "How we decide" section; (3) a bank-link check based on RBI's `.bank.in` circular; (4) a copyable summary of a saved case. Ideas come from reading other entries; no text, layout or code is copied, and everything is written from this site's own Rule pack and sources (challenge rules: the submission must be original work). Task 0 records this as the next free D-entry.

## Glossary
- **Bank claim**: the message contains a word from the bank list of the link rule (R3.1).
- **Bank link**: a link in the message whose host is not `bank.in` and does not end in `.bank.in`, while the message makes a Bank claim.

## R1. First impression
1. THE tagline in the header SHALL be replaced by one sharper sentence about what the visitor gets (a verdict with the reason, where to report, and by when), written for this site; and a "New here?" box SHALL sit above the check form, pointing to the example buttons. English and Hindi. Exact words are decided in Task 5 and go on the wording list.
2. THE example `kyc_sms` (bank KYC message with an invented link ending `.example`) SHALL now also show the Bank link Sign of R3, because it names a bank and has a link not on `.bank.in`. Its pinned sign ids change by a recorded K-row decision (peer-ready R1.5: a person decides); no sixth example is added.
3. THE new text SHALL NOT call any message safe or genuine.

## R2. How we decide
1. THE page SHALL have a section "How we decide", inside `<main>` after the cases section, with: for each Sign family (`signs`, `linkSigns`) its label, its explanation and its official source links, all read from the Rule pack; for each sender rule (`senderSigns`) its existing explanation and sources; and the site's own limits list `CANNOT_DO`, shown in the page language.
2. EACH Sign in the pack SHALL gain a `label` in English and Hindi (today a Sign has only `explain`), so the section needs no retyped text.
3. `CANNOT_DO` (`app.js`) SHALL stay the single source of the limits on the page and in `get_desk_state` (the network instructions and action descriptions carry their own wording and are not changed): the page shows it through `cannot_<n>` strings that a test compares with `CANNOT_DO` item by item (English text equal, Hindi present). No new limit is added by this spec.
4. THE section SHALL work with the assistant absent. A test SHALL fail when a Sign, a sender rule or a source id is missing from the section.

## R3. Bank-link check
1. THE Rule pack SHALL gain a source `rbi_bank_in_2025` and an array `linkSigns` with one entry `bank_link_not_bank_in`: `severity: "medium"`, `claimWords` (bank words only: `bank`, `banks`, `banking`, `hdfcbank`, `icicibank`, `axisbank`, `sbibank` and the four Hindi bank words; no bare `sbi`, `hdfc`, `icici`, `axis`, and no insurance, mutual-fund or card words), `domain: "bank.in"`, `label`, `explain` and `sources`. `claims` is not changed.
2. WHEN the message contains a `claimWords` word AND a link whose host is not `bank.in` and does not end in `.bank.in`, THE Checker SHALL add that Sign, quoting the first such link.
3. THE Checker SHALL read the host properly: lower-case; port, user-info and trailing dot ignored; the part before `@` never counts as the host (`https://x.bank.in@evil.example` is not on `.bank.in`); `sbi.bank.in.evil.example` and `bank.in.example` are not on `.bank.in`; punycode hosts are judged by their ASCII form; `[.]` and `(.)` read as `.` and `hxxp` as `http`; a link it cannot parse gives no Sign for it. `bank.in` itself counts as on the domain.
4. LINKS SHALL be recognised with a scheme (`http://`, `https://`, `hxxp://`) or a leading `www.`. Other forms are out of scope. Characters that can follow a link in running text (`.`, `,`, `;`, `:`, `!`, `?`, `)`, `]`, `"`, `'` and the Devanagari danda `।`) SHALL be trimmed from the end of the link before the host is read, so a real `.bank.in` link followed by one of them is not flagged.
5. WHEN every link is on `.bank.in`, or the message has no Bank claim, or there is no link, THE Checker SHALL add no Sign for this rule and SHALL NOT call a `.bank.in` link safe or genuine. The existing `suspicious_link` Sign is unchanged and may still apply to any link, including a `.bank.in` one; the README says so.
6. THE Sign's explanation SHALL say only: RBI asked banks to move their websites to `.bank.in` by 31 October 2025; this message mentions a bank and has a link that is not on it; that alone does not show the link is fake, and this site cannot tell who owns a link. It SHALL NOT say banks have or have not moved, SHALL NOT say what a visitor should do beyond what the pack's steps already say, and its Hindi SHALL say the same.
7. THE new Sign SHALL flow through the page, the assistant's `check_message` and the shared reads of `peer-ready` with no other code, and tests SHALL show it.

## R4. Case summary
1. EACH saved case on the page SHALL have a "Copy summary" button that puts a plain-text summary on the clipboard in the page language: title, date, what happened, each deadline with its date, days left "as of <today's date>" and its source link, and the reference numbers.
2. THE summary SHALL be built by a pure function in `js/core/` from the case as `Page.caseView(c, today, true)` returns it, with the days-text function passed in (core imports no page code). Reference numbers SHALL NOT appear in `getState`, in any new action or shared read, and `caseSummary` SHALL NOT be registered as an action. (They are already readable through the `get_case` and `delete_case` results, as before; the `save_case` result leaves them out.)
3. THE button SHALL say when the text was copied. WHEN the clipboard is blocked, THE page SHALL reveal a read-only text box with the summary selected so the visitor can copy it by hand.

## Out of scope
- Link shorteners, look-alike brand names and any other link rule: the pack has no official source for them. `.fin.in`: only after its own source is verified. Banks the circular does not name (for example regional rural banks): the README says the circular names commercial, urban co-operative, state co-operative and district central co-operative banks.
- A demo companion site that calls this one. A mock-router chat (the runtime's mock only returns a stub line). Signed or hashed cards.

## Needs owner
- Wording review of every new string, the new `label` of every Sign (Hindi), and the new Sign's Hindi text (wording list in `docs/STATUS.md`).
