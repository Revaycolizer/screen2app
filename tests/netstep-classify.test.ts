// Samples are the real stderr of npm 12.2.2, the first lines verbatim.
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyNpm } from "../packages/screen2app/src/net/index.ts";

const refused = `npm error code ECONNREFUSED
npm error syscall connect
npm error errno ECONNREFUSED
npm error FetchError: request to http://127.0.0.1:1/zod failed, reason: connect ECONNREFUSED 127.0.0.1:1
npm error A complete log of this run can be found in: /x/debug-0.log`;
const notFound = `npm error code E404
npm error 404 Not Found - GET https://registry.npmjs.org/s2a-no-such-pkg-zz9 - Not found
npm error 404  The requested resource 's2a-no-such-pkg-zz9@1.0.0' could not be found or you do not have permission to access it.`;
const code = (c: string, line = "x") => `npm error code ${c}\nnpm error ${line}`;

test("E404 is permanent, with the cause and a hint", () => {
  const c = classifyNpm(1, notFound);
  assert.equal(c.kind, "permanent");
  assert.equal(c.code, "E404");
  assert.match(c.cause, /^E404: 404 Not Found - GET .*s2a-no-such-pkg-zz9/);
  assert.match(c.hint, /package name/);
});

test("ETARGET, EINTEGRITY, ERESOLVE, E401, E403, EACCES are permanent", () => {
  for (const k of ["ETARGET", "EINTEGRITY", "ERESOLVE", "E401", "E403", "EACCES", "EJSONPARSE"]) assert.equal(classifyNpm(1, code(k)).kind, "permanent", k);
});

test("ECONNREFUSED (real sample), ETIMEDOUT, ECONNRESET, EAI_AGAIN, E503, E429 are transient", () => {
  const r = classifyNpm(1, refused);
  assert.equal(r.kind, "transient");
  assert.match(r.cause, /^ECONNREFUSED: FetchError: request to http:\/\/127\.0\.0\.1:1\/zod failed/);
  for (const k of ["ETIMEDOUT", "ECONNRESET", "EAI_AGAIN", "ENOTFOUND", "E500", "E502", "E503", "E504", "E429"]) assert.equal(classifyNpm(1, code(k)).kind, "transient", k);
  assert.equal(classifyNpm(1, "npm error network socket hang up").kind, "transient");
});

test("npm warn lines (e.g. the unsupported-Node warning) never become the cause", () => {
  const c = classifyNpm(1, "npm warn cli npm v12.2.2 does not support Node.js v25.2.1.\n" + notFound);
  assert.match(c.cause, /^E404: 404 Not Found/);
});

test("an unknown code, or no code at all, is permanent (never hammer)", () => {
  assert.equal(classifyNpm(1, code("EWHATEVER")).kind, "permanent");
  const c = classifyNpm(7, "");
  assert.equal(c.kind, "permanent");
  assert.match(c.cause, /exited with code 7/);
});
