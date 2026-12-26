// @ts-check
// README claims that no other test covers (tasks.md → Task 12): hosting files, the
// action table, the partner text, the network URL and the limits list.
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { checkMessage, partnerText } from "../../site/js/core/checker.js";
import { AssistantMount, load, readState, registry, rules } from "./harness.mjs";

const root = (/** @type {string} */ p) => new URL(`../../${p}`, import.meta.url);
const readme = await readFile(root("README.md"), "utf8");

test("the Pages workflow runs npm test, then publishes site/; .nojekyll is there", async () => {
  const wf = await readFile(root(".github/workflows/pages.yml"), "utf8");
  assert.ok(wf.indexOf("run: npm test") > 0 && wf.indexOf("run: npm test") < wf.indexOf("upload-pages-artifact"));
  assert.match(wf, /path: site\n/u);
  assert.match(wf, /actions\/upload-pages-artifact@v3\n/u, "v3 keeps .well-known (dotfiles)");
  assert.ok(wf.indexOf("needs: build") > wf.indexOf("npm test"), "deploy runs only after the tests");
  assert.match(readme, /Settings → Pages, set Source to "GitHub Actions"/u);
  assert.ok(readme.includes("`node scripts/headers-check.mjs [site URL]` checks every published file"));
  assert.ok((await stat(root("scripts/headers-check.mjs"))).isFile());
  assert.ok((await stat(root("site/.nojekyll"))).isFile());
});

test("the README action table matches the registered actions and their effects", async () => {
  const reg = await registry();
  for (const e of reg.catalog({ base: "http://localhost:8080", network: "asli_ya_nakli" })) {
    assert.match(readme, new RegExp(`\\| \`${e.name}\` \\| ${e.effect} \\|`, "u"), e.name);
  }
  const { manifest } = await load();
  assert.ok(readme.includes(`https://mrityunjay1199.github.io/asli-ya-nakli-web/${manifest.networks[0].name}`));
});

test("the README's partner text example is what the pack builds, and the partner URL is the one in the network", async () => {
  assert.ok(readme.includes(`("${partnerText(["job_offer"], rules)}")`));
  const { config } = await load();
  assert.ok(readme.includes(Object.keys(config.link_labels)[0]));
  assert.ok(readme.includes(`("${Object.values(config.link_labels)[0]}")`));
});

