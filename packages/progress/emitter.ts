// The event emitter. It checks the order of calls, so a renderer never sees an impossible stream:
// a phase starts before it ends, phases go forward only, nothing follows `done` or `failed`.
import { DEFAULT_PHASES, type Clock, type Event, type Kind, type Phase, type Summary } from "./types.ts";

export type Progress = ReturnType<typeof createProgress>;
type Extra = Partial<Omit<Event, "v" | "t" | "phase" | "kind">>;

export function createProgress(o: { clock?: Clock; phases?: readonly string[] } = {}) {
  const clock = o.clock ?? { now: () => performance.now() };
  const phases = [...(o.phases ?? DEFAULT_PHASES)];
  if (phases[phases.length - 1] !== "done") phases.push("done");
  const t0 = clock.now();
  const log: Event[] = [];
  const listeners = new Set<(e: Event) => void>();
  let open: Phase | null = null;
  let openedAt = 0;
  let last = -1;
  let ended: "done" | "failed" | null = null;

  const emit = (phase: Phase, kind: Kind, extra: Extra = {}) => {
    const e: Event = { v: 1, t: Math.round(clock.now() - t0), phase, kind, ...extra };
    log.push(e);
    for (const l of [...listeners]) l(e);
  };
  const live = (p: Phase) => {
    if (ended) throw new Error(`progress: ${p} after the run ${ended === "done" ? "is done" : "failed"}`);
  };
  const index = (p: Phase) => {
    const i = phases.indexOf(p);
    if (i < 0 || p === "done") throw new Error(`progress: unknown phase ${p}`);
    if (i <= last) throw new Error(`progress: ${p} is out of order`);
    return i;
  };
  const inside = (p: Phase) => {
    live(p);
    if (open !== p) throw new Error(`progress: ${p} is not running`);
  };
  const spent = () => Math.round(clock.now() - openedAt);

  return {
    start(p: Phase, label: string) {
      live(p);
      if (open) throw new Error(`progress: ${open} is still running`);
      last = index(p);
      open = p;
      openedAt = clock.now();
      emit(p, "start", { message: label });
    },
    progress(p: Phase, x: { count?: number; total?: number; message?: string }) {
      inside(p);
      emit(p, "progress", x);
    },
    retry(p: Phase, x: { attempt: number; of: number; delayMs: number; cause: string }) {
      inside(p);
      emit(p, "retry", x);
    },
    success(p: Phase, message?: string) {
      inside(p);
      open = null;
      emit(p, "success", { elapsedMs: spent(), ...(message ? { message } : {}) });
    },
    failed(p: Phase, x: { cause: string; hint: string }) {
      inside(p);
      open = null;
      ended = "failed";
      emit(p, "failed", { elapsedMs: spent(), ...x });
    },
    skipped(p: Phase, reason: string) {
      live(p);
      if (open) throw new Error(`progress: ${open} is still running`);
      last = index(p);
      emit(p, "skipped", { elapsedMs: 0, message: reason });
    },
    done(summary: Summary, message?: string) {
      live("done");
      if (open) throw new Error(`progress: ${open} is still running`);
      ended = "done";
      emit("done", "success", { elapsedMs: Math.round(clock.now() - t0), summary, ...(message ? { message } : {}) });
    },
    subscribe(fn: (e: Event) => void) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    events: (): Event[] => [...log],
  };
}
