# Security

## Report a vulnerability

Report it privately with GitHub's private vulnerability reporting: open this repository's **Security** tab and choose **Report a vulnerability**. Please do not open a public issue for a vulnerability.

Include what you found, the steps to reproduce it and what an attacker could do with it.

**Never paste real OTPs, PINs, passwords, card numbers or account numbers into a report.** Use made-up values.

## Scope

- The static site in `site/` as published on GitHub Pages.
- Its action bridge (`site/bridge/`), which shares three reads with other agent sites: `check_message`, `get_report_steps` and `draft_complaint`.
- The agent network file (`site/asli_ya_nakli.hocon` and the `asli_ya_nakli.network.json` built from it).

## What the site stores

- There is no server. The site is static files.
- Saved cases live only in the visitor's browser (localStorage).
- The AI key is the visitor's own. It stays in their browser and is sent only to the model router (LLM provider) they chose.
