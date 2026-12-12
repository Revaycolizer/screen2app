// The validator of one form, built from the generated validation/config.ts. Used by the screens
// (side "client") and by the form endpoints (side "server"), so both run the same rules.
import { createBuiltin, fromStandardSchemas, type Validator } from "../validation/index.ts";
import * as config from "../validation/config.ts";

type Config = { kind: string; rules?: Record<string, unknown>; schemas?: Record<string, unknown>; bindings?: Record<string, string>; serverBindings?: Record<string, string> };

const pick = <T,>(all: Record<string, T> | undefined, ids: string[]): Record<string, T> =>
  Object.fromEntries(ids.filter((id) => all && id in all).map((id) => [id, all![id]]));

/** the rules of `fields` (part ids); on "server" the server-only rules and server schemas apply */
export function makeValidator(fields: string[], side: "client" | "server"): Validator {
  const c = config as unknown as Config;
  if (c.kind === "builtin") return createBuiltin(pick(c.rules, fields) as never, { side });
  return fromStandardSchemas(c.schemas as never, pick(side === "server" ? c.serverBindings : c.bindings, fields), { side });
}
