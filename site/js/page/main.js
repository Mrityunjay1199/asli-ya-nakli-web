// @ts-check
// The page's own forms, buttons and language toggle. It loads the Rule pack, gives it
// to App.page and renders App.page results. It does not need the assistant runtime.
import { STRINGS, t } from "../i18n.js";
import { App } from "./app.js";
import { SummaryCopy } from "./case-summary.js";
import { renderHow } from "./how.js";
import { renderCases } from "./render-cases.js";
import { renderExamples } from "./render-examples.js";
import { el, renderCheck, renderDraft, renderSteps } from "./render.js";

/** @typedef {import("../i18n.js").Lang} Lang */

/** Check-form fields that sit inside the closed "More details" box (#check-more). */
const OPTIONAL = new Set(["channel", "number", "numberKind", "header"]);

/** The input element for each refused field, per form, so the handler can focus it. */
const FIELDS = {
  check: { text: "check-text", number: "check-number", header: "check-header", channel: "check-channel", numberKind: "check-number-kind" },
  steps: { situation: "steps-situation", incidentDate: "steps-incident", bankMessageDate: "steps-bank-date", today: "steps-incident" },
  draft: { kind: "draft-kind", sender: "draft-sender", date: "draft-date", summary: "draft-summary", today: "draft-date" },
  case: { title: "case-title", date: "case-date", situation: "case-situation", refs: "case-refs", cases: "case-save" },
};

export class PageUi {
  /**
   * @param {{doc: any, page: import("./app.js").Page, rules: any, clipboard?: {writeText(text: string): Promise<void>}, lang?: Lang}} options
   */
  constructor({ doc, page, rules, clipboard, lang = "en" }) {
    this.doc = doc;
    this.page = page;
    this.rules = rules;
    this.clipboard = clipboard;
    /** @type {Lang} */
    this.lang = lang;
    /** @type {{check: any, steps: any, draft: any}} last accepted result shown in each panel */
    this.shown = { check: null, steps: null, draft: null };
    /** @type {Record<string, string | null>} pack reason key of the refusal shown under each form */
    this.errors = { check: null, steps: null, draft: null, case: null };
    /** @type {string | null} i18n key of the copy status line */
    this.copyStatus = null;
    this.dialogs = 0;
    this.summary = new SummaryCopy(page, () => this.clipboard);
  }

  /** @param {string} id */
  byId(id) {
    return this.doc.getElementById(id);
  }

  /** The renderer App.page calls after check() and case changes. */
  view() {
    return {
      result: (/** @type {any} */ r) => {
        this.shown.check = r;
        this.clearError("check-error");
        renderCheck(this.doc, this.byId("check-result"), r, this.lang, this.rules);
      },
      cases: (/** @type {any} */ state) => {
        this.clearError("case-error");
        this.showCases(state);
      },
    };
  }

  /** Put every data-i18n string, the footer and the shown panels in the current language. */
  applyStrings() {
    for (const node of this.doc.querySelectorAll("[data-i18n]")) {
      node.textContent = t(node.getAttribute("data-i18n"), this.lang);
      // The assistant's first chat message carries its own lang (Req 5.2); #lang-toggle's is set below.
      if (node.getAttribute("lang") !== null) node.setAttribute("lang", this.lang);
    }
    this.byId("page-root").setAttribute("lang", this.lang);
    this.byId("lang-toggle").setAttribute("lang", this.lang === "en" ? "hi" : "en");
    const [y, m, d] = this.rules.checked.split("-");
    this.byId("rules-checked").textContent = t("footer_checked", this.lang, { date: `${d}/${m}/${y}`, version: this.rules.version });
    if (this.shown.check) renderCheck(this.doc, this.byId("check-result"), this.shown.check, this.lang, this.rules);
    if (this.shown.steps) renderSteps(this.doc, this.byId("steps-result"), this.shown.steps, this.lang, this.rules);
    if (this.shown.draft) renderDraft(this.doc, this.byId("draft-result"), this.shown.draft, this.lang, this.rules);
    this.showCases(this.page.getState());
    for (const [form, reason] of Object.entries(this.errors)) if (reason) this.byId(`${form}-error`).textContent = this.rules.reasons[reason][this.lang];
    this.byId("draft-copy-status").textContent = this.copyStatus ? t(this.copyStatus, this.lang) : "";
    renderExamples(this.doc, this.byId("examples-list"), this.lang, (e) => this.onExample(e));
    renderHow(this.doc, this.byId("how-list"), this.lang, this.rules);
  }

