# Development

Bun is the primary tool and Node stays supported (`engines` in `package.json`).

| Bun | Node |
|---|---|
| `bun test ./tests/` | `node --test "tests/*.test.ts"` |
| `bun check` (`bun run typecheck`) | none (Node has no built-in type checker) |
| `bun fmt --check ...` (`bun run fmt:check`) | none |
| `bun audit` | `npm audit` (works only with an npm lock; untested) |
| `bun run example pantry` | `npm run example -- pantry` |

`npm test` needs Bun. Node users run `npm run test:node`.

## Notes

- Tests are `node:test` files and run under both `bun test` and `node --test`.
- `scripts/example.sh` picks the CLI runtime. `S2A_RUNTIME=node` or `bun` wins; any other value prints
  a message on stderr and exits 2. When unset, it uses Bun if launched by `bun run` (Bun sets
  `npm_config_user_agent` to `bun/<version> ...`), else Node. So `bun run quickstart` and
  `bun run example` run on Bun, `npm run ...` on Node. The generated files are identical either way.
- `S2A_SKIP_BROWSER=1` skips the browser scroll test.
- Bun 1.4.5 does not read `[test] timeout` from `bunfig.toml`. The slow quickstart test sets its own
  timeout; on a slow machine use `bun test ./tests/ --timeout <ms>`.
- No script is named `check` or `fmt`: Bun runs a script of that name instead of its built-in command.
  The scripts are `typecheck` and `fmt:check`.
- `bun check` also covers the form templates: the two modules the generator emits into an app
  (`net.ts`, `validation/config.ts`) have type-only stubs in `tests/typestubs`, found through `rootDirs`.
  Nothing is excluded.
- `bun fmt` is not run over the whole repository. Many files would change, and dozens would pass
  100 lines (for example `examples/*/design.json`); the counts drift as files change, so measure them
  with `bun fmt --check .`. `fmt:check` covers only the config files: `package.json`, `tsconfig.json`,
  `bunfig.toml` and `.github`. `bunfig.toml` sets `[fmt] printWidth = 100`.

## Lint

Bun 1.4.5 has no `bun lint`; when it ships the project will use it. No other linter is added.

## Not verified

The CI workflow has not run on GitHub yet. Node 22.18 and Node 24 are not yet tested by hand or in CI.
