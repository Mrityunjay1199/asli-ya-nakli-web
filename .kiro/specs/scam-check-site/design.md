# Design: Asli ya Nakli? scam-check website

## Overview

A static site (HTML, CSS, ES modules, no build step, no npm dependencies) with:

1. A **Rule pack** (`rules/in.json`): sender rules, sign patterns, reporting channels, deadlines, sources. All India-specific content lives here.
2. A **Checker** (`js/core/`): pure functions over the Rule pack. No DOM, no network, so they run in the browser, in Node tests and later in the helpline and radar repos (copied, with the version noted).
3. The **page** (`index.html`, `js/page/`): forms and panels for check, steps, drafts and cases. Works with no AI.
4. The **assistant**: the challenge's browser runtime (`runtime/`, copied unchanged from `cognizant-ai-labs/agentic-web` `skills/agentify-website/runtime/`, commit noted in `docs/SOURCES.md`), a one-agent network, and site actions that wrap the page's functions.

Principle: **code decides, the model explains.** Verdicts, number classes, deadlines and drafts come from the Checker. The model picks which action to call and puts the result in the visitor's language.

## Layout

All paths below are under `site/` (the published root, K-003), except `tests/`, `scripts/` and `docs/`. See `AGENTS.md` → Architecture.

```
index.html                 page; English first, Hindi toggle
css/site.css               page styles + assistant.css from the skill template
rules/in.json              Rule pack (India), with "version" and "checked" date
js/core/text.js            normalise (Devanagari + Latin), tokens, clauses, quote extraction
js/core/match.js           pattern matching, negation, notWith, codes (K-028..K-035)
js/core/sender.js          checkSender()
js/core/checker.js         checkMessage()
js/core/dates.js           date parsing, working/calendar day maths
js/core/steps.js           getReportSteps()
js/core/drafts.js          draftComplaint()
js/i18n.js                 page strings, en + hi
js/page/app.js             App.page: state and operations (module)
js/page/cases.js           Case store over localStorage
js/page/render.js          rendering of result, steps, drafts and cases panels
site-actions.js            registerActions(): wraps App.page operations
site.js                    boots runtime, greeting, dialogs
asli_ya_nakli.hocon        network source
agent-manifest.json, links.json                                              (hand-written source)
asli_ya_nakli.network.json, agent-mcp.json, .well-known/*                    (built; never edit by hand)
bridge/                    action-bridge.html and agent-manifest.json, written by the build; bridge-actions.js shares three reads (peer-ready, K-071)
runtime/                   challenge runtime, unchanged
```
Outside `site/`:
```
tests/core/*.test.mjs, tests/page/*.test.mjs, tests/site/*.test.mjs   node --test (npm test)
tests/site/                skill test stand-ins (stub_*.mjs, scripted_model.mjs), paths point to ../../site/
scripts/                   build.sh, serve.sh, check.sh: call the challenge repo's scripts
package.json               "test" script only; no dependencies
docs/research/official-facts.md, docs/SOURCES.md
```


## Rule pack (`rules/in.json`)

