# @screen2app/validation

Standalone form validation: one interface, a zero-dependency builtin adapter, a Standard Schema adapter and RFC 9457
422 helpers. No dependency on the generator, any design, or `packages/resilience` (tested by a copy outside the repo).

## Interface
```ts
type Values = Record<string, unknown>; type Errors = Record<string, string>;
interface Validator { validate(values: Values): { ok: boolean; errors: Errors } | Promise<{ ok: boolean; errors: Errors }> }
await check(validator, values)  // always a Promise<Result>; ok === (errors is empty); a throwing validator rejects
```

## Builtin adapter (x-validate keywords)
```ts
import { createBuiltin } from "@screen2app/validation";
const v = createBuiltin({ amt: { required: true, type: "number", minimum: 0.01, maximum: 99999999,
  messages: { minimum: "Enter an amount above 0" }, server: { maximum: 1000000 } } }, { side: "client" });
```
Keywords: required, type (number|integer|string), minLength, maxLength, minimum, maximum, pattern, format ("date"),
enum, messages, server{...} (merged over the rule when `side: "server"`). Evaluated in that order, first failure wins.
Empty, whitespace-only, undefined and null are "absent": only `required` fails. `type: number` accepts plain decimal
text only (no `1e3`, `0x10`, `Infinity`). `format: "date"` is a real calendar date `YYYY-MM-DD`. Lengths count
characters (code points). `pattern` is compiled once; an invalid regex throws at construction. Default English
messages interpolate the limit (`At least {minLength} characters`); `messages` overrides per keyword.

## Standard Schema adapter
```ts
import { fromStandardSchemas } from "@screen2app/validation";
fromStandardSchemas(schemas /* name -> schema */, { "amt-field": "expense.amount" }, { side: "server" });
```
Uses only `schema["~standard"].validate` (awaited, so async schemas work). `errors[field]` = first issue message.
On `side: "server"` a schema named `<name>.server` wins. Name `"$form"` = whole-values schema for cross-field rules:
issue `path[0]` selects the field, no path gives `_form`. An unknown name throws at construction.
Path segments may be a key or `{ key }`. Values must match the schema's input type (a missing key fails `z.string()`).

Tested at the versions pinned as devDependencies of the repository root (`package.json`), through the
same 8 cases per library (`tests/validation-{zod,valibot,arktype}.test.ts`, schemas in `tests/schemas/`):
- zod 4.6.7: a `~standard` getter, `vendor: "zod"`, `version: 1`
- valibot 1.6.0: `~standard = { version: 1, vendor: "valibot", validate }`
- arktype 3.0.6: `vendor: "arktype"`, `version: 1`, `validate`; spec at standardschema.dev
Other versions were not tested here; check each library's changelog before pinning lower.

## 422 problem+json (RFC 9457)
`problemBody(errors)` = `{type:"about:blank", title:"Validation failed", status:422, detail, errors:{field: message}}`,
content type `application/problem+json` (`PROBLEM_TYPE`). `rejectInvalid(validator, body)` (body = object or raw JSON text)
returns that 422 Response or `null` when valid; a non-object or unparsable body gives a 400 problem.
The 413 size cap (`maxBytes`, default 65536) applies to a string body only: an already-parsed object is not size-checked, so limit the
body size in the layer that parses it (the web server or framework) before you call `rejectInvalid`. Re-validate on the
server on EVERY request, including a replayed Idempotency-Key. `parseProblem(json)` is strict (status 422, string values).

Client side: `packages/resilience` never retries a 422 and the breaker never counts it (tests/validation-422-resilience),
but its `HttpError` carries only the status. `createProblemTap(fetch)` wraps the fetch you give `createClient`, stores
the field errors of a 422 under the request's `Idempotency-Key` (max 20, oldest dropped) and `take(key)` returns them once.

## Known limits (documented, not built)
- Cross-field rules only through a Standard Schema `$form` schema (the builtin is per field).
- Async checks only through Standard Schema libraries that support them (Zod, Valibot); ArkType validates synchronously.
- No message localization beyond the design's own `messages` text.
- Builtin min/maximum compare as JS numbers: fine for limits, but do not use the parsed value for money arithmetic.
- The tap keys on Idempotency-Key, so only non-GET requests (the resilience client adds the key) are captured.
