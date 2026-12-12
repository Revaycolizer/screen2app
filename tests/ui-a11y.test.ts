// The runtime UI keeps its guards, ARIA wiring, modal behaviour and focus ring.
// Behaviour in a browser is covered by `one verify`; these pin the source so a regression fails fast.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";

const ui = new URL("../packages/screen2app/src/targets/one/runtime/ui/", import.meta.url);
const src = (f: string) => readFileSync(new URL(f, ui), "utf8");

test("submit is re-entrancy guarded in Form and Button; field wires aria-invalid and describedby", () => {
  assert.match(src("Form.tsx"), /if \(inflight\.current\) return false/);
  assert.match(src("Button.tsx"), /if \(pending\.current\) return/);
  const t = src("TextField.tsx");
  assert.match(t, /aria-invalid=\{error \? true : undefined\}/);
  assert.match(t, /aria-describedby=\{hint \? `\$\{part\}-hint`/);
  assert.match(t, /id=\{`\$\{part\}-hint`\}/);
});

test("the alert is a sibling of the button, not inside it", () => {
  const b = src("Button.tsx");
  assert.ok(b.indexOf("</button>") < b.indexOf('role="alert"'));
});

test("dialog and sheet are modal with focus management", () => {
  for (const f of ["Dialog.tsx", "Box.tsx"]) assert.match(src(f), /aria-modal/), assert.match(src(f), /useModal/);
  const m = src("useModal.ts");
  for (const re of [/Escape/, /e\.key !== "Tab"/, /\.focus\(\)/, /isConnected && before\?\.focus/]) assert.match(m, re);
});

test("focus ring comes from a theme token; Snackbar action dismisses", () => {
  const doc = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
  const css = generate(doc, { target: "one" }).files.get("theme/theme.css")!;
  assert.match(css, /--md-focus-ring: var\(--md-primary\)/);
  assert.match(css, /\[data-field\]:focus-within/);
  assert.match(css, /outline: 2px solid var\(--md-focus-ring\)/);
  assert.match(src("TextField.tsx") + src("SearchBar.tsx"), /data-field/);
  assert.match(src("Snackbar.tsx"), /onClick=\{\(\) => setShown\(false\)\}/);
});
