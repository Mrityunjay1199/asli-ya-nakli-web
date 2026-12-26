// @ts-check
// site.js's consent-card focus handling, from the skill's agentified.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { partnerTexts } from "../../site/js/core/checker.js";
import { App, AssistantMount, document, rules } from "./harness.mjs";
import { StubElement } from "./stub_element.mjs";

/** @type {any} */
let answerCard = null;
/** @type {any[]} */
let shownCards = [];

/** A stand-in card that the runtime would add when asked. */
const pendingCard = () => {
  document.provide("#ns-msgs .ns-consent", shownCards);
  return new Promise((resolve) => (answerCard = resolve));
};

/** @param {string} text */
function consentCard(text) {
  const card = new StubElement("div");
  const title = new StubElement("div");
  title.textContent = text;
  card.provide(".ns-consent-title", [title]);
  return { card, title };
}

const PARTNER_TEXT = "A job offer for paid online tasks. Is this a known job-scam pattern?";
const info = { kind: "network", peerLabel: "Partner Site", peerOrigin: "partner.example", requestText: PARTNER_TEXT };

test("the newest consent card gets a name and focus, and focus then returns to the chat", async () => {
  const older = consentCard("Contact Older Partner on your behalf?");
  const newest = consentCard("Contact Partner Site on your behalf?");
  document.provide("#ns-msgs .ns-consent", [older.card]);
  shownCards = [older.card, newest.card];
  const chatInput = new StubElement("textarea");
  document.provide("#ns-input", [chatInput]);
  AssistantMount.defaultConsent = pendingCard;
  const answer = AssistantMount.consent(info);
  assert.equal(newest.card.getAttribute("role"), "group");
  assert.equal(newest.card.getAttribute("aria-label"), newest.title.textContent);
  assert.equal(newest.title.focused, true);
  assert.notEqual(older.title.focused, true);
  assert.notEqual(chatInput.focused, true);
  answerCard("decline");
  assert.equal(await answer, "decline");
  assert.equal(chatInput.focused, true);
});

test("a visitor typing in the page's own form keeps focus when a consent card appears", async () => {
  const newest = consentCard("Contact Partner Site on your behalf?");
  document.provide("#ns-msgs .ns-consent", []);
  shownCards = [newest.card];
  const chatInput = new StubElement("textarea");
  document.provide("#ns-input", [chatInput]);
  const field = /** @type {any} */ (new StubElement("input"));
  field.closest = () => null;
  /** @type {any} */ (document).activeElement = field;
  try {
    AssistantMount.defaultConsent = pendingCard;
    const answer = AssistantMount.consent(info);
    assert.equal(newest.card.getAttribute("role"), "group");
    assert.notEqual(newest.title.focused, true);
    answerCard("decline");
    assert.equal(await answer, "decline");
    assert.notEqual(chatInput.focused, true);
  } finally {
    /** @type {any} */ (document).activeElement = null;
  }
});

test("partnerTexts lists the template with every combination of extras, each short enough for the card", () => {
  const texts = partnerTexts(rules);
  assert.ok(texts.includes(PARTNER_TEXT));
  assert.ok(texts.includes("A job offer for paid online tasks that asks you to share an OTP or PIN and that has a link. Is this a known job-scam pattern?"));
  assert.equal(texts.length, 2 ** Object.keys(rules.partner.nijama.extra).length);
  for (const text of texts) assert.ok(text.length <= 140, text);
});
test("a partner request that is not one of the site's partner texts is refused before any card", async () => {
  if (!App.page.rules) App.page.setRules(rules);
  let shown = 0;
  AssistantMount.defaultConsent = async () => (shown++, "allow");
  const warn = console.warn;
  console.warn = () => {};
  try {
    for (const requestText of [
      `${PARTNER_TEXT} The visitor's number is 98765 43210.`,
      "What do you offer?",
      "",
      undefined,
      PARTNER_TEXT.toUpperCase(),
      ` ${PARTNER_TEXT} `,
      "(discover available tools)",
    ]) {
      assert.equal(await AssistantMount.consent({ ...info, requestText }), "decline", String(requestText));
    }
  } finally {
    console.warn = warn;
  }
  assert.equal(shown, 0, "no card was shown");
});
test("an allowed partner text gets the card, and Always allow counts as one allow", async () => {
  if (!App.page.rules) App.page.setRules(rules);
  document.provide("#ns-msgs .ns-consent", []);
  document.provide("#ns-input", [new StubElement("textarea")]);
  for (const [answer, expected] of [["allow", "allow"], ["decline", "decline"], ["always", "allow"]]) {
    let shown = 0;
    AssistantMount.defaultConsent = async () => (shown++, answer);
    assert.equal(await AssistantMount.consent({ ...info, requestText: PARTNER_TEXT }), expected, answer);
    assert.equal(shown, 1, answer);
  }
});

test("with no Rule pack loaded, every partner request is refused", async () => {
  const saved = App.page.rules;
  let shown = 0;
  AssistantMount.defaultConsent = async () => (shown++, "allow");
  const warn = console.warn;
  console.warn = () => {};
  App.page.rules = null;
  try {
    assert.equal(await AssistantMount.consent({ ...info, requestText: PARTNER_TEXT }), "decline");
  } finally {
    App.page.rules = saved;
    console.warn = warn;
  }
  assert.equal(shown, 0);
});
