// @ts-check
// The one-click example buttons above the message box (peer-ready R1.1). DOM only:
// the examples come from examples.js and their labels from i18n.js.
import { t } from "../i18n.js";
import { EXAMPLES } from "./examples.js";
import { el } from "./render.js";
/** @typedef {import("./examples.js").Example} Example */
/**
 * Render one button per example in the page language. Rendering again (language toggle)
 * replaces the buttons, so each click handler is attached once per button.
 * @param {any} doc
 * @param {any} list the element that holds the buttons
 * @param {import("../i18n.js").Lang} lang
 * @param {(example: Example) => void} onPick
 */
export function renderExamples(doc, list, lang, onPick) {
  const buttons = EXAMPLES.map((example) => {
    const b = el(doc, "button", t(`example_${example.id}`, lang), { type: "button", class: "secondary example" });
    b.addEventListener("click", () => onPick(example));
    // On a phone the row scrolls sideways; a focused button scrolls into view whole.
    b.addEventListener("focus", () => b.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
    return b;
  });
  list.replaceChildren(...buttons);
}
