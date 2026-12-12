// Interactive mode: a live checklist redrawn in place (cursor-up + clear). The current step has a
// spinner, finished steps a tick, failed ones a cross. Colour only when `color` is set.
import { describe, headline, oneLine, type Out } from "./format.ts";
import type { RenderOptions } from "./render-plain.ts";
import type { Event } from "./types.ts";

const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
type Row = { phase: string; state: "run" | "ok" | "fail" | "skip"; text: string };
type Stream = Out & { columns?: number };

export function renderTty(stream: Stream, o: RenderOptions = {}) {
  const rows: Row[] = [];
  let frame = 0;
  let drawn = 0;
  const paint = (code: string, s: string) => (o.color ? `\x1b[${code}m${s}\x1b[0m` : s);
  const mark = (r: Row) =>
    r.state === "ok" ? paint("32", "✔") : r.state === "fail" ? paint("31", "✖") : r.state === "skip" ? paint("2", "-") : paint("36", FRAMES[frame % FRAMES.length]);
  const draw = () => {
    const width = (stream.columns || 100) - 3;
    const lines = rows.map((r) => `${mark(r)} ${r.phase.padEnd(9)} ${`${r.text}`.slice(0, Math.max(10, width - 12))}`);
    stream.write((drawn ? `\x1b[${drawn}A\x1b[J` : "") + lines.join("\n") + (lines.length ? "\n" : ""));
    drawn = lines.length;
  };
  const row = (e: Event): Row => {
    let r = rows.find((x) => x.phase === e.phase);
    if (!r) rows.push((r = { phase: e.phase, state: "run", text: "" }));
    return r;
  };
  const on = (e: Event) => {
    if (e.phase === "done") {
      draw();
      stream.write(paint("1", `done: ${describe(e)}`) + "\n");
      headline(e, o.out ?? stream);
      return;
    }
    const r = row(e);
    r.text = describe(e);
    r.state = e.kind === "success" ? "ok" : e.kind === "failed" ? "fail" : e.kind === "skipped" ? "skip" : "run";
    draw();
    if (e.kind === "failed") stream.write(`  ${paint("31", "what to do:")} ${oneLine(e.hint ?? "")}\n`);
  };
  /** advances the spinner; call from a timer while the run is live */
  const tick = () => {
    frame++;
    if (rows.some((r) => r.state === "run")) draw();
  };
  return Object.assign(on, { tick });
}
