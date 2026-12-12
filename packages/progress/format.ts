// Text shared by the renderers. Everything that reaches a terminal goes through `oneLine`, so
// a message from another tool (npm stderr) can never carry a control code into the output.
import type { Event, Summary } from "./types.ts";

export type Out = { write(s: string): unknown };

/** control characters (ESC included) become spaces; runs of white space collapse; capped at 200 chars */
export const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\s]+/g, " ").trim().slice(0, 200);

export const dur = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

const p2 = (n: number, w = 2) => String(n).padStart(w, "0");
/** HH:MM:SS.mmm since the start of the run (deterministic: no wall clock) */
export const stamp = (ms: number) =>
  `${p2(Math.floor(ms / 3_600_000))}:${p2(Math.floor(ms / 60_000) % 60)}:${p2(Math.floor(ms / 1000) % 60)}.${p2(ms % 1000, 3)}`;

export const retryText = (e: Event) =>
  `retrying in ${Math.ceil((e.delayMs ?? 0) / 1000)}s (attempt ${e.attempt} of ${e.of})`;

export const summaryText = (s: Summary) =>
  `${s.files} files, ${s.lines === undefined ? "" : s.lines + " lines, "}${dur(s.ms)}` + (s.next.length ? `; next: ${s.next.join(" && ")}` : "");

/** the one-line description of an event, without time stamp or phase */
export function describe(e: Event): string {
  const at = e.elapsedMs ? ` (${dur(e.elapsedMs)})` : "";
  if (e.kind === "success" && e.summary) return oneLine(summaryText(e.summary));
  if (e.kind === "start") return oneLine(e.message ?? "");
  if (e.kind === "progress") return oneLine(e.message ?? `${e.count ?? 0}/${e.total ?? "?"}`);
  if (e.kind === "success") return oneLine(e.message ?? "ok") + at;
  if (e.kind === "skipped") return oneLine(e.message ?? "");
  if (e.kind === "retry") return `${retryText(e)}: ${oneLine(e.cause ?? "")}`;
  return `${oneLine(e.cause ?? "")}` + at;
}

/** the headline of the final event goes to `out` (stdout), whatever the mode */
export const headline = (e: Event, out: Out) => {
  if (e.summary && e.message) out.write(e.message + "\n");
};
