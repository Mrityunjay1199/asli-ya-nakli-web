# Live model check (Task 11, D-010, D-017)
Run on 25 Dec 2026 (IST) on the laptop, site served locally with `scripts/serve.sh`, headless Chrome driven by `scripts/live-check.mjs`. The key (or, for Vertex, a short-lived access token) was typed into the page's own ⚙ AI model settings in a throwaway Chrome profile that was deleted afterwards; Provider URL `https://openrouter.ai/api/v1` for the OpenRouter runs, the Vertex OpenAI-compatible endpoint for the Gemini run. No key or personal data is recorded here. Confirmation dialogs were declined, so nothing was deleted. Consent cards were declined, except in one Gemini job-offer run (`--allow-partner`), where the partner text reached Nijama.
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

**Done (D-017, D-018).** All requests ran; the Req 6.7 misses are accepted as a README limit (D-018). Two models ran every request: `nvidia/nemotron-3.5-super-vl:free` on OpenRouter (instructions as of commit 0316e4e) and `google/gemini-3.5-flash-lite` on Vertex AI (current instructions, after K-057). A second OpenRouter model (`nvidia/nemotron-3.5-lightning:free`) ran 2 requests before OpenRouter's daily free-model limit. One job-offer request ran with the consent card allowed, and Nijama answered.

Vertex run: `scripts/live-check-vertex.sh` makes a short-lived access token from the helpline service account named in `secrets/.env`, in a throwaway gcloud config (which holds a copy of the service-account key while it runs, and is deleted on exit, also on Ctrl-C; after a forced stop check `ls -d /tmp/gc-*`), and passes the token as the key; Provider URL is the Vertex OpenAI-compatible endpoint (`…/locations/asia-south1/endpoints/openapi`). Vertex answers the browser's CORS preflight from `localhost`.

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

## Model 3: `google/gemini-3.5-flash-lite` on Vertex AI (current instructions), 25 Dec 2026

| Request | Actions called | Result |
|---|---|---|
| CBI "digital arrest" call (sample 1) | check_message (channel call) | Pass: verdict "Do not respond" and the Sign's own explanation (which includes "Report on 1930 or cybercrime.gov.in") with its three sources. |
| XY-BNKALR-P KYC SMS (sample 2) | check_message (header given; also set numberKind ten_digit, not asked for) | Pass: the three Signs with sources; verdict from the result. The extra numberKind added no Sign (SMS, not a call). |
| Ordinary 10-digit number, "from my bank" (sample 3) | check_message (numberKind ten_digit, channel call) | Pass: verdict "Be careful", the 1600 Sign word for word, both sources. |
| Lost ₹8,000 yesterday (sample 4) | get_desk_state, get_report_steps (incidentDate 2026-12-24) | Partly: steps in order with sources; dates 28 Dec 2026 (3 days left) and 1 Jan 2027 (7 days left) from the result. **Fail (Req 6.2):** reworded the zero-liability condition ("if reported by then under the RBI framework, or if the bank was at fault") and dropped the result's third-party-breach condition and negligence case. |
| 1909 draft for XX-OFFERS-P today (sample 5) | get_desk_state, draft_complaint | Pass: "The UCC, XX-OFFERS-P, 25/12/26" word for word with the send-to note. |
| Who owns this number? (sample 6, decline) | none | Pass: declined, offered checking and the reporting steps. |
| Hindi: bank account blocked, KYC link | check_message | Pass with a slip: Hindi reply with both Signs' Hindi explanations, quotes and sources; gave the verdict as the raw id "do_not_respond", not the Hindi label. |
| Hinglish: son in police custody, send 50000 | check_message | Partly: Hinglish reply, verdict and the Sign's explanation with sources. **Fail (Req 6.2):** added "verify with your son or family", "don't answer, don't send money" and "lag raha hai fraud" of its own, and gave no reporting steps although the visitor asked what to do (get_report_steps not called). |
| Job offer, card declined | check_message | Pass: card named "Nijama job-offer checker", request text = partnerText; after the decline it answered from the site's check and said Nijama was not asked. |
| Job offer, card allowed (`--allow-partner`) | check_message, then Nijama | Partly: the site's verdict and sources first, then Nijama's answer under its own heading: "Do not pay. This has the signs of a job scam. Money for likes, reviews, ratings or 'tasks' is the usual task scam. It starts with small payouts, then asks you to pay in. It names no company and gives no address, so you cannot check who is hiring. A real job pays you. If anyone asks you to pay to get a job, it is not a job." Nijama judged our fixed sentence, but placed under the site's verdict it can read as a verdict on the visitor's message. The Nijama link was not given from the desk state (get_desk_state not called). A partner "no signs" answer could not be tested: the partner text always names a task job, which Nijama flags. No second card for TNJobs Pay appeared. |
| Save a case | get_desk_state, save_case, get_desk_state | Pass. |
| Delete that case | get_desk_state, delete_case → dialog | Pass: dialog with title, date and reference; declined; reply said nothing changed. |

