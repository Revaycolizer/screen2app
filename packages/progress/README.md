# @screen2app/progress

Phase progress for command line tools: an event emitter plus three renderers. No dependencies, nothing
from the generator; copy the folder anywhere that runs the Node in `engines` (`^22.18.0 || >=24`; TypeScript files, `.ts` imports).

```ts
import { createProgress, attach, pickMode, colorEnabled } from "@screen2app/progress";

const p = createProgress({ phases: ["fetch", "build", "done"] });   // default: the generator's phases
const mode = pickMode({ isTTY: process.stderr.isTTY, json: false, plain: false });
const r = attach(p, process.stderr, { mode, quiet: false, color: colorEnabled(process.env, process.stderr.isTTY), out: process.stdout });
const spin = r.tick && setInterval(r.tick, 100);          // optional: animates the TTY spinner

p.start("fetch", "downloading fonts");
p.progress("fetch", { count: 3, total: 10 });
p.retry("fetch", { attempt: 2, of: 5, delayMs: 4000, cause: "ECONNRESET" });   // "retrying in 4s (attempt 2 of 5)"
p.success("fetch");                      // or p.failed("fetch", { cause, hint }) / p.skipped("build", "offline")
p.done({ files: 84, lines: 2856, ms: 1200, next: ["cd app", "one dev"] }, "headline for stdout");
```

## Rules the emitter enforces
A phase starts before it succeeds or fails; phases go forward only; one phase runs at a time; nothing is
emitted after `done` or after `failed` (a second `failed` throws). `skipped` needs no `start`.
`done` is always the last phase; its event is `{phase:"done", kind:"success", summary}`.

## Renderers
| mode | output | notes |
|---|---|---|
| tty | live checklist redrawn in place; spinner on the running step, tick on finished, cross on failed | colour only with `color`; width from `stream.columns` |
| plain | `HH:MM:SS.mmm phase kind text`, one line per event, never a control code | time is since the run started (deterministic) |
| json | one JSON object per line (newline-delimited) | `quiet` is ignored; the summary is the `done` event |

`--quiet` (tty/plain): only `failed` events and the headline. The headline (`done` message) goes to `opts.out`
in tty/plain and is NOT printed in json mode. NO_COLOR (any non-empty value) turns colour off: `colorEnabled`.
Text that comes from another tool is flattened to one line with control characters removed (200 chars max).

## JSON event schema (v 1)
`{v:1, t, phase, kind, elapsedMs?, message?, count?, total?, attempt?, of?, delayMs?, cause?, hint?, summary?}`
- `t`: ms since the emitter was created; `elapsedMs`: ms since the phase started (done: whole run)
- `kind`: `start | progress | success | failed | skipped | retry`
- `retry`: `attempt` is the attempt about to run, `of` the limit, `delayMs` the wait
- `failed`: `cause` says what went wrong, `hint` what to do; it is the last event of the run
- `summary` (only on `done`): `{files, lines?, ms, next: string[]}`; `next` are commands to run in order

Tests: `tests/progress-*.test.ts` (events, three renderers with a fake TTY, JSON schema, standalone copy).
