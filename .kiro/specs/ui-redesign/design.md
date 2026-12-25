# Design: focused UI redesign

## Files

| File | Change |
|---|---|
| `site/index.html` | header: inline `<svg aria-hidden="true" focusable="false">` shield logo (paths only: no `title`, `desc`, `text`, `use`, `image`, `href`, `src`); check form: textarea, `<details id="check-more"><summary data-i18n="more_details">` with channel, number, numberKind, header, then the Check button (K-065); `#privacy` moved after the form, before `#check-result`; `#load-status` stays at the top of `<main>`; page wrapped in `<div class="layout">` with `<main>` and the assistant as grid children. The assistant stays `<section id="assistant">` with no nested `<section>` (`tests/site/network.test.mjs` regex) |
| `site/css/site.css` | palette, page layout, verdict banner, sign cards, `mark`, `summary`; old `--ok` token and green rule removed |
| `site/css/assistant.css` (new, linked after site.css) | the template's assistant rules moved out of site.css (keeps both under ~300 lines); `--ns-primary`/`--ns-accent` = `#0b4a8b`; ≥ 1200 px: `.assistant-panels` one column; overrides of the runtime's green: `.ns-anode.done .ns-adot`, `.ns-consent-done`, `.ns-llmbadge.real`, `.ns-row.k-tool_call` take `--primary` |
| `site/js/core/text.js` | `quoteWithMatch(n, start, end, around = 4)` → `{quote, matched, matchedAt}`; `quote()` keeps its current behaviour and is implemented on it |
| `site/js/core/checker.js` | message Signs take `matched`/`matchedAt` from `quoteWithMatch`; sender Signs `null`/`null` |
| `site/js/page/render.js` | verdict banner, sign cards with `<mark>`; if the file passes ~300 lines, the check renderer moves to `render-check.js` |
| `site/js/page/main.js` | `OPTIONAL = new Set(["channel", "number", "numberKind", "header"])`; `showError("check", r)` sets `byId("check-more").open = true` for those fields before `focus()` |
| `site/js/i18n.js` | `more_details`: en "More details (optional)", hi "और जानकारी (ज़रूरी नहीं)" |
| `scripts/contrast.mjs` | the pairs in the palette table, reading both css files |
| `scripts/browser-check.mjs` | one run checks 360×640 and 1280×800 (`--width` limits it to one; `--screenshot <prefix>` writes one PNG per width); right after load at scrollY 0, before any input, `#check-button` bottom ≤ innerHeight, in en and hi; `summary` in the tap-target selector; measure with `#check-more` closed and open; each of the five sections has background `rgb(255, 255, 255)` and an `h2`, body `rgb(243, 244, 246)`; at 1280 px the assistant is right of `main` and its chat slot is ≥ 380 px wide |

`matched`/`matchedAt` also reach the model through `forModel` (`check_message` result) and the sibling repos' copies of `js/core` (they pick it up at their next copy, with the commit noted).

## Palette

| Token | Value | Use |
|---|---|---|
| `--page` | `#f3f4f6` | page background |
| `--card` | `#ffffff` | section cards, inputs |
| `--panel` | `#f9fafb` | result panels inside a card |
| `--fg` | `#1a1a1a` | text |
| `--muted` | `#4b5563` | notes, footer |
| `--primary` / `--primary-fg` | `#0b4a8b` / `#ffffff` | header, buttons, links |
| `--line` | `#d1d5db` | decorative card borders |
| `--input` | `#6b7280` | input borders (≥ 3:1 on card) |
| `--danger` / `--danger-fg` | `#a4161a` / `#ffffff` | errors, passed deadlines, delete buttons |
| `--high-bg` / `--high` | `#fdecea` / `#8a1c1c` | do_not_respond banner |
| `--medium-bg` / `--medium` | `#fff4e0` / `#7a4a00` | be_careful banner |
| `--none-bg` / `--none` | `#eef0f3` / `#374151` | no_signs_found banner (neutral: the site never calls a message safe) |
| `--mark` | `#fff1a8` | Matched words background, text `--fg` |

