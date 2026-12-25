// @ts-check
// README claims that no other test covers (tasks.md → Task 12): hosting files, the
// action table, the partner text, the network URL and the limits list.
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { partnerText } from "../../site/js/core/checker.js";
import { AssistantMount, load, registry, rules } from "./harness.mjs";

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
  assert.ok(readme.includes("\n- The `write` action `show_check_on_page` runs without showing the visitor a dialog first, which the spec does not allow;"), "R4.4");
  assert.ok(!/`save_case`[^\n]*without showing the visitor a dialog/u.test(readme), "save_case asks first (R4.1)");
  assert.match(readme, /cannot set response headers, so `runtime\/sandbox-worker\.js` is served without the Content-Security-Policy/u);
  assert.match(readme, /\*\*the runtime does not filter partner requests\*\*/u);
  assert.ok(readme.includes("This site shares three reads with every site: `check_message`, `get_report_steps` and `draft_complaint`."));
  for (const limit of [
    "The runtime's settings panel and its other messages are in English; the assistant's first chat message follows the page language on an https page in its own tab or on this computer;",
    "Static hosting only, with the challenge's patched copy of nsdeploy's runtime.",
    "at most 4 per message and 1 per partner",
    "never answers leaves the chat waiting",
    "shows only the first 140 characters of a request; the partner gets all of it",
    "without its scheme, and \"Always allow\" covers that host",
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
