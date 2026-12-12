// RFC 9457 problem details for a validation failure: HTTP 422 + `errors` extension member {field: message}.
import type { Errors } from "./types.ts";

export const PROBLEM_TYPE = "application/problem+json";

export function problemBody(errors: Errors, detail = "One or more fields are invalid") {
  return { type: "about:blank", title: "Validation failed", status: 422, detail, errors };
}

/** strict: only a 422 problem whose `errors` is an object of strings; otherwise null */
export function parseProblem(json: unknown): Errors | null {
  if (typeof json !== "object" || json === null) return null;
  const { status, errors } = json as { status?: unknown; errors?: unknown };
  if (status !== 422 || typeof errors !== "object" || errors === null || Array.isArray(errors)) return null;
  const entries = Object.entries(errors);
  return entries.every(([, v]) => typeof v === "string") ? Object.fromEntries(entries) as Errors : null;
}
