// The Android text field: invalid style, keyboard type, accessibility and blur, through one override and one pure helper.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { fieldProps } from "../packages/screen2app/src/targets/one/runtime/native/lib/fieldProps.ts";
import { example, withNative } from "./helpers/native.ts";

const KEY = "ui/TextField.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const file = readFileSync(new URL("../packages/screen2app/src/targets/one/runtime/native/ui/TextField.replace.tsx", import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;
const base = { part: "email", supporting: "Hint", native: true };

test("native + error marks the input invalid, links the message and alerts", () => {
  const f = fieldProps({ ...base, error: "Required" });
  assert.equal(f.input["aria-invalid"], true);
  assert.equal(f.input["aria-errormessage"], "email-hint");
  assert.equal(f.input["aria-describedby"], f.hintId);
  assert.equal(f.hintId, "email-hint");
  assert.equal(f.hint, "Required");
  assert.equal(f.hintRole, "alert");
  assert.equal(f.box.borderColor, "var(--md-error)");
});

test("no error: no invalid flag, no alert, no border colour", () => {
  const f = fieldProps({ ...base, error: null });
  assert.ok(!("aria-invalid" in f.input));
  assert.equal(f.hintRole, undefined);
  assert.equal(f.box.borderColor, undefined);
});

test("not native: only what the web field sets today", () => {
  const f = fieldProps({ ...base, native: false, error: "Required", inputMode: "decimal" });
  assert.deepEqual(Object.keys(f.input).sort(), ["aria-describedby", "aria-invalid"]);
  assert.equal(f.hintRole, undefined);
  assert.equal(f.box.borderColor, undefined);
});

test("inputMode is copied when given and absent otherwise", () => {
  assert.equal(fieldProps({ ...base, error: null, inputMode: "decimal" }).input.inputMode, "decimal");
  assert.ok(!("inputMode" in fieldProps({ ...base, error: null }).input));
  assert.equal(fieldProps({ ...base, error: null }).input.enterKeyHint, "next");
});

test("the override is switched by the platform and changes a bounded part of the web file", () => {
  const text = override();
  assert.ok(text.includes('ONE_PLATFORM === "web"'));
  assert.ok(text.includes('from "../native/fieldProps.ts"'));
  const a = web.split("\n"), b = text.split("\n").slice(1);
  assert.ok(a.filter((l) => !b.includes(l)).length <= 25, "web lines changed");
  assert.ok(b.filter((l) => !a.includes(l)).length <= 25, "lines added");
});

test("flag-on tree carries the override, flag-off tree the web text", () => {
  assert.equal(withNative(example("pantry")).get(KEY), file);
  assert.equal(override(), file);
  assert.equal(withNative(example("pantry"), null).get(KEY), web);
});

test("blur is forwarded unguarded and the helper never sets it", () => {
  const lines = override().split("\n");
  const open = lines.findIndex((l) => l.includes("<input"));
  const close = lines.findIndex((l, i) => i > open && l.includes("/>"));
  const hit = lines.slice(open, close).filter((l) => l.includes("onBlur={onBlur}"));
  assert.equal(hit.length, 1);
  assert.ok(!hit[0]!.includes("ONE_PLATFORM"));
  assert.ok(!("onBlur" in fieldProps({ ...base, native: false, error: null }).input));
});

test("native: the last field says done, the others next", () => {
  assert.equal(fieldProps({ part: "a", native: true, last: true }).input.enterKeyHint, "done");
  assert.equal(fieldProps({ part: "a", native: true, last: false }).input.enterKeyHint, "next");
  assert.equal(fieldProps({ part: "a", native: true }).input.enterKeyHint, "next");
});

test("web gets no hint", () => {
  assert.ok(!("enterKeyHint" in fieldProps({ part: "a", native: false, last: true }).input));
});

test("a filled field shows the error on its indicator", () => {
  const line = override().split("\n").find((l) => l.includes("height: 2"));
  assert.ok(line, "indicator line");
  assert.ok(line.includes('box.borderColor ?? c("primary")'));
  assert.equal(fieldProps({ ...base, error: "Required" }).box.borderColor, "var(--md-error)");
  assert.equal(fieldProps({ ...base, error: null }).box.borderColor, undefined);
});

test("the override asks the field order whether this field is last", () => {
  const text = override();
  assert.ok(text.includes('import { lastField } from "../native/fieldorder.ts"'));
  assert.ok(text.includes("last: !web && !!lastField[part]"));
});
