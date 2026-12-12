// @screen2app/progress: phase events + renderers. `attach(progress, stream, opts)` wires them together.
import type { Out } from "./format.ts";
import { renderJson } from "./render-json.ts";
import { renderPlain, type RenderOptions } from "./render-plain.ts";
import { renderTty } from "./render-tty.ts";
import type { Event } from "./types.ts";
import type { Progress } from "./emitter.ts";

export { createProgress, type Progress } from "./emitter.ts";
export { DEFAULT_PHASES, type Clock, type Event, type Kind, type Phase, type Summary } from "./types.ts";
export { dur, describe, retryText, type Out } from "./format.ts";
export type { RenderOptions };
export type Mode = "tty" | "plain" | "json";

/** --json wins over --plain; a TTY gets the live checklist; anything else gets plain lines */
export const pickMode = (o: { isTTY?: boolean; json?: boolean; plain?: boolean }): Mode =>
  o.json ? "json" : o.plain ? "plain" : o.isTTY ? "tty" : "plain";

/** NO_COLOR (any non-empty value) turns colour off; so does a stream that is not a TTY */
export const colorEnabled = (env: Record<string, string | undefined>, isTTY?: boolean) => !!isTTY && !env.NO_COLOR;

export function render(stream: Out, o: RenderOptions & { mode: Mode }): ((e: Event) => void) & { tick?: () => void } {
  if (o.mode === "json") return renderJson(stream);
  if (o.mode === "plain" || o.quiet) return renderPlain(stream, o);
  return renderTty(stream, o);
}

/** subscribes the renderer; returns the unsubscribe function (and the renderer, for `tick`) */
export function attach(p: Progress, stream: Out, o: RenderOptions & { mode: Mode }) {
  const r = render(stream, o);
  return { stop: p.subscribe(r), tick: r.tick };
}
