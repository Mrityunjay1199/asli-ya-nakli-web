// Minimal Chrome DevTools Protocol client for the check scripts: starts headless Chrome
// with a throwaway profile and talks to its first page over Node's built-in WebSocket.
// The profile can hold what was typed into the page (the live check types a key), so it
// is removed on every way out that Node can catch: close(), Ctrl-C (also pressed twice),
// SIGTERM, SIGHUP and uncaught errors. Chrome runs in its own process group, and the whole group is killed
// and awaited before the profile is removed, because Chrome's child processes would
// otherwise write the profile again. A SIGKILL of node itself cannot be cleaned up.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** @param {number} ms */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SIGNALS = /** @type {const} */ ({ SIGINT: 2, SIGTERM: 15, SIGHUP: 1 });

/**
 * Start Chrome and connect to its page.
 * @param {{chrome?: string, port?: number}} [opts]
 */
export async function openChrome({ chrome = "google-chrome", port = 9333 } = {}) {
  const profile = mkdtempSync(path.join(tmpdir(), "asli-chrome-"));
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore", detached: true, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/API_KEY|TOKEN|SECRET|CREDENTIALS/u.test(k))) });
  const exited = new Promise((r) => proc.once("exit", r));
  const killGroup = () => {
    try {
      process.kill(-(/** @type {number} */ (proc.pid)), "SIGKILL");
    } catch {
      // Already gone.
    }
  };
  /** @type {Promise<void> | null} */
  let cleaning = null;
  /** Kill Chrome's whole group, wait for it (up to 3 s), then remove the profile. Runs once; later calls wait for it. */
  const cleanup = () =>
    (cleaning ??= (async () => {
      killGroup();
      if (proc.exitCode === null && proc.signalCode === null) await Promise.race([exited, sleep(3000)]);
      await sleep(200);
      rmSync(profile, { recursive: true, force: true });
    })());
  /** Last resort on a plain exit: no waiting is possible here. */
  const onExit = () => {
    killGroup();
    rmSync(profile, { recursive: true, force: true });
  };
  /** @type {[string, (...a: any[]) => void][]} */
  const handlers = [["exit", onExit]];
  for (const [sig, num] of Object.entries(SIGNALS)) {
    handlers.push([sig, () => void cleanup().finally(() => process.exit(128 + num))]);
  }
  const fail = (/** @type {unknown} */ e) => {
    console.error(e);
    void cleanup().finally(() => process.exit(1));
  };
  handlers.push(["uncaughtException", fail], ["unhandledRejection", fail]);
  // process.on, not once: a second Ctrl-C during cleanup waits for the same cleanup.
  for (const [name, fn] of handlers) process.on(/** @type {any} */ (name), fn);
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
    await cleanup();
    for (const [name, fn] of handlers) process.off(/** @type {any} */ (name), fn);
  };
  return { send, run, navigate, close };
}
