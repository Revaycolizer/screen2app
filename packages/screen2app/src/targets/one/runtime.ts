// Copies the runtime folders verbatim into the app: the UI kit (this target's own asset) and
// the standalone resilience, pagination and motion packages. Byte-identical on every regeneration.
import { assets, pkg } from "../../assets/source.ts";

export type RuntimeDirs = { ui: string; resilience: string; pagination: string; motion: string };

/** a path under this folder (targets/one), as `assets` names it */
export const here = (p: string) => pkg("screen2app/src/targets/one/" + p.replace(/^\.\//, ""));
const join = (d: string, n: string) => d.replace(/\/+$/, "") + "/" + n;
const relative = (d: string, f: string) => f.slice(d.replace(/\/+$/, "").length + 1);

/** defaults: ./runtime/ui and the sibling packages in this monorepo (override per call) */
export const defaultRuntime = (): RuntimeDirs => ({
  ui: here("./runtime/ui/"),
  resilience: pkg("resilience/"),
  pagination: pkg("pagination/"),
  motion: pkg("motion/"),
});

/** source files only: no docs, manifests or tests travel into the app */
const SHIP = /\.(ts|tsx)$/;

function walk(dir: string): string[] {
  return assets.list(dir)
    .flatMap((name) => {
      const p = join(dir, name);
      return assets.isDir(p) ? walk(p) : SHIP.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
    });
}

export function copyRuntime(dirs: Record<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [dest, src] of Object.entries(dirs).sort(([a], [b]) => a.localeCompare(b))) {
    for (const file of walk(src)) out.set(`${dest}/${relative(src, file).split("\\").join("/")}`, assets.text(file));
  }
  return out;
}

export type NativeDirs = { ui: string; lib: string };
export const defaultNative = (): NativeDirs => ({ ui: here("./runtime/native/ui/"), lib: here("./runtime/native/lib/") });

/** native-only files, copied only when the native flag is on: `ui/` -> app `ui/`, `lib/` -> app `native/`.
 * A source named `<N>.replace.tsx` is written as `ui/<N>.tsx` (the way to change a file the app imports by its exact name). */
export function copyNative(dirs: NativeDirs = defaultNative()): Map<string, string> {
  const out = new Map<string, string>();
  for (const [dest, src] of [["ui", dirs.ui], ["native", dirs.lib]] as const) {
    if (!assets.exists(src)) continue;
    for (const file of walk(src)) {
      const rel = relative(src, file).split("\\").join("/");
      out.set(`${dest}/${dest === "ui" ? rel.replace(/\.replace(\.tsx?)$/, "$1") : rel}`, assets.text(file));
    }
  }
  return out;
}

/** the native replacements for files under the web `forms/` folder, keyed `forms/<name>` (same `.replace` rule) */
export function copyNativeForms(dir = here("./runtime/native/forms/")): Map<string, string> {
  const out = new Map<string, string>();
  if (!assets.exists(dir)) return out;
  for (const file of walk(dir)) out.set(`forms/${relative(dir, file).split("\\").join("/").replace(/\.replace(\.tsx?)$/, "$1")}`, assets.text(file));
  return out;
}