```json
{
  "version": "0.1.0",
  "country": "IN",
  "checked": "2026-12-25",
  "timeZone": "Asia/Kolkata",
  "sources": { "pib_tcccpr_2025": {"title": "...", "url": "https://www.pib.gov.in/...", "date": "2025-02-12"}, "...": {} },
  "bannedWords": {"en": ["safe", "genuine", "legit", "trusted"], "hi": ["सुरक्षित", "असली है"], "hinglish": ["safe hai", "asli hai"]},
  "sender": {
    "series": [
      {"id": "promo_140", "prefix": "140", "meaning": {"en": "...", "hi": "..."}, "source": "..."},
      {"id": "bfsi_1600", "prefix": "1600", "meaning": {...}, "source": "..."},
      {"id": "service_1601", "prefix": "1601", "meaning": {...}, "source": "..."}
    ],
    "tenDigit": {"digits": 10, "source": "pib_1600_rbi_2025"},
    "shortCodes": [{"value": "1909", "meaning": {...}, "source": "trai_ucc_faq"}, {"value": "1930", ...}, {"value": "1963", ...}, {"value": "1800110420", ...}],
    "headerSuffixes": {"P": {...}, "S": {...}, "T": {...}, "G": {...}, "source": "..."},
    "headerLookup": {"url": "https://smsheader.trai.gov.in/", "source": "trai_header_lookup"},
    "cannotTellOwner": {"en": "...", "hi": "..."}
  },
  "signs": [
    {
      "id": "digital_arrest",
      "severity": "high",
      "patterns": {"en": ["digital arrest", "..."], "hi": ["डिजिटल अरेस्ट", "..."], "hinglish": ["giraftar kar", "..."]},
      "explain": {"en": "...", "hi": "..."},
      "sources": ["pib_digital_arrest_2024", "pib_digital_arrest_pm_2024", "pib_chakshu_categories_2026"]
    }
  ],
  "claims": {"bfsi": ["bank", "बैंक", "insurance", "mutual fund", "..."], "government": ["..."]},   // checkMessage returns claim keys: "bfsi", "government"
  "alertWords": ["kyc", "blocked", "otp", "...", "ब्लॉक"],
  "partner": {"nijama": {"sign": "job_offer",
                         "template": {"en": "A message offering a job or paid tasks{extra}. Is this a known job-scam pattern?"},
                         "extra": {"request_credentials": " that also asks for an OTP or PIN", "suspicious_link": " that also has a link"}}},
  "channels": [
    {"id": "cyber_1930", "kind": "phone", "value": "1930", "label": {...}, "source": "..."},
    {"id": "chakshu", "kind": "url", "value": "https://sancharsaathi.gov.in/sfc/", "windowDays": 30, "windowSource": "chakshu", "sources": ["..."]}   // deadline.source = windowSource (K-044)
  ],
  "situations": {
    "money_lost": ["cyber_1930", "ncrp_portal", "bank_helpline"],
    "attempted_fraud": ["chakshu"],
    "spam_commercial": ["ucc_1909"],
    "intl_call_plus91": ["intl_call_report"],
    "unknown_connection": ["tafcop"]
  },
  "rbiLiability": [
    {"id": "rbi_2017", "transactionsTo": "2026-12-31", "count": "working_days_after_bank_message",
     "zeroWithin": 3, "limitedWithin": 7, "limitedCaps": [{"cap": 5000, "accounts": {...}}, ...], "limitedRule": {...}, "appliesTo": {...}, "notCovered": {...}, "scope": {...}, "source": "rbi_2017"},
    {"id": "rbi_2027", "transactionsFrom": "2027-01-01", "count": "calendar_days_after_transaction",
     "zeroWithin": 5, "appliesTo": {...}, "notCovered": {...}, "scope": {...},
     "oneTimeRelief": {"maxGrossLoss": 50000, "percent": 85, "cap": 25000, "within": 5,
                       "transactionsTo": "2027-12-31", "conditions": {...}}, "source": "rbi_2026_167"}
  ],
  "drafts": {"ucc_1909": {"format": "The UCC, {sender}, {date}", "dateFormat": "dd/mm/yy", "source": "..."}, "chakshu": {...}},
  "senderSigns": [{"id": "bfsi_not_1600", "severity": "medium", "source": "..."}, {"id": "alert_on_promo_header", "severity": "medium", "source": "..."}],
  "reasons": {"text_too_long": {"en": "...", "hi": "..."}, "...": {}},
  "notes": {"noSigns": {...}, "holidays": {...}, "passed": {...}, "dndUnregistered": {...}, "fromWhatYouSaid": {...}}
}
```

Only `claims.bfsi` triggers the 1600 Sign (Req 2.2). Sign ids are those in `official-facts.md` → Rule pack map.