  /** @param {string} id the error element, "<form>-error" */
  clearError(id) {
    this.errors[id.replace(/-error$/u, "")] = null;
    const e = this.byId(id);
    e.textContent = "";
    e.hidden = true;
  }

  /**
   * Show a refusal under its form and focus the refused field.
   * @param {keyof typeof FIELDS} form
   * @param {any} r a refusal {reason, field}
   */
  showError(form, r) {
    const e = this.byId(`${form}-error`);
    this.errors[form] = r.reason;
    e.textContent = this.rules.reasons[r.reason][this.lang];
    e.hidden = false;
    const fieldId = /** @type {Record<string, string>} */ (FIELDS[form])[r.field];
    if (form === "check" && OPTIONAL.has(r.field)) this.byId("check-more").open = true;
    if (fieldId) this.byId(fieldId).focus();
  }

  /** @param {string} id */
  value(id) {
    return this.byId(id).value;
  }

  /** @param {any} state */
  showCases(state) {
    renderCases(this.doc, this.byId("case-list"), state, this.lang, this.rules, (id, title) => this.deleteOne(id, title), this.summary);
    this.byId("delete-all").hidden = state.cases.length === 0;
  }

  onCheck() {
    const r = this.page.check({
      text: this.value("check-text"),
      channel: this.value("check-channel"),
      number: this.value("check-number"),
      header: this.value("check-header"),
      numberKind: this.byId("check-number-kind").checked ? "ten_digit" : undefined,
    });
    if (!r.ok) this.showError("check", r);
  }
  /**
   * Fill the check form with an example, run the check and put focus on the result's verdict (R1.2, K-079).
   * @param {import("./examples.js").Example} e
   */
  onExample(e) {
    this.byId("check-text").value = e.text;
    this.byId("check-channel").value = e.channel ?? "";
    this.byId("check-number").value = "";
    this.byId("check-header").value = e.header ?? "";
    this.byId("check-number-kind").checked = e.numberKind === "ten_digit";
    if (e.channel || e.header || e.numberKind) this.byId("check-more").open = true;
    this.onCheck();
    // Focus the verdict, the panel's first heading: a short, named announcement, and
    // the panel's top is scrolled into view so the verdict is seen first.
    const panel = this.byId("check-result");
    panel.querySelector("h3")?.focus({ preventScroll: true });
    panel.scrollIntoView?.({ block: "start" });
  }

  onSteps() {
    const r = this.page.steps({ situation: this.value("steps-situation"), incidentDate: this.value("steps-incident"), bankMessageDate: this.value("steps-bank-date") });
    if (!r.ok) return this.showError("steps", r);
    this.shown.steps = r;
    this.clearError("steps-error");
    renderSteps(this.doc, this.byId("steps-result"), r, this.lang, this.rules);
  }

  onDraft() {
    const r = this.page.draft({ kind: this.value("draft-kind"), sender: this.value("draft-sender"), date: this.value("draft-date"), summary: this.value("draft-summary") });
    if (!r.ok) {
      this.byId("draft-copy").hidden = true;
      this.setCopyStatus(null);
      return this.showError("draft", r);
    }
    this.shown.draft = r;
    this.clearError("draft-error");
    renderDraft(this.doc, this.byId("draft-result"), r, this.lang, this.rules);
    this.byId("draft-copy").hidden = false;
    this.setCopyStatus(null);
  }

  async onCopy() {
    try {
      if (!this.clipboard) throw new Error("No clipboard");
      await this.clipboard.writeText(this.shown.draft.text);
      this.setCopyStatus("copied");
    } catch {
      this.setCopyStatus("copy_failed");
    }
  }

  /** @param {string | null} key */
  setCopyStatus(key) {
    this.copyStatus = key;
    this.byId("draft-copy-status").textContent = key ? t(key, this.lang) : "";
  }

  onSaveCase() {
    const refs = this.value("case-refs").split("\n");
    const r = this.page.saveCase({ title: this.value("case-title"), date: this.value("case-date"), situation: this.value("case-situation"), refs });
    if (!r.ok) return this.showError("case", r);
    this.clearError("case-error");
    for (const id of ["case-title", "case-date", "case-refs"]) this.byId(id).value = "";
  }

