// RFC 9457 helpers and the server-side rejectInvalid.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PROBLEM_TYPE, createBuiltin, parseProblem, problemBody, rejectInvalid } from "../packages/validation/index.ts";

const v = createBuiltin({ amt: { required: true, type: "number", minimum: 1 } });

test("problemBody has type, title, status 422, errors", () => {
  const b = problemBody({ amt: "Required" });
  assert.deepEqual([b.type, b.title, b.status, b.errors], ["about:blank", "Validation failed", 422, { amt: "Required" }]);
  assert.equal(typeof b.detail, "string");
});

test("parseProblem rejects wrong status / non-string values", () => {
  assert.deepEqual(parseProblem(problemBody({ a: "x" })), { a: "x" });
  assert.equal(parseProblem({ status: 400, errors: { a: "x" } }), null);
  assert.equal(parseProblem({ status: 422, errors: { a: 1 } }), null);
  assert.equal(parseProblem({ status: 422, errors: ["x"] }), null);
  assert.equal(parseProblem(null), null);
  assert.equal(parseProblem("422"), null);
});

test("rejectInvalid returns null for valid values", async () => {
  assert.equal(await rejectInvalid(v, { amt: "5" }), null);
});

test("rejectInvalid returns 422 with application/problem+json and per-field errors", async () => {
  const res = (await rejectInvalid(v, { amt: "-5" }))!;
  assert.equal(res.status, 422);
  assert.equal(res.headers.get("content-type"), PROBLEM_TYPE);
  assert.deepEqual(parseProblem(await res.json()), { amt: "Must be at least 1" });
  const raw = (await rejectInvalid(v, '{"amt":""}'))!;
  assert.equal(raw.status, 422, "raw JSON text is parsed");
});

test("garbage body gives 400 not 422", async () => {
  for (const body of ["{not json", "[1]", "null", 42, undefined]) {
    const res = (await rejectInvalid(v, body))!;
    assert.equal(res.status, 400, String(body));
    assert.equal(res.headers.get("content-type"), PROBLEM_TYPE);
  }
});