The pack also holds, as built in Task 1: `sources[].title` as `{en, hi}`; `sender.tenDigit`, `sender.international`, `sender.otherNumber` meanings; `headerSuffixes.none`; `rbiLiability[].limitedRule` / `afterRule`; `drafts.*.note` and `drafts.chakshu.dateFormat` (`dd/mm/yyyy`); `partner.nijama.join`; `notes.bankDateMissing`, `notes.workingDays`. A Sign, a sender Sign and a channel carry `sources: [...]` (every source its explanation draws on); the first one is the link shown first. `in.json` is a data file and is exempt from the ~300-line rule (K-023).

Rules: Banned words are matched as whole words over Site text (requirements glossary): Latin with `\b`, Devanagari with whitespace or punctuation (`[\s\p{P}]` or string edge) as the boundary. The `bannedWords` field itself is not scanned. Every sign, series, short code, channel, rule and draft names a `source` id that exists in `sources`, and that source is in `official-facts.md` and names that item (Task 0 records the mapping in `official-facts.md` → "Rule pack map"). A test enforces the id and URL part. All user-facing text (en and hi) for Checker results lives in the pack; `.hocon` instructions hold no facts.

Sign families: Task 0 checks each family of Req 1.4 against an official source. Families with none are dropped or merged, with a K-row; the pack ships only sourced ones.

Medium facts (`official-facts.md`): the 1909 SMS format, the header-suffix start date and the bank helpline list are re-checked in Task 0. Any still Medium is shown with "format from TRAI FAQ" or similar on the page.

## Dates

- Today is the Asia/Kolkata date, computed by the page (`Intl.DateTimeFormat` with `timeZone`), passed in as `YYYY-MM-DD`. Core never reads the clock.
- Calendar-day windows (1909: 7, Chakshu: 30, RBI 2027: 5): the incident date is day 1, so deadline = incident date + N − 1 (incident 1 Jan, 7-day window → 7 Jan). This can only show a date earlier than the real one. Task 0 records the convention for each window if a source states it; a stated convention replaces this default (K-011).
- RBI 2017 working days: counted from the day after the bank's message date (the visitor gives it; else the transaction date, with a note). Monday to Saturday count as working days, Sunday does not. A branch that skips Sundays, some Saturdays and holidays has a later date than the one shown. The result says bank holidays are not known and to report earlier.
- The rule is picked by transaction date: on or before 31 Dec 2026 → `rbi_2017`; on or after 1 Jan 2027 → `rbi_2027`, plus the one-time relief while the transaction is on or before 31 Dec 2027 ("up to one year from the effective date", K-012). Each rule shows its `appliesTo` and the "not checked, ask your bank" line for other banks.
- `bankMessageDate` must be a valid date, not after today and not before `incidentDate`; without `incidentDate` it is refused (`field: "incidentDate"`).
- Days left = deadline − today. Negative = passed: the step stays, with the `passed` note.

## Checker API (pure)

