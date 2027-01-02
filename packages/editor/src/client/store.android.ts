import { One } from "one";
import { saveToDownloads } from "./androidDownload.ts";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

const { File, Directory, Paths } = One.FileSystem;

/** Designs live in the app's Documents/designs folder. An export is added to the public Downloads folder through MediaStore and checked (androidDownload.ts); a copy stays in Documents/exports, and if Downloads does not take it the share sheet opens and the message says why. */
const folder = () => { const d = new Directory(Paths.document, "designs"); if (!d.exists) d.create(); return d; };
const at = (name: string) => new File(folder(), name);
const exports = () => { const d = new Directory(Paths.document, "exports"); if (!d.exists) d.create(); return d; };
const pathOf = (uri: string) => decodeURIComponent(uri.replace(/^file:\/\//, ""));

const files: Files = {
  list: async () => folder().list().filter((f: { name: string }) => f.name.endsWith(".json")).map((f: { name: string }) => f.name).sort(),
  read: async (name) => (at(name).exists ? at(name).text() : null),
  write: async (name, body) => at(name).write(body),
  pick: async () => {
    const r = await One.DocumentPicker.getDocument({ type: ["application/json", "text/plain", "*/*"] });
    return r.canceled ? null : { name: r.assets[0].name, text: await (await fetch(r.assets[0].uri)).text() };
  },
  deliver: async (name, bytes) => {
    await new File(exports(), name).write(bytes);
    const c = new File(Paths.cache, name); // the copy Android reads from, and the only place the share sheet takes files from
    await c.write(bytes);
    let why: string;
    try {
      const size = saveToDownloads(pathOf(c.uri), name, "application/zip");
      if (size === bytes.length) return `Saved ${name} in Downloads (${Math.round(size / 1024)} KB)`;
      why = `Android stored ${size} of ${bytes.length} bytes`;
    } catch (e) { why = e instanceof Error ? e.message : String(e); }
    const r = await One.Share.share([{ type: "file", value: c.uri }]);
    return `Could not save ${name} in Downloads (${why}). It is in the app's Documents/exports` + (r.completed ? ", and was shared" : "; the share sheet was closed, so it was not sent anywhere");
  },
};

export const store = windowStore(files, generate);
