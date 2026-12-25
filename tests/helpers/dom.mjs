// @ts-check
// Test helpers over the DOM stand-ins: text and elements under a rendered node.
import { StubElement } from "../site/stub_element.mjs";

/**
 * All text under a rendered node, in order.
 * @param {any} node
 * @returns {string}
 */
export function textOf(node) {
  if (!(node instanceof StubElement)) return String(node);
  return [node.textContent, ...node.children.map(textOf)].filter(Boolean).join(" ");
}

/**
 * Every element under a node with a given tag.
 * @param {any} node
 * @param {string} tag
 * @returns {any[]}
 */
export function all(node, tag) {
  if (!(node instanceof StubElement)) return [];
  return [...(node.tag === tag ? [node] : []), ...node.children.flatMap((c) => all(c, tag))];
}


/**
 * The text under a node as a browser reads it: own text then children, no separator.
 * @param {any} node
 * @returns {string}
 */
export function plainText(node) {
  if (!(node instanceof StubElement)) return String(node);
  return node.textContent + node.children.map(plainText).join("");
}
