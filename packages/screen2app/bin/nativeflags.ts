// --native android and its companions -> options.extra.native. Without --native: nothing.
import { UsageError, type Flags } from "./flags.ts";
import { validateAndroidId, validateAppName } from "../src/targets/one/native/ids.ts";
import { readFileSync } from "node:fs";
import { checkIconFont, type IconFont } from "../src/targets/one/native/iconfont.ts";
import { checkDataUrl } from "../src/targets/one/native/url.ts";

export type NativeExtra = { platform: "android"; appName?: string; androidId?: string; dataUrl?: string; iconFont?: IconFont };

export function nativeExtra(f: Flags, design: unknown): { native?: NativeExtra } {
  const { native, "app-name": appName, "android-id": androidId, "data-url": flagUrl } = f.val;
  if (native === undefined) {
    for (const k of ["app-name", "android-id", "data-url", "icon-font-file"]) if (f.val[k] !== undefined) throw new UsageError(`--${k} needs --native android`);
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
  const file = f.val["icon-font-file"];
  if (file !== undefined) {
    if (!f.val["icon-font-family"]) throw new UsageError("--icon-font-file needs --icon-font-family, the family name the font declares");
    let bytes: Uint8Array;
    try { bytes = readFileSync(file); } catch { throw new UsageError(`cannot read the icon font ${file}`); }
    const r = checkIconFont(bytes);
    if ("error" in r) throw new UsageError(r.error);
    out.iconFont = r;
  }
  return { native: out };
}
