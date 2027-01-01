// parse a design, pick a target, get files in memory. No disk access here: this is the part an app window runs.
import { assets, pkg } from "./assets/source.ts";
import { parseDesign } from "./core/parse.ts";
import type { Model } from "./core/model.ts";
import { finalize } from "./core/finalize.ts";
import { getTarget, registerTarget, type FileMap, type GenerateOptions } from "./core/target.ts";
import { oneTarget } from "./targets/one/index.ts";

registerTarget(oneTarget);

/** UI copy shipped as data (labels/en.json); pass `labels` to translate or rename */
export const defaultLabels = (): Record<string, string> =>
  JSON.parse(assets.text(pkg("screen2app/labels/en.json")));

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
