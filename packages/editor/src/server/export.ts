import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { generate, getMergeAdapter, mergeTrees, readComponentFiles, writeOutput } from "../../../screen2app/src/index.ts";
import { MARKER } from "../../../screen2app/src/core/write.ts";
import { applyTree } from "../../../screen2app/src/merge/apply.ts";
import { readTree } from "../../../screen2app/src/merge/index.ts";
import { nativeExtra } from "../../../screen2app/bin/nativeflags.ts";
import type { Flags } from "../../../screen2app/bin/flags.ts";

export type ExportOptions = {
  name: string;
  pageSize?: number;
  fontCss?: string;
  iconFontCss?: string;
  iconFontFamily?: string;
  native?: { appName?: string; androidId?: string } | null;
};
export type ExportResult = { mode: "created" | "merged"; out: string; files: number; conflicts: string[]; warnings: string[] };

const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;

/** the same flags the CLI would parse, so the editor and `--native android` share one validator */
const flagsFor = (n: ExportOptions["native"]): Flags => ({
  val: n ? { native: "android", ...(n.appName ? { "app-name": n.appName } : {}), ...(n.androidId ? { "android-id": n.androidId } : {}) } : {},
  bool: {},
  rest: [],
});

/** Generate the One app into `<root>/<name>`, byte-for-byte what the CLI writes for the same design and options.
 *  Over a folder this tool made, merge instead of replacing: hand edits stay, the design's changes arrive. */
export function exportDesign(design: unknown, root: string, o: ExportOptions, designFile?: string): ExportResult {
  if (!NAME.test(o.name)) throw new Error("the folder name may use letters, digits, dot, dash and underscore");
  const out = join(resolve(root), o.name);
  const g = generate(design, {
    target: "one", pageSize: o.pageSize, fontCss: o.fontCss, iconFontCss: o.iconFontCss, iconFontFamily: o.iconFontFamily,
    extra: { ...(designFile ? { components: readComponentFiles(designFile) } : {}), ...nativeExtra(flagsFor(o.native), design) },
  });
  const base = out + ".base";
  if (!(existsSync(join(out, MARKER)) && existsSync(base))) {
    writeOutput(g.files, out, base);
    return { mode: "created", out, files: g.files.size, conflicts: [], warnings: g.warnings };
  }
  const next = out + ".next";
  writeOutput(g.files, next, next + ".base", true);
  const [b, ours, theirs] = [base, out, next].map((d) => readTree(d));
  const r = mergeTrees(b, ours, theirs, getMergeAdapter("one"));
  applyTree(out, r.files, [...b.keys(), ...ours.keys()].filter((p) => !r.files.has(p)));
  rmSync(base, { recursive: true, force: true });
  renameSync(next, base);
  rmSync(next + ".base", { recursive: true, force: true });
  return { mode: "merged", out, files: r.files.size, conflicts: r.conflicted, warnings: g.warnings };
}

export const listExports = (root: string): string[] =>
  readdirSync(resolve(root), { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(resolve(root), e.name, MARKER))).map((e) => e.name);
