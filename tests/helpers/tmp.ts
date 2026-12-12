// Temp dirs that are removed when the test process exits, pass or fail.
import { mkdtempSync, rmSync } from "node:fs";

const dirs: string[] = [];
process.on("exit", () => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

/** mkdtempSync that registers the new directory for removal at exit. */
export function mkTmp(prefix: string): string {
  const d = mkdtempSync(prefix);
  dirs.push(d);
  return d;
}
