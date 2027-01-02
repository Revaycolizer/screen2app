import type { Part } from "../../core/model.ts";
import { tintVars } from "../../core/partcolors.ts";

/** a part with colours of its own is wrapped in <Tint>, which sets them as theme roles for that part alone; the others are untouched */
export function tinted(p: Part, jsx: string, indent: string): { jsx: string; tinted: boolean } {
  const v = tintVars(p.kind, p.variant, p.fill, p.colors);
  return v ? { jsx: `${indent}<Tint vars={${JSON.stringify(v)}}>\n  ${jsx}\n${indent}</Tint>`, tinted: true } : { jsx, tinted: false };
}