Text pairs checked at ≥ 4.5:1: fg on card, page, panel, mark, and each `*-bg`; muted on card, page, panel and each `*-bg`; primary on card, page and panel; primary-fg on primary; danger on card, panel and page (`#load-status`); danger-fg on danger; high on high-bg; medium on medium-bg; none on none-bg (the verdict icon uses the same pair as its banner). Non-text at ≥ 3:1: input on card.

## Layout

- Header: full-width `--primary` bar; inside a 1240 px wrap: 32 px logo, site name, tagline, language toggle on the right.
- Below 1200 px: one column, max 760 px, cards stacked, assistant last.
- From 1200 px: `.layout` grid `minmax(0, 1fr) 460px`, gap 24 px, max width 1240 px; the assistant column is not sticky (its chat is taller than many viewports); `.assistant-panels { grid-template-columns: 1fr }`; the chat slot keeps the template's 720 px height.
- Cards: 12 px radius, 24 px padding (16 px below 480 px), 1 px `--line`, light shadow. `summary`: min-height 44 px, pointer, clear disclosure marker.

## Result

- `renderCheck`: `div.verdict.verdict-<v>` holding `span.verdict-icon[aria-hidden=true]` (the symbols "!" for do_not_respond and be_careful, "ⓘ" for no_signs_found; decorative symbols, not page strings), `h3` with the verdict words, and the note (if any).
- Each Sign: `li.sign-card.sign-<severity>`: explanation `p`; `p.quote` = label + `q` whose children are the string before, `mark` (matched), the string after, split at `matchedAt` and added with `append()` (the DOM stand-in has no `createTextNode`); plain text when `matched` is null; note; sources line.

## Matched words (core)

`quoteWithMatch(n, start, end)`: `s0 = map[start]`; the match ends at `map[end]` when `end < map.length`, else at `original.length` (so a trailing combining mark that normalisation dropped, such as a nukta, stays inside), then trailing whitespace is trimmed; the quote is cut as today; `matchedAt = s0 - quoteStart - leadingTrim`. Tests: `quote.slice(matchedAt, matchedAt + matched.length) === matched` for every Sign of every fixture and family message; "पकड़" with a decomposed and a precomposed nukta keeps the nukta in `matched`; `matched` never ends just before a `\p{M}` character; a quote holding the same words twice (e.g. "don't share OTP. ok, share OTP now") marks the matched occurrence; variants of the fixture messages with zero-width characters, U+FEFF, leading and trailing spaces, emoji, NFD forms and a match at the very end of the text all keep the identity above.

## Testing

