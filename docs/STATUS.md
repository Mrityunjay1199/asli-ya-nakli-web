# Status

**Active spec:** `scam-check-site`. Requirements, design and tasks written and reviewed by fresh agents (6 rounds; HIGH and MEDIUM findings fixed).
**Next step:** Task 3 (message checker). Tasks 0–2 done and reviewed (Task 2: 3 fresh reviews, last HIGH 0, MEDIUM 1, fixed). The matcher (`site/js/core/match.js`) passes all 151 quoted Task 3 cases; Task 3 turns them into tests and builds `checkMessage()`. Type check: `node <path to typescript>/bin/tsc -p jsconfig.json` (TypeScript is not a project dependency).
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 10 Jan.

## Needs owner
- Coming later: confirm making the repo public at Task 12 (D-011); approve wording written after D-009 (page, network, dialogs) before Task 12; Devpost items and video at Task 13.
## Owner decisions this session
- D-008 keep relative_emergency high; D-009 Rule pack Hindi approved; D-010 no Otari key, live check on OpenRouter; D-011 GitHub Pages hosting.
## Wording review list (owner approves before hosting, Req 8.4)
- Rule pack text (`site/rules/in.json`): approved by the owner (D-009). New page, network and dialog text is added here as it is written.

## Machines
- Laptop: `~/Personal/asli-ya-nakli-web`. PC: WSL `~/Personal/asli-ya-nakli-web` (to set up when the PC is back online).
- Challenge repo (runtime, build and conformance scripts): clone of `cognizant-ai-labs/agentic-web` at `~/Personal/hackathons/agentic-web` (commit `183e406`, 2026-12-24).
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`), outside the repo.

## Working tree
All committed and pushed.
