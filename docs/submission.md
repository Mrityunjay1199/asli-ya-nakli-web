# Submission drafts (Task 13) — owner to approve every line

Nothing here is sent. The owner reviews, edits and submits; the video is recorded and narrated by the owner (not AI-generated, under 2 minutes).

## Row for `docs/agentic_websites.md` (pull request to cognizant-ai-labs/agentic-web)

```
|https://mrityunjay1199.github.io/asli-ya-nakli-web/|Asli ya Nakli?| Checks suspicious Indian calls, SMS and WhatsApp messages against official TRAI, DoT, RBI and MHA rules, gives the reporting steps with deadlines and writes the complaint text, in English, Hindi or Hinglish. Site code decides the verdict; the assistant explains it and can ask the Nijama job-offer checker. Other agent sites can call it and use its check_message, get_report_steps and draft_complaint reads. | <DevPost team> | [Link](https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli.network.json) |
```

PR title: "Add Asli ya Nakli? (Indian scam-message checker)". Body: one line on what it does, the conformance result on the public URL, that it calls Nijama as a partner, and that other sites can call its three shared reads.

## Devpost description

**Asli ya Nakli? ("Real or Fake?")**

People in India get calls from "CBI officers" announcing a digital arrest, SMS saying their KYC expires today, and WhatsApp offers of easy money for liking videos. The official help (1930, cybercrime.gov.in, Chakshu, 1909, the RBI's liability window) is spread over many sites, each with its own deadline.

Asli ya Nakli? is an open agentic website. Paste the message, the number or the SMS header (or, from the "New here?" line, try one of five one-click examples), and the site's own code checks it against official rules: impersonation and digital arrest, KYC and account-block threats, disconnection threats, seized parcels, OTP and PIN requests, investment groups, task jobs, lotteries, loans, sextortion, fake family emergencies and suspicious links, in English, Hindi and Hinglish. It reads the number (140, 1600, 1601, ordinary 10-digit, international) and the header suffix (-P, -S, -T, -G), so a "bank" calling from an ordinary mobile number or a KYC alert from a promotional header is flagged. Every sign quotes the words that raised it and links its official source. The site never calls a message safe. When a message mentions a bank and has a link that is not on `.bank.in`, it says so, citing the RBI circular of 22 April 2025 that asked banks to move their websites to `.bank.in` by 31 October 2025 (the circular is addressed to commercial, primary (urban) co-operative, state co-operative and district central co-operative banks; any bank word counts; the sign never says a link is fake). A "How we decide" section lists every rule the page uses, built from the Rule pack with its official sources, and what the site cannot do.

It then gives the official steps in order with real dates: for money lost, 1930, then cybercrime.gov.in, then the bank, and the RBI rule that applies by transaction date (the 2017 rule's working days, or the 2027 rule's five calendar days and one-time relief). It writes the 1909 SMS or the Chakshu report for the visitor to send, and keeps cases with their deadlines in the browser; a "Copy summary" button gives a case's plain-text summary with its deadlines and reference numbers (page-only: the summary itself is never sent to the assistant).

An assistant built with the challenge's runtime runs in the visitor's browser on their own key. It calls the same functions as the page, so verdicts, deadlines and drafts come from code, not from the model. Saving or deleting a case is done by a second agent, `cases_agent`, and the browser asks the visitor in a dialog before it runs. For job-offer scams it can ask a partner agentic site, Nijama, after the visitor agrees; the request is built from fixed text and carries none of the visitor's words (the runtime itself does not filter partner requests, so the visitor sees the text on the consent card first).
Other agent sites can call it too: its action bridge shares three reads with every site, `check_message`, `get_report_steps` and `draft_complaint`. They return only public rule text applied to what the caller sends and never touch saved cases.

Built with plain JavaScript modules, no bundler or compile step and no dependencies; 288 automated tests (count on 26 Dec 2026); Stage 1 conformance PASS on the local site (re-check on the public URL before submitting). The Rule pack (`rules/in.json`) holds every India-specific rule with its source, so another country can reuse the checker by replacing one file.

## Screenshots to take (owner)

1. The check result for the CBI "digital arrest" sample: verdict, quoted words, source links.
2. A KYC SMS from an `-P` header, showing the header mismatch.
3. Money-lost steps with the RBI dates.
4. The 1909 draft with its copy button.
5. The page in Hindi.
6. The assistant answering a Hinglish message (take it after the Task 11 re-run, from a reply that passed).
7. The Nijama consent card.
8. The delete-case confirmation dialog.

## Video script (under 2 minutes, the owner narrates)

- 0:00–0:15 — The problem: a "CBI" digital-arrest call, a KYC SMS, a task-job WhatsApp. Who gets hurt and why deadlines matter.
- 0:15–0:45 — Paste the KYC SMS with its `-P` header: verdict, quoted words, sources. Switch to Hindi.
- 0:45–1:10 — "I lost ₹8,000 yesterday": the steps in order and the RBI dates; save the case.
- 1:10–1:35 — The assistant in Hinglish: it calls the site's own check; ask about a job offer and show the Nijama consent card.
- 1:35–1:55 — How it is built: code decides, the model explains; the Rule pack as a reusable component; conformance PASS.

## Before submitting (owner)

- Confirm the full Devpost rule list on the Devpost rules page and add it to `docs/research/challenge-rules.md`.
- Re-run `check_partner.mjs` for Nijama; remove the partner if it fails.
- Conformance PASS on the public URL.
