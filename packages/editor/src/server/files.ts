import { readFileSync } from "node:fs";
import { readComponentFiles } from "../../../screen2app/src/components-dir.ts";
import { writeAtomic } from "../../../screen2app/src/merge/apply.ts";
import type { Design } from "../ops/types.ts";

/** the file must at least look like a design: the generator does the real validation */
export const isDesign = (v: unknown): v is Design =>
  !!v && typeof v === "object" && Array.isArray((v as Design).frames) && Array.isArray((v as Design).groups);

export function readDesign(path: string): { design?: Design; error?: string } {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  return isDesign(json) ? { design: json } : { error: "not a screen2app design: it needs a frames list and a groups list" };
}

/** two-space JSON with a final newline, written in one step so a crash never leaves half a file */
export function writeDesign(path: string, design: Design): void {
  writeAtomic(path, JSON.stringify(design, null, 2) + "\n");
}

/** the files in `components/` beside the design, so the editor can tell a declared component has its file (none when the folder is unreadable) */
export function componentFiles(design: string): string[] {
  try { return Object.keys(readComponentFiles(design)); } catch { return []; }
}
