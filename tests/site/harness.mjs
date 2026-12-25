// @ts-check
// Shared setup for the site tests, split from the challenge skill's agentified.test.mjs
// (K-052). Importing this module gives the page a DOM stand-in built from index.html,
// a fixed clock and in-memory storage, wires the page's own forms, and loads
// site-actions.js and site.js, as one browser tab would. Each test file runs in its own
// process, so each gets its own page.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ActionRegistry } from "../../site/runtime/actions.js";
import { AgentNetwork } from "../../site/runtime/kernel.js";
import { buildToolTable } from "../../site/runtime/runner.js";
import { TraceBus } from "../../site/runtime/trace.js";
import { MemoryStorage } from "../helpers/memory-storage.mjs";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";
import { StubOption } from "./stub_option.mjs";

export const NETWORK_NAME = "asli_ya_nakli";
export const BASE = "http://localhost:8080";
/** Most characters one model call may send: system prompt plus tool definitions. */
export const CALL_BUDGET = 16000;
/** 2027-01-09 12:00 UTC = 17:30 IST, a Saturday. */
export const NOW = Date.UTC(2027, 0, 9, 12, 0);
export const TODAY = "2027-01-09";

const site = (/** @type {string} */ path) => new URL(`../../site/${path}`, import.meta.url);
export const html = await readFile(site("index.html"), "utf8");
export const rules = JSON.parse(await readFile(site("rules/in.json"), "utf8"));

const doc = StubDocument.fromHtml(html, `${BASE}/`);
/** @type {any[]} */
const i18nNodes = [];
for (const m of html.matchAll(/<[a-z0-9]+\s([^>]*)>/gu)) {
  const key = /data-i18n="([^"]+)"/u.exec(m[1])?.[1];
  if (!key) continue;
  const id = /\sid="([^"]+)"/u.exec(` ${m[1]}`)?.[1];
  const node = id ? doc.getElementById(id) : new StubElement("node");
  node.setAttribute("data-i18n", key);
  i18nNodes.push(node);
}
doc.provide("[data-i18n]", i18nNodes);
// The stand-in reads only ids from the HTML; give the static partner link its href.
const nijamaHref = /id="nijama-link" href="([^"]+)"/u.exec(html)?.[1];
assert.ok(nijamaHref, "index.html has #nijama-link with an href");
doc.getElementById("nijama-link").setAttribute("href", nijamaHref);
globalThis.document = /** @type {any} */ (doc);
/** @type {any} */ (globalThis).Option = StubOption;

const { App } = await import("../../site/js/page/app.js");
const { CaseStore } = await import("../../site/js/page/cases.js");
const { PageUi } = await import("../../site/js/page/main.js");
export const storage = new MemoryStorage();
App.page.now = () => NOW;
App.page.store = new CaseStore(() => storage);
App.page.setRules(rules);
export const ui = new PageUi({ doc, page: App.page, rules });
App.page.setView(ui.view());
ui.wire();
export { App };

export const { registerActions, forModel } = await import("../../site/site-actions.js");
export const { AssistantMount } = await import("../../site/site.js");
export const document = doc;

/** Read the built network and the manifest. */
export async function load() {
  const config = JSON.parse(await readFile(site(`${NETWORK_NAME}.network.json`), "utf8"));
  const manifest = JSON.parse(await readFile(site("agent-manifest.json"), "utf8"));
  return { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };
}

export const scope = () => ({ base: BASE, network: NETWORK_NAME });

/** A registry with the site's actions registered. */
export async function registry() {
  const r = new ActionRegistry();
  await registerActions({ register: r.register.bind(r, scope()) });
  return r;
}

/**
 * The runner context the engine would pass to runAgent.
 * @param {any} loaded
 * @param {any} reg
 * @param {any} model
 * @param {any} confirm
 */
export function context(loaded, reg, model, confirm) {
  return {
    network: loaded.network,
    manifest: loaded.manifest,
    actions: reg,
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: loaded.network.findFrontMan(),
    history: [],
    llm: model,
    confirmWebsiteActions: confirm,
  };
}

/**
 * An agent's tool for a website action: the named agent's, or else the first agent's that
 * lists it (after the split, only cases_agent lists save_case and delete_case).
 * @param {any} loaded
 * @param {any} ctx
 * @param {string} name without "website_"
 * @param {string} [agent]
 */
export async function tool(loaded, ctx, name, agent) {
  const listing = loaded.config.tools.find((/** @type {any} */ a) => (a.tools || []).includes(`website_${name}`));
  const spec = loaded.network.getAgentSpec(agent ?? listing?.name ?? loaded.network.findFrontMan());
  const table = await buildToolTable(ctx, spec, [], null);
  return table.toolByName.get(`website_${name}`);
}

/**
 * An action's reference by name.
 * @param {any} reg
 * @param {string} name
 */
export function ref(reg, name) {
  for (const entry of reg.catalog(scope())) if (entry.name === name) return entry.ref;
  throw new Error(`Action ${name} is not registered.`);
}

/**
 * Run one action directly, approving any dialog, and return its result.
 * @param {any} reg
 * @param {string} name
 * @param {object} args
 */
export async function run(reg, name, args = {}) {
  const plan = reg.prepare({ kind: "action", action: ref(reg, name), arguments: args });
  const receipts = await reg.execute(plan, approve, `test-${name}`);
  return receipts[0].result;
}

export const approve = async () => true;
export const decline = async () => false;

/** The desk state as the model reads it. */
export const readState = async (/** @type {any} */ reg) => run(reg, "get_desk_state");

/** Everything a call must leave as it was when it should change nothing: page, storage, state. */
export const pageSnapshot = () => JSON.stringify({ page: doc.snapshot(), items: [...storage.items], lastCheck: App.page.lastCheck });

/** Forget which page elements were focused. */
export function clearFocus() {
  for (const el of /** @type {any} */ (doc).elements.values()) el.focused = false;
}

/** Ids of the page elements focused since clearFocus(). */
export function focusedIds() {
  /** @type {string[]} */
  const ids = [];
  for (const [id, el] of /** @type {any} */ (doc).elements) if (el.focused) ids.push(id);
  return ids;
}

/**
 * Save a case through the page and return it with refs.
 * @param {object} [fields]
 */
export function arrangeCase(fields = {}) {
  const r = /** @type {any} */ (App.page.saveCase({ title: "Fake KYC call", date: "2027-01-08", situation: "attempted_fraud", refs: ["CHK-778812", "SBI-REF-11"], ...fields }));
  assert.equal(r.ok, true, JSON.stringify(r));
  return r.case;
}

/**
 * Open site.js's dialog through review() and press the button with this label, or
 * Escape when the label is null.
 * @param {any} item
 * @param {string | null} label
 */
export function answerDialog(item, label) {
  const answer = AssistantMount.review([item]);
  const dialog = doc.body.children.at(-1);
  assert.equal(dialog?.open, true, "review() did not open the dialog in site.js.");
  const title = dialog.children[0];
  assert.equal(title.textContent, AssistantMount.DIALOGS[item.action].title);
  assert.equal(title.autofocus, true);
  assert.equal(title.tabIndex, -1);
  // The closed dialog is removed from the page.
  const removed = answer.then((v) => {
    assert.equal(dialog.removed, true, "the closed dialog was not removed");
    return v;
  });
  if (label === null) {
    dialog.pressEscape();
    return removed;
  }
  for (const button of dialog.querySelectorAll("button")) {
    if (button.textContent === label) {
      button.dispatch("click");
      return removed;
    }
  }
  throw new Error(`The dialog has no "${label}" button.`);
}
