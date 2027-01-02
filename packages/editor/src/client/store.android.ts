import { One } from "one";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

const { File, Directory, Paths } = One.FileSystem;

/** Designs live in the app's Documents/designs folder. An export is written, through Android's folder chooser (the way Android lets an app save into Downloads), to the folder the person picks; a copy stays in Documents/exports, and if no folder is chosen or the write does not check out, the share sheet opens. */
const folder = () => { const d = new Directory(Paths.document, "designs"); if (!d.exists) d.create(); return d; };
const at = (name: string) => new File(folder(), name);
const exports = () => { const d = new Directory(Paths.document, "exports"); if (!d.exists) d.create(); return d; };

/** write the zip into a folder the person chose; says where, or null when there is no folder or the file is not really there */
const intoChosenFolder = async (name: string, bytes: Uint8Array): Promise<string | null> => {
  try {
    const chosen = await One.DocumentPicker.getDirectory();
    if (chosen.canceled) return null;
    const f = chosen.directory.createFile(name, "application/zip");
    await f.write(bytes);
    // only say it was saved when the file is there with the right size
    return f.exists && f.size === bytes.length ? `Saved ${name} in the folder "${chosen.directory.name}"` : null;
  } catch { return null; }
};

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
    const saved = await intoChosenFolder(name, bytes);
    if (saved) return saved;
    const c = new File(Paths.cache, name); // the share sheet only takes files from the app cache
    await c.write(bytes);
    const r = await One.Share.share([{ type: "file", value: c.uri }]);
    return `No folder was saved to. ${name} is in the app's Documents/exports` + (r.completed ? ", and was shared" : "; the share sheet was closed, so it was not sent anywhere");
  },
};

export const store = windowStore(files, generate);
