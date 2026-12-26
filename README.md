# Asli ya Nakli? ("Real or Fake?")

An open agentic website for people in India who got a suspicious call, SMS or WhatsApp message. It checks the message and the sender against official Indian rules (TRAI, DoT, RBI, MHA/I4C), gives the official reporting steps with their deadlines, and writes the complaint text. An assistant runs in the visitor's browser on the visitor's own LLM key and calls the site's own functions. Entry for the Open Agentic Web Challenge (Cognizant).

- Site: https://mrityunjay1199.github.io/asli-ya-nakli-web/
- Network URL: https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli

## What it does

- **Check a message without AI.** Paste the text (and the number or SMS header). Site code, not the model, decides the verdict: `do_not_respond`, `be_careful` or `no_signs_found`. Each sign shows the words that raised it, a plain explanation in English or Hindi, and its official source. The site never calls a message safe: "no signs" comes with "this does not prove who sent it".
- **Bank links.** When a message mentions a bank and has a link whose host is not `bank.in` or under it, the check adds the medium Sign "A bank is mentioned, but the link is not on .bank.in". Its source is RBI's circular RBI/2025-26/28 of 22 April 2025, which asked banks to move their websites to the `.bank.in` domain by 31 October 2025. The Sign never says a link is fake and says nothing about whether banks have moved. Its limits are in [Limits](#limits).
- **Check the sender.** Number classes (140, 1600, 1601, ordinary 10-digit, international, short codes) and SMS headers (`XY-ABCDEF-P/S/T/G`), with the 1600 rule for bank calls and the promotional-header mismatch.
- **Where to report, by when.** Steps for money lost (1930, then cybercrime.gov.in, then the bank), fraud attempts (Chakshu, 30 days), spam (1909, 7 days), international calls showing +91, and unknown connections; the RBI liability rule picked by transaction date (2017 rule to 31 Dec 2026, 2027 rule from 1 Jan 2027) with its dates.
- **Complaint text** for 1909 and Chakshu, with a copy button. The site sends nothing.
- **Saved cases** in this browser only (localStorage), with their deadlines. Each case has a **Copy summary** button: plain text in the page language with the title, date, what happened, each deadline with its date, days left as of today and its source link, and the reference numbers. If the browser blocks the clipboard, a text box shows the summary to copy by hand.
- **How we decide.** A page section generated from the Rule pack: all 15 rules (12 message Signs, the bank-link Sign and 2 sender rules), each with its label, explanation and official source links, and the site's four limits ("What this site cannot do") from the same `CANNOT_DO` list that `get_desk_state` gives the assistant. It works without the assistant.
- **Assistant** in English, Hindi or Hinglish, using the same functions. It can ask the partner site **Nijama** (Tamil Nadu job-offer scams) about a job-offer pattern, after the visitor agrees.

Everything works without the assistant. The page is English first with a Hindi toggle. A "New here?" line above the check form links to the five one-click examples.

## Setup

Needs Node.js 22 or newer and nothing else to run the tests. The build, serve and conformance scripts call the challenge repo's scripts:

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ~/Personal/hackathons/agentic-web
# or set AGENTIC_WEB_DIR to your clone
```

## Test

```shell
npm test                      # unit, page and site-action tests (node --test)
scripts/build.sh --check      # network and discovery files match the .hocon and manifest
scripts/serve.sh &            # serve site/ on http://localhost:8080/
scripts/check.sh              # tests, type check, build check, conformance (scripted model)
node scripts/browser-check.mjs [--block-runtime]   # 360 px layout, text size, tap targets (headless Chrome)
node scripts/console-check.mjs                     # consent card and delete dialog, no key needed
node scripts/peer-check.mjs [site URL]             # another origin calls the three shared reads
node scripts/contrast.mjs                          # text colour contrast
```

The type check uses TypeScript, which is not a project dependency: `TSC=<path to tsc> scripts/check.sh`.

## Hosting

GitHub Pages, published by `.github/workflows/pages.yml` from `site/` after `npm test` passes:

1. Make the repo public.
2. In the repo's Settings → Pages, set Source to "GitHub Actions". In a new fork, until then each push to `main` fails at the "configure-pages" step.
3. Push to `main` (or run the workflow by hand).

The workflow pins `actions/upload-pages-artifact@v3`, which keeps dotfiles, so `site/.well-known/` is published (`site/.nojekyll` is there for other ways of publishing). Other agent sites must be able to read the manifest and the network, which needs `Access-Control-Allow-Origin: *`. GitHub Pages sends it on every file; `node scripts/headers-check.mjs [site URL]` checks every published file for status 200 and that header.

## How it is built

```
site/rules/in.json     Rule pack: every India fact, pattern, channel and source
site/js/core/          Checker: pure functions over the Rule pack (no DOM, no network, no clock)
site/js/page/          App.page state and operations, rendering, the page's forms,
                       the assistant's first chat message (first-message.js) and its
                       confirmation dialog (review-dialog.js)
