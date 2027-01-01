// The editor's Server section: security headers, and the websites that may call the API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { addOrigin, removeOrigin, serverOf, setAnySite, setOrigin, setSecurityHeaders } from "../packages/editor/src/ops/server.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/data.ts";

const d0 = () => pantry() as Design;
const files = (d: Design) => generate(d as never, { target: "one", pageSize: 2 }).files;
const SITE = "https://app.example.com";

test("security headers turn on and off, and off removes the block", () => {
  let d = setSecurityHeaders(d0(), true);
  assert.deepEqual(serverOf(d), { securityHeaders: true });
  assert.ok(files(d).has("routes/_middleware.ts"));
  d = setSecurityHeaders(d, false);
  assert.equal("server" in d, false);
  assert.ok(!files(d).has("routes/_middleware.ts"));
  assert.deepEqual(JSON.parse(JSON.stringify(d)), JSON.parse(JSON.stringify(d0())));
});

test("websites are added, changed and removed, and the API middleware follows", () => {
  let d = addOrigin(addOrigin(d0(), ` ${SITE} `), "http://localhost:5173");
  assert.deepEqual(serverOf(d).cors, [SITE, "http://localhost:5173"]);
  assert.match(files(d).get("routes/api/_middleware.ts")!, /ALLOWED = \["https:\/\/app\.example\.com", "http:\/\/localhost:5173"\]/);
  d = setOrigin(d, 1, "https://other.example");
  assert.deepEqual(serverOf(d).cors, [SITE, "https://other.example"]);
  d = removeOrigin(removeOrigin(d, 0), 0);
  assert.equal("server" in d, false, "no websites and no headers: the block is gone");
  assert.ok(!files(d).has("routes/api/_middleware.ts"));
});

test("any website is one click, and unticking it goes back to an empty list", () => {
  let d = setAnySite(setSecurityHeaders(d0(), true), true);
  assert.deepEqual(serverOf(d), { securityHeaders: true, cors: ["*"] });
  assert.match(files(d).get("routes/api/_middleware.ts")!, /ALLOWED = \["\*"\]/);
  d = setAnySite(d, false);
  assert.deepEqual(serverOf(d), { securityHeaders: true });
});

test("a bad website is refused with the reason, and the design is left as it was", () => {
  const d = addOrigin(d0(), SITE);
  const before = JSON.stringify(d);
  assert.throws(() => addOrigin(d, "app.example.com"), /website 2: "app\.example\.com" is not a web address/);
  assert.throws(() => addOrigin(d, SITE), /websites: a website is listed twice/);
  assert.throws(() => addOrigin(d, SITE + "/docs"), /must be just the site/);
  assert.throws(() => addOrigin(setAnySite(d, true), SITE), /stands alone/);
  assert.equal(JSON.stringify(d), before);
});
