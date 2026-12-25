// Minimal Chrome DevTools Protocol client for the check scripts: starts headless Chrome
// with a throwaway profile and talks to its first page over Node's built-in WebSocket.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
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
  // The profile can hold what was typed into the page (such as a key in the live check):
  // remove it on every way out, including Ctrl-C, a kill and an uncaught error.
  const cleanup = () => {
    try {
      proc.kill("SIGKILL");
    } catch {
      // Already gone.
    }
    rmSync(profile, { recursive: true, force: true });
  };
  process.once("exit", cleanup);
  for (const sig of /** @type {const} */ (["SIGINT", "SIGTERM", "SIGHUP"])) {
    process.once(sig, () => {
      cleanup();
      process.exit(130);
    });
  }
  process.once("uncaughtException", (e) => {
    cleanup();
    console.error(String(e && e.message));
    process.exit(1);
  });
  process.once("unhandledRejection", (e) => {
    cleanup();
    console.error(String(e && /** @type {any} */ (e).message));
    process.exit(1);
  });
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
    const exited = new Promise((r) => proc.once("exit", r));
    proc.kill();
    await Promise.race([exited, sleep(3000)]);
    cleanup();
  };
  return { send, run, navigate, close };
}
