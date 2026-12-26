# Submission text (Task 13): owner to approve every line

Nothing here is sent. The owner reviews, edits and submits. Written against commit `70d153a`, the published site on 26 Dec 2026 (after the Codex review fixes K-098 and K-099). `tests/site/readme.test.mjs` checks the facts below that can drift: the three shared reads, the network URL, the example labels, the rule counts, the dialog titles and the script's timings and length.

## What the owner must still do

1. Approve or edit the wording on this page: the Devpost text, the listing row, the PR title and body, the video script (D-014, D-023; it is on the wording list in `docs/STATUS.md`).
2. **Done:** the listing row names the Devpost profile `mrityunjay1199kumar` (https://devpost.com/mrityunjay1199kumar).
3. **Done 26 Dec 2026:** the video is recorded in the owner's own voice (103 s, shots 1 to 7 of the script; the README shot was left out to stay well under 2 minutes) and uploaded to YouTube as **Unlisted**: https://youtu.be/Zg9hc98LTgU. Before submitting: set it to **Public** (the challenge requires a publicly visible YouTube video) and put the link in the Devpost form. If the wording review changes text that the video shows, record those shots again.
4. Check the Devpost submission form and rules page: add the full rule list and the form's real field list to `docs/research/challenge-rules.md`, and move the text below into the right fields.
5. **Done 26 Dec 2026:** the PR adding the row is open: https://github.com/cognizant-ai-labs/agentic-web/pull/430 (owner's go in chat).
6. Before submitting: re-run the public checks (`docs/research/public-checks.md`: conformance, headers, peer check, `check_partner.mjs` for Nijama; remove the partner if it fails).
7. **Done:** the re-run date and the test count are filled in (26 Dec 2026, 296 tests).

## Row for `docs/agentic_websites.md` (pull request to cognizant-ai-labs/agentic-web)

```
|https://mrityunjay1199.github.io/asli-ya-nakli-web/|Asli ya Nakli?| Checks a suspicious Indian call, SMS or WhatsApp message against official TRAI, DoT, RBI and MHA rules. Site code gives the verdict, the words behind each sign with its official source, the reporting steps with deadlines and the complaint text, in English or Hindi; it never calls a message safe. Five one-click examples need no AI key. The assistant runs on the visitor's own key, saves a case only after the visitor confirms, and can ask the Nijama job-offer checker. Other agent sites can call three reads, check_message, get_report_steps and draft_complaint, which never touch saved cases.| [mrityunjay1199kumar](https://devpost.com/mrityunjay1199kumar) | [Link](https://mrityunjay1199.github.io/asli-ya-nakli-web/asli_ya_nakli.network.json) |
```

## Pull request (opened 26 Dec 2026: https://github.com/cognizant-ai-labs/agentic-web/pull/430)

Title: `Add Asli ya Nakli? (Indian scam-message checker)`

Body:

```
Adds one row to docs/agentic_websites.md for Asli ya Nakli?, https://mrityunjay1199.github.io/asli-ya-nakli-web/

It checks suspicious Indian calls, SMS and WhatsApp messages against official TRAI, DoT, RBI and MHA rules, gives the reporting steps with deadlines and writes the complaint text. Site code decides the verdict; the assistant explains it on the visitor's own key.

- Conformance: conformance/check_site.mjs on the public URL, scripted model: PASS (run on 26 Dec 2026, commit 70d153a).
- Partner: it can ask Nijama (https://nijama.tnjobs.site/nijama) about a job-offer pattern, after a consent card.
- Callable by other sites: its action bridge shares three reads with every site, check_message, get_report_steps and draft_complaint. They never touch saved cases. How to call them: https://github.com/Mrityunjay1199/asli-ya-nakli-web#call-this-site-from-your-agent-site
```

## Devpost description

`docs/research/challenge-rules.md` has no list of the Devpost form's fields (Devpost pages return 403 to scripts). The headings below are Devpost's standard project-story fields, with "The agentic web part" added under "How we built it". Check the real form and move the text to match.

**Name:** Asli ya Nakli?

**Tagline:** Check a suspicious Indian call or message against official rules: the verdict, why, where to report and by when.

**Try it out:** https://mrityunjay1199.github.io/asli-ya-nakli-web/ and https://github.com/Mrityunjay1199/asli-ya-nakli-web

**Built with:** JavaScript, HTML, CSS, the challenge's agent runtime, GitHub Pages, Node.js (tests only).

### Inspiration

People in India get calls from "CBI officers" announcing a digital arrest, SMS saying their KYC expires today, and WhatsApp offers of easy money for liking videos. The official help (1930, cybercrime.gov.in, Chakshu, 1909, the RBI's liability window) is spread over many sites, each with its own deadline.

### What it does

Asli ya Nakli? ("Real or Fake?") is an open agentic website. Paste the message, the number or the SMS header, or click one of five one-click examples: the verdict appears in seconds, with no sign-up and no AI key. The site's own code checks the message against official rules: impersonation and digital arrest, KYC and account-block threats, disconnection threats, seized parcels, OTP and PIN requests, investment groups, task jobs, lotteries, loans, sextortion, fake family emergencies and suspicious links, written in English, Hindi or Hinglish. It reads the number (140, 1600, 1601, ordinary 10-digit, international) and the header suffix (-P, -S, -T, -G), so a "bank" calling from an ordinary mobile number, or a KYC alert from a promotional header, is flagged.

The verdict is "Do not respond", "Be careful" or "No signs found". Each sign card highlights the words that raised it, explains it in plain English or Hindi and links its official source. The site never calls a message safe: "No signs found" comes with "This does not prove who sent the message."

When a message mentions a bank and has a link that is not on `.bank.in`, the site says so, citing the RBI circular of 22 April 2025 that asked banks to move their websites to `.bank.in` by 31 October 2025. The sign never says a link is fake. Its limits: the circular is addressed to commercial, primary (urban) co-operative, state co-operative and district central co-operative banks; any bank word counts; only links that start with `http://`, `https://` (or `hxxp://`, `hxxps://`) or `www.` are found.

It then gives the official steps in order with real dates. For money lost: 1930, then cybercrime.gov.in, then the bank, and the RBI rule that applies by transaction date (the 2017 rule's working days, estimated without the branch's holidays, or the 2027 rule's five calendar days and one-time relief), with the days left. For a fraud attempt: Chakshu within 30 days; for spam: 1909 within 7 days. It writes the 1909 SMS or the Chakshu report for the visitor to send; the site sends nothing.

Cases are saved in the visitor's browser with their deadlines. "Copy summary" gives a case's plain-text summary in the page language: what happened, each deadline with its date, days left and source link, and the reference numbers. The summary is page-only: it is not an action or a shared read, so it never goes to the assistant.

"How we decide" lists, on the page, all 15 rules the site uses (12 message signs, the bank-link sign and 2 sender rules), each with its explanation and official sources, and the four things the site cannot do: identify who owns a number or header, file a complaint for the visitor, recover lost money, or give legal advice. It works without the assistant.

The page switches between English and Hindi with one button. The assistant's chat buttons and settings stay in English; the assistant replies in English, Hindi or Hinglish.

Privacy: the checks run in the browser and nothing is stored on a server. The assistant uses the visitor's own AI key; when the visitor chats, their messages and the page data the assistant reads go to the provider they chose. Case reference numbers stay out of what the assistant reads unless the visitor asks about that case.

### How we built it

Plain JavaScript modules: no framework, no bundler or compile step, no runtime dependencies, hosted on GitHub Pages. Every India-specific fact lives in one file, the Rule pack (`site/rules/in.json`): sender number series, header rules, sign patterns in English, Hindi and Hinglish, the bank-link rule, reporting channels and their windows, the RBI liability rules, and every source with its URL. Each rule names its source, and a test checks every source against our research notes. The checker (`site/js/core/`) is pure functions over the Rule pack, with no DOM, network or clock, so it runs in the browser and in Node. Our two sibling projects (a phone helpline and a scam-trend radar) are meant to copy the Rule pack and the checker unchanged, and another country could reuse the checker by replacing the Rule pack.

Code decides, the model explains: verdicts, number classes, deadlines and drafts come from the checker, and the agent instructions hold no facts.

296 automated tests (`npm test` at commit `70d153a`, 26 Dec 2026). On the public URL on 26 Dec 2026: the challenge's Stage 1 conformance check (scripted model) PASS, every published file served with `Access-Control-Allow-Origin: *`, and a page on another origin called the three shared reads.

### The agentic web part

- The assistant is built with the challenge's runtime and runs in the visitor's browser on the visitor's own key. It speaks English, Hindi or Hinglish and calls the same functions as the page.
- Two agents. The front agent, `asli_guide`, checks, gives steps and writes drafts. A second agent, `cases_agent`, is the only one that can save or delete a case, and the browser shows the visitor a confirmation dialog before it runs.
- Partner: for job-offer scams the assistant can ask Nijama, a Tamil Nadu job-offer checker on another site, after the visitor agrees on a consent card. The request is fixed text built from the signs found, with none of the visitor's words, and the page enforces it: any other text is refused before a card or any contact.
- Other agent sites can call this site through its action bridge. It shares exactly three reads, open to every site: `check_message`, `get_report_steps` and `draft_complaint`. They return public rule text applied to what the caller sends and never touch saved cases; saving and deleting stay on this page.
- The Rule pack is reusable data with a source on every rule.

### Challenges we ran into

- Models add their own judgement. In our live checks (free OpenRouter models and Gemini 3.5 Flash-Lite) the models passed on the site's verdicts, sources, dates and drafts, but sometimes added "this is a scam" or their own advice. So the page shows the exact rule text in its own panels, and this is listed as a limit in the README.
- Partner requests are not filtered by the runtime, which sends the model's whole request. We build the request from fixed Rule pack text, and the page's own consent hook refuses any other text before the card.
- Splitting saves and deletes into a second agent costs time: about 1 to 1.5 s more per save or delete on Gemini 3.5 Flash-Lite.
- GitHub Pages cannot set response headers, so the runtime's sandbox worker is served without the Content-Security-Policy the challenge recommends. This is in the README's limits.

### Accomplishments that we're proud of

- Every verdict, deadline and draft comes from code, with an official source for each rule.
- The whole check works with no key and no server.
- Other agent sites can use the same checks through three shared reads.

### What we learned

- A small model can follow the tool flow (right action, right arguments, dates, dialogs, consent cards) and still add its own words, so the facts must stay in code and on the page.

### What's next

- Add rules as new official circulars appear, each with its source in the Rule pack.
- The two sibling projects, still being built, are meant to copy the Rule pack and the checker: a phone line for people without a smartphone, and a radar that proposes new scam patterns for a person to review.

## Video script (owner narrates, under 2 minutes)

Record the real page at https://mrityunjay1199.github.io/asli-ya-nakli-web/ in your own voice. Each shot's narration fits its time at about 150 words a minute. The "Screenshot" column names the files in `docs/media/` (each as `-1280.png` and `-390.png`; `docs/media/README.md` describes them) that show the same screen, for checking the recording or for the Devpost gallery.

Before recording: clear the saved cases in this browser. For shot 7 with a key, have the request ready to paste, and record shot 7 as its own take if the reply is slow; with no key, type the case title "Fake CBI call" and today's date into the case form before the shot. For shot 7, use the "With a key" line if you have an AI key typed into the assistant's settings; otherwise use the "No key" line. Never show the key on screen.

| Time | Shot (what is on screen) | Narration | Screenshot |
|---|---|---|---|
| 00:00–00:14 | First screen: site name, tagline, "New here?" line, the Check form. | A call says: this is the CBI, you are under digital arrest. An SMS says your KYC is pending. Asli ya Nakli means real or fake. | 01-first-screen |
| 00:14–00:30 | Click the **"Digital arrest" call** example. The verdict banner "Do not respond"; scroll the sign cards slowly, with the highlighted words and the "Official source" links. | I click an example. No sign-up, no key. The verdict comes at once: Do not respond. Each sign card shows the words that raised it, highlighted, and links the official source. The check runs in my browser. | 02-verdict |
| 00:30–00:47 | Click the **KYC SMS** example. Point at the sign card that starts "RBI asked banks to move their websites to the .bank.in domain", with `http://bank-kyc.example` highlighted. | A KYC SMS. It mentions a bank, but its link is not on dot bank dot in. RBI asked banks to move their websites there by October twenty twenty-five. The site does not call the link fake. | 03-bank-link-sign |
| 00:47–01:03 | "Where to report, and by when": pick "I lost money", set the date to yesterday, click **Show the steps**. Show 1930, the portal, the bank, then the RBI dates with days left. | I lost money yesterday. The steps come in order: call nineteen thirty at once, then the cybercrime portal, then my bank. The RBI rule for that date shows when to tell my bank, with the dates and days left. | 04-report-steps |
| 01:03–01:11 | Click **हिंदी** at the top. The page and the sign explanations switch to Hindi. Switch back. | One tap switches the page to Hindi. The sign explanations switch too. | 08-hindi-first-screen, 09-hindi-verdict |
| 01:11–01:21 | Scroll to **How we decide**: the rule boxes with sources, then "What this site cannot do". | How we decide lists all fifteen rules the page uses, each with its source. And four things this site cannot do. | 07-how-we-decide |
| 01:21–01:39 | With a key: the assistant panel shows "Assistant connected to this page."; paste a prepared Hinglish request, for example: Is case ko save kar do: title "Fake CBI call", date aaj ki, kisi ne thagne ki koshish ki, paise nahi gaye, koi reference number nahi; the dialog "Save this case?" appears; click **Save the case**; the case appears in "Your saved cases". No key: the assistant panel with "The checks above work without a key."; with the title and date already typed in, click the page's own **Save the case** button, click its **Delete**, show the dialog "Delete this case?" and click **Keep it**. | With a key: The assistant runs on your own AI key. I ask it in Hinglish to save my case. A second agent does the saving, and the browser asks me first. No key: The assistant needs an AI provider of your own, so I show it without one. Everything above works without a key. I save my case with the page's button. Deleting a case asks me first. | 05-save-case-dialog (with a key); 06-assistant (no key) |
| 01:39–01:55 | The README section "Call this site from your agent site" on GitHub, then back to the page's first screen. | Other agent sites can call three of its reads: check message, report steps, and draft complaint. The rules live in one file, with sources, for others to reuse. And it never calls a message safe. | none (README on GitHub) |

Only one of the two shot 7 lines is spoken. The page's own **Save the case** button saves without a dialog; the "Save this case?" dialog appears only when the assistant saves, so screenshot 05 matches only the "With a key" take. Screenshot 06 was taken with no key, so it shows "API key required" and matches the "No key" take.

Length: 1:55 in total; 236 words when the "With a key" line is spoken (242 with the "No key" line), about 94 seconds of speech at 150 words a minute (about 105 seconds at a slower 135), which leaves time for clicks and pauses.

## Screenshots

`docs/media/` (described in `docs/media/README.md`, each at 1280 and 390 px): 01-first-screen, 02-verdict, 03-bank-link-sign, 04-report-steps, 05-save-case-dialog, 06-assistant, 07-how-we-decide, 08-hindi-first-screen, 09-hindi-verdict. Use them in the Devpost gallery. Optional extras if wanted: the 1909 draft with its copy button, the Nijama consent card, a case with "Copy summary".
