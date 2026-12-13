// Keyboard type for a field, from its builtin rule: the schema of a standard-schema field hides its type.
export type RuleKind = { type?: string; format?: string; minimum?: number; maximum?: number };

/** number -> decimal pad, integer -> numeric pad, unless the rule allows negatives: the text pad has a minus key; anything else (a date needs "-") keeps the default keyboard */
export function inputModeFor(rule?: RuleKind): "decimal" | "numeric" | undefined {
  if (rule?.type !== "number" && rule?.type !== "integer") return undefined;
  if (!(typeof rule.minimum === "number" && rule.minimum >= 0)) return undefined;
  return rule.type === "number" ? "decimal" : "numeric";
}