  /**
   * Ask before deleting; the page's own buttons always confirm first (Req 5.3, 5.5).
   * @param {string} titleKey
   * @param {string} confirmKey
   * @param {string} [detail]
   * @returns {Promise<boolean>}
   */
  confirm(titleKey, confirmKey, detail) {
    return new Promise((resolve) => {
      const dialog = this.doc.createElement("dialog");
      const n = ++this.dialogs;
      dialog.setAttribute("aria-labelledby", `page-confirm-title-${n}`);
      dialog.setAttribute("aria-describedby", `page-confirm-text-${n}`);
      const heading = el(this.doc, "h2", t(titleKey, this.lang), { id: `page-confirm-title-${n}`, tabindex: "-1" });
      const text = el(this.doc, "div", undefined, { id: `page-confirm-text-${n}` });
      if (detail) text.append(el(this.doc, "p", detail, { class: "confirm-detail" }));
      text.append(el(this.doc, "p", t("confirm_sentence", this.lang)));
      dialog.append(heading, text);
      const yes = el(this.doc, "button", t(confirmKey, this.lang), { type: "button", class: "danger" });
      const no = el(this.doc, "button", t("confirm_keep", this.lang), { type: "button", class: "secondary" });
      yes.addEventListener("click", () => dialog.close("confirm"));
      no.addEventListener("click", () => dialog.close("keep"));
      dialog.addEventListener("close", () => {
        dialog.remove();
        resolve(dialog.returnValue === "confirm");
      });
      dialog.append(yes, no);
      this.doc.body.append(dialog);
      dialog.showModal();
      heading.focus();
    });
  }

  /**
   * @param {string} id
   * @param {string} title
   */
  async deleteOne(id, title) {
    const expectedVersion = this.page.getState().casesVersion;
    if (!(await this.confirm("confirm_delete_title", "confirm_delete", title))) return;
    const r = this.page.deleteCase({ id, expectedVersion });
    if (!r.ok) return this.showError("case", r);
    this.byId("cases-heading").focus();
  }

  async deleteAll() {
    const expectedVersion = this.page.getState().casesVersion;
    if (!(await this.confirm("confirm_delete_all_title", "confirm_delete_all"))) return;
    const r = this.page.deleteAllCases({ expectedVersion });
    if (!r.ok) return this.showError("case", r);
    this.byId("cases-heading").focus();
  }

  toggleLang() {
    this.lang = this.lang === "en" ? "hi" : "en";
    this.applyStrings();
  }

  /** Connect the forms and buttons, then show the page in the current language. */
  wire() {
    const onSubmit = (/** @type {string} */ id, /** @type {() => void} */ fn) =>
      this.byId(id).addEventListener("submit", (/** @type {Event} */ e) => {
        e.preventDefault();
        fn();
      });
    onSubmit("check-form", () => this.onCheck());
    onSubmit("steps-form", () => this.onSteps());
    onSubmit("draft-form", () => this.onDraft());
    onSubmit("case-form", () => this.onSaveCase());
    this.byId("draft-copy").addEventListener("click", () => this.onCopy());
    this.byId("delete-all").addEventListener("click", () => this.deleteAll());
    this.byId("lang-toggle").addEventListener("click", () => this.toggleLang());
    const today = this.page.todayIso();
    for (const id of ["steps-incident", "steps-bank-date", "draft-date", "case-date"]) this.byId(id).setAttribute("max", today);
    this.applyStrings();
  }
}

/** Load the Rule pack, then wire the page. Runs only in a browser. */
export async function boot() {
  const ui = { doc: document, page: App.page };
  // Until the forms are wired (or if the pack fails), a submit must not reload the page.
  for (const id of ["check-form", "steps-form", "draft-form", "case-form"]) document.getElementById(id)?.addEventListener("submit", (e) => e.preventDefault());
  try {
    const res = await fetch(new URL("../../rules/in.json", import.meta.url));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    ui.page.setRules(await res.json());
  } catch (error) {
    const status = document.getElementById("load-status");
    if (status) {
      status.textContent = STRINGS.load_failed.en;
      status.hidden = false;
    }
    console.error("Rule pack failed to load", error);
    return null;
  }
  const page = new PageUi({ ...ui, rules: ui.page.pack(), clipboard: navigator.clipboard });
  App.page.setView(page.view());
  page.wire();
  return page;
}

if (typeof window !== "undefined") await boot();