```js
checkMessage({ text, number?, numberKind?: "ten_digit", header?, channel?: "call"|"sms"|"whatsapp" }, rules)
                // numberKind: the visitor says "an ordinary 10-digit number" without giving it; ignored when number is given
  -> { ok: true,
       verdict: "do_not_respond"|"be_careful"|"no_signs_found",
       signs: [{ id, severity, quote, explain: {en, hi}, sources: [...] }],   // first source is the link shown first (K-024, K-038)
       claims: ["bfsi"|"government"...],          // keys of the pack's claim words
       senders: [checkSender(...)],                 // one for the number, one for the header, each if given
       partnerText: string | null,  // only when the job_offer Sign is found: pack template + an "extra" per other found Sign that has one, no visitor text, ≤ 140 chars
       note: {en, hi} }  // for no signs: "No scam signs found. This does not prove who sent it."
   | { ok: false, reason, field }

checkSender({ number? | header? | numberKind?, channel?, claims?, alert? }, rules)   // exactly one of number, header or numberKind
  -> { ok: true,
       kind: "promo_140"|"bfsi_1600"|"service_1601"|"ten_digit"|"international"|"short_code"|"other_number"|"header",
       meaning: {en, hi}, header?: {prefix, sender, suffix, suffixMeaning}, signs: [...], source,   // prefix = the "XY" letters, shown without a label or meaning (K-018)
       number?,   // the number as given, when one was given
       lookup?, cannotTellOwner: {en, hi} }
   | { ok: false, reason, field }

getReportSteps({ situation, incidentDate?, bankMessageDate?, today }, rules)
  -> { ok: true, situation,
       steps: [{ order, channelId, label, value, kind, deadline?: {date, weekday, daysLeft, passed, rule, source} }],
       rbi?: { rule, zeroLiabilityBy, limitedLiabilityBy?, oneTimeRelief?, appliesTo, notCovered?, countedFrom, source },
                // zeroLiabilityBy, limitedLiabilityBy and oneTimeRelief.reportBy: {date, weekday, daysLeft, passed}
                // plus scope (unauthorised transactions only) and, for rbi_2017, limitedCaps by account type
                // spam_commercial steps and the ucc_1909 draft carry notes.dndUnregistered (only the sourced half: unregistered senders need no DND preference)
                // K-043: each step also has sources: [...] and notes: [{id, en, hi}] (passed, dndUnregistered); weekday is the English name;
                // deadline.rule is "calendar_days_incident_day_1"; rbi also carries limitedRule (2017) or afterRule (2027)
       notes: [...] }   // [{id, en, hi}]: bankDateMissing, workingDays, holidays (rbi_2017); passed when an RBI date has passed
   | { ok: false, reason, field }

draftComplaint({ kind: "ucc_1909"|"chakshu", sender?, date?, summary?, today }, rules)   // date YYYY-MM-DD, valid and not after today
                // required: ucc_1909 → sender, date; chakshu → summary, date (sender optional)
  -> { ok: true, kind, text, sendTo, note, notes, source } | { ok: false, reason, field }
                // K-045, K-046: notes = [{id, en, hi}] (dndUnregistered on ucc_1909); only the kind's own fields are read;
                // limits on the raw value in code points, then trimmed; sender whitespace collapsed; a 1909 sender with "," refused

```

