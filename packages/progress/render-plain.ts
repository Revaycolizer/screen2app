// Plain mode for CI and pipes: one line per event, `HH:MM:SS.mmm phase kind text`, no control codes.
import { describe, headline, oneLine, stamp, type Out } from "./format.ts";
import type { Event } from "./types.ts";

export type RenderOptions = { quiet?: boolean; color?: boolean; out?: Out };

export function renderPlain(stream: Out, o: RenderOptions = {}): (e: Event) => void {
  return (e) => {
    if (!o.quiet || e.kind === "failed") {
      const hint = e.kind === "failed" && e.hint ? ` | what to do: ${oneLine(e.hint)}` : "";
      stream.write(`${stamp(e.t)} ${e.phase} ${e.kind} ${describe(e)}${hint}\n`);
    }
    headline(e, o.out ?? stream);
  };
}
