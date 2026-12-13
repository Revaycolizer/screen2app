import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { compileDesign, root } from "./fixtures/schema/ajv.ts";

test("the design schema accepts native.dataUrl as a string and rejects other types", () => {
  const validate = compileDesign();
  const d = JSON.parse(readFileSync(join(root, "examples/pantry/design.json"), "utf8"));
  assert.equal(validate({ ...d, native: { dataUrl: "https://h" } }), true, JSON.stringify(validate.errors));
  assert.equal(validate({ ...d, native: { dataUrl: 5 } }), false);
  assert.equal(validate({ ...d, native: { dataUrl: "" } }), false);
});
