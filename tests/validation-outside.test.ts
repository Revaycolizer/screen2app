// The package works as a standalone copy: no repo siblings, no imports of the generator, designs or resilience.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const src = new URL("../packages/validation/", import.meta.url).pathname;
const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "val-x-"));
cpSync(src, join(dir, "validation"), { recursive: true });
after(() => rmSync(dir, { recursive: true, force: true }));

test("package has zero imports of screen2app, designs/, resilience or any bare module", () => {
  for (const f of readdirSync(src).filter((n) => n.endsWith(".ts"))) {
    const imports = [...readFileSync(join(src, f), "utf8").matchAll(/(?:from|import)\s+["']([^"']+)["']/g)].map((m) => m[1]);
    for (const i of imports) {
      assert.ok(i.startsWith("./") || i.startsWith("node:"), `${f} imports ${i}`);
      assert.doesNotMatch(i, /screen2app|designs|resilience/, `${f} imports ${i}`);
    }
  }
});

test("a copy outside the repo runs one builtin and one standard schema validation", async () => {
  const lib = await import(pathToFileURL(join(dir, "validation", "index.ts")).href);
  const b = await lib.check(lib.createBuiltin({ amt: { required: true, type: "number" } }), { amt: "x" });
  assert.deepEqual(b, { ok: false, errors: { amt: "Enter a number" } });
  const zod = (await import("./schemas/zod.ts")).default;
  const s = lib.fromStandardSchemas(zod, { n: "expense.note" });
  assert.equal((await s.validate({ n: "x".repeat(81) })).errors.n, "At most 80 characters");
  assert.equal((await s.validate({ n: "ok" })).ok, true);
});
