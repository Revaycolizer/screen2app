// App shell for One: config, layout with the theme and fonts, one thin route per screen,
// navigation helpers, the configured network client, and form endpoints.
import type { Model } from "../../core/model.ts";
import type { GenerateOptions } from "../../core/target.ts";
import { CAPPED_PATH, cappedSource, hasForms } from "./formcap.ts";
import { fontLinks } from "./fonts.ts";
import { header, lit } from "./jsx.ts";
import { navSource } from "./motion.ts";
import { oneConfig, type ResolvedNative } from "./native/config.ts";
import { hasData, schemaSource, SCHEMA_FILE } from "./dbschema.ts";
import { isValidated, validatedEndpoint, validatedNet, validatedParts } from "./netvalid.ts";

/** a screen's route file: `+ssr` or `+spa` when its render mode is not the app's (the app's default is in one.config.ts) */
export function routeFile(s: Model["screens"][number], app: string = "ssg"): string {
  const suffix = s.render && s.render !== app ? `+${s.render}` : "";
  return s.route === "/" ? `routes/index${suffix}.tsx` : `routes${s.route}${suffix}.tsx`;
}

export type ClientTuning = Record<string, unknown>;

export function emitProject(model: Model, o: GenerateOptions, tuning: ClientTuning, native?: ResolvedNative): Map<string, string> {
  const f = new Map<string, string>();
  f.set("one.config.ts", oneConfig(model.title, native, model.renderMode, hasData(model)));
  f.set("tsconfig.json", `{\n  "extends": "./.one/types/tsconfig/app.json"\n}`);
  f.set(".gitignore", "/.one/\n/dist/\n/generated/\n/node_modules/" + (hasData(model) ? "\n/db/database.sqlite*" : ""));
  if (hasData(model)) f.set(SCHEMA_FILE, schemaSource(model));
  f.set("routes/_layout.web.tsx", [
    header("web document: title, fonts, theme", model.title),
    `import { Head, Slot } from "one";`, `import "../theme/theme.css";`, `import "../theme/motion.web.css";`, `import { TransitionMark } from "../ui/TransitionMark.tsx";`, "",
    "export default function Layout() {", "  return (", "    <>", "      <Head>",
    `        <title>${model.title.replace(/[<>{}]/g, "")}</title>`,
    `        <meta name="viewport" content="width=device-width, initial-scale=1" />`,
    ...fontLinks(model, o.fontCss, o.iconFontCss),
    "      </Head>", "      <Slot />", "      <TransitionMark />", "    </>", "  );", "}",
  ].join("\n"));
  for (const s of model.screens) {
    const file = routeFile(s, model.renderMode);
    f.set(file, `${header(`route ${s.route} -> screen ${lit(s.id)}`, model.title)}\nexport { default } from "../screens/${s.ident}.tsx";`);
  }
  f.set("nav.ts", navSource(model.title, !!model.overlays?.length));
  const vnet = isValidated(model);
  f.set("net.ts", vnet ? validatedNet(model, tuning) : [
    header("the app's single network client (resilience/client.ts) and its breaker state", model.title),
    `import { useSyncExternalStore } from "react";`, `import { configureClient } from "./resilience/client.ts";`, "",
    `export const client = configureClient(${JSON.stringify(tuning)});`, "",
    "/** \"closed\" | \"open\" | \"half-open\", for screens that show the service state */",
    "export function useBreaker(): string {",
    "  return useSyncExternalStore(client.onBreakerChange, client.breakerState, client.breakerState);", "}",
  ].join("\n"));
  if (hasForms(model)) f.set(CAPPED_PATH, cappedSource(model));
  for (const s of model.screens.filter((x) => x.form)) {
    f.set(`routes/api/forms/${s.ident}+api.ts`, vnet && validatedParts(s).length ? validatedEndpoint(model, s) : [
      header(`form endpoint for screen ${lit(s.id)}: stores each submit once per Idempotency-Key`, model.title),
      `import { createAPIRoute } from "one";`, `import { createReplay, keyOf, readObject } from "../../../forms/capped.ts";`, "",
      "const saved = createReplay();", "",
      "export const POST = createAPIRoute(async (request) => {",
      "  const key = keyOf(request);",
      "  if (key instanceof Response) return key;",
      "  const values = await readObject(request);",
      "  if (values instanceof Response) return values;",
      "  const prior = saved.get(key);",
      "  if (prior) return Response.json({ ok: true, id: prior.id, replay: true });",
      "  const entry = saved.put(key, values);",
      "  return Response.json({ ok: true, id: entry.id, replay: false });", "});",
    ].join("\n"));
  }
  return f;
}
