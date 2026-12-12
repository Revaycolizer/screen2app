// Network wiring of a validated app: net.ts passes the problem tap to the client (so a 422 keeps its field
// errors) and each form endpoint validates with the server rules before anything else.
import type { Model, Part, Screen } from "../../core/model.ts";
import { header, lit } from "./jsx.ts";

export const validatedParts = (s: Screen): Part[] => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : [])).filter((p) => p.validate);
export const isValidated = (m: Model): boolean => m.screens.some((s) => validatedParts(s).length > 0);

export function validatedNet(model: Model, tuning: Record<string, unknown>): string {
  return [
    header("the app's single network client (resilience/client.ts) and its breaker state", model.title),
    `import { useSyncExternalStore } from "react";`, `import { configureClient } from "./resilience/client.ts";`,
    `import { createProblemTap } from "./validation/index.ts";`, "",
    "/** remembers the field errors of a 422 by Idempotency-Key (the client's HttpError carries only the status) */",
    "export const tap = createProblemTap();",
    `export const client = configureClient({ ...${JSON.stringify(tuning)}, fetch: tap.fetch });`, "",
    "/** \"closed\" | \"open\" | \"half-open\", for screens that show the service state */",
    "export function useBreaker(): string {",
    "  return useSyncExternalStore(client.onBreakerChange, client.breakerState, client.breakerState);", "}",
  ].join("\n");
}

/** same store-once-per-key endpoint, but the body is validated first, also for a replayed key */
export function validatedEndpoint(model: Model, s: Screen): string {
  const fields = validatedParts(s).map((p) => p.id);
  return [
    header(`form endpoint for screen ${lit(s.id)}: validates, then stores each submit once per Idempotency-Key`, model.title),
    `import { createAPIRoute } from "one";`, `import { makeValidator } from "../../../forms/validator.ts";`, `import { createReplay, keyOf, readCapped, tooLarge } from "../../../forms/capped.ts";`,
    `import { rejectInvalid } from "../../../validation/index.ts";`, "",
    `const validator = makeValidator(${JSON.stringify(fields)}, "server");`,
    "const saved = createReplay();", "",
    "export const POST = createAPIRoute(async (request) => {",
    "  const key = keyOf(request);",
    "  if (key instanceof Response) return key;",
    "  const text = await readCapped(request);",
    "  if (text === null) return tooLarge();",
    "  const rejected = await rejectInvalid(validator, text);   // before the replay lookup: a replay is validated too",
    "  if (rejected) return rejected;",
    "  const prior = saved.get(key);",
    "  if (prior) return Response.json({ ok: true, id: prior.id, replay: true });",
    "  const entry = saved.put(key, JSON.parse(text));",
    "  return Response.json({ ok: true, id: entry.id, replay: false });", "});",
  ].join("\n");
}
