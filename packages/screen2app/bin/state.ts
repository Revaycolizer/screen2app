// Resumable state (R3-A5). A finished output holds the marker as a FILE (the exact old bytes). While
// a run is unfinished the marker becomes a folder: `.screen2app/marker` + `.screen2app/state.json`.
// Done collapses it back, so a finished tree stays byte-identical to the no-progress output.
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MARKER, MARKER_TEXT } from "../src/core/write.ts";

export type State = { v: 1; inputHash: string; phases: Record<string, "done" | "failed">; error?: string };

const stateFile = (out: string) => join(out, MARKER, "state.json");
const PHASES = new Set(["validate", "generate", "init", "copy", "install", "build"]);

/** lstat: a symlink is never followed (it could point outside the output) */
const kind = (m: string): "none" | "file" | "dir" | "link" => {
  try { const s = lstatSync(m); return s.isSymbolicLink() ? "link" : s.isDirectory() ? "dir" : "file"; } catch { return "none"; }
};
const refuseLink = (m: string) => { if (kind(m) === "link") throw new Error(`refusing to use ${m}: it is a symlink`); };
const validPhases = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x) &&
  Object.entries(x).every(([k, v]) => PHASES.has(k) && (v === "done" || v === "failed"));

/** the saved state, or null (none, unreadable, or another version) */
export function readState(out: string): State | null {
  try {
    if (kind(join(out, MARKER)) !== "dir" || kind(stateFile(out)) !== "file") return null;
    const s = JSON.parse(readFileSync(stateFile(out), "utf8"));
    return s?.v === 1 && /^[0-9a-f]{64}$/.test(s.inputHash) && validPhases(s.phases) && (s.error === undefined || typeof s.error === "string") ? s : null;
  } catch { return null; }
}

/** write + rename: a crash leaves the old state, never half a file */
export function saveState(out: string, s: State): void {
  const tmp = stateFile(out) + ".tmp";
  writeFileSync(tmp, JSON.stringify(s) + "\n");
  renameSync(tmp, stateFile(out));
}

/** file marker -> folder marker + state (already a folder: only the state is rewritten) */
export function openState(out: string, s: State): void {
  const m = join(out, MARKER);
  refuseLink(m);
  if (kind(m) !== "dir") {
    rmSync(m, { force: true });
    mkdirSync(m);
    writeFileSync(join(m, "marker"), MARKER_TEXT);
  }
  saveState(out, s);
}

/** folder marker -> file marker (no-op when it is already the file) */
export function closeState(out: string): void {
  const m = join(out, MARKER);
  refuseLink(m);
  if (kind(m) !== "dir") return;
  writeFileSync(m + ".tmp", MARKER_TEXT);
  rmSync(m, { recursive: true, force: true });
  renameSync(m + ".tmp", m);
}

export const unfinished = (dir: string) => {
  const m = join(dir, MARKER);
  return kind(m) === "dir";
};

/** the saved state when this run may resume it: same input, copy finished, and the package.json on disk is the
 *  generated one (a hand-edited file would otherwise reach `npm install`); else null = start fresh */
export function resumable(out: string, inputHash: string, pkg: string | undefined): State | null {
  const s = readState(out);
  if (!s || s.inputHash !== inputHash || s.phases.copy !== "done") return null;
  try { return (existsSync(join(out, "package.json")) ? readFileSync(join(out, "package.json"), "utf8") : undefined) === pkg ? s : null; } catch { return null; }
}
