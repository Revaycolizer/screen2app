import { customName } from "./components.ts";
// Which implementation draws a part: our kit (the default) or One's own controls, skinned from the theme.
/** the kinds One's `one/ui` has a matching control for, and that we emit a skinned version of */
export const ONE_KINDS: readonly string[] = ["switch", "checkbox", "radio", "slider", "button", "textField", "toolbar", "accordion"];
export const SOURCES = ["kit", "one"] as const;

/** what is wrong with a part's `source`, or null; `item` is the raw design item */
export function sourceProblem(kind: unknown, source: unknown, item: Record<string, unknown> = {}): string | null {
  if (customName(kind) !== null) return source === undefined ? null : "a component of your own has no source: it is drawn by its own file";
  if (source === undefined || source === "kit") return null;
  if (source !== "one") return `source must be "kit" or "one", not ${JSON.stringify(source)}`;
  if (!ONE_KINDS.includes(String(kind))) return `source "one" has no control for kind "${String(kind)}" (it has: ${ONE_KINDS.join(", ")})`;
  if (kind === "textField" && item["x-validate"] !== undefined) return 'source "one" cannot be used on a textField with x-validate (validated fields use the kit)';
  return null;
}
