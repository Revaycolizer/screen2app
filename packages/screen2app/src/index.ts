// Public API of screen2app: parse a Canvas design, pick a target, get files (or write them).
import { parseDesign } from "./core/parse.ts";
import type { Model } from "./core/model.ts";
import { getTarget, registerTarget, targetNames, type FileMap, type GenerateOptions, type Target } from "./core/target.ts";
import { writeOutput, type WriteResult } from "./core/write.ts";
import { generate, resolveOptions, defaultLabels, type Options } from "./generate.ts";

export { parseDesign, registerTarget, getTarget, targetNames, writeOutput, generate, resolveOptions, defaultLabels };
export { finalize } from "./core/finalize.ts";
export type { Options };
export { readComponentFiles } from "./components-dir.ts";
export { mergeText, mergeDirs, mergeTrees } from "./merge/index.ts";
export type { Model, Target, FileMap, GenerateOptions, WriteResult };

/** generate and write to `out` (replaced), with the base snapshot in `<out>.base` */
export function generateToDir(design: unknown, out: string, options: Options): WriteResult & { model: Model; warnings: string[] } {
  const { model, files, warnings } = generate(design, options);
  return { ...writeOutput(files, out), model, warnings };
}

/** the merge adapter of a target (null = its files merge as plain text) */
export const getMergeAdapter = (target: string) => getTarget(target).mergeAdapter ?? null;
