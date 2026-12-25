#!/usr/bin/env node
// Manual-check helper (Task 7, Req 8.2, 8.3): opens the served page in headless Chrome
// at 360 CSS px, fills every form, then reports horizontal scroll, body font size and
// controls smaller than 44x44 px, in English and Hindi. Uses the Chrome DevTools
// Protocol over Node's built-in WebSocket; no npm dependency.
// Usage: node scripts/browser-check.mjs [http://localhost:8080/] [--chrome /usr/bin/google-chrome] [--width 360|390|1000|1200|1280]
//          [--screenshot <prefix>] (writes <prefix>-<width>.png) [--block-runtime]
// One run checks 360x640, 390x844, 1000x800, 1200x800 and 1280x800: first screen (Check button visible, cards), then the
// page filled in, with More details closed and open, in English and Hindi.
// --block-runtime blocks every request under runtime/, to check the page without the assistant.
// With the runtime, it also checks that the assistant's first chat message follows the toggle (Req 5.2),
// without a key (the setup message) and with a made-up key in this tab (the greeting).
import { writeFile } from "node:fs/promises";
import { STRINGS } from "../site/js/i18n.js";
import { openChrome, sleep } from "./cdp.mjs";

const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: node scripts/browser-check.mjs [url] [--chrome <path>] [--width 360|390|1000|1200|1280] [--screenshot <prefix>] [--block-runtime]   (serve the site first: scripts/serve.sh)");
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
  const sel = "button, select, textarea, input:not([type=checkbox]), label.check, .step-value a, summary";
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

/** Right after load, before any input: the First screen and the card look (ui-redesign Req 1.5, 3.1, 3.2). */
const FIRST = `(() => {
  const btn = document.getElementById("check-button").getBoundingClientRect();
  const sections = ["check-section", "steps-section", "drafts-section", "cases-section", "assistant"].map((id) => {
    const el = document.getElementById(id);
    return { id, bg: getComputedStyle(el).backgroundColor, h2: Boolean(el.querySelector(":scope > h2")) };
  });
  const main = document.querySelector("main").getBoundingClientRect();
  const asst = document.getElementById("assistant").getBoundingClientRect();
  const chat = document.querySelector('#agent-app [data-ns-slot="chat"]').getBoundingClientRect();
  return {
    scrollY: window.scrollY,
    checkButtonBottom: Math.round(btn.bottom),
    innerHeight: window.innerHeight,
    checkButtonVisible: btn.top >= 0 && btn.bottom <= window.innerHeight,
    detailsClosed: !document.getElementById("check-more").open,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    cards: sections.every((c) => c.bg === "rgb(255, 255, 255)" && c.h2),
    sections,
    assistantBeside: asst.left >= main.right - 0.5,
    assistantBelow: asst.top >= main.bottom - 0.5,
    chatWidth: Math.round(chat.width),
    nsMuted: getComputedStyle(document.getElementById("agent-app")).getPropertyValue("--ns-muted").trim(),
    sameColumn: Math.abs(asst.left - main.left) < 1 && Math.abs(asst.width - main.width) < 1,
  };
})()`;