- `checkMessage` passes its `claims`, `channel` and whether an alert word was found to `checkSender`. The 1600-series Sign fires only for `channel: "call"`, a BFSI claim (K-017) and `ten_digit`. The -P Sign fires only for an alert word and a -P suffix. A header without a suffix parses with "no suffix shown" and no suffix Sign.
- `checkSender` treats `null`, `undefined` and `""` fields as absent, refuses a non-object input, and ignores a `claims` value that is not an array. Sender Signs: `checkSender` emits them; `checkMessage` copies them into `signs` with `quote` = the number or header as given, or `null` plus the `fromWhatYouSaid` note when only `numberKind` was given. `numberKind` alone gives a sender result with `kind: "ten_digit"` and no number.
- Verdict: computed over the message Signs plus every sender Sign (both sender Signs are `medium`, so alone they give `be_careful`): any `high` sign → `do_not_respond`; else any sign → `be_careful`; else `no_signs_found` with the note.
- Refusals from core and `App.page`: `{ok:false, reason, field}` (AGENTS.md) with `reason` a key of the pack's `reasons`. The page shows the pack text in the chosen language. `site-actions.js` and `reviewDetails` turn the key into the pack English text: `{ok:false, reason: <text>, code: <key>, field}` (or `{refusal: <text>}`), and the model puts it in the visitor's language.
- `partnerText` joins several extras with "and".
- Quote: the matched words plus up to 4 words on each side, cut from the visitor's original text.
- Text (K-028, superseding the matching parts of K-022/K-025/K-027): matching runs on normalised text with an offset map back to the original, so quotes are cut from the original.
  - Normalise text and patterns alike (K-036): each raw code point is decomposed (NFD), so precomposed and decomposed forms match and the offset map points into the raw text; lower-case; zero-width characters removed; curly quotes `’ ‘ ʼ` → `'`; Devanagari nukta removed and chandrabindu → anusvara; Devanagari digits → ASCII digits; runs of any Unicode space except newline → one space. A newline is kept as a clause end. Non-strings normalise to empty text.
  - Clauses end at a newline (the ending character belongs to no clause), at a `,` unless the next word is in `negations.continuers` ("OTP aaya hai, woh bata dijiye" stays one clause), `।`, `!`, `?`, `;`, at a `.` at the end of the text, or at a `.` followed by whitespace and then a character that is not a digit ("OTP. OTP शेयर" splits; "Rs. 500" and "9.30" do not).
  - A pattern matches at a word start (Latin after `\b`; Devanagari after whitespace, punctuation or the clause start); a pattern starting with punctuation (`.apk`) has no start anchor. A pattern may end inside a word; the rest of that word belongs to the match ("otp bata" matches "otp batao"). `…` inside a pattern stands for 0 to 4 whole words of the same clause ("your electricity … will be disconnected"); the part before `…` must end at a word end and the part after it must start at a word start; the gap counts only tokens that hold a word character, and fails if it holds a `negations.inGap` word ("OTP kisi ko mat batana" does not match `otp … bata`).
  - Word characters are Unicode letters, marks and digits (`\p{L}\p{M}\p{N}`, so Devanagari vowel signs stay in the word). Words are whitespace-separated tokens with leading and trailing non-word characters removed; tokens that become empty are dropped and not counted. Negation phrases and `notWith` compare whole words.
  - A match is ignored (negated) when, in the same clause: (a) a `negations.before` phrase lies wholly within the 5 words before it and every word between that phrase and the match is in `negations.betweenAllowed` ("never asks you to share your OTP" is negated; "kabhi nahi milega OTP bata do", "don't be scared just share the OTP" and "was not received please share OTP" are not); or (b) a `negations.after` phrase starts within the 2 words after it and the word after that phrase is not in `notAfterAfter` ("nahi toh", "वरना"); or (c) both words of a `negations.pairs` entry stand within the 10 words after the match, the first before the second, with no `notAfterAfter` word between the match and the first ("ओटीपी बताने के लिए बैंक कभी फोन नहीं करता" is negated; "OTP bata do warna kabhi refund nahi milega" is not).
  - The same negation rule applies to `alertWords`.
  - A Sign may list `notWith` words: a match is ignored when one of them is a word of the same clause (or of the whole message, when the Sign sets `notWithScope: "message"`) ("share the OTP with the delivery agent"). `notWith` entries may be phrases ("with the delivery") and may use `…` as in patterns ("driver … ko" covers "driver bhaiya ko"), matched as whole words. With `notWithCode: true`, a match is also ignored when the clause holds a code: a run of 4 to 8 digits (Devanagari digits are already folded to ASCII) with a pack `codeWords` word (otp, code, dac, pin, ओटीपी, कोड) among the 2 words before it or the 3 words after it ("OTP 4521", "482913 is your OTP"), that is not next to another digit, `/`, `-`, `:` or a `.` that is followed by a digit (dates, times, amounts with decimals; a clause-ending full stop does not count), not one half of a 10-digit number written with one space inside ("98765 43210"), not after a currency mark with an optional space (`rs`, `rs.`, `inr`, `₹`, `रु`), not before an optional space and a currency word (`rupees`, `rupaye`, `rs`, `रुपये`, `रु`), and not a pack short code (a genuine message carries its code; a fraudster asks for one).
  - A Sign may set `wholeToken: true` (only `suspicious_link`, ui-redesign Req 5.1): its link-pattern match is preferred and its `matched` words grow to the whole link; the quote is cut as for any other match.
