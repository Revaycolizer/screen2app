// Every kind with a One version: it ships its own file only when a part asks for it, the screen uses it, and the rest are refused.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { ONE_KINDS } from "../packages/screen2app/src/core/source.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { oneFile } from "../packages/screen2app/src/targets/one/onefiles.ts";
import { pantry } from "./helpers/flow.ts";

const ITEM: Record<string, Record<string, unknown>> = {
  switch: { label: "Notify", checked: true },
  checkbox: { label: "Tick", checked: true },
  radio: { label: "Pick", checked: false },
  slider: { label: "Vol", value: 40 },
  button: { label: "Save" },
  textField: { label: "Name" },
  toolbar: { label: "", tabs: [{ label: "Add", icon: "add" }], variant: "filled" },
  accordion: { label: "", tabs: [{ label: "Shipping", icon: null, text: "Two days." }], selected: 0 },
};
const design = (kind: string, source?: string, extra: Record<string, unknown> = {}) => {
  const d = pantry();
  const f = d.frames.find((x) => x.id === "add") as { x: number; y: number };
  d.groups.push({ id: "g-probe", x: f.x + 16, y: f.y + 400, axis: "y", items: [{ id: "probe", kind, supporting: null, variant: "filled", icon: null, ...ITEM[kind], ...(source ? { source } : {}), ...extra }] });
  return d;
};
const files = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 }).files;
const onFiles = (f: Map<string, string>) => [...f.keys()].filter((k) => /^ui\/One/.test(k));
const UI = new URL("../packages/screen2app/src/targets/one/runtime/", import.meta.url);

test("each kind with a One version has its runtime file and a test design", () => {
  for (const k of ONE_KINDS) {
    assert.ok(existsSync(new URL(oneFile(k), UI)), `${k}: ${oneFile(k)} missing`);
    assert.ok(ITEM[k], `${k}: no test item`);
  }
});

test("source one ships that kind's file and the screen uses it; no source ships no One file", () => {
  for (const k of ONE_KINDS) {
    const one = files(design(k, "one"));
    assert.deepEqual(onFiles(one), [oneFile(k)], k);
    const name = oneFile(k).replace(/^ui\/|\.tsx$/g, "");
    assert.ok([...one].some(([p, v]) => p.startsWith("screens/") && v.includes(`<${name} `)), `${k}: no <${name}> in a screen`);
    assert.deepEqual(onFiles(files(design(k))), [], `${k} without source`);
  }
});

test("every runtime file the kit imports is shipped, so a design without radios still has Radio's hook", () => {
  const f = files(pantry());
  for (const [k, v] of f) for (const m of v.matchAll(/from "\.\/([A-Za-z]+\.tsx?)"/g)) if (k.startsWith("ui/")) assert.ok(f.has(`ui/${m[1]}`), `${k} imports ./${m[1]}, which is not shipped`);
});

test("One is refused for a validated text field and for kinds without a One control", () => {
  const v = validateDesign(design("textField", "one", { "x-validate": { required: true } }));
  assert.ok(!v.ok && v.problems.some((p) => /x-validate/.test(p)));
  for (const k of ["tabs", "select", "listItem", "linearProgress", "circularProgress", "dialog", "snackbar"]) {
    const d = design("button", "one"); const it = d.groups.at(-1)!.items[0]; it.kind = k;
    const r = validateDesign(d);
    assert.ok(!r.ok && r.problems.some((p) => p.includes(`no control for kind "${k}"`)), k);
  }
});
