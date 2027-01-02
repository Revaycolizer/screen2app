import { FileOpenPicker } from "one/windows/Windows.Storage.Pickers";
import { env, listJson, readText, sizeOf, writeBytes } from "./bunFiles.ts";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

/** Designs and exported zips live in Documents\screen2app. There is no One.FileSystem on Windows: see bunFiles.ts. */
const dir = `${env("USERPROFILE") || "C:\\Users\\Public"}\\Documents\\screen2app`;
const put = (name: string, bytes: Uint8Array | string) => writeBytes(`${dir}\\${name}`, bytes).then(() => undefined);

const files: Files = {
  list: async () => {
    try { return listJson(dir); } catch { return []; }
  },
  read: (name) => readText(`${dir}\\${name}`),
  write: (name, body) => put(name, body),
  pick: async () => {
    const picker = new FileOpenPicker();
    picker.fileTypeFilter.append(".json");
    const f = await picker.pickSingleFileAsync();
    const text = f ? await readText(f.path) : null;
    return f && text !== null ? { name: f.name, text } : null;
  },
  deliver: async (name, bytes) => {
    await put(name, bytes);
    if ((await sizeOf(`${dir}\\${name}`)) !== bytes.length) throw new Error(`${name} was not written to ${dir}`);
    return `Saved ${dir}\\${name}`;
  },
};

export const store = windowStore(files, generate);