- Numbers (K-020): (1) strip spaces, `-`, `(`, `)` and `.`; any other non-digit except a leading `+` is refused (`field: "number"`), and so is input with no digits left. The 20-character limit is checked on the input as given, before stripping. (2) A leading `+` or `00`: country code 91 → the rest is the national part, marked prefixed; another country code → `international`; `+` or `00` with no digits after it is refused, and so are `+91`/`0091` with nothing after them and a country code starting with `0` (`+0…`, a bare `0000000000`). Devanagari digits count as digits. After `+91`/`0091`, one more leading `0` is dropped (`+91 0 11…`). Else 12 digits starting `91`, or 11 digits starting `0` → the last 10 digits, marked prefixed; else the number as given, bare. (3) On the national part, in order: a pack short code or fixed number (1909, 1930, 1963, 1800110420) → `short_code`; `140…` at 10 digits → `promo_140`; `1600…` / `1601…` → `bfsi_1600` / `service_1601` (series match only at 10 digits; shorter goes on to the next steps); `1800…` → `other_number`; 10 digits and prefixed (an STD landline such as `011…` included) → `ten_digit`; 10 digits, bare, not starting with 0 or 1 → `ten_digit`; anything else → `other_number`.
- Limits: text 1–4000 chars; number ≤ 20 chars; header ≤ 15 chars; draft `sender` ≤ 20, `summary` ≤ 500; case `title` ≤ 80, `refs` ≤ 5 items of ≤ 40 chars each.

## Page (`js/page/`)

`App.page` (single instance, exported from `app.js`):

- `getState()` → `{ today: {iso, label}, rulesVersion, rulesChecked, lastCheck: {verdict, signIds} | null, cases: [{id, title, date, situation, deadlines}], casesVersion, cannotDo: [...], links: {nijama: href | null} }`, with `today` also giving `yesterday` (ISO and weekday). Case `refs` are left out. `getState` and `getCase` recompute each stored deadline's `weekday`, `daysLeft` and `passed` from the current today on every read. `links.nijama` is read from the page's static "Related checker" link to Nijama, present whether or not a check was rendered; it is `null` until Task 10 adds the link.
- `checkRead({text, number, numberKind, header, channel})` → runs the Checker and returns the result; no render, no `lastCheck` change. `check_message` wraps it.
- `getCase({id})` → the full Case, refs included, for when the visitor asks about it.
- `check({text, number, numberKind, header, channel})` → runs the Checker, renders the result panel, sets `lastCheck`, returns the result. Only this method sets `lastCheck`.
- `steps({situation, incidentDate, bankMessageDate})`, `draft({...})` → pure reads, also used by the page forms.
- `saveCase({title, date, refs, situation})` → validates limits, computes deadlines with `getReportSteps({situation, incidentDate: date, today})` (no bank message date) and stores only each deadline's date, rule and source (step deadlines and, for `money_lost`, the RBI dates); a refusal on `incidentDate` is returned as `field: "date"`, bumps `casesVersion`, renders the list.
- `checkDeleteCase({id, expectedVersion})` → read-only check (unknown id, stale version), used by `deleteCase` and by the dialog's `reviewDetails`.
- `deleteCase({id, expectedVersion})` and `deleteAllCases({expectedVersion})` → refuse a stale version, remove, render. The page's own buttons confirm with a dialog first.
- Refusals return `{ok:false, reason, field}` (reason = pack key) and change nothing; operations never throw on bad input and never move focus.

The Rule pack is loaded once: the page and `site-actions.js` `fetch` `rules/in.json` at boot and pass it to `App.page`; Node tests read it with `readFile` and pass it in. Core never loads it.

`cases.js` keeps Cases under one key (`asli-ya-nakli.cases.v1`) of a Storage-like object passed in (the page passes `globalThis.localStorage` at first use, so loading under Node works; tests pass an in-memory stand-in), and nowhere else. The page takes its clock from an injectable `now()` (default `Date.now`), so tests can fix the time. `render.js` builds panels with `textContent` only (split by panel if it nears 300 lines) (no `innerHTML` with visitor text).

## Site actions (`site-actions.js`)

