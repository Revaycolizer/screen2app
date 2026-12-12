// Format and number checks used by the builtin rules.
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)$/;
const INTEGER = /^[+-]?\d+$/;

/** a real calendar date written YYYY-MM-DD (2026-02-30 is rejected) */
export function isDate(s: string): boolean {
  const m = DATE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** plain decimal text only: no exponent, hex, Infinity or blanks */
export const isDecimalText = (s: string) => DECIMAL.test(s.trim());
export const isIntegerText = (s: string) => INTEGER.test(s.trim());

/** numeric value of a number or decimal text, or NaN */
export function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  return typeof v === "string" && isDecimalText(v) ? Number(v.trim()) : NaN;
}
