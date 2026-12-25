# Design: peer-ready

Follows `AGENTS.md` → Architecture. Dependencies still point one way: page → core → rules.

## Examples (R1)
- `site/js/page/examples.js`: `export const EXAMPLES = [{ id, text, channel?, header?, numberKind? }]`. Pure data, no DOM. Label strings live in `i18n.js` (`examples_heading`, `example_<id>`, en + hi); message text stays in its own language and is not translated. No example has a `number` field.
- `site/index.html`: an empty `<div id="examples" role="group" aria-labelledby="examples-heading">` with a small heading, above `#check-text` inside `#check-section`. `#check-result` gets `tabindex="-1"` so it can take focus (the `cases-heading` pattern). `main.js` renders the buttons from `EXAMPLES` (`type="button"`), one source of truth; markup carries no sample text.
- `main.js`: a click fills `check-text`, `check-channel`, `check-header` and the ten-digit box, opens `#check-more` when a detail field is used, calls the existing `onCheck()`, then focuses `#check-result`. The language toggle re-renders the button labels.
- `css/site.css`: the existing `secondary` look, wraps on a phone, tap target at least 44 px, focus ring unchanged.
- One sentence in the assistant section (`assistant_keyless`, en + hi), for example "The checks above work without a key." Placed with the section's own text; the runtime is not edited.

## Shared reads (R2)
- `site/js/model-result.js`: `forModel` moves here from `site-actions.js` (no behaviour change; `site-actions.js` imports it). Reason: the bridge must not import `site-actions.js`, which imports the `App` singleton.
- `site/js/action-schemas.js`: functions, not constants, because enums come from the pack (`Object.keys(pack.situations)`, `Object.keys(pack.drafts)`): `checkSchema()`, `stepsSchema(pack, hint)`, `draftSchema(pack, hint)`, and the three description builders. The page's `site-actions.js` passes the hint "work it out from today in website_get_desk_state" (as now); the bridge passes "use the date the visitor gave; if they say yesterday, use today's date as you know it". Same field names for both.
- `site/bridge/bridge-actions.js`: `class BridgeActions { static async registerActions(actions) }`. It fetches `../rules/in.json` (checks `res.ok`, then `.json()`), builds `const page = new Page({ storage: () => { throw new Error("no storage in the bridge"); } })`, `page.setRules(pack)`, registers three reads whose `execute` calls `page.checkRead`, `page.steps`, `page.draft` and `forModel`. `Page` never touches its case store in those methods, and the throwing storage is a second guard and the test's proof. `callerOrigins` is `EVERY_SITE` (`["*"]`) per decision D; the template's `CALLERS` list is removed if unused. Importing `app.js` in the frame is safe: `new Page()` at load reads storage lazily.
- `jsconfig.json`: `include` gains `site/bridge/bridge-actions.js` so `@ts-check` covers it.
- `agent-manifest.json`: `actions.agentTools` already lists the three names and the front agent already lists their `website_*` tools; the build writes `bridge/agent-manifest.json`. Only the instructions change: a short "when another site calls you" paragraph in `asli_ya_nakli.hocon`, paid for by trimming existing text so `build.sh --check` shows no new warning (the budget is ~5,000 characters; K-054 recorded the last trim). The existing `partner_rules` text that points to `website_get_desk_state` for links is not used for callers: the new paragraph says "give the source links from the result".
- Stale statements to change in the same task as the file: `README.md` ("This site shares none"), `tests/site/readme.test.mjs` (the "shares none" assertion and the "no bridge-actions.js" `stat` rejection), `scam-check-site/design.md` (bridge line and the "no action is shared" line), `docs/DECISIONS.md` K-014 (superseded by a new K-row). Hosting: `bridge-actions.js` is an ordinary static file; `scripts/headers-check.mjs` already checks every tracked `site/` file for 200 and `Access-Control-Allow-Origin: *`, so it needs no change.

## Browser proof (R2.7)
`scripts/peer-check.mjs`, using `scripts/cdp.mjs`: serve the site on origin A (`scripts/serve.sh`), start from the script a small Node HTTP server on a second port that serves a caller HTML page and a copy of `site/runtime/` (the transport imports sibling modules; `cdp.mjs` uses a fixed debugging port, 9333, so run it alone), open A's `bridge/action-bridge.html` in a hidden frame from B through the runtime's own client code (`runtime/action-transport.js`), request the catalog, assert exactly the three names, call each with fixed inputs, and compare with a local `Page`'s own result. The frame builds its `Page` with the real clock and the check cannot inject one, so inputs carry explicit dates, the comparison uses the same real clock, and a result that differs only because midnight passed between the two calls is run once more. (The unit test in `tests/site/bridge.test.mjs` builds its own `Page` with an injected `now` and does use a fixed clock.) Output saved to `docs/research/peer-check.md`.

## Discoverability (R3)
README section as R3.1; the snippet is pasted from `check_partner.mjs` output on the public URL, with the date. `docs/submission.md` row and description updated. Wording list in STATUS extended.

## Tests
- `tests/page/examples.test.mjs`: each example's verdict and sign ids pinned; no `number` field, no 10-digit run, links end `.example`; en and hi labels for every id; the `no_signs_found` example never says safe.
- `tests/page/main.test.mjs` (extend): a click fills the fields, runs the check, focus lands on `#check-result`; works with the assistant absent.
- `tests/site/bridge.test.mjs`: three reads, `availability: "bridge"`, `effect: "read"`, `callerOrigins`; results equal the page's own for the same inputs (a refusal and a deadline case with a fixed clock); the five other actions are not registered; with `localStorage` replaced by a throwing stub the reads still succeed; no `fetch` except the Rule pack; no description or schema string contains `website_get_desk_state` or the other unshared action names.
- `tests/site/readme.test.mjs` (update): new assertions replace the "shares none" ones; one fails without the new README section (R3.1).
- `tests/site/actions.test.mjs` (existing) passes unchanged after the `forModel` and schema moves.
- Scripts: `scripts/build.sh --check`; type check; `check.sh` (conformance); `browser-check.mjs`; `console-check.mjs`; `peer-check.mjs`; after publish `headers-check.mjs` and `check_partner.mjs` on the public URL.

## Risks
| Risk | Mitigation |
|---|---|
| Shared reads reach a visitor's saved Cases (same origin, same `localStorage`) | No bridge code uses storage; throwing-storage stub in the test; five actions not shared |
| A caller's model sends personal data | Description limits inputs (R2.5); results hold only rule text and links |
| Example verdict silently changes when rules change | Test pins it (R1.5) |
| Existing tests and docs say "shares none" | Updated in Task 4a (R3.1); test fails if not |
| Instruction budget overrun | Before/after `build.sh --check` in Task 4b |
| Merge conflicts with the PC session on `ui-redesign` | Do not start before its Task 6 is pushed; `git pull` first; the spec commit touches only this folder |