- New tests in `tests/core/text.test.mjs` and `tests/core/checker.test.mjs` (above); `tests/page/render.test.mjs` (banner class, icon and words per verdict; `mark` holds `matched`; null `matched` gives no `mark`); `tests/page/main.test.mjs` (a refused `number` opens `#check-more`, recorded inside the `focus()` stand-in to prove the order); `tests/page/i18n.test.mjs` (optional fields inside `<details id="check-more">`, message box and Check button outside it; `#privacy` after `</form>` inside `#check-section`, before `#check-result`; the logo is an inline `<svg aria-hidden="true">` with no `href`, `src` or text); `tests/page/css.test.mjs` (no green hex or `--ok` in the site's css; `.verdict-no_signs_found` uses `--none`/`--none-bg` only; `assistant.css` overrides the four runtime green selectors).
- Updated (markup changes how text is read): `tests/page/render.test.mjs` lines that read `q.textContent` and `textOf(...).includes(sign.quote)` use a new `plainText()` helper (children joined without a separator) in `tests/helpers/dom.mjs`.
- Manual: `scripts/contrast.mjs`; `scripts/browser-check.mjs` at 360 and 1280 px, also `--block-runtime`; screenshots at 1280 and 360 px saved to `/tmp/ui-1280.png` and `/tmp/ui-360.png` and shown to the owner; `check_site.mjs` local; after the push, public conformance and `scripts/headers-check.mjs`.
## Follow-up (D-020, Req 5)
### Whole link (Req 5.1)
- `site/rules/in.json`: `suspicious_link` gains `"wholeToken": true` (a display flag: no fact and no wording change, so `version` and `checked` stay). `.kiro/specs/scam-check-site/design.md` → "Checker API (pure)" gains one bullet after the `notWith`/`notWithScope` bullet, naming the flag, for the sibling repos that copy the pack.
- `site/js/core/text.js`: `quoteWithMatch(n, normStart, normEnd, around = 4, wholeToken = false)`; exports `isLinkPattern(pattern)`. With the flag, from `m0`/`m1` (original offsets of the match): `t0` walks left from `m0` one cluster at a time (the code point ending at `t0`, surrogate pairs read whole; any trailing `\p{M}`, U+200D and U+1F3FB–U+1F3FF are stepped over to their base) while `t0 > 0`, the cluster has a base (a run of marks at the text start has none, and stops the walk) and the base is neither `/\s/u` nor in the stop set; `t1` walks right from `m1` by clusters until the next `/\s/u`, a cluster whose base is in the break set, or the text end; then trims back by clusters while `t1 > m1`: a cluster is the last base code point plus any trailing `\p{M}`, U+200D and U+1F3FB–U+1F3FF after it; the cluster is dropped when its base is in the trim set, and never so that `t1 < m1`. The quote window is computed exactly as today from the unwidened match (its token loops reach the start of `m0`'s token and the end of the first word-holding token after the match); then `matched = original.slice(t0, Math.min(t1, e))` with the existing trailing whitespace trim, and `matchedAt = t0 - s - lead`. `quote()` is unchanged.
- `site/js/core/checker.js`: for a Sign with `wholeToken === true`, `first` is the earliest match whose `pattern` passes `isLinkPattern`, else the earliest match; `quoteWithMatch(n, first.start, first.end, 4, s.wholeToken === true && isLinkPattern(first.pattern))`.
- Tests (`tests/core/checker-matched.test.mjs`), `matched` for: "Click http://sbi-kyc.example to update" → `http://sbi-kyc.example`; "(see www.example.in/abc)." → `www.example.in/abc`; "download app.apk now" → `app.apk`; "open bit.ly/x1," → `bit.ly/x1`; "“https://a.example/”" → `https://a.example/`; "*http://x.in*" → `http://x.in`; "_http://x.in_" → `http://x.in`; "<http://x.in>" → `http://x.in`; "Link:https://x.in/a?b=1" → `https://x.in/a?b=1`; "https://x.in☎️ call" → `https://x.in`; "https://x.in🙏 now" → `https://x.in`; "(http://)" → `http://`; "http://" → `http://`; "Click the link to update: http://bit.ly/abc" → `http://bit.ly/abc` with quote `the link to update: http://bit.ly/abc` (link match preferred); "KYC update karein👉http://sbi-kyc.example" → `http://sbi-kyc.example`; "🔗https://x.in" → `https://x.in`; "☎️app.apk now" → `app.apk`; "https://x.in—call now" → `https://x.in`; "https://x.in🙏call" → `https://x.in`; "x.apk👉now" → `x.apk`; "\u0301x.apk now" → `x.apk`; "https://x.in\u200Bnext" → `https://x.in`; "Click here!Your account" (no link pattern) → as today; "इस लिंक पर क्लिक करें" → as today. Property test: these URL messages are added to the Req 2.3 identity loop, run through every text variant (zero-width, U+FEFF, spaces, emoji, NFD) plus a new variant that glues emoji to the text with no spaces, and each `matched` is checked never to end just before `\p{M}` and never to start with `\p{M}`. A Sign without the flag is unchanged (kyc fixture). `tests/core/rules.test.mjs`: `wholeToken` appears only on `suspicious_link` and is `true`.
- Known limit (K-067): when a link follows a word joined by a non-word character outside the stop set ("Visit.http://x.in", "Open-https://x.in"), the joined word is marked too.
### First chat message in the page language (Req 5.2)
- `site/js/i18n.js`: `assistant_greeting` (en = today's GREETING text, exactly) and `assistant_setup` (en = `networks[0].description` of `site/agent-manifest.json`, which the runtime uses as the title, a blank line, then `site/runtime/ui.js`'s setup message with `AI_MODEL_SETTINGS_LABEL` and both Connect names). Hindi for both; the button and panel names (`AI model settings`, `Connect with Otari (US or EU)`, `Connect with OpenRouter`, `API key`, `Save and start`) and "Nijama job-offer checker" (the consent label) stay in English inside the Hindi text.
- New `site/js/page/first-message.js` (DOM only, imports `js/i18n.js`): `GREETING = t("assistant_greeting", "en")`; `pageLang(doc)` (`#page-root[lang]`, `en` or `hi`); `greet(doc)` sets `data-i18n="assistant_greeting"`, `lang` and the text on the first `#ns-msgs .ns-msg.bot`; `localiseSetup(doc)` does the same with `assistant_setup` only if that node's `textContent === t("assistant_setup", "en")`. Both return whether they changed the node.
- `site/site.js`: `static GREETING` takes the module's `GREETING`; `greet()` and its doc comment move to the module (the class keeps a one-line `greet()` wrapper), `setStatus` uses `pageLang`; the `needsKey` branch calls `localiseSetup`. To end under 300 lines (it is 323), `openDialog` and `finishDialog` move (with `document` → `doc` and the module's own `finishDialog`) to a new `site/js/page/review-dialog.js` (`openDialog(doc, content, resolve)`), and the class keeps one-line static wrappers, because `tests/site/harness.mjs` drives them through `review()`. Expected size about 255 lines.
- `site/js/page/main.js` `applyStrings`: a `[data-i18n]` node whose `getAttribute("lang") !== null` also gets `lang` set to the page language. `#lang-toggle` has `lang` too; line 66 sets it to the other language after the loop, so it keeps the opposite language (asserted in the test). Saving a key reloads the page (runtime), and "New chat" keeps the first message.
- `README.md`: Limits line 108 becomes "The runtime's settings panel and its other messages are in English; the assistant's first chat message follows the page language on an https page in its own tab or on this computer; the assistant replies in English, Hindi or Hinglish." Architecture list: the new `site/js/page/first-message.js` and `site/js/page/review-dialog.js`; the `site.js` line drops "greeting". `tests/site/readme.test.mjs` asserts the new Limits sentence.
- Tests (new `tests/page/first-message.test.mjs`, stub document): `AssistantMount.GREETING` equals today's literal; greet in Hindi gives the Hindi text, the key and `lang="hi"`; setup equal to the English copy is taken over in Hindi and in English; a different runtime text (e.g. the no-Connect form) is left as is, with no `data-i18n`; after take-over, the real `PageUi.applyStrings` (driven as in `tests/page/main.test.mjs`) switches its text and `lang` back and forth, leaves a page node without `lang` with no `lang`, and `#lang-toggle` keeps the opposite language after each toggle; for this `setup()` moves from `tests/page/main.test.mjs` to `tests/helpers/page-ui.mjs`, and the test provides `#ns-msgs .ns-msg.bot` and re-provides `[data-i18n]` with that node added; `assistant_setup.en` equals that manifest field + "\n\n" + the setup template read from `site/runtime/ui.js` source with the label and both Connect names filled in (fails if the runtime copy changes). `scripts/browser-check.mjs` (skipped with `--block-runtime`, where the chat does not exist): waits for `#ns-msgs .ns-msg.bot[data-i18n]`; after the toggle to Hindi the node holds Devanagari and `lang="hi"`; after toggling back it equals `assistant_setup` English with `lang="en"`.
- Accepted (K-067): an http page on another host or a page in an iframe shows the runtime's no-Connect message, which stays in English.
