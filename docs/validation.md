# Validating form fields

A `textField` in a design can carry an `x-validate` object. The generator turns it into
`validation/config.ts` and the screen checks the field before it moves on. Only a `textField`
may carry `x-validate`. A JSON Schema, `schemas/design.schema.json`, describes the whole design so an editor
can check it while you type.

## Builtin keywords

| keyword | type | meaning | message key |
|---|---|---|---|
| `required` | boolean | the value must be present | `required` |
| `type` | `"number"`, `"integer"`, `"string"` | plain decimal text only for numbers (no `1e3`, `0x10`) | `type` |
| `minLength` / `maxLength` | integer >= 0 | length in characters (code points) | same name |
| `minimum` / `maximum` | number | compared as JS numbers | same name |
| `pattern` | string | a regular expression that must compile | `pattern` |
| `format` | `"date"` | a real calendar date `YYYY-MM-DD` | `format` |
| `enum` | array | one of the listed values | `enum` |
| `messages` | object of text | overrides the default text, one entry per keyword | |
| `server` | object | the same keywords (no `server` inside), merged over the rule on the server | |

Order of evaluation: `type`, `minLength`, `maxLength`, `minimum`, `maximum`, `pattern`, `format`, `enum`. The
first failure wins. An empty, whitespace-only, missing or null value is "absent": only `required` fails on it.
Default messages are English and include the limit; `messages` replaces them.

### Example 1: builtin keywords
File: `schemas/examples/builtin/design.json`.
```json
"x-validate": {
  "required": true, "type": "integer", "minimum": 1, "maximum": 20,
  "messages": { "minimum": "At least one seat" },
  "server": { "maximum": 8 }
}
```
The client accepts 1 to 20. The server applies `server` over it, so it accepts 1 to 8. A server
refusal comes back as a 422 `application/problem+json` body with `errors: { field: message }`, and the screen
shows each message under its field. A 422 is never retried.

### Example 2: a named Standard Schema
Files: `schemas/examples/standard-schema/design.json` and `schemas.ts`. The field names an entry:
```json
"x-validate": { "schema": "user.name", "serverSchema": "user.name.server",
                "examples": { "valid": "Amina", "invalid": ["", "A"] } }
```
`schemas.ts` default-exports a map from name to a Standard Schema object (here Zod). Generate with:
```
screen2app design.json --out app --target one --validator standard-schema \
  --schemas schemas.ts --deps zod@4.6.7
```
- `--validator builtin|standard-schema` picks the adapter (default `builtin`).
- `--schemas` is copied alone into the app, so it may import packages but not relative files.
- `--deps name@exact-version` lists the packages the schemas file imports; they are added to the app.
- A schema name cannot be mixed with builtin keywords. `examples` gives the generated tests sample input,
  because a name hides its rules. `serverSchema` (or an entry named `<name>.server`) wins on the server.
- Tested libraries: Zod 4.6.7, Valibot 1.6.0, ArkType 3.0.6. Older versions were not tested.

## What JSON Schema cannot check
The schema checks shape. The generator stays the authority, and it also refuses:
- a `pattern` with a nested quantifier such as `(a+)+` (it can run for minutes on long input);
- the part ids `__proto__`, `constructor` and `prototype`;
- a `schema` name that is not a key of the schemas file, and a link whose `to` names no screen;
- duplicate part ids, and duplicate frame ids.

Gaps in both directions, so a design can pass one and fail the other:
- schema accepts, generator refuses: `frame: "blank"` (only `phone` is drawn), duplicate ids, a `pattern`
  with a nested quantifier, a `schema` name missing from the schemas file, a link to no screen.
- schema refuses, generator accepts: a part with no `icon`, `variant` or `axis`, an unknown `variant`,
  `axis` or `transition`, `size: "3"` (a string), an action with no `transition`, and `kind: "badge"`
  (the schema lists 36 kinds, the generator knows 37; the generator draws `badge`).
- `pattern` is only tested as "compiles". The nested-quantifier refusal is a heuristic, so keep every
  pattern linear (no `(a+)+`, no overlapping alternations under `*` or `+`); see [limits](limits.md).
When they disagree, the generator's answer is the one that counts.

Known limits: cross-field rules need a Standard Schema `$form` entry; async checks need a library that supports
them (Zod, Valibot; ArkType is synchronous); no message localization beyond the design's `messages`;
builtin min/max compare as JS numbers, so do not use the value for money arithmetic.

## Editor setup
Pick one.
1. `$schema` key. Add `"$schema": "../../schemas/design.schema.json"` (a path relative to the design file)
   as the first key. The generator and Canvas ignore it.
2. VS Code: add this to your own settings (user or workspace) to map the example designs through `json.schemas`:
   `{ "fileMatch": ["examples/*/design.json"], "url": "./schemas/design.schema.json" }`.
3. JetBrains IDEs: Settings, Languages & Frameworks, Schemas and DTDs, JSON Schema Mappings. Add a mapping,
   choose `schemas/design.schema.json`, set the version to JSON Schema version 7, and add the file or a
   folder (for example `examples`). The schema's other files are found by relative `$ref`.
