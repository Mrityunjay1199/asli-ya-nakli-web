// @ts-check
// The check_message text field tells the model to pass the visitor's whole account, never
// a single word (the Checker matches patterns in that text). Checked on the schema the
// model is actually given, through a scripted-model run of the network.
import assert from "node:assert/strict";
import test from "node:test";
import { runAgent } from "../../site/runtime/runner.js";
import { context, load, registry } from "./harness.mjs";
import { ScriptedModel } from "./scripted_model.mjs";
const MESSAGE = "I got an SMS: Dear customer, your KYC is pending and your bank account will be blocked today. Update now at http://bank-kyc.example";
test("the model is told to pass the whole message to website_check_message, never a single word", async () => {
  const loaded = await load();
  const reg = await registry();
  const model = new ScriptedModel([
    { tool: "website_check_message", arguments: { text: MESSAGE.slice("I got an SMS: ".length), channel: "sms" } },
    { text: "Do not respond." },
  ]);
  const ctx = context(loaded, reg, model, async () => false);
  const result = await runAgent(ctx, ctx.frontMan, MESSAGE, null, []);
  assert.equal(result.text, "Do not respond.");
  for (const name of ["website_check_message", "website_show_check_on_page"]) {
    const offered = model.calls[0].tools.find((/** @type {any} */ t) => t.function.name === name);
    assert.ok(offered, `${name} is offered to the front agent`);
    const text = offered.function.parameters.properties.text.description;
    assert.match(text, /everything the visitor said about the message or call/u, name);
    assert.match(text, /whole and unshortened/u, name);
    assert.match(text, /Never a single word\./u, name);
  }
  // The tool result the model gets back is the check of the whole text: the link and bank signs are found.
  const toolResult = JSON.stringify(model.calls[1].messages.at(-1));
  for (const id of ["kyc_block", "suspicious_link", "bank_link_not_bank_in"]) assert.ok(toolResult.includes(id), id);
});
