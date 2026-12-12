// Server side: validate a request body with the same validator the client uses; 422 or null (ok).
import { PROBLEM_TYPE, problemBody } from "./problem.ts";
import type { Validator, Values } from "./types.ts";

const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": PROBLEM_TYPE } });

/** `body` is a parsed object or the raw JSON text. Returns a 422 problem+json Response, or null when valid.
 *  A body that is not a JSON object (or unparsable text) is a 400 problem, not a 422. */
export async function rejectInvalid(validator: Validator, body: unknown, { maxBytes = 65536 }: { maxBytes?: number } = {}): Promise<Response | null> {
  let values = body;
  if (typeof body === "string") {
    if (new TextEncoder().encode(body).byteLength > maxBytes) {
      return respond(413, { type: "about:blank", title: "Payload too large", status: 413, detail: `Body is over ${maxBytes} bytes` });
    }
    try { values = JSON.parse(body); } catch { values = undefined; }
  }
  if (typeof values !== "object" || values === null || Array.isArray(values)) {
    return respond(400, { type: "about:blank", title: "Bad request", status: 400, detail: "Body must be a JSON object" });
  }
  const r = await validator.validate(values as Values);
  return r.ok ? null : respond(422, problemBody(r.errors));
}
