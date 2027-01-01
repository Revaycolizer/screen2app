// Public API of screen2app: parse a Canvas design, pick a target, get files (or write them).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseDesign } from "./core/parse.ts";
import type { Model } from "./core/model.ts";
import { getTarget, registerTarget, targetNames, type FileMap, type GenerateOptions, type Target } from "./core/target.ts";
import { finalize, writeOutput, type WriteResult } from "./core/write.ts";
import { oneTarget } from "./targets/one/index.ts";

export { parseDesign, registerTarget, getTarget, targetNames, finalize, writeOutput };
export { readComponentFiles } from "./components-dir.ts";
export { mergeText, mergeDirs, mergeTrees } from "./merge/index.ts";
export type { Model, Target, FileMap, GenerateOptions, WriteResult };

registerTarget(oneTarget);

/** UI copy shipped as data (labels/en.json); pass `labels` to translate or rename */
export const defaultLabels = (): Record<string, string> =>
  JSON.parse(readFileSync(fileURLToPath(new URL("../labels/en.json", import.meta.url)), "utf8"));

export type Options = Partial<Omit<GenerateOptions, "labels">> & { target: string; labels?: Record<string, string> };

export function resolveOptions(o: Options): GenerateOptions {
  return {
    pageSize: o.pageSize ?? 20,
    iconFontCss: o.iconFontCss ?? null,
    iconFontFamily: o.iconFontFamily ?? null,
    fontCss: o.fontCss ?? null,
    labels: { ...defaultLabels(), ...(o.labels ?? {}) },
    extra: o.extra ?? {},
  };
}

/** design JSON (parsed) -> files for the target, deterministic and line-limited */
export function generate(design: unknown, options: Options): { model: Model; files: FileMap; warnings: string[] } {
  const model = parseDesign(design);
  const target = getTarget(options.target);
  const opts = resolveOptions(options);
  const files = finalize(target.emit(model, opts));
  return { model, files, warnings: target.warnings?.(model, opts) ?? [] };
}

/** generate and write to `out` (replaced), with the base snapshot in `<out>.base` */
export function generateToDir(design: unknown, out: string, options: Options): WriteResult & { model: Model; warnings: string[] } {
  const { model, files, warnings } = generate(design, options);
  return { ...writeOutput(files, out), model, warnings };
}

/** the merge adapter of a target (null = its files merge as plain text) */
export const getMergeAdapter = (target: string) => getTarget(target).mergeAdapter ?? null;