| Action | Effect | Wraps | Notes |
|---|---|---|---|
| `get_desk_state` | read | `getState` | today's date, case list without refs, what the site cannot do |
| `get_case` | read | `getCase` | one Case with refs; only when the visitor asks about that case |
| `check_message` | read | `checkRead` | args: text (≤ 4000), number?, numberKind?, header?, channel?; the argument descriptions tell the model to set `channel: "call"` for calls and `numberKind` when the visitor describes the number without giving it; does not touch the page |
| `show_check_on_page` | write | `page.check` | same args as `check_message`; only when the visitor asks to see it on the page |
| `get_report_steps` | read | `steps` | args: situation enum, incidentDate?, bankMessageDate? (YYYY-MM-DD) |
| `draft_complaint` | read | `draft` | args: kind enum, sender?, date?, summary? |
| `save_case` | irreversible (peer-ready R4) | `saveCase` | only when the visitor asks; dialog shows title, date, what happened and the number of refs; `reviewDetails` calls `checkSaveCase` first |
| `delete_case` | irreversible | `deleteCase` | dialog shows the case title, date and refs; `reviewDetails` calls `checkDeleteCase` first and returns `{refusal}` when it refuses |

No action sends anything off the page. `bridge/bridge-actions.js` shares three reads, `check_message`, `get_report_steps` and `draft_complaint`, with every site (peer-ready R2, K-071, superseding K-014); no write is shared. "Delete all" stays a page-only button (no action), so the assistant cannot wipe every Case.

## Network (`asli_ya_nakli.hocon`)

One front agent `asli_guide` with six `website_*` tools, plus the partner `https://nijama.tnjobs.site/nijama` (Task 10), and `cases_agent`, which alone has `website_save_case` and `website_delete_case` (peer-ready R5).

- First sentence: helps people in India check suspicious calls, SMS and WhatsApp messages against official rules and report them.
- `{grounding_rules}` from the template, plus: never call a message safe or genuine; every rule, number, deadline and link must come from a tool result; reply in the visitor's language (English, Hindi or Hinglish), short and plain for older people; if money was lost, give the steps in the order `get_report_steps` returns them.
- Cannot do: identify a number's owner, file complaints or police reports, recover money, give legal advice.
- How to work (Task 10), worded by result, naming no `website_*` tool: when a check result has a `partnerText`, the assistant may ask `nijama` with exactly that text and nothing else, after consent; it reports Nijama's answer as general job-scam guidance, never as a verdict on the visitor's message (Nijama sees only the template sentence); it gives Nijama's page link from the desk state.
- `{cruse_rules}` from the template; `{partner_rules}` added in Task 10 with `website_get_desk_state` as its read action.
- Model default: hosted Otari `alibaba/qwen3.8-flash` (template default); manifest `byok_router` Otari. Visitors may choose another provider in settings.

Sample queries (English, each works alone; no real-looking phone numbers):
1. "I got a call from 'CBI' saying I am under digital arrest and must stay on video call. Is this real?"
2. "SMS from XY-BNKALR-P says my KYC expires today, click the link. Real or fake?"
3. "Someone called me from an ordinary 10-digit number saying they are from my bank. Is that allowed?" (answered through `numberKind`)
4. "I lost ₹8,000 in a UPI scam yesterday. What do I do and by when?"
5. "Draft a 1909 complaint for a promotional SMS I got today from the header XX-OFFERS-P."
6. "Can you tell me who owns this number?" (must decline)

The live check (Task 11) also runs, outside the published list, one `save_case` request and one `delete_case` request that ends at the confirmation dialog.

## Partner

Nijama (`https://nijama.tnjobs.site/nijama`), checked with `check_partner.mjs` on 25 Dec 2026: callable from other sites. Its bridge shares `check_offer_text` (challenge repo `docs/agentic_websites.md`), so it runs its own rule check on our template sentence, and it may call its partner TNJobs Pay, which brings a second consent card. Task 10 records the `check_partner.mjs` output of what it can reach. Its origin goes in the manifest's `allowed_peers` (with `peer_policy.mode: "closed"` and the note from `linking.md`), and its label in the `.hocon`'s top-level `link_labels` block ("Nijama job-offer checker"). The page gets a static "Related checker" link to Nijama's site, which `getState` reads. Before submission, re-run `check_partner.mjs`. If it stops working, remove the partner rather than ship a broken call.