// peer-ready R1.2: each example button fills the form, checks and puts focus on the result.
// The first button shows whole; after a click the verdict has focus and is on screen; no request.
const EXAMPLES_RUN = `(async () => {
  const out = [];
  document.getElementById("examples-list").scrollLeft = 0;
  const row = document.getElementById("examples-list").getBoundingClientRect();
  const first = document.querySelector("#examples-list button").getBoundingClientRect();
  const firstWhole = first.left >= row.left - 1 && first.right <= row.right + 1;
  for (const b of document.querySelectorAll("#examples-list button")) {
    window.scrollTo(0, 0);
    const before = performance.getEntriesByType("resource").length;
    b.click();
    await new Promise((r) => setTimeout(r, 100));
    const v = document.querySelector("#check-result .verdict h3");
    const top = v ? v.getBoundingClientRect().top : -1;
    out.push({ label: b.textContent, firstWhole, focused: document.activeElement === v, verdictOnScreen: top >= 0 && top < innerHeight, requests: performance.getEntriesByType("resource").length - before });
  }
  return out;
})()`;
// Keyboard: each example button, once focused, is fully inside the row (peer-ready R1.1).
const EXAMPLES_TAB = `(async () => {
  const row = document.getElementById("examples-list").getBoundingClientRect();
  const out = [];
  for (const b of document.querySelectorAll("#examples-list button")) {
    b.focus();
    await new Promise((r) => setTimeout(r, 150));
    const r = b.getBoundingClientRect();
    out.push(r.left >= row.left - 1 && r.right <= row.right + 1);
  }
  return out;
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

const widthArg = args.includes("--width") ? Number(args[args.indexOf("--width") + 1]) : null;
const SIZES = [
  { width: 360, height: 640, mobile: true },
  { width: 390, height: 844, mobile: true },
  { width: 1000, height: 800, mobile: false },
  { width: 1200, height: 800, mobile: false },
  { width: 1280, height: 800, mobile: false },
].filter((z) => widthArg === null || z.width === widthArg);

/**
 * Check that the assistant's first chat message has this i18n key and follows the
 * language toggle (text and lang), then leave the page in English.
 * @param {string} expected the i18n key
 * @param {string} label for the log line
 * @returns {Promise<boolean>}
 */
async function firstMessage(expected, label) {
  const BUBBLE = `document.querySelector("#ns-msgs .ns-msg.bot[data-i18n]")`;
  for (let i = 0; i < 50 && !(await run(`Boolean(${BUBBLE})`)); i++) await sleep(100);
  const read = `(() => { const b = ${BUBBLE}; return b ? { key: b.getAttribute("data-i18n"), lang: b.getAttribute("lang"), text: b.textContent } : null; })()`;
  await run(`document.getElementById("lang-toggle").click()`);
  const hi = await run(read);
  await run(`document.getElementById("lang-toggle").click()`);
  const en = await run(read);
  const key = en?.key;
  const ok = Boolean(key === expected && hi.lang === "hi" && /[\u0900-\u097F]/u.test(hi.text) && hi.text === STRINGS[key].hi && en.lang === "en" && en.text === STRINGS[key].en);
  console.log(`first chat message (${label}):`, JSON.stringify({ key, hiLang: hi?.lang, enLang: en?.lang, ok }));
  return ok;
}
let failed = false;
try {
  // Headless Chrome fires no focus events unless the page is treated as focused.
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  if (blockRuntime) {
    await send("Network.enable");
    await send("Network.setBlockedURLs", { urls: ["*/runtime/*"] });
  }
  for (const size of SIZES) {
    await send("Emulation.setDeviceMetricsOverride", { ...size, deviceScaleFactor: 1 });
    await navigate(url);
    await sleep(1500);
    if (!blockRuntime && !(await firstMessage("assistant_setup", `${size.width}px`))) failed = true;
    for (const lang of ["en", "hi"]) {
      if (lang === "hi") await run(`document.getElementById("lang-toggle").click()`);
      const f = await run(FIRST);
      console.log(`${lang} first screen at ${size.width}x${size.height}:`, JSON.stringify({ ...f, sections: undefined }));
      const layoutOk = size.width >= 1200 ? f.assistantBeside && f.chatWidth >= 380 : f.assistantBelow && f.sameColumn;
      if (f.nsMuted !== "#4b5563") failed = true;
      if (!f.checkButtonVisible || f.scrollY !== 0 || !f.detailsClosed || f.bodyBg !== "rgb(243, 244, 246)" || !f.cards || !layoutOk) failed = true;
    }
    for (const lang of ["hi", "en"]) {
      if (lang === "en") await run(`document.getElementById("lang-toggle").click()`);
      const tab = await run(EXAMPLES_TAB);
      if (tab.includes(false)) { console.log(`${lang} examples not whole when focused at ${size.width}px:`, JSON.stringify(tab)); failed = true; }
      const ex = await run(EXAMPLES_RUN);
      console.log(`${lang} examples at ${size.width}px:`, JSON.stringify(ex));
      if (ex.length !== 5 || ex.some((x) => !x.firstWhole || !x.focused || !x.verdictOnScreen || x.requests !== 0)) failed = true;
    }
    await run(`document.getElementById("check-more").open = false`);
    const usable = await run(FILL);
    console.log(`page usable at ${size.width}px:`, JSON.stringify(usable));
    if (!usable.resultShown || !usable.stepsShown || !usable.draftShown || !usable.casesShown || usable.loadError) failed = true;
    for (const lang of ["en", "hi"]) {
      if (lang === "hi") await run(`document.getElementById("lang-toggle").click()`);
      for (const open of [false, true]) {
        await run(`document.getElementById("check-more").open = ${open}`);
        const m = await run(MEASURE);
        console.log(`${lang} at ${size.width}px, More details ${open ? "open" : "closed"}:`, JSON.stringify(m));
        if (m.horizontalScroll || m.bodyFontPx < 16 || m.smallTargets.length || m.smallText.length) failed = true;
      }
    }
    if (shot) {
      await run(`document.getElementById("lang-toggle").click(); document.getElementById("check-more").open = false; window.scrollTo(0, 0)`);
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
      await writeFile(`${shot}-${size.width}.png`, Buffer.from(r.result.data, "base64"));
    }
  }
  if (!blockRuntime) {
    // With a key the first message is the greeting. A made-up key in this tab only;
    // nothing is sent, as no chat message is typed.
    await run(`sessionStorage.setItem("nsweb-byok-key", "sk-browser-check-not-a-key")`);
    await navigate(url);
    await sleep(1500);
    if (!(await firstMessage("assistant_greeting", "with a key"))) failed = true;
    await run(`sessionStorage.clear()`);
  }
} finally {
  await close();
}
console.log(failed ? "Result: FAIL" : "Result: PASS");
process.exit(failed ? 1 : 0);