site/js/action-schemas.js, site/js/model-result.js
                       action inputs and descriptions, and results as the model sees them,
                       shared by the page's actions and the bridge
site/site-actions.js   the eight assistant actions, thin wrappers over App.page
site/bridge/bridge-actions.js   the three reads shared with other agent sites
site/site.js           boots the challenge runtime, reviews actions before they run
site/asli_ya_nakli.hocon   the agent network (built to asli_ya_nakli.network.json): the front
                       agent asli_guide, and cases_agent, the only agent that can save or
                       delete a case
site/runtime/          challenge runtime, copied unchanged (docs/SOURCES.md)
```

Code decides, the model explains: verdicts, number classes, deadlines and drafts come from the Checker. The network instructions hold no facts.

### The Rule pack as a reusable component

`site/rules/in.json` and `site/js/core/` are a self-contained scam checker that other countries can copy: replace the pack (sender number series, header rules, sign patterns in each language, the bank-link rule's bank words and domain, reporting channels and windows, liability rules, every source with its URL) and keep the code. The core has no browser-only code, so the same files run in Node (the sibling projects, still being built, are meant to copy them) and in the browser. Every rule, number and link in the pack names a source id; a test checks that each source's URL is in `docs/research/official-facts.md` and is named in its Rule pack map, and checks the windows and RBI values against it.

## Assistant actions

| Action | Effect | What it does |
|---|---|---|
| `get_desk_state` | read | today in India, saved cases without reference numbers, what the site cannot do, the Nijama link |
| `get_case` | read | one case with its reference numbers, only when asked |
| `check_message` | read | the Checker's result, with source links |
| `get_report_steps` | read | steps and deadlines |
| `draft_complaint` | read | 1909 or Chakshu text |
| `save_case` | irreversible | saves a case in this browser after the visitor confirms in a dialog |
| `delete_case` | irreversible | deletes one case after the visitor confirms in a dialog |

`asli_guide` calls every action except `save_case` and `delete_case`; it hands those to `cases_agent` with every detail in one request, because `cases_agent` cannot see the chat. `cases_agent` also reads `get_desk_state` and `get_case`. Measured on Gemini 3.5 Flash-Lite, the hand-over adds about 1 to 1.5 s to a save or delete (`docs/research/live-check.md`).

"Delete all cases" and "Copy summary" are page-only buttons. The case summary is not an action or a shared read, so the reference numbers in it never go to the assistant through it.

## Linked site: Nijama

- Partner network: https://nijama.tnjobs.site/nijama ("Nijama job-offer checker"). From this site it can use only its shared `check_offer_text` rule check; Nijama's own partner calls (to TNJobs Pay) are refused by this page, because their text is written by Nijama's model, not built by this site's Checker.
- When a check finds a job-offer sign, the assistant may ask Nijama. The visitor first sees a consent card with the partner's name, host and request. **Always allow** counts as one allow: the next call asks again.
- The request is the check's `partnerText`, built only from Rule pack text and the signs found ("A job offer for paid online tasks. Is this a known job-scam pattern?"), so it holds no visitor text. The runtime sends the model's whole request, so the page enforces it: `site/site.js` refuses, before any card or contact, every request that is not exactly one of the texts the Checker can build (`partnerTexts` in `site/js/core/checker.js`). A refused request shows no card; the runtime tells the assistant that the visitor declined, so the assistant may say so.
- Nijama's network runs in this browser on the visitor's key; a call costs more than the card's token estimate. Its answer is general job-scam guidance about that sentence, not a verdict on the visitor's message.

## Call this site from your agent site
- Network URL: https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli (network file `asli_ya_nakli.network.json` in the same folder).
- Three shared reads, open to every site (`site/bridge/bridge-actions.js`): `check_message` (verdict, signs, sender check and source links), `get_report_steps` (official steps and deadlines) and `draft_complaint` (1909 or Chakshu text). They return only public rule text applied to what the caller sends, and never touch saved cases. Saving or deleting a case stays on this page.
- Add these lines to your site, as `check_partner.mjs` printed them on 2026-12-25 (`node check_partner.mjs https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli`, from the challenge repo's `skills/agentify-website/scripts/`):
```
allowed_peers in agent-manifest.json: "https://mrityunjay1199.github.io"
tools of the calling agent: "https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli"
link_labels in the .hocon: "https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli": "Asli ya Nakli? Assistant" (suggested; write your own)
Tool name the model sees: asli_ya_nakli_web_asli_ya_nakli
```
- Your site needs the current challenge runtime in its `runtime/`: the copy in this repo's `site/runtime/`, from `cognizant-ai-labs/agentic-web` commit `183e406` (`docs/SOURCES.md`), or newer. This network uses toolbox agents, and an older runtime stops with "Duplicate website tool".
## Privacy

The Checker runs in the browser. Nothing is stored on a server. When the visitor chats with the assistant, their messages and the page data the assistant reads (the case list, a case's details when asked, the last check) go to the LLM provider they chose, on their own key. Case reference numbers stay out of what the assistant reads by default.

## Limits

- Static hosting only, with the challenge's patched copy of nsdeploy's runtime.
- The assistant has no `write` action: every action that changes something on the page (`save_case`, `delete_case`) is `irreversible`, so the visitor confirms it in a dialog that shows its details first (spec §3.1). The assistant shows checks in the chat; the page's own Check button shows them on the page.
- Partners get only the actions a site's `bridge/bridge-actions.js` shares. This site shares three reads with every site: `check_message`, `get_report_steps` and `draft_complaint`. They return only public rule text applied to what the caller sends, and never touch saved cases; saving or deleting a case stays on this page. How to call them: [Call this site from your agent site](#call-this-site-from-your-agent-site).
- Each partner call runs on the visitor's key after the visitor agrees, at most 4 per message and 1 per partner.
- A partner that accepts the connection but never answers leaves the chat waiting until the page is reloaded.
- The consent card shows only the first 140 characters of a request; every request this page lets through is one of its own partner texts, which are shorter.
- The consent card shows the partner's host without its scheme. The runtime follows a redirect of the partner's files without a new card.
- The site is a GitHub Pages project page under `/asli-ya-nakli-web/`: the `.well-known` files are not at the domain root, so they do nothing for discovery, and a partner that names this site may show the visitor a card for it (allowing it only skips the call).
- GitHub Pages cannot set response headers, so `runtime/sandbox-worker.js` is served without the Content-Security-Policy the challenge skill recommends.
- The LLM provider must allow CORS. The network file, including its instructions, is public.
- The runtime's settings panel and its other messages are in English; the assistant's first chat message follows the page language on an https page in its own tab or on this computer; the assistant replies in English, Hindi or Hinglish.
- The default model (hosted Otari `alibaba/qwen3.8-flash`) was not live-tested by us; the live check ran on OpenRouter free models and on Gemini 3.5 Flash-Lite through Vertex AI (`docs/research/live-check.md`). Models pass on the site's verdicts, sources, dates and drafts, but sometimes add their own judgement ("scam", "fake"), reword a rule's conditions or add generic advice. This is accepted as a limit (D-013, D-018): the site's own panels show the exact rule text.
- The bank-link Sign follows RBI's circular, which names commercial, primary (urban) co-operative, state co-operative and district central co-operative banks. Banks it does not name, such as regional rural banks, are outside it, but the check cannot tell which bank a message means, so their links get the Sign too.
- Any bank word counts, so a message about a "power bank" or a "blood bank" with a link gets the bank-link Sign (K-093). An official link inside advice in a message that names a bank gets it too, as in "Your bank will never ask for your OTP. Report fraud at https://cybercrime.gov.in".
- A link on `.bank.in` is not called safe: the `suspicious_link` Sign ("A link in the message") still applies as before to links written with a scheme or `www.`, also to a link on `.bank.in`. `bank.in` itself counts as on the domain.
- The bank-link check finds a link only when it starts with `http://`, `https://`, `hxxp://`, `hxxps://` or `www.`. A tab or newline ends a link (K-093), and a link the site cannot parse gives no bank-link Sign.
- Bank holidays are not known to the site; working days are counted Monday to Saturday, so a deadline is never shown later than the branch's own.

## Licence

MIT, see `LICENSE`.