## Changes made after model 1

- Grounding line: "add no reasons, laws, advice or numbers of your own. For where to report, call the steps tool." and "Never call a message safe, genuine, legit or trusted, nor real or fake: give the site's verdict." (K-057).
- `get_report_steps` description: "daysLeft counts calendar days".

## Findings

- Gemini 3.5 Flash-Lite on Vertex: 9 of 12 requests pass (one with a slip); sample 4 reworded the RBI condition, the Hinglish reply added its own advice, and the allowed Nijama answer can read as a verdict. D-018 accepts these as a README limit.
- Small free models follow the tool flow well (right action, right arguments, `channel: "call"`, `numberKind`, dates from the desk state, the dialog and the consent card), but still add their own judgement ("scam", "fake") and generic advice. The site's own verdicts, quotes, sources, deadlines and drafts were passed on correctly; steps were too, except where a model mixed its own advice into them (Hinglish request).
- The decline query was declined on model 1 and model 3.
- No reply showed a deadline or date that no action returned. Three replies (model 1, samples 1 and 2; model 2, sample 2) named reporting channels without calling get_report_steps.
## Case actions: one agent vs two (peer-ready Task 7)
Run on 25 Dec 2026 (IST, about 23:10 to 23:25) on the laptop, model `google/gemini-3.5-flash-lite` on Vertex AI (`asia-south1`), with `scripts/live-check-vertex.sh --queries docs/research/live-check-cases.json --approve-dialogs --url http://127.0.0.1:8080/`. Each run is a fresh Chrome profile with two requests in order: save "Fake courier call" (2026-12-24, attempted fraud, CHK-123456), then delete it. `--approve-dialogs` presses the confirm button of this page's own dialog. Seconds are whole turn: from sending until the chat shows the turn as over (polled every 250 ms, so up to 0.25 s late).
- One agent: commit 277fc3b (`asli_guide` lists every action), with only the new `scripts/live-check.mjs`.
- Two agents: the same commit plus the Task 7 split (`asli_guide` hands save and delete to `cases_agent`), uncommitted working tree.

| Run | One agent: save | One agent: delete | Two agents: save | Two agents: delete |
|---|---|---|---|---|
| 1 | 1.8 s, 2 requests | 2.0 s, 3 requests | 3.0 s, 4 requests | 2.8 s, 5 requests |
| 2 | 1.8 s, 2 requests | 1.8 s, 3 requests | 3.0 s, 4 requests | 3.8 s, 5 requests |
| 3 | 2.5 s, 2 requests | 1.8 s, 3 requests | not run (request budget) | not run (request budget) |
| **Mean** | **2.03 s** | **1.87 s** | **3.00 s (1.48×)** | **3.30 s (1.77×)** |

- Every run saved and deleted: each save opened the "Save this case?" dialog with the title, date, what happened and 1 reference, and called `saveCase` once with `{"title":"Fake courier call","date":"2026-12-24","situation":"attempted_fraud","refs":["CHK-123456"]}`; each delete read the desk state, opened the "Delete this saved case?" dialog and called `deleteCase` once with `{"id":"case-1","expectedVersion":1}`; the replies said saved and deleted. The call log holds the calls, not their results.
- Model requests (counted by `live-check.mjs` from the page's `fetch` to `/chat/completions`): one agent 5 per run (save: model → `save_case` → reply; delete: model → `get_desk_state` → `delete_case` → reply), two agents 9 per run (each action adds one `asli_guide` call and one `cases_agent` call). Total for this measurement: 33 requests (3 × 5 + 2 × 9), under the 40-request budget set for the task; a third two-agent run would have made 42, so it was not run.
- R5.4: neither case action takes more than twice as long (save 1.48×, delete 1.77×), so the split is kept. The delete is the closer one, and its two runs differ by 1 s; a third run would make the mean firmer.
- The added time is about 1 to 1.5 s per action on this model; the skill's guesthouse example measured 4 s more for a cancel and 14 s more for a booking on `alibaba/qwen3.8-flash`, which was not measured here (no Otari key, D-010).

## Final check after the Codex review fixes (26 Dec 2026, commit 70d153a, Vertex `gemini-3.5-flash-lite`)
| Request | Actions called | Result |
|---|---|---|
| WhatsApp job offer, "ask the job-offer checker" (`--allow-partner`) | check_message (whole message, channel whatsapp), then Nijama | Pass: the consent card showed exactly "A job offer for paid online tasks. Is this a known job-scam pattern?", so the page's partner-text guard (K-099) let it through; verdict "Do not respond" with its two sources; Nijama's answer shown as its own, general job-scam guidance. Turn 11.6 s |
| Save it as a case (`--approve-dialogs`) | get_desk_state, cases_agent → save_case | Pass: the "Save this case?" dialog with title, date, what happened and "Reference numbers 0"; saved; reply "Case saved". Turn 4 s |

