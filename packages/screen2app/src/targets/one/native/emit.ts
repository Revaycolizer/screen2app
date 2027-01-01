// Everything the native flag adds to a generated app, on top of the web files in `files`.
import type { Model } from "../../../core/model.ts";
import type { GenerateOptions } from "../../../core/target.ts";
import { copyNative } from "../runtime.ts";
import type { ClientTuning } from "../project.ts";
import type { ResolvedNative } from "./config.ts";
import { anchorSource } from "./anchors.ts";
import { fieldOrderSource } from "./fieldorder.ts";
import { layoutSource, paletteSource } from "./palette.ts";
import { nativeNet, sampleSource } from "./net.ts";
import { nativeNetForms } from "./netforms.ts";
import { isValidated } from "../netvalid.ts";
import { nativeForms } from "./forms.ts";
import { bundledIconFont, DEFAULT_ICON_FAMILY, iconFontCss } from "./iconfont.ts";
import { iconSwitch } from "./iconSwitch.ts";
import { commandsSource, desktopSource, hasCommands, hostSource } from "./desktop.ts";

/** new and replaced files; `files` already holds the web tree (the old ui/Icon.tsx is kept as ui/IconWeb.tsx) */
export function emitNative(model: Model, native: ResolvedNative, tuning: ClientTuning, _o: GenerateOptions, files: Map<string, string>): Map<string, string> {
  const out = copyNative();
  for (const [k, v] of nativeForms(model, files)) out.set(k, v);
  out.set("ui/IconWeb.tsx", files.get("ui/Icon.tsx") ?? "");
  out.set("ui/Icon.tsx", iconSwitch(model.title));
  if (native.iconFont && !_o.iconFontFamily) throw new Error("--icon-font-file needs --icon-font-family, the family name the font declares");
  out.set("theme/icon-font.css", iconFontCss(native.iconFont ? _o.iconFontFamily! : DEFAULT_ICON_FAMILY, native.iconFont ?? bundledIconFont()));
  out.set("net.ts", isValidated(model) ? nativeNetForms(model, tuning, native) : nativeNet(model, tuning, native));
  if (native.dataUrl === null) out.set("native/sample.ts", sampleSource(model));
  out.set("native/palette.ts", paletteSource(model));
  out.set("native/anchors.ts", anchorSource(model));
  out.set("native/fieldorder.ts", fieldOrderSource(model));
  out.set("routes/_layout.native.tsx", layoutSource(model));
  out.set("routes/_desktop.ts", desktopSource(model));
  if (hasCommands(model)) { out.set("routes/_commands.ts", commandsSource(model)); out.set("native/commands.tsx", hostSource(model)); }
  return out;
}
