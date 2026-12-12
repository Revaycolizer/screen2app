// net.ts changes only for a validated design.
import { test } from "node:test";
import assert from "node:assert/strict";
import { netSha, sha } from "./helpers/golden.ts";
import { design, gen, withRules } from "./helpers/form-fixture.ts";

test("no validation: net.ts bytes unchanged (pantry, trailhead, ledger-no-validation)", () => {
  for (const name of ["pantry", "trailhead"]) {
    assert.equal(sha(gen(design(name)).files.get("net.ts")!), netSha(name), name);
  }
  const ledger = gen(design()).files.get("net.ts")!;
  assert.equal(sha(ledger.replace(/Ledger/g, "Pantry")), netSha("pantry"), "ledger net.ts is the pantry one with the name swapped");
  assert.doesNotMatch(ledger, /tap/);
});

test("validation: net.ts passes tap.fetch and exports tap", () => {
  const net = gen(withRules({ required: true })).files.get("net.ts")!;
  assert.match(net, /export const tap = createProblemTap\(\);/);
  assert.match(net, /configureClient\(\{ \.\.\.\{"timeoutMs":8000,[^\n]*\}, fetch: tap\.fetch \}\)/, "the --client tuning is kept");
  assert.match(net, /import \{ createProblemTap \} from "\.\/validation\/index\.ts"/);
  assert.match(net, /export function useBreaker/);
});

