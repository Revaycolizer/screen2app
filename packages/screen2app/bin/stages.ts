// The two phases that run other programs: install (resilient, retried) and build/verify (local, once).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { realClock, type Clock } from "../../resilience/clock.ts";
import { installDeps, Interrupted, newBreaker, type Runner } from "../src/net/index.ts";
import type { Out, Progress } from "../../progress/index.ts";
import { netFlags, type Flags } from "./flags.ts";
import { dataSteps } from "./datastage.ts";
import { stage } from "./phases.ts";

export type Io = {
  stdout: Out & { isTTY?: boolean };
  stderr: Out & { isTTY?: boolean; columns?: number };
  env: Record<string, string | undefined>;
  runner: Runner;
  clock?: Clock;
  /** Ctrl-C: `requested()` is polled between steps, `signal` aborts a running child */
  interrupt: { requested: () => boolean; signal: AbortSignal };
};
export type Ctx = { f: Flags; io: Io; p: Progress; out: string; mark: (phase: string, ok: boolean, why?: string) => void; finished: (phase: string) => boolean };

export const checkInterrupt = (c: Ctx) => { if (c.io.interrupt.requested()) throw new Interrupted(); };

/** returns the extra "next" commands (when the install was left to the user) */
export async function installPhase(c: Ctx): Promise<string[]> {
  const { p, f, io, out } = c;
  if (!existsSync(join(out, "package.json"))) return p.skipped("install", "no dependencies"), [];
  if (f.bool.offline) return p.skipped("install", `offline: run npm install in ${out}`), [`cd ${out} && npm install`];
  if (c.finished("install") && existsSync(join(out, "node_modules"))) return p.skipped("install", "already installed by the last run"), [];
  const clock = io.clock ?? realClock;
  const n = netFlags(f);
  await stage(p, "install", "installing dependencies (npm install)", async () => {
    checkInterrupt(c);
    await installDeps(out, io.runner, {
      clock, breaker: newBreaker(clock), attempts: n.attempts, timeoutMs: n.installTimeoutMs, npm: io.env.S2A_NPM,
      baseDelayMs: io.env.S2A_RETRY_BASE_MS ? Number(io.env.S2A_RETRY_BASE_MS) : undefined,
      signal: io.interrupt.signal, onRetry: (r) => p.retry("install", r),
    });
  }, (ok, why) => c.mark("install", ok, why));
  return [];
}

export async function buildPhase(c: Ctx): Promise<void> {
  const { p, f, io, out } = c;
  const verb = f.bool.verify ? "verify" : f.bool.build ? "build" : null;
  if (!verb) return p.skipped("build", "not requested (use --build or --verify)");
  await stage(p, "build", `one ${verb}`, async () => {
    checkInterrupt(c);
    await dataSteps(c);
    const signal = AbortSignal.any([io.interrupt.signal, AbortSignal.timeout(900_000)]);
    const r = await io.runner(["one", verb], { cwd: out, timeoutMs: 900_000, signal });
    if (r.code !== 0) throw new Error(`one ${verb} failed (exit ${r.code}): ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
  }, (ok, why) => c.mark("build", ok, why));
}
