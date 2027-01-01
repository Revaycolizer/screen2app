// Which implementation draws a part: our kit (the default) or One's own controls, skinned from the theme.
/** the kinds One's `one/ui` has a matching control for, and that we emit a skinned version of */
export const ONE_KINDS: readonly string[] = ["switch", "datePicker", "timePicker"];
export const SOURCES = ["kit", "one"] as const;

/** what is wrong with a part's `source`, or null */
export function sourceProblem(kind: unknown, source: unknown): string | null {
  if (source === undefined || source === "kit") return null;
  if (source !== "one") return `source must be "kit" or "one", not ${JSON.stringify(source)}`;
  return ONE_KINDS.includes(String(kind)) ? null : `source "one" has no control for kind "${String(kind)}" (it has: ${ONE_KINDS.join(", ")})`;
}
