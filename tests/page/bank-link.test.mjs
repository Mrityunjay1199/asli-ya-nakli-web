// @ts-check
// The Bank link Sign on the page (india-depth Task 3, R1.2, R3.7): the kyc_sms example,
// run through the real PageUi, shows the Sign's explanation, the quoted link in a <mark>
// and its RBI source, in English and Hindi.
import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLES } from "../../site/js/page/examples.js";
import { rules, setup } from "../helpers/page-ui.mjs";
const SIGN = rules.linkSigns.find((/** @type {any} */ s) => s.id === "bank_link_not_bank_in");
const SOURCE = rules.sources.rbi_bank_in_2025;
/**
 * All text under a stand-in node, strings and children in order.
 * @param {any} node
 * @returns {string}
 */
const textOf = (node) => (typeof node === "string" ? node : node.textContent + node.children.map(textOf).join(""));
/**
 * Click the kyc_sms example and return the Bank link Sign card.
 * @param {ReturnType<typeof setup>} env
 */
function bankCard({ doc }) {
  const at = EXAMPLES.findIndex((e) => e.id === "kyc_sms");
  doc.getElementById("examples-list").children[at].dispatch("click");
  const cards = doc.getElementById("check-result").querySelectorAll("li");
  const card = cards.find((/** @type {any} */ li) => li.children[0].textContent === SIGN.explain.en || li.children[0].textContent === SIGN.explain.hi);
  assert.ok(card, "the Bank link Sign card is shown");
  return card;
}
test("the kyc_sms example shows the Bank link Sign with the quoted link and its RBI source", () => {
  const env = setup();
  const card = bankCard(env);
  assert.equal(card.getAttribute("class"), "sign-card sign-medium");
  assert.equal(card.children[0].textContent, SIGN.explain.en);
  const marks = card.querySelectorAll("mark");
  assert.deepEqual(marks.map((/** @type {any} */ m) => m.textContent), ["http://bank-kyc.example"]);
  assert.ok(textOf(card.querySelector("q")).endsWith("http://bank-kyc.example"));
  const links = card.querySelectorAll("a");
  assert.deepEqual(links.map((/** @type {any} */ a) => [a.getAttribute("href"), a.textContent]), [[SOURCE.url, SOURCE.title.en]]);
  assert.equal(links[0].getAttribute("target"), "_blank");
  const ids = env.ui.shown.check.signs.map((/** @type {any} */ s) => s.id);
  assert.deepEqual(ids, ["kyc_block", "suspicious_link", "bank_link_not_bank_in", "alert_on_promo_header"]);
  assert.equal(env.doc.getElementById("check-result").querySelectorAll("li")[2], card, "after the text Signs, before the sender Sign");
});
test("in Hindi the Bank link Sign shows its Hindi explanation and source title", () => {
  const env = setup();
  env.ui.toggleLang();
  const card = bankCard(env);
  assert.equal(card.children[0].textContent, SIGN.explain.hi);
  assert.deepEqual(card.querySelectorAll("mark").map((/** @type {any} */ m) => m.textContent), ["http://bank-kyc.example"]);
  assert.deepEqual(card.querySelectorAll("a").map((/** @type {any} */ a) => [a.getAttribute("href"), a.textContent]), [[SOURCE.url, SOURCE.title.hi]]);
});
