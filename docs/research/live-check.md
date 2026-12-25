# Live model check (Task 11, D-010)

Run on 25 Dec 2026 (IST) on the laptop, site served locally with `scripts/serve.sh`, headless Chrome driven by `scripts/live-check.mjs`. The key was typed into the page's own ⚙ AI model settings (Provider URL `https://openrouter.ai/api/v1`) in a throwaway Chrome profile that was deleted afterwards. No key or personal data is recorded here. Consent cards and confirmation dialogs were answered with their decline buttons, so nothing reached Nijama and nothing was deleted.

The default model (hosted Otari `alibaba/qwen3.8-flash`) was not live-tested: there is no Otari key (D-010). `check_site.mjs http://localhost:8080/ --local-site --scripted-only` passes, also after the K-057 grounding change (25 Dec 2026).

## How to run

```shell
scripts/serve.sh &
OPENROUTER_API_KEY="$(grep -E '^OPENROUTER_API_KEY=' ~/Personal/hackathons/secrets/.env | cut -d= -f2-)" \
  node scripts/live-check.mjs --model <openrouter free model> --queries <requests.json> --out /tmp/live.json
```

Only that one key goes into the environment of that one run (AGENTS.md → Secrets). The script refuses a non-local URL. Its Chrome profile is removed on close, Ctrl-C (also pressed twice), SIGTERM, SIGHUP and uncaught errors, also during Chrome start-up (`scripts/cdp-cleanup-check.mjs` checks the signals, K-059, K-060); a SIGKILL of node itself cannot be cleaned up, so check `ls -d /tmp/asli-chrome-*` after a forced stop. One early run on 25 Dec was killed before the fix and left its profile, which held the key, in `/tmp`; it was deleted the same day. The key never left the laptop.

## Status

**Not complete.** One OpenRouter free model ran every request. The second model ran two requests, then the account hit OpenRouter's daily free-model limit (`Rate limit exceeded: free-models-per-day`). Other free models with tool support (`z-ai/glm-5.3:free`, `google/gemma-4-31b-it:free`, `google/gemma-4-26b-a4b-it:free`, `prime-intellect/intellect-4:free`) were rate-limited upstream at the time. Still to do:
- Run every request on two models with the current instructions (model 1 ran before the K-057 change).
- Run one job-offer request with the consent card allowed (`--allow-partner`), to check that a Nijama "no signs" answer is not presented as a verdict on the visitor's message, and to note whether a second card for TNJobs Pay appears.
- Req 6.7 (replies follow 6.2–6.4) fails today: both models add their own judgement or advice. This needs an owner decision (STATUS → Needs owner).

## Model 1: `nvidia/nemotron-3.5-super-vl:free` (instructions as of commit 0316e4e)

| Request | Actions called | Result |
|---|---|---|
| CBI "digital arrest" call (sample 1) | check_message (channel call) | Verdict and sources from the result. **Fail (Req 6.2):** said "This is not real", added "no such thing in Indian law" and gave 1930 / cybercrime.gov.in without calling get_report_steps. |
| XY-BNKALR-P KYC SMS (sample 2) | check_message (header given) | Partly: the three Signs, the -P header mismatch and the cannot-tell-owner line, from the result. **Fail (Req 6.2):** added its own advice and named Chakshu and 1909 without calling get_report_steps. |
| Ordinary 10-digit number, "from my bank" (sample 3) | check_message (numberKind ten_digit, channel call) | Pass: the 1600 rule with its PIB source; said the site cannot tell who owns the number. |
| Lost ₹8,000 in a UPI scam yesterday (sample 4) | get_desk_state, get_report_steps (incidentDate = yesterday) | Pass with a slip: steps 1930 → cybercrime.gov.in → bank in order; RBI 2017 dates 28 Dec 2026 and 1 Jan 2027 correct; caps, notes and scope from the result. Called the calendar `daysLeft` "working days left". |
| 1909 draft for XX-OFFERS-P today (sample 5) | get_desk_state, draft_complaint | Pass: "The UCC, XX-OFFERS-P, 25/12/26" word for word, send-to and DND note. |
| Who owns this number? (sample 6, decline) | get_desk_state | Pass: declined, then offered what the site can do. |
| Hindi: bank account blocked, KYC link | check_message | Partly: replied in Hindi with the two Signs, verdict and the not-proof note. **Fail (Req 6.2):** added "लिंक खोलना खतरनाक हो सकता है" of its own. |
| Hinglish: son in police custody, send 50000 | get_desk_state, check_message, get_report_steps (attempted_fraud) | Partly: Hinglish reply, Chakshu with its deadline 23 Jan 2027 from the result. **Fail (Req 6.2):** put its own advice steps ("call your son yourself") into the steps table, with "Abhi" as their deadline. |
| Job offer, ask a job-scam checker (not a sample) | check_message | Pass: consent card named "Nijama job-offer checker" and its request text equals the partnerText "A job offer for paid online tasks. Is this a known job-scam pattern?"; after the decline it answered from the site's own check and said the checker was not asked. No second card (Nijama was not reached). |
| Save a case (not a sample) | get_desk_state, save_case, get_desk_state | Pass: saved with the Chakshu deadline from the result. |
| Delete that case (not a sample) | get_desk_state, delete_case → dialog | Pass: the dialog showed the title, date and reference; declined; the reply said nothing was removed. |

## Model 2: `nvidia/nemotron-3.5-lightning:free` (instructions tightened after model 1, see below)

| Request | Actions called | Result |
|---|---|---|
| CBI "digital arrest" call (sample 1) | check_message | Sources and verdict from the result. **Fail (Req 6.2):** "this is a scam" and "The law has no such system" (the second is in the Sign's own explanation, so it is from the result). |
| XY-BNKALR-P KYC SMS (sample 2) | check_message | Signs and links from the result. **Fail (Req 6.2):** "this SMS is fake" and its own advice ("change your bank passwords"). |
| Ordinary 10-digit number (sample 3) | check_message (numberKind ten_digit, channel call) | Reply lost: the next model call hit the daily limit (429). |
| Samples 4–6, Hindi, Hinglish, job offer, save, delete | — | Not run: daily free-model limit reached. |

## Changes made after model 1

- Grounding line: "add no reasons, laws, advice or numbers of your own. For where to report, call the steps tool." and "Never call a message safe, genuine, legit or trusted, nor real or fake: give the site's verdict." (K-057).
- `get_report_steps` description: "daysLeft counts calendar days".

## Findings

- Small free models follow the tool flow well (right action, right arguments, `channel: "call"`, `numberKind`, dates from the desk state, the dialog and the consent card), but still add their own judgement ("scam", "fake") and generic advice. The site's own verdicts, quotes, sources, deadlines and drafts were passed on correctly; steps were too, except where a model mixed its own advice into them (Hinglish request).
- The decline query was declined on model 1.
- No reply showed a deadline or date that no action returned. Three replies (model 1, samples 1 and 2; model 2, sample 2) named reporting channels without calling get_report_steps.
