# Contributing

Thanks for helping. Small, focused pull requests are easiest to review.

## Run the checks

Needs Node.js 22 or newer. The build, serve and conformance scripts also need a clone of the challenge repo (see Setup in `README.md`).

```shell
npm test                      # unit, page and site-action tests
scripts/build.sh --check      # network and discovery files match the .hocon and manifest
scripts/serve.sh &            # serve site/ on http://localhost:8080/
node scripts/browser-check.mjs                     # layout checks (headless Chrome)
node scripts/console-check.mjs                     # consent card and delete dialog
```

`README.md` → Test lists every check.

## Rules for changes

- **Facts need an official source.** A rule, number, deadline or link goes in only if it is in `docs/research/official-facts.md` with its official source, and in `site/rules/in.json` with a `source` id.
- **Never call a message safe or genuine.** The site gives a verdict from the rules and says what it cannot know. The assistant explains; site code decides verdicts, deadlines and drafts.
- **The Rule pack is shared.** Sibling projects are meant to copy `site/rules/in.json` and `site/js/core/`, so keep them free of browser-only code (no DOM, no fetch, no clock).
- **No runtime npm dependencies.** The site is plain JavaScript ES modules with `// @ts-check` and JSDoc types, with no build step and no framework.
- **Do not edit `site/runtime/` or generated files** (`*.network.json`, `agent-mcp.json`, `.well-known/*`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`). Change the source (`*.hocon`, `agent-manifest.json`) and run `scripts/build.sh`.

## Report a wrong rule

If a rule, number, deadline or link on the site is wrong or out of date, open an issue with the "Report a wrong or outdated rule" template and link the official page that shows the correct rule.
