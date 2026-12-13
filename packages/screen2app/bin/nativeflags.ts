// --native android and its companions -> options.extra.native. Without --native: nothing.
import { UsageError, type Flags } from "./flags.ts";
import { validateAndroidId, validateAppName } from "../src/targets/one/native/ids.ts";
import { checkDataUrl } from "../src/targets/one/native/url.ts";

export type NativeExtra = { platform: "android"; appName?: string; androidId?: string; dataUrl?: string };

export function nativeExtra(f: Flags, design: unknown): { native?: NativeExtra } {
  const { native, "app-name": appName, "android-id": androidId, "data-url": flagUrl } = f.val;
  if (native === undefined) {
    for (const k of ["app-name", "android-id", "data-url"]) if (f.val[k] !== undefined) throw new UsageError(`--${k} needs --native android`);
    return {};
  }
  if (native !== "android") throw new UsageError(`--native must be android, not ${native}`);
  const out: NativeExtra = { platform: "android" };
  const fail = (m: string | null) => { if (m) throw new UsageError(m); };
  if (appName !== undefined) { fail(validateAppName(appName)); out.appName = appName.trim(); }
  if (androidId !== undefined) { fail(validateAndroidId(androidId)); out.androidId = androidId; }
  const fromDesign = (design as { native?: { dataUrl?: unknown } } | null)?.native?.dataUrl;
  const raw = flagUrl ?? fromDesign;
  if (raw !== undefined) {
    const r = checkDataUrl(raw);
    if ("error" in r) throw new UsageError(r.error);
    out.dataUrl = r.url;
  }
  return { native: out };
}
