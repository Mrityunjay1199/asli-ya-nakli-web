# Peer check: another site calls the shared reads in a browser (peer-ready R2.7)

## What the check does
`scripts/peer-check.mjs` proves that a page on a different origin can call this site's three shared reads through the action bridge, with the runtime's own client code, and gets the same results as the site's own page logic.

1. It starts its own small Node HTTP server on a second origin (default `http://127.0.0.1:8099`). The server sends a caller HTML page at `/` and the files of `site/runtime/` at `/runtime/` (read in place, never written), because `runtime/action-transport.js` imports its sibling modules.
2. It opens the caller page in headless Chrome (`scripts/cdp.mjs`, debugging port 9481).
3. The caller page calls `registerRemoteActions(registry, scope, manifest)` from `runtime/action-transport.js` with the site's `agent-manifest.json`. This is the call a caller's engine makes for a peer network (`runtime/engine.js`). It opens the site's `bridge/action-bridge.html` in a hidden, sandboxed frame (`ActionBridgeClient.connect()`), requests the catalog and registers each shared action in an `ActionRegistry`. The runtime's popup fallback is replaced with an immediate error (`setActionWindowPrompt`), so a blocked frame fails at once.
4. It asserts that the catalog is exactly `check_message`, `draft_complaint` and `get_report_steps`, that each is a `read` with availability `bridge`, and that discovery reported no issues.
5. It calls each read through the registered entry's `execute`. For each call the runtime opens a new hidden frame on the site's origin. The inputs are fixed and carry explicit dates, and one input is a refusal (empty text).
6. It compares each result with a local `Page` (`site/js/page/app.js`) built with the real clock and the site's own `rules/in.json` (fetched from the site URL), passed through `forModel` (`site/js/model-result.js`). The bridge frame uses the real clock too. If a pair differs and the page's today (Asia/Kolkata) changed during the call, the call runs once more.
7. It prints a PASS or FAIL line per check and ends with `Result: PASS` or `Result: FAIL` (exit code 1 on fail). On a mismatch it prints the first differing field.

A mismatch is caught: with the local side given a different `incidentDate` (a temporary copy of the script, not committed), the run printed `FAIL get_report_steps ...`, `first difference at .rbi.zeroLiabilityBy.date: bridge "2026-12-28" | page "2026-12-26"` and `Result: FAIL`. A site that does not answer also ends in `Result: FAIL` (exit 1).

## Command
```
scripts/serve.sh                                  # site on http://localhost:8080/
node scripts/peer-check.mjs [site URL] [--caller-port 8099]
node scripts/peer-check.mjs https://mrityunjay1199.github.io/asli-ya-nakli-web/   # after publishing
```

## Local run
- Date: 2026-12-25 17:17 UTC, commit `e217f28` plus the uncommitted script, Google Chrome 159.0.8154.112, Node v24.22.0.
- Origins: site `http://127.0.0.1:8080` (`scripts/serve.sh`), caller `http://127.0.0.1:8099` (the script's server). The same run against `http://localhost:8080/` also passed.

```
site: http://127.0.0.1:8080 (http://127.0.0.1:8080/)
caller: http://127.0.0.1:8099/ (this script's server, runtime from site/runtime/)
PASS catalog is exactly check_message, draft_complaint, get_report_steps: got check_message, draft_complaint, get_report_steps
PASS every shared action is a read with availability bridge
PASS no discovery issues
PASS check_message {"text":"Your KYC is pending, your account will be blocked today. Share OTP","channel":"sms","header":"XY-BNKALR-P"} equals the page's own result: ok, verdict do_not_respond
PASS check_message {"text":""} equals the page's own result: refusal Paste the message text first. (text)
PASS get_report_steps {"situation":"money_lost","incidentDate":"2026-12-24"} equals the page's own result: ok
PASS draft_complaint {"kind":"ucc_1909","sender":"XX-OFFERS-P","date":"2026-12-24"} equals the page's own result: ok
Result: PASS
```

## Public run
- Date: 2026-12-25 18:07 UTC, commit `4a80843` (published by GitHub Pages; the public site served this commit's `asli_ya_nakli.network.json` and `js/i18n.js`), Google Chrome 159.0.8154.112, Node v24.22.0.
- Origins: site `https://mrityunjay1199.github.io`, caller `http://127.0.0.1:8099` (the script's server). Command: `node scripts/peer-check.mjs https://mrityunjay1199.github.io/asli-ya-nakli-web/`.
```
site: https://mrityunjay1199.github.io (https://mrityunjay1199.github.io/asli-ya-nakli-web/)
caller: http://127.0.0.1:8099/ (this script's server, runtime from site/runtime/)
PASS catalog is exactly check_message, draft_complaint, get_report_steps: got check_message, draft_complaint, get_report_steps
PASS every shared action is a read with availability bridge
PASS no discovery issues
PASS check_message {"text":"Your KYC is pending, your account will be blocked today. Share OTP","channel":"sms","header":"XY-BNKALR-P"} equals the page's own result: ok, verdict do_not_respond
PASS check_message {"text":""} equals the page's own result: refusal Paste the message text first. (text)
PASS get_report_steps {"situation":"money_lost","incidentDate":"2026-12-24"} equals the page's own result: ok
PASS draft_complaint {"kind":"ucc_1909","sender":"XX-OFFERS-P","date":"2026-12-24"} equals the page's own result: ok
Result: PASS
```
## Limits
- The local `Page` is this repo's code. Against the public site the check compares the published bridge with the local checkout, so run it from the published commit.
- The caller page runs no model and no network: it proves the bridge, the catalog and the results, not how a caller's model uses them.
