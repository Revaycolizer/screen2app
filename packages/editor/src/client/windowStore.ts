import { blankDesign } from "../ops/blank.ts";
import { cleanTitle, fileStem } from "../ops/project.ts";
import { EXPORT_NAME, EXPORT_NAME_RULE } from "../ops/exportName.ts";
import { isDesign } from "../ops/isDesign.ts";
import { problems } from "../ops/problems.ts";
import type { Design } from "../ops/types.ts";
import type { Loaded, Store } from "./storeTypes.ts";
import { zip } from "./zip.ts";

/** What a platform gives the window: a folder of designs, the file picker, and a way to hand out the zip. */
export type Files = {
  /** the design files (*.json) in the app's folder, sorted */
  list(): Promise<string[]>;
  read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  /** the system file picker: a design file, or null when it is closed */
  pick(): Promise<{ name: string; text: string } | null>;
  /** hand the zip to the user (share sheet, or a file in Documents); says where it went */
  deliver(name: string, bytes: Uint8Array): Promise<string>;
};
/** the generator: `generate` of screen2app, or the window's copy of it */
export type Generate = (design: unknown, options: { target: "one"; pageSize?: number; fontCss?: string; iconFontCss?: string; iconFontFamily?: string; extra?: Record<string, unknown> }) => { files: Map<string, string>; warnings: string[] };
type Options = { name?: string; pageSize?: number; fontCss?: string; iconFontCss?: string; iconFontFamily?: string; native?: { appName?: string; androidId?: string } | null };

const LAST = ".last";
const json = (d: Design) => JSON.stringify(d, null, 2) + "\n";

/** A store with no server: designs live in the app's folder, Export makes a zip in memory. */
export function windowStore(io: Files, generate: Generate): Store {
  let current = "";
  const loaded = (file: string, text: string | null): Loaded => {
    const base = { file, fonts: {}, componentFiles: [] };
    try {
      const v = JSON.parse(text ?? "");
      return isDesign(v) ? { ...base, design: v } : { ...base, error: "not a screen2app design: it needs a frames list and a groups list" };
    } catch (e) { return { ...base, error: e instanceof Error ? e.message : String(e) }; }
  };
  const open = async (name: string): Promise<Loaded> => {
    const r = loaded(name, await io.read(name));
    if (r.design) { current = name; await io.write(LAST, name); }
    return r;
  };
  /** a name that is not taken: untitled.json, untitled-2.json, ... */
  const unused = async (stem: string) => {
    const taken = new Set(await io.list());
    for (let i = 1; ; i++) { const n = i === 1 ? `${stem}.json` : `${stem}-${i}.json`; if (!taken.has(n)) return n; }
  };
  const create = async (title?: string): Promise<Loaded> => {
    const t = cleanTitle(title ?? "") || "Untitled";
    const name = await unused(fileStem(t));
    await io.write(name, json(blankDesign(t)));
    return open(name);
  };
  return {
    kind: "zip",
    load: async () => {
      const [names, last] = [await io.list(), await io.read(LAST)];
      const name = names.includes(last ?? "") ? last! : names[0];
      return name ? open(name) : create();
    },
    componentFiles: async () => [],
    save: async (design) => {
      try { await io.write(current, json(design)); return { ok: true }; } catch { return { ok: false }; }
    },
    exportProject: async (design, options) => {
      const o = options as Options;
      if (!EXPORT_NAME.test(o.name ?? "")) return { ok: false, text: EXPORT_NAME_RULE };
      try {
        const dataUrl = (design as { native?: { dataUrl?: unknown } }).native?.dataUrl;
        const native = o.native ? { platform: "android", appName: o.native.appName?.trim() || undefined, androidId: o.native.androidId || undefined, dataUrl } : undefined;
        const g = generate(design, { target: "one", pageSize: o.pageSize, fontCss: o.fontCss, iconFontCss: o.iconFontCss, iconFontFamily: o.iconFontFamily, extra: native ? { native } : {} });
        const where = await io.deliver(`${o.name}.zip`, zip(g.files, o.name!));
        return { ok: true, text: `${where} (${g.files.size} files)${g.warnings.length ? `. ${g.warnings.join(" ")}` : ""}` };
      } catch (e) { return { ok: false, text: problems(e).join("\n") }; }
    },
    designs: {
      list: () => io.list(),
      open,
      create,
      pick: async () => {
        const p = await io.pick();
        if (!p) return null;
        const name = await unused(p.name.replace(/\.json$/i, "").replace(/[^A-Za-z0-9._-]+/g, "-") || "design");
        await io.write(name, p.text);
        return open(name);
      },
    },
  };
}
