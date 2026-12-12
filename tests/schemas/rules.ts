// Library-neutral rule text shared by the three schema modules so every library enforces the same rules.
export const MAX = 99_999_999;
export const SERVER_MAX = 1_000_000;

/** error message for an amount string, or null when valid (positive decimal text up to `max`) */
export function amountError(s: string, max: number): string | null {
  if (s.trim() === "") return "Required";
  if (!/^\d+(\.\d+)?$|^-\d+(\.\d+)?$/.test(s.trim())) return "Enter a number";
  const n = Number(s);
  if (n <= 0) return "Must be greater than 0";
  return n > max ? `Must be at most ${max}` : null;
}
export const noteError = (s: string) => ([...s].length > 80 ? "At most 80 characters" : null);
export function dateError(s: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const ok = m && d && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  return ok ? null : "Enter a valid date (YYYY-MM-DD)";
}
/** cross-field: a note needs a date (error belongs to the date field) */
export const formError = (v: Record<string, unknown>): string | null =>
  String(v["det-note"] ?? "").trim() && !String(v["det-date"] ?? "").trim() ? "Date required when a note is given" : null;
/** async rule: "taken" is rejected after a real tick */
export const takenError = async (s: string): Promise<string | null> => (await new Promise((r) => setTimeout(r, 5)), s === "taken" ? "Already used" : null);
