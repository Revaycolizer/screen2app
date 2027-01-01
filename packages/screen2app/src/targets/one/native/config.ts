// What the native flag adds to the generated app: the resolved names and the one.config.ts text.
import { header, lit } from "../jsx.ts";
import { defaultAndroidId, validateAndroidId, validateAppName, titleHasSlug } from "./ids.ts";
import type { IconFont } from "./iconfont.ts";
import { checkDataUrl } from "./url.ts";

export type ResolvedNative = { appName: string; androidId: string; dataUrl: string | null; iconFont: IconFont | null };

/** options.extra.native -> checked names; undefined when the flag is off; throws Error on a bad value */
export function resolveNative(title: string, raw: unknown): ResolvedNative | undefined {
  if (raw === undefined || raw === null) return undefined;
  const r = raw as { platform?: unknown; appName?: string; androidId?: string; dataUrl?: unknown; iconFont?: IconFont };
  if (r.platform !== "android") throw new Error(`--native must be android, not ${String(r.platform)}`);
  const appName = (r.appName ?? title).trim();
  const badName = validateAppName(appName);
  if (badName) throw new Error(r.appName === undefined ? `${badName} (the design title; pass --app-name)` : badName);
  if (r.androidId === undefined && !titleHasSlug(title)) throw new Error("the design title has no letters or digits to derive an Android id from; pass --android-id");
  const androidId = r.androidId ?? defaultAndroidId(title);
  const badId = validateAndroidId(androidId);
  if (badId) throw new Error(r.androidId === undefined ? `${badId} (derived from the title; pass --android-id)` : badId);
  let dataUrl: string | null = null;
  if (r.dataUrl !== undefined) {
    const c = checkDataUrl(r.dataUrl);
    if ("error" in c) throw new Error(c.error);
    dataUrl = c.url;
  }
  return { appName, androidId, dataUrl, iconFont: r.iconFont ?? null };
}

export function oneConfig(title: string, n?: ResolvedNative, mode: string = "ssg", data = false): string {
  const web = `  web: { defaultRenderMode: '${mode}' },${data ? "\n  data: { schema: 'db/schema.ts', migrations: 'db/migrations' }," : ""}`;
  const body = n
    ? [`  app: { name: ${lit(n.appName)} },`, web,
      `  native: { app: { android: { applicationId: ${lit(n.androidId)}${n.dataUrl ? ', permissions: ["INTERNET"]' : ""} } } },`]
    : [web];
  return `${header("One config", title)}\nexport default {\n${body.join("\n")}\n}`;
}
