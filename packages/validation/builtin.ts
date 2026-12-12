// Zero-dependency adapter: reads x-validate style rules (JSON Schema keyword names) per field.
import { newErrors, toResult, type Validator, type Values } from "./types.ts";
import { ORDER, checks } from "./rules.ts";
import { message } from "./messages.ts";

/** a string longer than this with no maxLength is refused before any rule (regex) runs on it */
export const MAX_UNBOUNDED = 10000;

export type Keyword = (typeof ORDER)[number] | "required";
export type FieldRules = {
  required?: boolean;
  type?: "number" | "integer" | "string";
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  format?: "date";
  enum?: unknown[];
  messages?: Partial<Record<Keyword, string>>;
  /** keywords that replace the client ones when side is "server" */
  server?: Partial<FieldRules>;
};

const absent = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

export function createBuiltin(rules: Record<string, FieldRules>, opts: { side?: "client" | "server" } = {}): Validator {
  const compiled = Object.entries(rules).map(([field, base]) => {
    const rule: FieldRules = opts.side === "server" && base.server ? { ...base, ...base.server } : base;
    // compiled once; an invalid regex throws here, at construction
    const re = rule.pattern === undefined ? undefined : new RegExp(rule.pattern);
    return { field, rule, re };
  });
  return {
    validate(values: Values) {
      const errors = newErrors();
      let seen = false;
      for (const { field, rule, re } of compiled) {
        const v = Object.hasOwn(values, field) ? values[field] : undefined;
        const fail = (k: string, text?: string) => { seen = true; errors[field] = text ?? message(k, rule as Record<string, unknown>, rule.messages); };
        if (absent(v)) {
          if (rule.required) fail("required");
          continue;
        }
        if (typeof v === "string" && rule.maxLength === undefined && v.length > MAX_UNBOUNDED) {
          fail("maxLength", rule.messages?.maxLength ?? "Too long");
          continue;
        }
        const bad = ORDER.find((k) => rule[k] !== undefined && !checks[k](v, rule, re));
        if (bad) fail(bad);
      }
      return toResult(errors, !seen);
    },
  };
}
