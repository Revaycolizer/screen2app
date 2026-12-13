// The native net.ts of a validated app: nativeNet's client, wired through the problem tap so a 422
// keeps its field errors. Sample mode serves the bundled rows; URL mode calls the server.
import type { Model } from "../../../core/model.ts";
import { header, lit } from "../jsx.ts";
import type { ClientTuning } from "../project.ts";
import type { ResolvedNative } from "./config.ts";

export function nativeNetForms(model: Model, tuning: ClientTuning, n: ResolvedNative): string {
  const sample = n.dataUrl === null;
  return [
    header("the app's single network client (resilience/client.ts) and its breaker state", model.title),
    `import { useSyncExternalStore } from "react";`, `import { configureClient } from "./resilience/client.ts";`,
    `import { createProblemTap } from "./validation/index.ts";`,
    ...(sample ? [`import { createSampleFetch } from "./native/sampleFetch.ts";`, `import { routes } from "./native/sample.ts";`] : []), "",
    "// the web build keeps the plain client; a device uses the sample rows or the server URL",
    `const P = process.env.ONE_PLATFORM;`, `const tuning = ${JSON.stringify(tuning)};`, "",
    "/** remembers the field errors of a 422 by Idempotency-Key (the client's HttpError carries only the status) */",
    sample ? `export const tap = createProblemTap(P !== "web" ? createSampleFetch(routes) : undefined);`
      : "export const tap = createProblemTap();",
    sample ? "export const client = configureClient({ ...tuning, fetch: tap.fetch });"
      : `export const client = configureClient({ ...tuning, fetch: tap.fetch, ...(P === "web" ? {} : { baseUrl: ${lit(n.dataUrl!)} }) });`, "",
    "/** \"closed\" | \"open\" | \"half-open\", for screens that show the service state */",
    "export function useBreaker(): string {",
    "  return useSyncExternalStore(client.onBreakerChange, client.breakerState, client.breakerState);", "}",
  ].join("\n");
}
