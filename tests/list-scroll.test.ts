// A backend list must scroll so the sentinel is reached and pages load.
// Source checks always run; the browser probe (real wheel events, fetch intercept with 240 rows)
// runs when headless Chrome and the pinned One CLI exist, and kills what it starts by exact PID.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { probe } from "./helpers/browser/scrollprobe.ts";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("../", import.meta.url).pathname;
const ui = (f: string) => readFileSync(`${root}packages/screen2app/src/targets/one/runtime/ui/${f}`, "utf8");

test("the list is wrapped in a scroll box sized from the design box, not clipped by the frame", () => {
  const box = ui("ListScroll.tsx");
  assert.match(box, /overflowY: "auto"/);
  assert.match(box, /maxHeight: `calc\(var\(--screen-h/);
  assert.match(box, /var\(--place-y/);
  const l = ui("layout.tsx");
  assert.match(l, /"--screen-h"/);
  assert.match(l, /"--place-y"/);
  const emitter = readFileSync(`${root}packages/screen2app/src/targets/one/lists.ts`, "utf8");
  assert.match(emitter, /<ListScroll>/);
});

const tmp = mkTmp(join(process.env.TMPDIR ?? "/tmp", "scroll-"));
const app = join(tmp, "ledger");
after(() => rmSync(tmp, { recursive: true, force: true }));

/** generated on first use, not at module load, so a skipped run writes nothing */
let gen: ReturnType<typeof spawnSync> | undefined;
const generated = () => (gen ??= spawnSync("bash", [`${root}scripts/example.sh`, "ledger", app], { encoding: "utf8" }));

test("generated list component wraps Feed in ListScroll (ledger app)", () => {
  const r = generated();
  assert.equal(r.status, 0, String(r.stderr));
  const g = readFileSync(`${app}/lists/GHomeList.tsx`, "utf8");
  assert.ok(g.indexOf("<ListScroll>") < g.indexOf("<Feed") && g.indexOf("</Feed>") < g.indexOf("</ListScroll>"));
});

const one = `${root}.cache/one/bin/one`;
const chrome = spawnSync("which", ["google-chrome"]).status === 0;
const optOut = process.env.S2A_SKIP_BROWSER === "1";
const skip = optOut ? "S2A_SKIP_BROWSER=1: browser probe skipped" : !(existsSync(one) && chrome) && "needs google-chrome and the pinned One (bun run install:one (or: npm run install:one))";
if (skip) console.log(`# skip: ${skip}`);
const env = { ...process.env, ONE_HOME_DIR: `${root}.cache/one-home`, DO_NOT_TRACK: "1", ONE_TELEMETRY_DISABLED: "1" };

const freePort = () => new Promise<number>((res, rej) => {
  const s = createServer();
  s.once("error", rej);
  s.listen(0, "127.0.0.1", () => {
    const { port } = s.address() as { port: number };
    s.close(() => res(port));
  });
});

test("wheel scroll loads >= 5 pages, one request per cursor (ledger, 240 rows)", { skip, timeout: 300000 }, async () => {
  assert.equal(generated().status, 0, String(generated().stderr));
  const build = spawnSync(one, ["build"], { cwd: app, env, encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr);
  const port = await freePort();
  const url = `http://127.0.0.1:${port}/`;
  const server = spawn(one, ["serve", "--port", String(port)], { cwd: app, env, stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 100 && server.exitCode === null; i++) {
      if (await fetch(url).then((r) => r.ok, () => false)) { up = true; break; }
      await new Promise((r) => setTimeout(r, 200));
    }
    assert.ok(up, server.exitCode === null ? "server did not answer in time" : `server exited early: ${server.exitCode}`);
    const p = await probe(url, 240, 60, 9336, 6);
    assert.ok(p.pages >= 5, `pages loaded: ${p.pages}`);
    assert.equal(p.sentinelDupes, 0, "no cursor was requested twice");
    assert.ok(p.listScrollTop > 0, "the list scrolled");
    assert.ok(p.rowsShown > 10, `rows shown: ${p.rowsShown}`);
  } finally {
    if (server.exitCode === null) server.kill();   // spawned directly, so this is the server itself
  }
});
