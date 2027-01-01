// Web render modes: one for the app and one per screen, written as the route's file suffix and the config's default.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { renderProblems } from "../packages/screen2app/src/core/render.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { routeFile } from "../packages/screen2app/src/targets/one/project.ts";
import { pantry } from "./helpers/flow.ts";

type D = ReturnType<typeof pantry> & { renderMode?: string };
const design = (app?: string, per: Record<string, string> = {}): D => {
  const d = pantry() as D;
  if (app) d.renderMode = app;
  for (const f of d.frames) if (per[f.id as string]) f.render = per[f.id as string];
  return d;
};
const routes = (d: unknown) => [...generate(d as never, { target: "one", pageSize: 2 }).files.keys()].filter((k) => /^routes\/[^/]+\.tsx$/.test(k) && !k.includes("_layout")).sort();
const config = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 }).files.get("one.config.ts")!;

test("a design that sets no render mode generates exactly as before: plain route files and 'ssg'", () => {
  assert.deepEqual(routes(design()), ["routes/add.tsx", "routes/detail.tsx", "routes/index.tsx", "routes/settings.tsx"]);
  assert.match(config(design()), /web: \{ defaultRenderMode: 'ssg' \}/);
});

test("a screen's mode is the route file's suffix, and the URL is unchanged", () => {
  const d = design(undefined, { add: "ssr", settings: "spa" });
  assert.deepEqual(routes(d), ["routes/add+ssr.tsx", "routes/detail.tsx", "routes/index.tsx", "routes/settings+spa.tsx"]);
  const { files, model } = generate(d as never, { target: "one", pageSize: 2 });
  assert.deepEqual(model.screens.map((s) => s.route).sort(), ["/", "/add", "/detail", "/settings"]);
  assert.match(files.get("routes/add+ssr.tsx")!, /export \{ default \} from "\.\.\/screens\/AddScreen\.tsx";/);
});

test("the app's mode goes in the config, and a screen that asks for the same one needs no suffix", () => {
  const d = design("spa", { add: "spa", settings: "ssr" });
  assert.match(config(d), /defaultRenderMode: 'spa'/);
  assert.deepEqual(routes(d), ["routes/add.tsx", "routes/detail.tsx", "routes/index.tsx", "routes/settings+ssr.tsx"]);
  assert.match(config(design("ssr")), /defaultRenderMode: 'ssr'/);
});

test("the first screen (the home route) takes a suffix too", () => {
  const home = design() as D; const first = String((home.frames[0] as { id: string }).id);
  assert.ok(routes(design(undefined, { [first]: "spa" })).includes("routes/index+spa.tsx"));
  assert.equal(routeFile({ route: "/", render: "ssr" } as never), "routes/index+ssr.tsx");
  assert.equal(routeFile({ route: "/x", render: "ssr" } as never, "ssr"), "routes/x.tsx");
});

test("a native build keeps the same routes, and a web-only suffix does not touch the native layout or API routes", () => {
  const d = design(undefined, { add: "ssr" });
  const files = generate(d as never, { target: "one", pageSize: 2, extra: { native: { platform: "android" } } }).files;
  assert.ok(files.has("routes/add+ssr.tsx") && files.has("routes/_layout.native.tsx") && files.has("routes/_layout.web.tsx"));
  assert.ok([...files.keys()].some((k) => k.startsWith("routes/api/")));
});

test("the checker names a wrong mode, and refuses one on a Large layout", () => {
  const msg = (d: unknown) => { const r = validateDesign(d); return r.ok ? "" : r.problems.join("\n"); };
  assert.match(msg(design("static")), /renderMode: must be one of ssg, ssr, spa, not "static"/);
  assert.match(msg(design(undefined, { add: "edge" })), /\.render: must be one of/);
  const d = design() as D;
  d.frames.push({ id: "home-large", name: "x", of: "home", size: "large", x: 0, y: 1100, render: "spa" });
  assert.match(msg(d), /a Large layout follows its screen's route; set render on screen "home"/);
  assert.ok(validateDesign(design("ssr", { add: "spa" })).ok);
  assert.deepEqual(renderProblems({ frames: [] }), []);
});
