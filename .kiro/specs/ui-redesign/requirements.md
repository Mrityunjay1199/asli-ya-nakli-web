# Requirements: focused UI redesign

## Introduction

The owner judged the live page "childish": one long column of plain form fields under a blue bar. This spec gives the page a sober "official service" look with a clear first screen and a readable result, without changing any rule, step, draft or assistant action (D-019). Parent spec: `scam-check-site`; its requirements still hold, in particular Req 1.3, 1.6, 1.7 and 8.1–8.5 (8.4: the owner approves new wording before submission, D-014).

## Glossary

- **First screen**: the top of the page at 360×640 and 1280×800 CSS px before scrolling.
- **Verdict banner**: the top of the check result, showing the verdict in words, coloured by verdict.
- **Sign card**: one Sign in the result, with its quote, explanation and sources.
- **Matched words**: the exact part of the visitor's original text that a Sign's pattern matched, inside the Sign's quote.

## Requirement 1: Header and first screen

1. THE page header SHALL show an inline SVG logo (no text, title, link or external request inside it), the site name, the tagline and the language toggle.
2. THE check form SHALL show, in this order, the message box, a `<details id="check-more">` element closed by default, and the Check button; the channel, phone number, "ordinary 10-digit number" option and SMS header SHALL be inside `#check-more`, whose `<summary>` reads "More details (optional)" (Hindi in `js/i18n.js`).
3. WHEN a check is refused for a field inside `#check-more`, THE page SHALL open it before focusing the field.
4. THE privacy line (parent Req 8.5) SHALL stay on the page in English and Hindi, as a note inside the check section after the check form and before the result panel.
5. AT 360×640 and 1280×800 CSS px, right after load and before any input, THE Check button SHALL be fully inside the viewport, in English and Hindi.

## Requirement 2: Result

1. THE check result SHALL start with a Verdict banner: the verdict words from `js/i18n.js`, a text icon marked `aria-hidden`, and a class per verdict (`do_not_respond` red, `be_careful` amber, `no_signs_found` neutral grey). The site's own styles SHALL use no green, and SHALL override the runtime's green status colours inside `#agent-app` with the primary blue.
2. EACH Sign SHALL be shown as a Sign card: its explanation, its quote with the Matched words inside a `<mark>` element, its note if any, and its sources as links.
3. THE Checker SHALL return, with each message Sign, `matched` (the Matched words, a substring of the original text, whole code points and combining marks included) and `matchedAt` (the offset of `matched` in `quote`, so `quote.slice(matchedAt, matchedAt + matched.length) === matched`); sender Signs carry `matched: null` and `matchedAt: null`. Nothing else in the Checker result changes.
4. WHEN `matched` is null, THE page SHALL show the quote (if any) without a `<mark>`.

## Requirement 3: Layout and look

1. THE sections (check, steps, drafts, cases, assistant) SHALL each be a card with a white background and an `h2` heading, on a light grey page (checked by `scripts/browser-check.mjs`).
2. WHEN the viewport is at least 1200 CSS px wide, THE assistant section SHALL be a column to the right of the page sections, with its chat and agents panels stacked and the chat at least 380 CSS px wide; below that width it SHALL follow the page sections.
3. THE colours SHALL be one deep blue, neutral greys, the verdict colours, one danger red (errors, passed deadlines, delete buttons) and one highlight yellow (`mark`); every text and background pair SHALL keep a contrast of at least 4.5:1 and input borders at least 3:1 (checked by `scripts/contrast.mjs`).
4. THE page SHALL keep body text of at least 16 px, tap targets (the `summary` included) of at least 44×44 CSS px, no horizontal scroll at 360 CSS px, and full use without the runtime (checked by `scripts/browser-check.mjs` at 360 and 1280 px, with `#check-more` closed and open).

## Requirement 4: Nothing else changes

1. THE site SHALL keep rendering only with `textContent` and text nodes, make no third-party request, and keep conformance `Result: PASS` locally and on the public URL. Existing tests keep passing; an assertion may be updated only where the new markup changes how text is read (named in the task), keeping its intent.
2. New page strings SHALL be in `js/i18n.js` in English and Hindi and SHALL be added to the owner's wording review list in `docs/STATUS.md`.
## Requirement 5: Follow-up (D-020)
Terms: a **link pattern** is a pattern holding a character that is neither a word character (`\p{L}\p{M}\p{N}`) nor whitespace (`/\s/u`); in `suspicious_link` these are `http://`, `https://`, `www.`, `bit.ly` and `.apk`. The **trim set** is `. , ; : ! ? ' " * _ ~ > । ॥ … – —`, closing and final-quote punctuation (`\p{Pe}\p{Pf}`), symbols (`\p{So}\p{Sk}`), emoji (`\p{Extended_Pictographic}`), U+200B, U+2060 and U+FEFF. The **stop set** is the trim set plus `< ( [ { =`, opening and initial-quote punctuation (`\p{Ps}\p{Pi}`), minus `.` (which occurs inside links, as in `sbi.update.apk`). The **break set** is `– — … । ॥`, U+200B, U+2060, U+FEFF, `\p{So}`, `\p{Sk}` and `\p{Extended_Pictographic}` (characters a typed link does not hold).
1. WHERE a Rule pack Sign has `wholeToken: true` (only `suspicious_link`) and at least one of its matches is of a link pattern, THE Checker SHALL use the earliest link-pattern match for that Sign's `quote`, `matched` and `matchedAt` (instead of the earliest match), and SHALL widen `matched`, one character cluster (a base code point with its trailing combining marks, ZWJ and emoji modifiers) at a time: to the left from the match start while the cluster before has a base that is neither whitespace nor in the stop set, so `matched` never starts with a `\p{M}` character (a run of marks with no base before it, at the text start, also stops the walk); to the right up to the next whitespace or the next cluster whose base is in the break set, then drop trailing clusters whose base is in the trim set (a trailing run of combining marks, ZWJ and emoji modifiers goes with the character before it, so `matched` never ends just before a `\p{M}` character). Widening SHALL never cut into the pattern's own match, and Req 2.3's identity SHALL still hold. A Sign whose matches are all of other patterns, and every Sign without the flag, keep Req 2.3 unchanged.
2. THE assistant's first chat message SHALL follow the page language: its text SHALL come from `js/i18n.js` (English and Hindi), carry a `data-i18n` key and a `lang` attribute (`en` or `hi`), and switch, text and `lang`, with the language toggle. Once the visitor has a key it is the greeting (`AssistantMount.GREETING`, its English text unchanged). Before that it is the runtime's setup message: WHEN the runtime's first message equals the site's English copy of it (the https or localhost form, with both Connect buttons), THE page SHALL take it over; otherwise the runtime's own text SHALL stay, with no `data-i18n`.
3. THE new strings SHALL be added to the owner's wording review list in `docs/STATUS.md`, SHALL contain no Banned word, and README SHALL say which assistant texts follow the page language.
