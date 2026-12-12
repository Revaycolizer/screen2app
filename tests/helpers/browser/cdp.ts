// Minimal Chrome DevTools Protocol driver: headless Chrome + Node's built-in WebSocket.
import { spawn, type ChildProcess } from "node:child_process";
import { join } from "node:path";
import { mkTmp } from "../tmp.ts";

export type Session = {
  send: (method: string, params?: object) => Promise<any>;
  /** subscribe to a CDP event (e.g. Page.screencastFrame) */
  on: (event: string, fn: (params: any) => void) => void;
  close: () => void;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitJson(port: number): Promise<any> {
  for (let i = 0; i < 100; i++) {
    try {
      return await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    } catch {
      await sleep(100);
    }
  }
  throw new Error("chrome did not start");
}

export async function launch(port = 9333): Promise<Session> {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "shots-"));
  const chrome: ChildProcess = spawn("nice", ["-n", "19", "taskset", "-c", "0-2,6-8", "google-chrome",
    "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run",
    "--disable-gpu", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore" });
  await waitJson(port);
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t: any) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map<number, (v: any) => void>();
  const handlers = new Map<string, ((p: any) => void)[]>();
  ws.addEventListener("message", (e: MessageEvent) => {
    const msg = JSON.parse(String(e.data));
    if (msg.method) handlers.get(msg.method)?.forEach((fn) => fn(msg.params));
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)!(msg.error ? Promise.reject(new Error(msg.error.message)) : msg.result);
      pending.delete(msg.id);
    }
  });
  const send = (method: string, params: object = {}) =>
    new Promise<any>((resolve) => {
      id += 1;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const on = (event: string, fn: (p: any) => void) => void handlers.set(event, [...(handlers.get(event) ?? []), fn]);
  return { send, on, close: () => { ws.close(); chrome.kill(); } };
}

/** Sets a phone viewport, the color scheme and reduced-motion media features (reduced by default), then loads a URL. */
export async function open(s: Session, url: string, w: number, h: number, dark: boolean, waitMs: number, reduce = true) {
  await s.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await s.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
  await s.send("Page.enable");
  await s.send("Page.navigate", { url });
  await sleep(waitMs);
}

export async function evaluate(s: Session, expression: string): Promise<any> {
  const r = await s.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  return r.result?.value;
}

export async function shot(s: Session, file: string) {
  const { writeFileSync } = await import("node:fs");
  const r = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(file, Buffer.from(r.data, "base64"));
}

export async function key(s: Session, k: string) {
  for (const type of ["keyDown", "keyUp"]) await s.send("Input.dispatchKeyEvent", { type, key: k, text: type === "keyDown" ? k : undefined });
}

export { sleep };
