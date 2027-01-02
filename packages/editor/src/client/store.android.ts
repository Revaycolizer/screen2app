import { One } from "one";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

const { File, Directory, Paths } = One.FileSystem;

/** Designs live in the app's Documents/designs folder. An export is written as a zip straight to the public Downloads folder; if Android refuses that, it stays in Documents/exports and the share sheet opens. */
const folder = () => { const d = new Directory(Paths.document, "designs"); if (!d.exists) d.create(); return d; };
const at = (name: string) => new File(folder(), name);
const exports = () => { const d = new Directory(Paths.document, "exports"); if (!d.exists) d.create(); return d; };

const files: Files = {
  list: async () => folder().list().filter((f: { name: string }) => f.name.endsWith(".json")).map((f: { name: string }) => f.name).sort(),
  read: async (name) => (at(name).exists ? at(name).text() : null),
  write: async (name, body) => at(name).write(body),
  pick: async () => {
    const r = await One.DocumentPicker.getDocument({ type: ["application/json", "text/plain", "*/*"] });
    return r.canceled ? null : { name: r.assets[0].name, text: await (await fetch(r.assets[0].uri)).text() };
  },
  deliver: async (name, bytes) => {
    const kept = new File(exports(), name);
    await kept.write(bytes);
    try {
      const pub = new File(`file:///storage/emulated/0/Download/${name}`);
      await pub.write(bytes);
      return `Created ${name} in Downloads`;
    } catch {
      const c = new File(Paths.cache, name); // the share sheet only takes files from the app cache
      await c.write(bytes);
      const r = await One.Share.share([{ type: "file", value: c.uri }]);
      return `Created ${name} in the app's Documents/exports` + (r.completed ? ", and shared it" : ". Downloads is not writable here and the share sheet was closed; the zip is in the app's storage");
    }
  },
};

export const store = windowStore(files, generate);
