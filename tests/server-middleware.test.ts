// The server block: security headers on every answer, and which other websites may call the API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { serverProblems, originProblem } from "../packages/screen2app/src/core/server.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { corsHeaders, preflightStatus, SECURITY_HEADERS } from "../packages/screen2app/src/targets/one/runtime/server/policy.ts";
import { emitServer, serverWarnings } from "../packages/screen2app/src/targets/one/serverfiles.ts";
import { pantry } from "./helpers/data.ts";

const SITE = "https://app.example.com";
const design = (server?: unknown) => ({ ...pantry(), ...(server ? { server } : {}) });
const gen = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 });

test("a design with no server block generates no middleware and no policy", () => {
  const { files, warnings } = gen(design());
  assert.ok(![...files.keys()].some((k) => k.includes("_middleware") || k.startsWith("server/")));
  assert.deepEqual(warnings, []);
});

test("security headers: a root middleware that sets each header, and the policy it uses", () => {
  const { files } = gen(design({ securityHeaders: true }));
  const m = files.get("routes/_middleware.ts")!;
  assert.match(m, /createMiddleware\(async \(\{ next \}\) => \{/);
  assert.match(m, /import \{ SECURITY_HEADERS \} from "\.\.\/server\/policy\.ts";/);
  assert.ok(!files.has("routes/api/_middleware.ts"), "no CORS was asked for");
  assert.match(files.get("server/policy.ts")!, /"X-Content-Type-Options": "nosniff"/);
  assert.deepEqual(Object.keys(SECURITY_HEADERS).sort(), ["Permissions-Policy", "Referrer-Policy", "X-Content-Type-Options", "X-Frame-Options"]);
});

test("CORS: an API middleware with the listed sites, and a preflight that carries its own headers", () => {
  const { files } = gen(design({ cors: [SITE, "http://localhost:5173"] }));
  const m = files.get("routes/api/_middleware.ts")!;
  assert.match(m, /const ALLOWED = \["https:\/\/app\.example\.com", "http:\/\/localhost:5173"\];/);
  assert.match(m, /status: preflightStatus\(origin, ALLOWED\), headers: corsHeaders\(origin, ALLOWED\)/, "setResponseHeaders does not reach a response built in a middleware");
  assert.ok(!files.has("routes/_middleware.ts"), "no security headers were asked for");
});

test("CORS with no API routes (no list, no form) writes nothing and says why", () => {
  const m = { title: "T", lists: [], screens: [{ form: undefined }], server: { cors: [SITE] } } as never;
  assert.equal(emitServer(m).size, 0);
  assert.match(serverWarnings(m).join("\n"), /server\.cors: the app has no API routes/);
  assert.deepEqual(serverWarnings({ ...(m as object), lists: [{}] } as never), [], "a list is an API route");
  assert.equal(emitServer({ ...(m as object), server: { securityHeaders: true, cors: [SITE] } } as never).has("routes/_middleware.ts"), true, "the security headers do not need an API");
});

test("corsHeaders names an allowed site only, always varies on the origin, and * is any site", () => {
  assert.equal(corsHeaders(SITE, [SITE])["Access-Control-Allow-Origin"], SITE);
  assert.equal(corsHeaders(SITE, [SITE]).Vary, "Origin");
  assert.deepEqual(corsHeaders("https://evil.example", [SITE]), { Vary: "Origin" });
  assert.deepEqual(corsHeaders(null, [SITE]), { Vary: "Origin" });
  assert.equal(corsHeaders("https://any.example", ["*"])["Access-Control-Allow-Origin"], "*");
  assert.equal("Vary" in corsHeaders("https://any.example", ["*"]), false);
  assert.match(corsHeaders(SITE, [SITE])["Access-Control-Allow-Headers"], /Idempotency-Key/);
});

test("a preflight is 204 for an allowed site and 403 for any other or none", () => {
  assert.deepEqual([preflightStatus(SITE, [SITE]), preflightStatus("https://evil.example", [SITE]), preflightStatus(null, [SITE]), preflightStatus("https://x.example", ["*"])], [204, 403, 403, 204]);
});

test("the checker names each problem", () => {
  const p = (s: unknown) => serverProblems(s).join("\n");
  assert.match(p({ securityHeaders: false }), /must be true or left out/);
  assert.match(p({ cors: [] }), /a list of 1 to 10 websites/);
  assert.match(p({ cors: ["app.example.com"] }), /is not a web address/);
  assert.match(p({ cors: ["ftp://a.example"] }), /must start with https:\/\/ or http:\/\//);
  assert.match(p({ cors: [SITE + "/"] }), /must be just the site, like https:\/\/app\.example\.com/);
  assert.match(p({ cors: [SITE, SITE] }), /listed twice/);
  assert.match(p({ cors: ["*", SITE] }), /"\*" \(any website\) stands alone/);
  assert.equal(p({ securityHeaders: true, cors: ["*"] }), "");
  assert.equal(originProblem(5), "must be text");
  assert.ok(validateDesign(design({ cors: [SITE] })).ok && !validateDesign(design({ cors: ["nope"] })).ok);
});
