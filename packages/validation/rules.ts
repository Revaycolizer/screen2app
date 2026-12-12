// One function per keyword: true = the (present) value passes. Order of ORDER is the evaluation order.
import { isDate, isIntegerText, toNumber } from "./formats.ts";
import type { FieldRules } from "./builtin.ts";

type Check = (v: unknown, r: FieldRules, re?: RegExp) => boolean;
const text = (v: unknown) => String(v);

export const checks: Record<string, Check> = {
  type: (v, r) => {
    if (r.type === "string") return typeof v === "string";
    if (r.type === "integer") return typeof v === "number" ? Number.isInteger(v) : typeof v === "string" && isIntegerText(v);
    return Number.isFinite(toNumber(v));
  },
  minLength: (v, r) => [...text(v)].length >= r.minLength!,
  maxLength: (v, r) => [...text(v)].length <= r.maxLength!,
  minimum: (v, r) => toNumber(v) >= r.minimum!,
  maximum: (v, r) => toNumber(v) <= r.maximum!,
  pattern: (v, _r, re) => re!.test(text(v)),
  format: (v) => typeof v === "string" && isDate(v),
  enum: (v, r) => r.enum!.some((e) => e === v || String(e) === String(v)),
};

export const ORDER = ["type", "minLength", "maxLength", "minimum", "maximum", "pattern", "format", "enum"] as const;
