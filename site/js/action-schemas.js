// @ts-check
// Input schemas and descriptions of the read actions, shared by the page's actions
// (site-actions.js) and the bridge's shared reads (bridge/bridge-actions.js), peer-ready
// Task 3. Enums come from the Rule pack. Where the two differ is how the model finds
// today's date: the page points to website_get_desk_state, the bridge cannot.
/** @typedef {{inDescription: string, inField: string}} DateHint */
const TEXT = "The message text, or what the caller said, in the visitor's own words.";
/**
 * The shared check arguments of check_message and show_check_on_page. Bounds are looser
 * than the site's own limits, so the site gives its own message.
 * @returns {object}
 */
export function checkSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["text"],
    properties: {
      text: { type: "string", maxLength: 8000, description: TEXT },
      channel: { type: "string", enum: ["call", "sms", "whatsapp"], description: "How it came. Use call for a phone call." },
      number: { type: "string", maxLength: 40, description: "The sender's phone number exactly as the visitor gave it." },
      numberKind: { type: "string", enum: ["ten_digit"], description: "Set ten_digit when the visitor says it was an ordinary 10-digit number but does not give the number." },
      header: { type: "string", maxLength: 30, description: "The SMS header as the visitor gave it, such as XY-ABCDEF-S." },
    },
  };
}

/**
 * What get_report_steps does, with the page's or the bridge's date hint.
 * @param {DateHint} hint
 * @returns {string}
 */
export function stepsDescription(hint) {
  return `Get the official reporting steps in order, each with its phone number or link, deadlines worked out from today, and, for money lost with a transaction date, the RBI liability rule with its dates (daysLeft counts calendar days). Call it when the visitor asks what to do, or where or by when to report; ${hint.inDescription}. Changes nothing.`;
}
/**
 * The input of get_report_steps.
 * @param {any} pack the Rule pack
 * @param {DateHint} hint
 * @returns {object}
 */
export function stepsSchema(pack, hint) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["situation"],
    properties: {
      situation: {
        type: "string",
        enum: Object.keys(pack.situations),
        description: "money_lost, attempted_fraud (no money lost), spam_commercial (unwanted promotional call or SMS), intl_call_plus91 (international call showing +91), unknown_connection (a mobile connection in the visitor's name they do not know).",
      },
      incidentDate: { type: "string", maxLength: 20, description: `YYYY-MM-DD the incident happened; for money lost, the transaction date. ${hint.inField}` },
      bankMessageDate: { type: "string", maxLength: 20, description: "YYYY-MM-DD the visitor got the bank's message about the transaction, if they say." },
    },
  };
}
/**
 * What draft_complaint does.
 * @returns {string}
 */
export function draftDescription() {
  return "Write the text of a 1909 SMS complaint (ucc_1909, unwanted promotional call or SMS: needs sender and date) or a Chakshu report (chakshu, fraud attempt: needs summary and date). Returns the text, where to send it and notes. Call it when the visitor wants the complaint text, and give the text as it is. Sends nothing: the visitor sends it.";
}
/**
 * The input of draft_complaint.
 * @param {any} pack the Rule pack
 * @returns {object}
 */
export function draftSchema(pack) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["kind"],
    properties: {
      kind: { type: "string", enum: Object.keys(pack.drafts), description: "ucc_1909 or chakshu." },
      sender: { type: "string", maxLength: 40, description: "The number or SMS header the visitor gave." },
      date: { type: "string", maxLength: 20, description: "YYYY-MM-DD the visitor got it." },
      summary: { type: "string", maxLength: 1000, description: "For chakshu: what happened, in a few words from the visitor. No OTPs, PINs or card numbers." },
    },
  };
}
