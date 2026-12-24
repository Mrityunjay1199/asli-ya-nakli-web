# Decisions

Accepted entries are final until superseded. To change one, add a new entry that says `Supersedes D-xxx`. Never edit an accepted entry in place.

- **D-entries:** owner decisions.
- **K-rows:** decisions an agent took on its own; the owner reviews them at the end of a spec.

Entries shared by all three repos (web, helpline, radar) carry the same id in each repo.

## Owner decisions

| ID | Decision | Why | Date | Status |
|---|---|---|---|---|
| D-001 | Product: **"Asli ya Nakli?" ("Real or Fake?")**, a scam-check service for suspicious calls, SMS and WhatsApp messages in India, entered in three hackathons: Cognizant Open Agentic Web (web), Twilio Voice AI (helpline), Nebius AI Builder (radar) | A real problem with a clear audience scores better on impact and idea than a fictional business; one theme reused across three entries | 2026-12-25 | Accepted |
| D-002 | **India-focused, English first**, with Hindi (and Hinglish replies) for visitors; submission material in English | Judges are global and rules ask for English; the audience is Indian | 2026-12-25 | Accepted |
| D-003 | **Three separate repos**, one per hackathon, under GitHub account `Mrityunjay1199`: `asli-ya-nakli-web`, `asli-ya-nakli-helpline`, `asli-ya-nakli-radar`. Shared code is copied with its source version noted, never linked | Owner prefers segregated projects | 2026-12-25 | Accepted |
| D-004 | Repos stay **private until submission**, MIT licence | Licence required by the hackathons; public only when ready | 2026-12-25 | Accepted |
| D-005 | **Zero investment:** only free credits and free tiers (Twilio promo code, Nebius Builder Program credits, OpenRouter free tier, free hosting) | Owner's budget | 2026-12-25 | Accepted |
| D-006 | **Spec-driven work** with a decision log and independent reviews; one lean `AGENTS.md` per repo that any agent can follow; work continues on the PC or the laptop with GitHub as the hand-off | Owner wants clean structure that any agent can pick up | 2026-12-25 | Accepted |
| D-007 | Twilio entry is **Track 1: The Voice AI Agent** (chosen on the promo-code form) | A hotline that does real work | 2026-12-25 | Accepted |

## Kiro decisions (review pending)

| ID | Decision | Why | Spec | Review |
|---|---|---|---|---|
| K-001 | Partner site: **Nijama** (`https://nijama.tnjobs.site/nijama`) for job-offer scams; `check_partner.mjs` said callable on 2026-12-25 | A real Indian agentic site already listed; shows a real cross-site call | scam-check-site | Pending |
| K-002 | **Plain JavaScript ES modules + JSDoc + `// @ts-check`**, no build step, no runtime npm dependencies | The challenge runtime is plain JS for a static host; the same core copies into the Node repos | scam-check-site | Pending |
| K-003 | Published files live in `site/`; tests, scripts and docs stay outside it | Nothing private or dev-only gets published | scam-check-site | Pending |
| K-004 | Default model in the network: hosted Otari `alibaba/qwen3.8-flash`, as in the challenge template; visitors may pick OpenRouter | The judges' check and examples use it; it makes tool calls | scam-check-site | Pending |
| K-005 | Hosting (GitHub Pages or Cloudflare Pages) decided at the hosting task; both are free | GitHub Pages needs the repo public; Cloudflare Pages needs an account | scam-check-site | Pending |