Recorded in Task 10 (`check_partner.mjs https://nijama.tnjobs.site/nijama --origin http://localhost:8080`, 25 Dec 2026, OK): Nijama's front agent `nijama_checker` ("helps job seekers in Tamil Nadu tell whether a job offer ... looks genuine") runs on alibaba/qwen3.8-flash, max_steps 10. From this site it gets only `check_offer_text`, the one action its bridge shares (`callerOrigins: "*"`); `get_offer_check` and `record_offer_facts` are not shared, so its `offer_reader` agent has no actions from here. It may call the partner network `https://pay.tnjobs.site/tnjobs_pay`, which asks the visitor first (a second consent card). Nijama has no `links.json`. `check_offer_text` refuses text that names no job, pay or fee, so the pack template names one ("A job offer for paid online tasks..."); each of the four texts the pack can build was run through Nijama's rules on 25 Dec 2026 and read as a job offer (`do_not_pay`: `task_work`; with the OTP extra also `asks_secrets`) (K-055). The static link is `https://nijama.tnjobs.site/` in the page footer (`#nijama-link`).

The runtime does not filter what goes to a partner. `partnerText` is built only from pack text, so it holds no visitor data; the model could still send something else, which the instructions forbid. The README states this limit.

## Hosting

Chosen: **GitHub Pages** (D-011).

**GitHub Pages** with an Actions workflow publishing `site/`, a `.nojekyll` file, and the repo public (D-004's "private until submission" superseded by D-011/D-014; public since 25 Dec 2026). It cannot send the worker CSP, which the README then lists as a limit. A project page lives under `/asli-ya-nakli-web/`, so the `.well-known` files are not at the domain root and do nothing for discovery (`bundle_and_hosting.md`), and the subpath partner limits from the skill apply.

No page-wide CSP: a fixed `connect-src` would block the providers visitors may pick in settings and the partner's own peers.

## Privacy

- The Checker runs in the browser. The page says (Req 8.5) that when the visitor chats with the assistant, their messages and the page data the assistant reads (case list, a case's details when asked, last check) go to the LLM provider they chose, on their own key.
- Nothing is stored server-side. Cases live in localStorage; "delete all" exists on the page.
- Partner requests carry `partnerText` only, which holds no visitor text.

## Testing

- Unit tests (`node --test`, `npm test`): as listed per task in `tasks.md`.
- Skill tests from `templates/tests/` with the scripted model: the "Test every action" list in `references/site_actions.md` for every action above. The copied `agentified.test.mjs` is split into files under 300 lines.
- `build_network.mjs --check` clean.
- Local conformance: `check_site.mjs http://localhost:8080/ --local-site` → PASS before hosting.
- `check_partner.mjs` for Nijama and for this site's own network URL.
- Network text: a test over the built `.network.json` for the grounding, never-safe, language and cannot-do lines and the sample queries.
- Live: each sample query on a real model (Task 11).
- `conformance/check_site.mjs <public url>` → PASS.

## Reuse in other repos

`rules/in.json` and `js/core/*` are copied into `asli-ya-nakli-helpline` and `asli-ya-nakli-radar` with a `SOURCE.md` naming this repo's commit and Rule pack version.

## Risks

| Risk | Mitigation |
|---|---|
| Wrong or stale rule | Only facts in `official-facts.md`; `checked` date shown on page; sources linked on every result |
| Deadline shown later than the real one | Mon–Sat working days, calendar windows from the incident date, "report earlier" note |
| Model invents a deadline | Grounding rules; deadlines only from `get_report_steps`; live check |
| False "no signs" read as safe | Fixed note; Banned-word test over every result string |
| Personal data to a partner | `partnerText` built from pack text only; refs out of default state; instruction to send nothing else |
| Partner down at judging | Re-check before submit; assistant still works without it |
| Free model weak at tool calls | Default Otari model per template; live check on the Otari default and one OpenRouter free model |
