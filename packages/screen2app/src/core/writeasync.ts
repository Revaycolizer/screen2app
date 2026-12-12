// The copy as an async loop: same generator as writeOutput (same bytes), but the event loop turns
// after every file, so a SIGINT handler runs mid-copy and `onFile` can report progress.
import { writeSteps, type WriteResult, type WriteStep } from "./write.ts";
import type { FileMap } from "./target.ts";

export class CopyInterrupted extends Error {
  constructor() { super("interrupted"); this.name = "CopyInterrupted"; }
}

export type AsyncOptions = {
  onFile?: (s: WriteStep) => void | Promise<void>;
  /** true once Ctrl-C was seen; checked after every file */
  interrupted?: () => boolean;
  tick?: () => Promise<void>;
};

export async function writeOutputAsync(files: FileMap, out: string, base: string | undefined, force: boolean, o: AsyncOptions = {}): Promise<WriteResult> {
  const tick = o.tick ?? (() => new Promise<void>((r) => setImmediate(r)));
  const g = writeSteps(files, out, base, force);
  for (let r = g.next(); ; r = g.next()) {
    if (r.done) return r.value;
    await tick();
    await o.onFile?.(r.value);
    if (o.interrupted?.()) throw new CopyInterrupted();
  }
}
