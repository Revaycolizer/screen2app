// A component of your own in the editor: insert it, set its props, see it drawn, and be told when its file is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { build } from "../packages/editor/src/client/build.ts";
import { customEntries } from "../packages/editor/src/client/catalog.ts";
import { words } from "../packages/editor/src/client/kinds.ts";
import { componentFor, namesOf, setCustomProp } from "../packages/editor/src/ops/custom.ts";
import { locate } from "../packages/editor/src/ops/find.ts";
import { insertItem } from "../packages/editor/src/ops/insert.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { sandbox } from "./helpers/editor-sandbox.ts";
import { pantry } from "./helpers/flow.ts";

const RATING = { props: { stars: { type: "number", default: 5 }, title: { type: "text" }, tint: { type: "color" }, live: { type: "boolean" }, mode: { type: "choice", options: ["star", "heart"], default: "star" } }, size: { w: 200, h: 48 } };
const base = () => ({ ...(pantry() as unknown as Design), components: { Rating: RATING } }) as Design;
const withRating = () => insertItem(base(), "custom:Rating", { frameId: "home" });

test("the design's components are listed, and a part finds its own declaration", () => {
  const { design, id } = withRating();
  assert.deepEqual(namesOf(design), ["Rating"]);
  assert.equal(componentFor(design, locate(design, id)!.item)?.name, "Rating");
  assert.equal(componentFor(design, design.groups[0].items[0]), null);
  assert.deepEqual(namesOf(pantry() as unknown as Design), []);
});

test("inserting one adds a part with no label and no props, and the design stays valid", () => {
  const { design, id } = withRating();
  const it = locate(design, id)!.item;
  assert.equal(it.kind, "custom:Rating");
  assert.equal(id, "rating");
  assert.equal(insertItem(design, "custom:RatingBar", { frameId: "home" }).id, "rating-bar");
  assert.equal(it.label, "");
  assert.equal(it.props, undefined);
  assert.ok(validateDesign(design).ok);
  assert.equal(words("custom:Rating"), "Rating");
});

test("the Insert menu lists the components under their own heading, and search narrows them", () => {
  assert.deepEqual(customEntries(["Rating", "Gauge"], "").map((e) => [e.kind, e.group]), [["custom:Rating", "Your components"], ["custom:Gauge", "Your components"]]);
  assert.deepEqual(customEntries(["Rating", "Gauge"], "gau").map((e) => e.kind), ["custom:Gauge"]);
  assert.deepEqual(customEntries([], ""), []);
});

test("a prop is set, replaced, put back to its default, and a wrong value is refused", () => {
  let { design: d, id } = withRating();
  d = setCustomProp(d, id, "stars", 3);
  d = setCustomProp(d, id, "title", "Quality");
  d = setCustomProp(d, id, "mode", "heart");
  assert.deepEqual(locate(d, id)!.item.props, { stars: 3, title: "Quality", mode: "heart" });
  assert.ok(validateDesign(d).ok);
  d = setCustomProp(d, id, "title", null);
  assert.deepEqual(locate(d, id)!.item.props, { stars: 3, mode: "heart" });
  d = setCustomProp(setCustomProp(d, id, "stars", null), id, "mode", null);
  assert.equal(locate(d, id)!.item.props, undefined, "nothing set: the props field goes away");
  assert.throws(() => setCustomProp(d, id, "stars", "many" as unknown as number), /must be a number/);
  assert.throws(() => setCustomProp(d, id, "tint", "red"), /colour/);
  assert.throws(() => setCustomProp(d, id, "mode", "moon"), /one of star, heart/);
  assert.throws(() => setCustomProp(d, id, "nope", 1), /no prop "nope"/);
  assert.throws(() => setCustomProp(d, d.groups[0].items[0].id, "stars", 1), /not a component of your own/);
});

test("a declared component with no file beside the design is a note, not a blocker", () => {
  const { design } = withRating();
  const missing = build(design, null, []);
  assert.ok(missing.model && missing.problems.length === 0);
  assert.match(missing.notes.join("\n"), /component "Rating": components\/Rating\.tsx is not beside the design/);
  assert.deepEqual(build(design, null, ["components/Rating.tsx"]).notes, []);
  assert.deepEqual(build(pantry() as unknown as Design, null, []).notes, []);
});

test("the server reports the files in components/ with the design, and again after a save", async () => {
  const s = sandbox();
  const list = async () => (await (await s.call("GET", "/api/design")).json()).componentFiles;
  assert.deepEqual(await list(), []);
  mkdirSync(join(s.dir, "components"));
  writeFileSync(join(s.dir, "components/Rating.tsx"), "export const Rating = () => null;");
  assert.deepEqual(await list(), ["components/Rating.tsx"]);
  const put = await (await s.call("PUT", "/api/design", { design: JSON.parse(readFileSync(s.file, "utf8")) })).json();
  assert.deepEqual(put.componentFiles, ["components/Rating.tsx"]);
});

test("Export uses the components folder beside the design", async () => {
  const s = sandbox();
  mkdirSync(join(s.dir, "components"));
  writeFileSync(join(s.dir, "components/Rating.tsx"), "export function Rating() { return null; }\n");
  const { design } = withRating();
  const r = await s.call("POST", "/api/export", { design, options: { name: "out-app" } });
  assert.equal(r.status, 200, await r.clone().text());
  assert.ok((await r.json()).files > 50);
  const bad = await sandbox().call("POST", "/api/export", { design, options: { name: "out-app" } });
  assert.equal(bad.status, 422);
  assert.match(JSON.stringify(await bad.json()), /components\/Rating\.tsx was not found beside the design/);
});
