// Default English messages; a design's `messages` override them per keyword. {name} = the keyword's limit.
export const defaults: Record<string, string> = {
  required: "Required",
  type: "Enter a number",
  minLength: "At least {minLength} characters",
  maxLength: "At most {maxLength} characters",
  minimum: "Must be at least {minimum}",
  maximum: "Must be at most {maximum}",
  pattern: "Invalid format",
  format: "Enter a valid date (YYYY-MM-DD)",
  enum: "Choose one of the allowed values",
};

export function message(keyword: string, rule: Record<string, unknown>, custom?: Record<string, string>): string {
  const text = custom?.[keyword] ?? defaults[keyword] ?? "Invalid value";
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in rule ? String(rule[k]) : `{${k}}`));
}
