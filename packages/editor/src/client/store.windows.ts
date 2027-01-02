import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { FileOpenPicker } from "one/windows/Windows.Storage.Pickers";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

/** Designs and exported zips live in Documents\screen2app. One has no FileSystem on Windows, but the app's JavaScript runs in Bun, which has node:fs. */
const dir = join(homedir(), "Documents", "screen2app");
const ready = () => void mkdirSync(dir, { recursive: true });
const put = (name: string, bytes: Uint8Array) => { ready(); writeFileSync(join(dir, name), bytes); };

const files: Files = {
  list: async () => {
    ready();
    return readdirSync(dir).filter((n) => n.endsWith(".json")).sort();
  },
  read: async (name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : null),
  write: async (name, body) => put(name, new TextEncoder().encode(body)),
  pick: async () => {
    const picker = new FileOpenPicker();
    picker.fileTypeFilter.append(".json");
    const f = await picker.pickSingleFileAsync();
    return f ? { name: basename(f.path), text: readFileSync(f.path, "utf8") } : null;
  },
  deliver: async (name, bytes) => (put(name, bytes), `Saved ${join(dir, name)}`),
};

export const store = windowStore(files, generate);
