#!/usr/bin/env node
// Manual-check helper (Task 7, Req 8.2, 8.3): opens the served page in headless Chrome
// at 360 CSS px, fills every form, then reports horizontal scroll, body font size and
// controls smaller than 44x44 px, in English and Hindi. Uses the Chrome DevTools
// Protocol over Node's built-in WebSocket; no npm dependency.
// Usage: node scripts/browser-check.mjs [http://localhost:8080/] [--chrome /usr/bin/google-chrome] [--screenshot out.png] [--block-runtime]
// --block-runtime blocks every request under runtime/, to check the page without the assistant.
import { writeFile } from "node:fs/promises";
import { openChrome, sleep } from "./cdp.mjs";

const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: node scripts/browser-check.mjs [url] [--chrome <path>] [--screenshot <file.png>] [--block-runtime]   (serve the site first: scripts/serve.sh)");
  process.exit(0);
}
const url = args.find((a) => /^https?:/u.test(a)) ?? "http://localhost:8080/";
const chrome = args.includes("--chrome") ? args[args.indexOf("--chrome") + 1] : "google-chrome";
const shot = args.includes("--screenshot") ? args[args.indexOf("--screenshot") + 1] : null;
const blockRuntime = args.includes("--block-runtime");
const { send, run, navigate, close } = await openChrome({ chrome });

const MEASURE = `(() => {
  const vw = document.documentElement.clientWidth;
  const small = [];
  const sel = "button, select, textarea, input:not([type=checkbox]), label.check, .step-value a";
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (el.closest("[hidden]") || r.width === 0) continue;
    if (r.width < 44 || r.height < 44) small.push((el.id || el.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height));
  }
  const textEls = [...document.querySelectorAll("body *")].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const wide = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > vw + 0.5).map((el) => el.id || el.tagName);
  return {
    viewport: vw,
    scrollWidth: document.documentElement.scrollWidth,
    horizontalScroll: document.documentElement.scrollWidth > vw,
    wider: wide.slice(0, 10),
    bodyFontPx: parseFloat(getComputedStyle(document.body).fontSize),
    smallestTextPx: Math.min(...textEls.map((e) => parseFloat(getComputedStyle(e).fontSize))),
    smallText: textEls.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16 && e.getBoundingClientRect().width > 0).map((e) => (e.id || e.className || e.tagName) + " " + getComputedStyle(e).fontSize).slice(0, 12),
    smallTargets: small,
  };
})()`;

const FILL = `(async () => {
  const set = (id, v) => { const el = document.getElementById(id); el.value = v; };
  const submit = (id) => document.getElementById(id).requestSubmit();
  set("check-text", "Dear Customer, your SBI account will be blocked today. Update KYC at https://bit.ly/x and share the OTP");
  set("check-channel", "sms"); set("check-header", "XY-SBIALR-P");
  submit("check-form");
  set("steps-situation", "money_lost"); set("steps-incident", document.getElementById("steps-incident").max);
  submit("steps-form");
  set("draft-kind", "chakshu"); set("draft-sender", "+91 98765 01234"); set("draft-date", document.getElementById("draft-date").max); set("draft-summary", "Caller said my account will be blocked and asked for the OTP.");
  submit("draft-form");
  set("case-title", "Fake SBI KYC SMS"); set("case-date", document.getElementById("case-date").max); set("case-situation", "attempted_fraud"); set("case-refs", "CHK-123456");
  submit("case-form");
  await new Promise((r) => setTimeout(r, 300));
  return {
    resultShown: !document.getElementById("check-result").hidden && document.getElementById("check-result").textContent.length > 0,
    stepsShown: !document.getElementById("steps-result").hidden,
    draftShown: !document.getElementById("draft-result").hidden,
    casesShown: document.getElementById("case-list").textContent.includes("Fake SBI KYC SMS"),
    loadError: document.getElementById("load-status").hidden ? null : document.getElementById("load-status").textContent,
    assistantStatus: document.getElementById("assistant-status")?.textContent ?? null,
  };
})()`;

let failed = false;
try {
  if (blockRuntime) {
    await send("Network.enable");
    await send("Network.setBlockedURLs", { urls: ["*/runtime/*"] });
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
  await navigate(url);
  await sleep(1500);
  const usable = await run(FILL);
  console.log("page usable without the assistant:", JSON.stringify(usable));
  if (!usable.resultShown || !usable.stepsShown || !usable.draftShown || !usable.casesShown || usable.loadError) failed = true;
  for (const lang of ["en", "hi"]) {
    if (lang === "hi") await run(`document.getElementById("lang-toggle").click()`);
    const m = await run(MEASURE);
    console.log(`${lang} at 360px:`, JSON.stringify(m));
    if (m.horizontalScroll || m.bodyFontPx < 16 || m.smallTargets.length || m.smallText.length) failed = true;
  }
  if (shot) {
    await run(`document.getElementById("lang-toggle").click()`);
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    await writeFile(shot, Buffer.from(r.result.data, "base64"));
  }
} finally {
  await close();
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exit(failed ? 1 : 0);
