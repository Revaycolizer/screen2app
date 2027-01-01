// Deterministic output: sorted paths, LF endings, one trailing newline, a line limit. No disk: it runs in an app window too.
import type { FileMap } from "./target.ts";

export const MAX_LINES = 100;

/** normalises every file and fails if any is over the line limit */
export function finalize(files: FileMap, maxLines = MAX_LINES): FileMap {
  const out: FileMap = new Map();
  const over: string[] = [];
  for (const path of [...files.keys()].sort()) {
    if (path.startsWith("/") || path.split("/").includes("..")) throw new Error(`unsafe output path: ${path}`);
    const body = files.get(path)!.replace(/\r\n?/g, "\n").replace(/\n*$/, "\n");
    const lines = body.split("\n").length - 1;
    if (lines > maxLines) over.push(`${path} (${lines} lines)`);
    out.set(path, body);
  }
  if (over.length) throw new Error(`generated files over ${maxLines} lines:\n  ${over.join("\n  ")}`);
  return out;
}
