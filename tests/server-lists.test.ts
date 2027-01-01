// A screen's lists drawn on the server: the rows as a server component, a web-only route variant with the loader, and the paged list kept.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { listRenderProblems, SERVER_ROWS } from "../packages/screen2app/src/core/listrender.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { serverListWarnings } from "../packages/screen2app/src/targets/one/serverlists.ts";
import { root } from "./helpers/cli-io.ts";

const load = (n: string) => JSON.parse(readFileSync(`${root}examples/${n}/design.json`, "utf8"));
type D = { renderMode?: string; frames: Record<string, unknown>[] };
const withLists = (n: string, screen: string, extra: Record<string, unknown> = {}, app?: string): D => {
  const d = load(n) as D;
  if (app) d.renderMode = app;
  Object.assign(d.frames.find((f) => f.id === screen)!, { renderLists: "server", ...extra });
  return d;
};
const gen = (d: unknown, extra: object = {}) => generate(d as never, { target: "one", pageSize: 2, ...extra });
const UI = ["ui/ListItemStatic.tsx", "ui/StaticFeed.tsx", "ui/ServerLists.tsx"];

test("a design that keeps its lists in the app generates no server files and the same list file as before", () => {
  const { files } = gen(load("pantry"));
  assert.ok(![...files.keys()].some((k) => (k.startsWith("routes/index") && k.endsWith(".web.tsx")) || k.endsWith("Rows.tsx")));
  for (const f of UI) assert.ok(!files.has(f), f);
  assert.match(files.get("lists/GHomeList.tsx")!, /^export function GHomeList\(/m);
  assert.ok(!/useServerList/.test(files.get("lists/GHomeList.tsx")!));
});

test("server lists: a web route variant with a loader that draws the rows, and the route it shadows stays for the phone", () => {
  const { files } = gen(withLists("pantry", "home"));
  assert.ok(files.has("routes/index.tsx") && files.has("routes/index.web.tsx"));
  const r = files.get("routes/index.web.tsx")!;
  assert.match(r, /import \{ renderJSX, useLoader \} from "one";/);
  assert.match(r, /import \{ GHomeListRows \} from "\.\.\/lists\/GHomeListRows\.tsx";/);
  assert.match(r, /"g-home-list": await renderJSX\(<GHomeListRows \/>\),/);
  assert.match(r, /<ServerLists value=\{lists\}><Screen \/><\/ServerLists>/);
  for (const f of UI) assert.ok(files.has(f), f);
});

test("the list asks for the rows the server drew and draws its paged list when it gets none", () => {
  const l = gen(withLists("pantry", "home")).files.get("lists/GHomeList.tsx")!;
  assert.match(l, /^function PagedGHomeList\(/m);
  assert.match(l, /const served = useServerList\("g-home-list"\);\n  return served \?\? <PagedGHomeList go=\{go\} \/>;/);
  assert.match(l, /^export function GHomeList\(/m);
});

test("the rows: the first 50 read from the seed data, each row a link to its screen, and the kit's own row and card drawn without handlers", () => {
  const rows = gen(withLists("pantry", "home")).files.get("lists/GHomeListRows.tsx")!;
  assert.match(rows, /export async function GHomeListRows\(\) \{\n  const page = rows\.slice\(0, 50\);/);
  assert.match(rows, /<Linked key=\{r\.id\} to=\{r\.to\}><ListItemStatic part=\{r\.id\}/);
  assert.ok(!/onPress|useState/.test(rows));
  const cards = gen(withLists("trailhead", "explore")).files.get("lists/TgCEagleListRows.tsx")!;
  assert.match(cards, /import \{ Card \} from "\.\.\/ui\/Card\.tsx";/);
  assert.match(cards, /<Linked key=\{r\.id\} to=\{r\.to\}><Card part=\{r\.id\}/);
  assert.match(cards, /columns=\{2\}/);
  assert.ok(!/onPress/.test(cards));
});

test("the route file follows the screen's render mode", () => {
  assert.ok(gen(withLists("pantry", "home", { render: "ssr" })).files.has("routes/index+ssr.web.tsx"));
  assert.ok(gen(withLists("pantry", "home", {}, "ssr")).files.has("routes/index.web.tsx"), "the app's mode is the default, so no suffix");
  assert.ok(gen(withLists("pantry", "home", { render: "ssr" }, "ssr")).files.has("routes/index.web.tsx"));
});

test("the read-only files hold no state, and the context file is a client file", () => {
  const { files } = gen(withLists("pantry", "home"));
  for (const f of ["ui/ListItemStatic.tsx", "ui/StaticFeed.tsx"]) assert.ok(!/use(State|Effect|Ref|Memo|Context|Layout)|onClick|onPress/.test(files.get(f)!), f);
  assert.match(files.get("ui/ServerLists.tsx")!, /^'use client'/);
});

test("the checker refuses server lists where they cannot work, and names the way out", () => {
  const p = (d: D) => listRenderProblems(d).join("\n");
  assert.match(p(withLists("pantry", "home", { render: "spa" })), /not in the browser \(spa\)/);
  assert.match(p(withLists("pantry", "home", {}, "spa")), /not in the browser \(spa\)/);
  assert.equal(p(withLists("pantry", "home", { render: "ssg" }, "spa")), "", "the screen's own mode wins over the app's");
  assert.match(p({ frames: [{ id: "a", renderLists: "server", root: {} }] }), /built from containers keeps its lists in the app/);
  assert.match(p({ frames: [{ id: "a-l", renderLists: "server", of: "a" }] }), /set renderLists on screen "a"/);
  assert.match(p({ frames: [{ id: "a", renderLists: "edge" }] }), /must be one of client, server, not "edge"/);
  assert.equal(p({ frames: [{ id: "a", renderLists: "client", render: "spa" }] }), "");
  assert.ok(validateDesign(withLists("pantry", "home")).ok && !validateDesign(withLists("pantry", "home", { render: "spa" })).ok);
});

test("warnings: a server screen with no list, and a list with more rows than a server list shows", () => {
  assert.match(gen(withLists("pantry", "settings")).warnings.join("\n"), /screen "settings": renderLists is "server" but the screen has no list/);
  const m = gen(withLists("pantry", "home")).model;
  assert.deepEqual(serverListWarnings(m), []);
  const big = { ...m, lists: m.lists.map((l) => ({ ...l, rows: Array.from({ length: SERVER_ROWS + 1 }, () => l.rows[0]) })) };
  assert.match(serverListWarnings(big).join("\n"), /list "g-home-list" has 51 rows: drawn on the server it shows the first 50 and has no "load more"/);
});
