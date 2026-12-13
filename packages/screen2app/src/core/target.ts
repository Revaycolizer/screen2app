// The target interface. A target turns the neutral Model into files; the core never imports one.
import type { Adapter } from "../merge/types.ts";
import type { Model } from "./model.ts";

/** output path (relative, "/" separated) -> file content */
export type FileMap = Map<string, string>;

export type GenerateOptions = {
  /** rows per page requested by generated lists */
  pageSize: number;
  /** stylesheet URL for the icon font (Material Symbols); none = icon names render as text */
  iconFontCss: string | null;
  /** CSS family name the icon stylesheet defines */
  iconFontFamily: string | null;
  /** stylesheet URL for the text font; none = the font stack from the design only */
  fontCss: string | null;
  /** UI copy the runtime shows (load more, retry, ...), keyed by message id */
  labels: Record<string, string>;
  /** anything a specific target understands */
  extra: Record<string, unknown>;
};

export type Target = {
  name: string;
  description: string;
  emit(model: Model, options: GenerateOptions): FileMap;
  /** notes for the caller about the design or options (not errors); none = no method */
  warnings?(model: Model, options: GenerateOptions): string[];
  /** how this target's files split into keyed parts for `screen2app merge`; none = plain text merge */
  mergeAdapter?: Adapter;
};

const registry = new Map<string, Target>();

export function registerTarget(target: Target): void {
  registry.set(target.name, target);
}

export function getTarget(name: string): Target {
  const t = registry.get(name);
  if (!t) throw new Error(`unknown target "${name}" (known: ${[...registry.keys()].sort().join(", ") || "none"})`);
  return t;
}

export const targetNames = (): string[] => [...registry.keys()].sort();
