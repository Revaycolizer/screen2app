# Architecture

```
design.json -> validate -> parse -> target.emit -> writer -> <out> and <out>.base
```

| step | where | job |
|---|---|---|
| validate | `packages/screen2app/src/core/validate.ts` | shape, unique ids, links; readable problems |
| parse | `src/core/parse.ts` | design -> neutral `Model` (screens, groups, lists, theme); geometry decides which parts sit on a screen |
| theme | `src/theme/` | seed colour -> light, dark and contrast palettes |
| target | `src/core/target.ts`, `src/targets/one/` | `Target { name, emit(model, options) }` returns a map of path -> text |
| writer | `src/core/write.ts` | sorted LF output, 100-line guard, `<out>.base` snapshot, marker file |
| merge | `src/merge/` | three-way merge by part id; the target supplies an adapter |

The core imports no target, React, One or runtime folder (`tests/boundaries.test.ts` checks it).

## Add a target

A target is a separate module that registers itself; the core is not edited.

```ts
import { generate, registerTarget } from "./packages/screen2app/src/index.ts";

registerTarget({ name: "json", description: "model dump", emit: (model) => new Map([["model.json", JSON.stringify(model.screens.map((s) => s.id))]]) });
const { files } = generate(designJson, { target: "json" });
```

The CLI knows only the targets the package registers (`one`).

## Entry points

- `generate(design, options)` returns `{ model, files }` without touching disk.
- `generateToDir(design, out, options)` writes `out` and `out.base`.
- `mergeText` and `mergeDirs` back the `merge` command.

## Standalone packages

Five folders under `packages/` import nothing from the generator and can be copied on their own:

| package | job |
|---|---|
| `resilience` | retry, circuit breaker, rate limit around `fetch` |
| `pagination` | cursor pager, React hook, mock backend |
| `validation` | validator interface, builtin and Standard Schema adapters, 422 helpers |
| `progress` | phase events and three renderers |
| `motion` | route transitions on View Transitions |

The One target copies `resilience`, `pagination` and `motion` into each app, and `validation` when a design has `x-validate`.
