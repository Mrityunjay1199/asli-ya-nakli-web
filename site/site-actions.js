// @ts-check
// Registers this website's operations with the agent runtime. agent-manifest.json loads
// this module through "actions.module"; the names in "actions.agentTools" become model
// tools called website_<name>.
//
// Each action wraps an App.page operation; the rules stay in js/core. A refusal comes
// back as {ok: false, reason: <the pack's English text>, code, field}, so the model can
// put the reason in the visitor's language. Source ids become {title, url}, so every
// rule the model states has its link. js/page/app.js is imported by the same URL the page
// uses (through js/page/main.js), so there is one page state.
import { checkSchema, draftDescription, draftSchema, stepsDescription, stepsSchema } from "./js/action-schemas.js";
import { forModel } from "./js/model-result.js";
import { App } from "./js/page/app.js";
export { forModel };
/** The page's actions find today's date in website_get_desk_state. */
const DATE_HINT = { inDescription: "work dates out from today in website_get_desk_state", inField: "Work it out from today in website_get_desk_state." };

/**
 * Load the Rule pack once, unless the page script already did.
 * @returns {Promise<any>}
 */
async function rules() {
  if (!App.page.rules) {
    const res = await fetch(new URL("./rules/in.json", import.meta.url));
    if (!res.ok) throw new Error(`Rule pack: HTTP ${res.status}`);
    App.page.setRules(await res.json());
  }
  return App.page.pack();
}

/**
 * Register every site action with the runtime.
 * @param {{register(definition: object): void}} actions
 */
export async function registerActions(actions) {
  const pack = await rules();
  /** @param {(args: any) => any} op */
  const wrap = (op) => (/** @type {any} */ args) => forModel(op(args), pack);
  const page = App.page;
  actions.register({
    name: "get_desk_state",
    description:
      "Read today's date in India (and yesterday), the saved cases (title, date, situation, deadlines; no reference numbers), casesVersion, what this site cannot do and page links. Call it before answering about dates or saved cases, and again in each turn that needs it: the visitor can also use the page.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: wrap(() => page.getState()),
  });
  actions.register({
    name: "get_case",
    description: "Read one saved case with its reference numbers. Call it only when the visitor asks about that case. The id comes from website_get_desk_state.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, required: ["id"], properties: { id: { type: "string", maxLength: 40, description: "Case id from website_get_desk_state." } } },
    execute: wrap((a) => page.getCase(a)),
  });
  actions.register({
    name: "check_message",
    description:
      "Check a suspicious message or call, and its sender, against the site's official rules. Returns the verdict (do_not_respond, be_careful or no_signs_found), each sign with the words that raised it, its explanation (en, hi) and source links, what the number or header says, a note, and partnerText. Changes nothing on the page. Call it before saying whether a message is a scam.",
    effect: "read",
    inputSchema: checkSchema(),
    execute: wrap((a) => page.checkRead(a)),
  });
  actions.register({
    name: "show_check_on_page",
    description: "Run the same check and show it in the page's result panel. Call it only when the visitor asks to see the check on the page. Returns the same result as website_check_message.",
    effect: "write",
    inputSchema: checkSchema(),
    execute: wrap((a) => page.check(a)),
  });
  actions.register({
    name: "get_report_steps",
    description: stepsDescription(DATE_HINT),
    effect: "read",
    inputSchema: stepsSchema(pack, DATE_HINT),
    execute: wrap((a) => page.steps(a)),
  });
  actions.register({
    name: "draft_complaint",
    description: draftDescription(),
    effect: "read",
    inputSchema: draftSchema(pack),
    execute: wrap((a) => page.draft(a)),
  });
  actions.register({
    name: "save_case",
    description:
      "Save a case in this browser only when the visitor asks: a short title, the date it happened, the situation and up to 5 reference numbers. The site works out its deadlines, counted from the date it happened (not from a bank message date). Returns the case without its reference numbers, and the new casesVersion.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["title", "date", "situation"],
      properties: {
        title: { type: "string", maxLength: 160, description: "A short title the visitor agrees to." },
        date: { type: "string", maxLength: 20, description: "YYYY-MM-DD it happened." },
        situation: { type: "string", enum: Object.keys(pack.situations), description: "As in website_get_report_steps." },
        refs: { type: "array", maxItems: 10, items: { type: "string", maxLength: 80 }, description: "Reference numbers the visitor gave, such as an NCRP acknowledgement." },
      },
    },
    execute: wrap((a) => {
      const r = page.saveCase(a);
      if (!r.ok) return r;
      const { refs, ...saved } = /** @type {any} */ (r).case;
      return { ...r, case: saved };
    }),
  });
  actions.register({
    name: "delete_case",
    description:
      "Delete one saved case, only when the visitor asks to delete that case. In the turn you call it, first call website_get_desk_state and wait for its result: this needs its current casesVersion, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id", "expectedVersion"],
      properties: {
        id: { type: "string", maxLength: 40, description: "Case id from website_get_desk_state." },
        expectedVersion: { type: "integer", minimum: 0, description: "casesVersion from website_get_desk_state in this turn, or from a case change made after that read." },
      },
    },
    execute: wrap((a) => page.deleteCase(a)),
  });
}
