// T4: the form runtime (runtime/forms). Source-level like tests/ui-a11y.test.ts; behaviour in a browser is
// covered by `one verify` (tests/validation.one.test.ts) and a browser walk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { root } from "./helpers/form-fixture.ts";
import { sha, uiShas } from "./helpers/golden.ts";

const one = join(root, "packages/screen2app/src/targets/one/runtime");
const src = (f: string) => readFileSync(join(one, f), "utf8");
const form = src("forms/ValidatedForm.tsx");

test("ValidField sets aria-invalid and keeps aria-describedby via TextField error", () => {
  assert.match(src("forms/ValidField.tsx"), /<TextField \{\.\.\.props\} error=\{valid\.errors\[props\.part\] \?\? props\.error\}/);
  assert.match(src("forms/ValidField.tsx"), /onBlur=\{\(\) => void valid\.blur\(props\.part/);
  const t = src("ui/TextField.tsx");
  assert.match(t, /aria-invalid=\{error \? true : undefined\}/);
  assert.match(t, /aria-describedby=\{hint \? `\$\{part\}-hint`/);
});

test("submit guarded while pending (inflight guard in FormScope, pending guard and aria-busy on the button)", () => {
  assert.match(form, /<FormScope onSubmit=\{onSubmit\}/);
  assert.match(src("ui/Form.tsx"), /if \(inflight\.current\) return false/);
  assert.match(src("ui/Button.tsx"), /if \(pending\.current\) return/);
  assert.match(src("ui/Button.tsx"), /aria-busy=\{submit && form\?\.busy/);
});

test("Idempotency-Key reused across a retry, new after success", () => {
  assert.match(form, /if \(sent\.current\?\.body !== body\) sent\.current = \{ body, key: newKey\(\) \}/);
  assert.match(form, /"idempotency-key": key/);
  assert.match(form, /await client\.request\([^\n]*\n\s*sent\.current = null;/, "the key is dropped only after a successful post");
});

test("values preserved on failure", () => {
  assert.doesNotMatch(form, /values\.current\s*=|setValue|reset\(/);
  assert.doesNotMatch(src("forms/useValidation.ts"), /values\.current\s*=/);
  assert.match(src("ui/Form.tsx"), /catch \{\s*setError\(errorText\);\s*return false;/, "FormScope keeps its values when a submit throws");
});

test("validation failure renders no send-error alert (errorText empty; own alert only on network failure)", () => {
  assert.match(form, /<FormScope onSubmit=\{onSubmit\} errorText="">/);
  assert.equal([...form.matchAll(/role="alert"/g)].length, 1);
  assert.match(form, /\{failed && <div role="alert"/);
  const invalid = form.slice(form.indexOf("validateAll"), form.indexOf("throw new Error(\"invalid input\")"));
  assert.doesNotMatch(invalid, /setFailed\(true\)/);
});

test("422 renders no send-error alert", () => {
  assert.match(form, /if \(fromServer\) \(valid\.setErrors\(fromServer\), showLoose\(fromServer\), focusFirst\(fields, fromServer\)\);\s*\n\s*else setFailed\(true\)/);
  assert.match(form, /e instanceof HttpError && e\.status === 422 \? tap\.take\(key\)/);
});

test("422 problem is mapped by part id", () => {
  assert.match(form, /valid\.setErrors\(fromServer\)/);
  assert.match(form, /data-part="\$\{f\}"\] input/);
  assert.match(src("forms/ValidField.tsx"), /valid\.errors\[props\.part\]/);
});

test("no console.log in the runtime/forms files; runtime/ui is unchanged (equals the recorded hashes)", () => {
  for (const f of readdirSync(join(one, "forms"))) assert.doesNotMatch(src(`forms/${f}`), /console\.log/, f);
  const recorded = uiShas();
  assert.ok(recorded.size > 30);
  for (const [f, want] of recorded) assert.equal(sha(src(`ui/${f}`)), want, f);
});
