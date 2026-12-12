// A phase = start, the work, success; any error becomes a `failed` event with cause and hint, and a
// CliError that carries the exit code. Ctrl-C is exit 130 and says how to resume.
import { CopyInterrupted } from "../src/core/writeasync.ts";
import { EXIT, Interrupted, StepError } from "../src/net/index.ts";
import type { Progress } from "../../progress/index.ts";

export class CliError extends Error {
  exit: number;
  constructor(message: string, exit: number) { super(message); this.exit = exit; }
}

export function explain(e: unknown): { cause: string; hint: string; exit: number } {
  if (e instanceof Interrupted || e instanceof CopyInterrupted) return { cause: "interrupted (Ctrl-C)", hint: "run the same command again: finished phases are skipped", exit: EXIT.interrupted };
  if (e instanceof StepError) return { cause: e.message, hint: e.hint, exit: e.exit };
  const cause = e instanceof Error ? e.message : String(e);
  return { cause, hint: e instanceof CliError ? "see the cause above" : "fix the design or the flags and run again", exit: e instanceof CliError ? e.exit : EXIT.usage };
}

export async function stage<T>(p: Progress, phase: string, label: string, fn: () => T | Promise<T>, after?: (ok: boolean, why?: string) => void): Promise<T> {
  p.start(phase, label);
  try {
    const v = await fn();
    p.success(phase);
    after?.(true);
    return v;
  } catch (e) {
    const x = explain(e);
    p.failed(phase, { cause: x.cause, hint: x.hint });
    after?.(false, x.cause);
    throw new CliError(x.cause, x.exit);
  }
}
