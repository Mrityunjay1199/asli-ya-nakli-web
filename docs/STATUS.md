# Status

**Active spec:** `scam-check-site`. Requirements, design and tasks written and reviewed by fresh agents (6 rounds; HIGH and MEDIUM findings fixed).
**Next step:** Task 2 (text handling and sender check). Tasks 0–1 done; Task 1 closed after 16 fresh reviews (last: HIGH 0, MEDIUM 1, fixed). The matching rule is design → Checker API → "Text (K-028 …)" plus K-029..K-035; Task 3's quoted negatives and must-fire messages (151) are the acceptance list for the matcher.
**Deadline:** 11 Jan 2027, 16:00 UTC (21:30 IST). Target: submit by 10 Jan.

## Needs owner
- (not blocking) K-026: `relative_emergency` (high) also fires on real family requests such as "Papa please send money urgently, hostel fees ki last date kal hai", giving "do not respond". Keep it high, or make it medium? Recommendation: keep high, because missing a fake emergency costs more than a false alarm on a real request.
- Coming later, per tasks.md: wording approval list (before Task 12), Otari key or accept untested default model (Task 11), Cloudflare account or public repo (Task 12), repo public + Devpost items (Task 13).

## Wording review list (owner approves before hosting, Req 8.4)
- Rule pack text, English and Hindi: `site/rules/in.json` (sign explanations, sender meanings, channel labels, RBI texts, drafts notes, reasons, notes). Draft wording by Kiro; Hindi needs a native check.

## Machines
- Laptop: `~/Personal/asli-ya-nakli-web`. PC: WSL `~/Personal/asli-ya-nakli-web` (to set up when the PC is back online).
- Challenge repo (runtime, build and conformance scripts): clone of `cognizant-ai-labs/agentic-web` at `~/Personal/hackathons/agentic-web` (commit `183e406`, 2026-12-24).
- Keys: `~/Personal/hackathons/secrets/.env` (`OPENROUTER_API_KEY`), outside the repo.

## Working tree
All committed and pushed.