test("the README limits list names the writes without a dialog, the CSP limit and the subpath", async () => {
  assert.ok(readme.includes("\n- The assistant has no `write` action: every action that changes something on the page (`save_case`, `delete_case`) is `irreversible`"), "no write action runs without a dialog");
  assert.ok(!readme.includes("`show_check_on_page`"), "the removed action is not described");
  assert.ok(!/`save_case`[^\n]*without showing the visitor a dialog/u.test(readme), "save_case asks first (R4.1)");
  assert.match(readme, /cannot set response headers, so `runtime\/sandbox-worker\.js` is served without the Content-Security-Policy/u);
  assert.ok(readme.includes("so the page enforces it: `site/site.js` refuses, before any card or contact, every request that is not exactly one of the texts the Checker can build"), "partner requests are enforced, not left to the model");
  assert.ok(readme.includes("Nijama's own partner calls (to TNJobs Pay) are refused by this page"), "the second hop is refused, and the README says so");
  assert.ok(readme.includes("A refused request shows no card; the runtime tells the assistant that the visitor declined"), "honest about what the visitor sees");
  assert.ok(readme.includes("This site shares three reads with every site: `check_message`, `get_report_steps` and `draft_complaint`."));
  for (const limit of [
    "The runtime's settings panel and its other messages are in English; the assistant's first chat message follows the page language on an https page in its own tab or on this computer;",
    "Static hosting only, with the challenge's patched copy of nsdeploy's runtime.",
    "at most 4 per message and 1 per partner",
    "never answers leaves the chat waiting",
    "shows only the first 140 characters of a request; every request this page lets through is one of its own partner texts, which are shorter",
    "without its scheme. The runtime follows a redirect of the partner's files without a new card.",
    "the `.well-known` files are not at the domain root",
    "The LLM provider must allow CORS. The network file, including its instructions, is public.",
    "a call costs more than the card's token estimate",
  ]) assert.ok(readme.includes(limit), limit);
  assert.ok((await stat(root("site/bridge/bridge-actions.js"))).isFile(), "bridge-actions.js shares the three reads");
  for (const name of ["delete_case", "save_case"]) assert.ok(Object.keys(AssistantMount.DIALOGS).includes(name), name);
});
test("the README's two agents match the network, and its timing points to the measurement (peer-ready R5)", async () => {
  const { config, manifest } = await load();
  const website = (/** @type {string} */ name) => (config.tools.find((/** @type {any} */ a) => a.name === name).tools || []).filter((/** @type {string} */ t) => t.startsWith("website_")).map((/** @type {string} */ t) => t.slice(8));
  assert.ok(readme.includes("`asli_guide` calls every action except `save_case` and `delete_case`; it hands those to `cases_agent`"));
  assert.deepEqual(website("asli_guide").sort(), manifest.actions.agentTools.filter((/** @type {string} */ n) => !["save_case", "delete_case"].includes(n)).sort());
  assert.ok(readme.includes("`cases_agent` also reads `get_desk_state` and `get_case`."));
  assert.deepEqual(website("cases_agent").sort(), ["delete_case", "get_case", "get_desk_state", "save_case"]);
  assert.ok(readme.includes("the hand-over adds about 1 to 1.5 s to a save or delete (`docs/research/live-check.md`)"));
  const live = await readFile(root("docs/research/live-check.md"), "utf8");
  assert.ok(live.includes("## Case actions: one agent vs two (peer-ready Task 7)"));
});
test("the README section for calling sites has the network URL, the shared reads, the check_partner lines and the runtime note (peer-ready R3.1)", async () => {
  const heading = "\n## Call this site from your agent site\n";
  assert.ok(readme.includes(heading), "section heading");
  const section = readme.slice(readme.indexOf(heading) + heading.length).split("\n## ")[0];
  const { manifest } = await load();
  const site = "https://mrityunjay1199.github.io/asli-ya-nakli-web/";
  const network = `${site}${manifest.networks[0].name}`;
  assert.ok(section.includes(`- Network URL: ${network} (`), "network URL");
  const bridge = await readFile(root("site/bridge/bridge-actions.js"), "utf8");
  const shared = [...bridge.matchAll(/name: "([a-z_]+)"/gu)].map((m) => m[1]);
  assert.deepEqual(shared, ["check_message", "get_report_steps", "draft_complaint"]);
  for (const name of shared) assert.ok(section.includes(`\`${name}\` (`), name);
  assert.ok(section.includes("They return only public rule text applied to what the caller sends, and never touch saved cases."));
  for (const line of [
    `allowed_peers in agent-manifest.json: "${new URL(site).origin}"`,
    `tools of the calling agent: "${network}"`,
    `link_labels in the .hocon: "${network}": "Asli ya Nakli? Assistant" (suggested; write your own)`,
  ]) assert.ok(section.includes(`\n${line}\n`), line);
  assert.match(section, /as `check_partner\.mjs` printed them on \d{4}-\d{2}-\d{2} /u, "snippet date");
  const sources = await readFile(root("docs/SOURCES.md"), "utf8");
  const commit = /\| `site\/runtime\/` \(whole folder\) \| [^|]+\| `([0-9a-f]+)` \|/u.exec(sources)?.[1];
  assert.ok(commit, "runtime commit in docs/SOURCES.md");
  assert.ok(section.includes(`Your site needs the current challenge runtime in its \`runtime/\`: the copy in this repo's \`site/runtime/\`, from \`cognizant-ai-labs/agentic-web\` commit \`${commit}\` (\`docs/SOURCES.md\`), or newer.`), "runtime note");
  assert.ok(readme.includes("How to call them: [Call this site from your agent site](#call-this-site-from-your-agent-site)."), "limits line links the section");
});
test("the caller section's runtime note and tool-name line are true", async () => {
  const runner = await readFile(root("site/runtime/runner.js"), "utf8");
  assert.ok(runner.includes("Duplicate website tool"), "the runtime's own error text");
  assert.ok(readme.includes("an older runtime stops with \"Duplicate website tool\""));
  assert.ok(readme.includes("Tool name the model sees: asli_ya_nakli_web_asli_ya_nakli"));
  assert.ok(readme.includes("node scripts/peer-check.mjs") && (await stat(root("scripts/peer-check.mjs"))).isFile());
});
// india-depth Task 7: the bank-link rule, "How we decide" and the case summary.
const linkRule = rules.linkSigns[0];
/**
 * The Sign ids the Checker gives a message.
 * @param {string} text
 * @returns {string[]}
 */
