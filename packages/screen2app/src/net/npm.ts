// `npm install` in the output folder, as a resilient step. The runner is injected (tests use a fake).
// npm's own retries are off (--fetch-retries=0): this layer is the only one, so the wait is visible.
import type { Breaker } from "../../../resilience/breaker.ts";
import type { Clock } from "../../../resilience/clock.ts";
import { classifyNpm } from "./classify.ts";
import { runStep, type StepOptions } from "./step.ts";

export type Runner = (cmd: string[], o: { cwd: string; timeoutMs: number; signal: AbortSignal }) => Promise<{ code: number; stderr: string; stdout?: string }>;
export const NPM_ARGS = ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--fetch-retries=0"];

export type InstallOptions = {
  breaker: Breaker; clock: Clock; offline?: boolean; attempts?: number; timeoutMs?: number;
  baseDelayMs?: number; maxDelayMs?: number; npm?: string; random?: () => number; signal?: AbortSignal;
  onRetry?: StepOptions["onRetry"];
};

export async function installDeps(out: string, runner: Runner, o: InstallOptions): Promise<{ skipped?: "offline"; attempts: number }> {
  if (o.offline) return { skipped: "offline", attempts: 0 };
  const timeoutMs = o.timeoutMs ?? 120_000;
  let attempts = 0;
  await runStep("npm install", async (signal) => {
    attempts++;
    const r = await runner([o.npm ?? "npm", ...NPM_ARGS], { cwd: out, timeoutMs, signal });
    return r.code === 0 ? { value: true } : classifyNpm(r.code, r.stderr);
  }, {
    attempts: o.attempts ?? 5, baseDelayMs: o.baseDelayMs ?? 1000, maxDelayMs: o.maxDelayMs ?? 30_000, timeoutMs,
    breaker: o.breaker, clock: o.clock, random: o.random, signal: o.signal, onRetry: o.onRetry,
  });
  return { attempts };
}
