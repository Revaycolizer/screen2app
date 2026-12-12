// Event model of @screen2app/progress. Plain data: safe to serialise (the JSON renderer prints it as is).

/** a phase name; the emitter enforces the order of the list it was created with */
export type Phase = string;

export type Kind = "start" | "progress" | "success" | "failed" | "skipped" | "retry";

export type Summary = {
  files: number;
  /** lines written; omitted by commands that write no lines (merge) */
  lines?: number;
  /** total run time in ms */
  ms: number;
  /** commands to run next, in order */
  next: string[];
};

export type Event = {
  /** schema version of this event shape */
  v: 1;
  /** ms since the emitter was created */
  t: number;
  phase: Phase;
  kind: Kind;
  /** success, failed, skipped, done: ms since the phase started */
  elapsedMs?: number;
  /** label (start), detail (progress), reason (skipped), headline (done) */
  message?: string;
  count?: number;
  total?: number;
  /** retry: the attempt that is about to run, and the attempt limit */
  attempt?: number;
  of?: number;
  delayMs?: number;
  /** failed, retry: what went wrong */
  cause?: string;
  /** failed: what to do about it */
  hint?: string;
  /** only on the final event (phase "done") */
  summary?: Summary;
};

export type Clock = { now(): number };

export const DEFAULT_PHASES = ["validate", "generate", "init", "copy", "install", "build", "done"] as const;
