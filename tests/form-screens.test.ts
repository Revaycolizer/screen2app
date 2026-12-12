// Emit side: validated screens use ValidatedForm/ValidField, others are untouched; flow tests fill valid values first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gen, withRules } from "./helpers/form-fixture.ts";

const rules = { required: true, type: "number", minimum: 0.01, maximum: 99999999, messages: { minimum: "Enter an amount above 0" }, server: { maximum: 1000000 } };
const doc = () => withRules(rules, { "det-note": { maxLength: 80 }, "det-date": { format: "date" } });

test("validated screens import ValidatedForm/ValidField only where x-validate exists", () => {
  const { files } = gen(doc());
  const amount = files.get("screens/AddAmountScreen.tsx")!;
  assert.match(amount, /import \{ ValidatedForm \} from "\.\.\/forms\/ValidatedForm\.tsx"/);
  assert.match(amount, /import \{ ValidField \} from "\.\.\/forms\/ValidField\.tsx"/);
  assert.match(amount, /<ValidatedForm action=\{"\/api\/forms\/AddAmountScreen"\} fields=\{\["amt-field"\]\}/);
  assert.doesNotMatch(amount, /FormScope|import \{ TextField \}/);
  const invalid = files.get("screens/AddInvalidScreen.tsx")!;
  assert.match(invalid, /FormScope/);
  assert.doesNotMatch(invalid, /Valid(ated|Field)/);
  assert.ok(!files.get("screens/HomeScreen.tsx")!.includes("forms/"));
});

test("flow test for a validated form fills valid values first, incl. the opener's own form", () => {
  const flow = [...gen(doc()).files].filter(([k]) => /^tests\/flow/.test(k)).map(([, v]) => v).join("\n");
  assert.match(flow, /name: "Amount" \}\)\.fill\("1"\);\n\s+await app\.getByTestId\("amt-go"\)\.tap\(\)/);
  assert.match(flow, /name: "Note" \}\)\.fill\("ok"\)[\s\S]*name: "Date" \}\)\.fill\("2026-01-15"\)/);
});

test("generated tests/validation.one.test.ts: every rule has a test, files stay within 100 lines", () => {
  const { files } = gen(doc());
  const all = [...files].filter(([k]) => /^tests\/validation(\.\d+)?\.one\.test\.ts$/.test(k));
  assert.ok(all.length >= 1);
  for (const [k, v] of all) assert.ok(v.split("\n").length <= 100, k);
  const text = all.map(([, v]) => v).join("\n");
  for (const name of ["add amount: empty amount is rejected and the screen stays", "add amount: non-numeric amount is rejected", "add amount: amount below 0.01 is rejected",
    "add details: bad date is rejected", "add details: over-long note is rejected", "add amount: valid input continues",
    "add amount: server-only rule: 2000000 passes the client, 422 shows the message on the field and input kept"]) assert.ok(text.includes(`test("${name}"`), name);
});

test("x-validate on a screen without a submit button is a design error naming the part", () => {
  const d = withRules(rules);
  assert.doesNotThrow(() => gen(d));
  const bare = withRules({ required: true }, {});
  (bare.groups.flatMap((g) => g.items).find((i) => i.id === "amt-go") as Record<string, unknown>).kind = "text";
  assert.throws(() => gen(bare), /x-validate on amt-field: screen "add-amount" has no submit button/);
});
