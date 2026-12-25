// @ts-check
// The reads this site shares with other agent sites, through its action bridge
// (peer-ready R2, K-071, K-072). The build names this file in bridge/agent-manifest.json.
// When another site's assistant calls this site, the bridge loads it in a hidden frame on
// this site's origin, which has no page. Only the names in "actions.agentTools" reach a
// caller's agents, and only these three are registered here.
//
// Each read runs this site's own Page method with the Rule pack, so it returns what the
// page's own action returns. The frame shares this site's origin, and so its
// localStorage: the Page here gets a storage that throws, and none of the three methods
// uses storage, so no saved Case or last check can reach a caller.
import { checkDescription, checkSchema, draftDescription, draftSchema, stepsDescription, stepsSchema } from "../js/action-schemas.js";
import { forModel } from "../js/model-result.js";
import { Page } from "../js/page/app.js";
/** Told to the caller's model with each read (R2.5). It names no tool the caller lacks. */
const CALLER_NOTE =
  "Never call a message safe, genuine, legit or trusted: give the site's verdict. Give the source links from the result. Send only the message text, channel, number or header, the visitor's short summary and dates the visitor gave, and no other personal data.";
/** The caller has no desk state: dates come from the visitor or the model's own today. */
const DATE_HINT = {
  inDescription: "use the date the visitor gave; if they say today or yesterday, work it out from today's date as you know it",
  inField: "Use the date the visitor gave, or work it out from today's date as you know it.",
};
export class BridgeActions {
  /** Every site may call these reads (decision D, D-021): they return public rule text only. */
  static EVERY_SITE = ["*"];
  /**
   * Register the three shared reads.
   * @param {{register(definition: object): void}} actions the runtime's registry facade
   * @param {{now?: () => number}} [options] a clock, for tests
   */
  static async registerActions(actions, options = {}) {
    const res = await fetch(new URL("../rules/in.json", import.meta.url));
    if (!res.ok) throw new Error(`Rule pack: HTTP ${res.status}`);
    const pack = await res.json();
    const page = new Page({
      now: options.now,
      storage: () => {
        throw new Error("The bridge has no storage.");
      },
      doc: () => null,
    });
    page.setRules(pack);
    /** @param {(args: any) => any} op */
    const wrap = (op) => (/** @type {any} */ args) => forModel(op(args), pack);
    const shared = { effect: "read", availability: "bridge", callerOrigins: BridgeActions.EVERY_SITE };
    actions.register({
      name: "check_message",
      description: checkDescription(CALLER_NOTE),
      ...shared,
      inputSchema: checkSchema(),
      execute: wrap((a) => page.checkRead(a)),
    });
    actions.register({
      name: "get_report_steps",
      description: stepsDescription(DATE_HINT, CALLER_NOTE),
      ...shared,
      inputSchema: stepsSchema(pack, DATE_HINT),
      execute: wrap((a) => page.steps(a)),
    });
    actions.register({
      name: "draft_complaint",
      description: draftDescription(CALLER_NOTE),
      ...shared,
      inputSchema: draftSchema(pack, DATE_HINT.inField),
      execute: wrap((a) => page.draft(a)),
    });
  }
}
// The bridge calls the module's registerActions export.
export const registerActions = (/** @type {{register(definition: object): void}} */ actions) => BridgeActions.registerActions(actions);
