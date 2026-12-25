// @ts-check
// site.js's consent-card focus handling, from the skill's agentified.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { AssistantMount, document } from "./harness.mjs";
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

const info = { kind: "network", peerLabel: "Partner Site", peerOrigin: "partner.example", requestText: "What do you offer?" };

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