function signIds(text) {
  const r = /** @type {any} */ (checkMessage({ text }, rules));
  assert.equal(r.ok, true, text);
  return r.signs.map((/** @type {{id: string}} */ s) => s.id);
}
test("the README's bank-link line matches the pack: label, domain, severity, source and its circular (india-depth R3)", async () => {
  assert.equal(rules.linkSigns.length, 1);
  assert.equal(linkRule.id, "bank_link_not_bank_in");
  assert.equal(linkRule.domain, "bank.in");
  assert.equal(linkRule.severity, "medium");
  assert.deepEqual(linkRule.sources, ["rbi_bank_in_2025"]);
  assert.equal(rules.sources.rbi_bank_in_2025.date, "2025-04-22");
  assert.ok(readme.includes(`the check adds the ${linkRule.severity} Sign "${linkRule.label.en}".`), "label and severity");
  assert.ok(readme.includes("a link whose host is not `bank.in` or under it"));
  const facts = await readFile(root("docs/research/official-facts.md"), "utf8");
  assert.ok(facts.includes(`RBI/2025-26/28, CO.DIT.DCD.No.S81/01-71-110/2025-26, 22 April 2025`));
  assert.ok(facts.includes("not later than October 31, 2025"));
  assert.ok(readme.includes("RBI's circular RBI/2025-26/28 of 22 April 2025, which asked banks to move their websites to the `.bank.in` domain by 31 October 2025."));
  assert.ok(linkRule.explain.en.includes("by 31 October 2025"));
  assert.ok(readme.includes("The Sign never says a link is fake and says nothing about whether banks have moved."));
  assert.ok(linkRule.explain.en.includes("does not show the link is fake"));
  assert.ok(!/fake/u.test(linkRule.explain.en.replace("does not show the link is fake", "")), "fake only in the denial");
  assert.ok(!/\b(have|has|not yet) moved\b/u.test(linkRule.explain.en), "says nothing about moves");
  assert.equal(facts.includes("Whether banks have moved, or which have not: secondary sources only. **Not stated** by the site."), true);
});
test("the README's bank-link limits are what the Checker does (india-depth R3.3 to R3.5, K-093)", async () => {
  const facts = await readFile(root("docs/research/official-facts.md"), "utf8");
  assert.ok(facts.includes("addressed to all commercial banks, all primary (urban) co-operative banks, all state co-operative banks and district central co-operative banks"));
  assert.ok(readme.includes("\n- The bank-link Sign follows RBI's circular, which names commercial, primary (urban) co-operative, state co-operative and district central co-operative banks. Banks it does not name, such as regional rural banks, are outside it, but the check cannot tell which bank a message means, so their links get the Sign too.\n"));
  assert.ok(signIds("Your regional rural bank: https://rrb.example/kyc").includes(linkRule.id), "an unnamed bank's link gets the Sign");
  assert.ok(readme.includes('\n- Any bank word counts, so a message about a "power bank" or a "blood bank" with a link gets the bank-link Sign (K-093).'));
  assert.ok(linkRule.claimWords.includes("bank"));
  for (const t of ["Power bank sale: https://shop.example/deal", "Blood bank camp: https://camp.example"]) assert.ok(signIds(t).includes(linkRule.id), t);
  const advice = "Your bank will never ask for your OTP. Report fraud at https://cybercrime.gov.in";
  assert.ok(readme.includes(`An official link inside advice in a message that names a bank gets it too, as in "${advice}".`));
  assert.ok(signIds(advice).includes(linkRule.id), "advice with an official link");
  assert.ok(readme.includes('\n- A link on `.bank.in` is not called safe: the `suspicious_link` Sign ("A link in the message") still applies as before to links written with a scheme or `www.`, also to a link on `.bank.in`. `bank.in` itself counts as on the domain.\n'));
  assert.equal(rules.signs.find((/** @type {{id: string}} */ s) => s.id === "suspicious_link").label.en, "A link in the message");
  assert.deepEqual(signIds("Your bank account: https://sbi.bank.in/kyc"), ["suspicious_link"]);
  assert.deepEqual(signIds("Your bank: https://bank.in/kyc"), ["suspicious_link"]);
  assert.ok(readme.includes("\n- The bank-link check finds a link only when it starts with `http://`, `https://`, `hxxp://`, `hxxps://` or `www.`. A tab or newline ends a link (K-093), and a link the site cannot parse gives no bank-link Sign.\n"));
  for (const t of ["Your bank: hxxp://evil.example/kyc", "Your bank: hxxps://evil[.]example/kyc", "Your bank: www.evil.example", "Your bank: http://evil.example", "Your bank: https://evil.example"]) assert.ok(signIds(t).includes(linkRule.id), t);
  assert.ok(!signIds("Your bank: evil.example/kyc").includes(linkRule.id), "no scheme, no www.: not a link");
  for (const t of ["Your bank: https://sbi.bank.in\tevil.example", "Your bank: https://sbi.bank.in\nevil.example"]) assert.ok(!signIds(t).includes(linkRule.id), JSON.stringify(t));
  for (const t of ["Your bank: https://[x/kyc", "Your bank: http://"]) assert.ok(!signIds(t).includes(linkRule.id), t);
  assert.ok(readme.includes("Its limits are in [Limits](#limits).") && readme.includes("\n## Limits\n"));
});
test("the README's \"How we decide\" counts match the pack and CANNOT_DO, and it says the section needs no assistant (india-depth R2)", async () => {
  const { CANNOT_DO } = await import("../../site/js/page/app.js");
  const { STRINGS } = await import("../../site/js/i18n.js");
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const total = rules.signs.length + rules.linkSigns.length + rules.senderSigns.length;
  const line = `- **How we decide.** A page section generated from the Rule pack: all ${total} rules (${rules.signs.length} message Signs, the bank-link Sign and ${rules.senderSigns.length} sender rules), each with its label, explanation and official source links, and the site's ${words[CANNOT_DO.length]} limits ("${STRINGS.how_limits_heading.en}") from the same \`CANNOT_DO\` list that \`get_desk_state\` gives the assistant. It works without the assistant.`;
  assert.ok(readme.includes(`\n${line}\n`), line);
  assert.equal(STRINGS.how_heading.en, "How we decide");
  CANNOT_DO.forEach((item, i) => assert.equal(STRINGS[/** @type {keyof typeof STRINGS} */ (`cannot_${i + 1}`)].en, item));
  assert.equal(`cannot_${CANNOT_DO.length + 1}` in STRINGS, false);
  const desk = /** @type {any} */ (await readState(await registry()));
  assert.deepEqual(desk.cannotDo, [...CANNOT_DO], "get_desk_state gives the same list");
});
test("the README's case summary and \"New here?\" lines are true: page-only, never an action or shared read (india-depth R1.1, R4)", async () => {
  const { STRINGS } = await import("../../site/js/i18n.js");
  const { EXAMPLES } = await import("../../site/js/page/examples.js");
  assert.ok(readme.includes(`Each case has a **${STRINGS.summary_button.en}** button: plain text in the page language with the title, date, what happened, each deadline with its date, days left as of today and its source link, and the reference numbers. If the browser blocks the clipboard, a text box shows the summary to copy by hand.`));
  assert.ok(readme.includes(`"Delete all cases" and "${STRINGS.summary_button.en}" are page-only buttons. The case summary is not an action or a shared read, so the reference numbers in it never go to the assistant through it.`));
  const reg = await registry();
  const names = reg.catalog({ base: "http://localhost:8080", network: "asli_ya_nakli" }).map((/** @type {{name: string}} */ e) => e.name);
  assert.ok(names.length > 0 && names.every((n) => !/summary/iu.test(n)), names.join());
  for (const file of ["site/site-actions.js", "site/bridge/bridge-actions.js"]) {
    assert.ok(!(await readFile(root(file), "utf8")).includes("caseSummary"), file);
  }
  assert.ok(readme.includes(`A "${STRINGS.intro_new.en}" line above the check form links to the five one-click examples.`));
  assert.equal(EXAMPLES.length, 5);
  const html = await readFile(root("site/index.html"), "utf8");
  assert.ok(html.indexOf('<a href="#examples" data-i18n="intro_link">') > 0 && html.indexOf('id="intro"') < html.indexOf('id="check-section"'));
});
test("the submission text's bank-link sentence matches the facts file (india-depth Task 8)", async () => {
  const sub = await readFile(root("docs/submission.md"), "utf8");
  const facts = await readFile(root("docs/research/official-facts.md"), "utf8");
  for (const phrase of ["31 October 2025", "commercial, primary (urban) co-operative, state co-operative and district central co-operative banks"]) assert.ok(sub.includes(phrase), phrase);
  assert.ok(facts.includes("not later than October 31, 2025"));
  assert.ok(facts.includes("all primary (urban) co-operative banks, all state co-operative banks and district central co-operative banks"));
});
test("CONTRIBUTING, SECURITY and the wrong-rule issue template exist with their key lines, and their claims hold", async () => {
  const contributing = await readFile(root("CONTRIBUTING.md"), "utf8");
  for (const line of ["npm test", "scripts/build.sh --check", "scripts/serve.sh", "node scripts/browser-check.mjs",
    "`docs/research/official-facts.md`", "`site/rules/in.json` with a `source` id", "Never call a message safe or genuine.",
    "Sibling projects are meant to copy", "No runtime npm dependencies.", "`// @ts-check`", "Do not edit `site/runtime/` or generated files",
    "\"Report a wrong or outdated rule\""]) assert.ok(contributing.includes(line), line);
  const pkg = JSON.parse(await readFile(root("package.json"), "utf8"));
  assert.equal(pkg.dependencies, undefined, "no runtime npm dependencies");
  const security = await readFile(root("SECURITY.md"), "utf8");
  for (const line of ["**Report a vulnerability**", "**Security** tab", "check_message`, `get_report_steps` and `draft_complaint`",
    "There is no server.", "localStorage", "sent only to the model router", "Never paste real OTPs, PINs"]) assert.ok(security.includes(line), line);
  assert.doesNotMatch(security, /@[a-z0-9-]+\.[a-z]/iu, "no email address");
  const template = await readFile(root(".github/ISSUE_TEMPLATE/wrong-rule.md"), "utf8");
  assert.match(template, /^---\nname: "Report a wrong or outdated rule"\nabout: "[^"\n]+"\ntitle: "\[Rule\] "\nlabels: \["rule"\]\n---\n/u);
  for (const line of ["page language", "### What is wrong", "### Official source (required)", "TRAI, DoT, RBI, MHA/I4C",
    "### Date checked", "Do not include personal data", "phone numbers of real people", "OTPs"]) assert.ok(template.includes(line), line);
});
// Task 13 preparation: the submission text, listing row and video script match the code.
const submission = await readFile(root("docs/submission.md"), "utf8");
test("the listing row has the file's five cells, the network file and the three shared reads", async () => {
  const site = "https://mrityunjay1199.github.io/asli-ya-nakli-web/";
  const rows = submission.split("\n").filter((l) => l.startsWith(`|${site}|`));
  assert.equal(rows.length, 1, "one row");
  const cells = rows[0].split("|");
  assert.equal(cells.length, 7, "five cells between pipes");
  assert.equal(cells[2], "Asli ya Nakli?");
  const { manifest } = await load();
  assert.equal(cells[5].trim(), `[Link](${site}${manifest.networks[0].name}.network.json)`);
  const bridge = await readFile(root("site/bridge/bridge-actions.js"), "utf8");
  const shared = [...bridge.matchAll(/name: "([a-z_]+)"/gu)].map((m) => m[1]);
  assert.ok(cells[3].includes(`${shared.slice(0, -1).join(", ")} and ${shared.at(-1)}, which never touch saved cases.`));
  assert.ok(submission.includes(`It shares exactly three reads, open to every site: ${shared.map((n) => `\`${n}\``).join(", ").replace(/, (?=[^,]*$)/u, " and ")}.`));
});
test("the Devpost text's counts, labels and names are the page's (Task 13)", async () => {
  const { CANNOT_DO } = await import("../../site/js/page/app.js");
  const { STRINGS } = await import("../../site/js/i18n.js");
  const { EXAMPLES } = await import("../../site/js/page/examples.js");
  const total = rules.signs.length + rules.linkSigns.length + rules.senderSigns.length;
  assert.ok(submission.includes(`all ${total} rules the site uses (${rules.signs.length} message signs, the bank-link sign and ${rules.senderSigns.length} sender rules)`));
  assert.equal(CANNOT_DO.length, 4);
  assert.ok(submission.includes("and the four things the site cannot do"));
  assert.equal(EXAMPLES.length, 5);
  assert.ok(submission.includes("click one of five one-click examples"));
  const verdicts = ["do_not_respond", "be_careful", "no_signs_found"].map((v) => STRINGS[/** @type {keyof typeof STRINGS} */ (`verdict_${v}`)].en);
  assert.ok(submission.includes(`The verdict is "${verdicts[0]}", "${verdicts[1]}" or "${verdicts[2]}".`));
  const caveat = "This does not prove who sent the message.";
  assert.ok(JSON.stringify(rules).includes(caveat), "the pack's no-signs text");
  assert.ok(submission.includes(`"${verdicts[2]}" comes with "${caveat}"`));
  const { config } = await load();
  const agents = config.tools.map((/** @type {{name: string}} */ a) => a.name);
  for (const name of ["asli_guide", "cases_agent"]) assert.ok(agents.includes(name) && submission.includes(`\`${name}\``), name);
});
test("the video script uses the page's own labels and fits under 2 minutes at 150 words a minute (Task 13)", async () => {
  const { STRINGS } = await import("../../site/js/i18n.js");
  const straight = (/** @type {string} */ s) => s.replace(/[\u201C\u201D]/gu, '"');
  const script = submission.slice(submission.indexOf("## Video script"), submission.indexOf("## Screenshots"));
  const en = (/** @type {string} */ k) => straight(STRINGS[/** @type {keyof typeof STRINGS} */ (k)].en);
  for (const k of ["example_digital_arrest", "example_kyc_sms", "verdict_do_not_respond", "steps_heading", "situation_money_lost", "steps_button", "how_heading", "how_limits_heading", "assistant_connected", "assistant_keyless", "save_button", "confirm_delete_title", "confirm_keep", "lang_toggle", "intro_new"]) {
    assert.ok(script.includes(en(k)), k);
  }
  assert.ok(script.includes(linkRule.explain.en.split(" by ")[0]), "bank-link Sign text on the card");
  assert.ok(script.includes(`"${AssistantMount.DIALOGS.save_case.title}"`) && script.includes(`**${AssistantMount.DIALOGS.save_case.confirm}**`), "save dialog");
  const rows = [...script.matchAll(/^\| (\d\d):(\d\d)–(\d\d):(\d\d) \| [^|]+ \| ([^|]+) \| ([^|]+) \|$/gmu)];
  assert.equal(rows.length, 8);
  const words = (/** @type {string} */ t) => t.split(/\s+/u).filter((x) => /\w/u.test(x)).length;
  let at = 0;
  const totals = [0, 0];
  for (const r of rows) {
    const [start, end] = [Number(r[1]) * 60 + Number(r[2]), Number(r[3]) * 60 + Number(r[4])];
    assert.equal(start, at, `shot at ${r[1]}:${r[2]} follows the last`);
    at = end;
    const takes = r[5].includes("No key:") ? r[5].replace("With a key:", "").split("No key:") : [r[5], r[5]];
    takes.forEach((take, i) => {
      assert.ok(words(take) <= ((end - start) * 150) / 60, `${r[1]}:${r[2]} take ${i}: ${words(take)} words`);
      totals[i] += words(take);
    });
  }
  assert.ok(at <= 115, `ends at ${at} s`);
  assert.ok(script.includes(`Length: 1:55 in total; ${totals[0]} words when the "With a key" line is spoken (${totals[1]} with the "No key" line), about ${Math.round((totals[0] * 60) / 150)} seconds of speech`));
  const shots = rows.map((r) => r[6]).join(" ");
  for (const n of ["01-first-screen", "02-verdict", "03-bank-link-sign", "04-report-steps", "05-save-case-dialog", "06-assistant", "07-how-we-decide", "08-hindi-first-screen", "09-hindi-verdict"]) assert.ok(shots.includes(n), `screenshot ${n}`);
});
