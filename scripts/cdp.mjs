// Minimal Chrome DevTools Protocol client for the check scripts: starts headless Chrome
// with a throwaway profile and talks to its first page over Node's built-in WebSocket.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/** @param {number} ms */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Start Chrome and connect to its page.
 * @param {{chrome?: string, port?: number}} [opts]
 */
export async function openChrome({ chrome = "google-chrome", port = 9333 } = {}) {
  const profile = await mkdtemp(path.join(tmpdir(), "asli-chrome-"));
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
  let wsUrl = "";
  for (let i = 0; i < 50 && !wsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      wsUrl = list.find((/** @type {any} */ t) => t.type === "page")?.webSocketDebuggerUrl ?? "";
    } catch {
      // Chrome is still starting.
    }
    if (!wsUrl) await sleep(200);
  }
  if (!wsUrl) throw new Error("Chrome did not start");
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let nextId = 1;
  /** @type {Map<number, (v: any) => void>} */
  const waiting = new Map();
  /** @type {((m: any) => void)[]} */
  const listeners = [];
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.id && waiting.has(msg.id)) {
      /** @type {(v: any) => void} */ (waiting.get(msg.id))(msg);
      waiting.delete(msg.id);
    } else for (const l of listeners) l(msg);
  });
  /**
   * @param {string} method
   * @param {object} [params]
   * @returns {Promise<any>}
   */
  const send = (method, params = {}) => {
    const id = nextId++;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((r) => waiting.set(id, r));
  };
  /**
   * Evaluate an expression in the page and return its value.
   * @param {string} expression
   * @param {boolean} [replMode] allow top-level await, as the DevTools console does
   */
  const run = async (expression, replMode = false) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, replMode });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  /** @param {string} url */
  const navigate = async (url) => {
    await send("Page.enable");
    const loaded = new Promise((r) => listeners.push((m) => m.method === "Page.loadEventFired" && r(null)));
    await send("Page.navigate", { url });
    await loaded;
  };
  const close = async () => {
    ws.close();
    proc.kill();
    await sleep(300);
    await rm(profile, { recursive: true, force: true });
  };
  return { send, run, navigate, close };
}
