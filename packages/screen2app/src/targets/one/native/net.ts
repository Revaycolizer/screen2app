// The native app's net.ts and sample.ts. Sample mode: the web build keeps the real fetch and the
// device serves the bundled rows. URL mode: the device calls the server; both go through the same client.
import type { Model } from "../../../core/model.ts";
import { fileId } from "../../../core/slug.ts";
import { header, lit } from "../jsx.ts";
import { BACKEND_OPTS } from "../lists.ts";
import { formRoutes } from "./sampleforms.ts";
import type { ClientTuning } from "../project.ts";
import type { ResolvedNative } from "./config.ts";

export function nativeNet(model: Model, tuning: ClientTuning, n: ResolvedNative): string {
  const sample = n.dataUrl === null;
  return [
    header("the app's single network client (resilience/client.ts) and its breaker state", model.title),
    `import { useSyncExternalStore } from "react";`, `import { configureClient } from "./resilience/client.ts";`,
    ...(sample ? [`import { createSampleFetch } from "./native/sampleFetch.ts";`, `import { routes } from "./native/sample.ts";`] : []), "",
    "// the web build keeps the plain client; a device uses the sample rows or the server URL",
    `const P = process.env.ONE_PLATFORM;`, `const tuning = ${JSON.stringify(tuning)};`, "",
    sample ? "export const client = configureClient({ ...tuning, ...(P === \"web\" ? {} : { fetch: createSampleFetch(routes) }) });"
      : `export const client = configureClient({ ...tuning, ...(P === "web" ? {} : { baseUrl: ${lit(n.dataUrl!)} }) });`, "",
    "/** \"closed\" | \"open\" | \"half-open\", for screens that show the service state */",
    "export function useBreaker(): string {",
    "  return useSyncExternalStore(client.onBreakerChange, client.breakerState, client.breakerState);", "}",
  ].join("\n");
}

/** one in-app backend per list, under the same path the +api.ts route serves */
export function sampleSource(model: Model): string {
  const forms = formRoutes(model);
  const ids = model.lists.map((l) => fileId(l.id));
  return [
    header("sample rows served on the device: the same rows and options as the +api.ts routes", model.title),
    `import { createMockBackend } from "../pagination/mockBackend.ts";`, ...forms.imports,
    ...ids.map((id, i) => `import { rows as rows${i} } from "../data/${id}.ts";`), "",
    "export const routes = {",
    ...ids.map((id, i) => `  ${lit(`/api/lists/${id}`)}: createMockBackend(rows${i}, ${BACKEND_OPTS}),`),
    ...forms.entries, "};",
  ].join("\n");
}
