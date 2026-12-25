// @ts-check
// A page built from index.html on the stand-in document (moved from tests/page/main.test.mjs
// for ui-redesign Task 5, so other page tests can drive the real PageUi).
import { readFile } from "node:fs/promises";
import { Page } from "../../site/js/page/app.js";
import { PageUi } from "../../site/js/page/main.js";
import { MemoryStorage } from "./memory-storage.mjs";
import { StubDocument } from "../site/stub_document.mjs";
import { StubElement } from "../site/stub_element.mjs";
export const rules = JSON.parse(await readFile(new URL("../../site/rules/in.json", import.meta.url), "utf8"));
export const html = await readFile(new URL("../../site/index.html", import.meta.url), "utf8");
export const NOON = Date.UTC(2027, 0, 9, 12, 0);

/** A page built from index.html, with every data-i18n element given to the stand-in. */
export function setup() {
  const doc = StubDocument.fromHtml(html);
  /** @type {any[]} */
  const nodes = [];
  for (const m of html.matchAll(/<[a-z0-9]+\s([^>]*)>/gu)) {
    const attrs = m[1];
    const key = /data-i18n="([^"]+)"/u.exec(attrs)?.[1];
    if (!key) continue;
    const id = /\sid="([^"]+)"/u.exec(` ${attrs}`)?.[1];
    const node = id ? doc.getElementById(id) : new StubElement("node");
    node.setAttribute("data-i18n", key);
    nodes.push(node);
  }
  doc.provide("[data-i18n]", nodes);
  const storage = new MemoryStorage();
  const page = new Page({ now: () => NOON, storage: () => storage });
  page.setRules(rules);
  /** @type {string[]} */
  const copied = [];
  const clipboard = { writeText: async (/** @type {string} */ text) => void copied.push(text) };
  const ui = new PageUi({ doc, page, rules, clipboard });
  page.setView(ui.view());
  ui.wire();
  return { doc, page, ui, nodes, copied, storage };
}
