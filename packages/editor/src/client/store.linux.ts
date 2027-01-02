import { One } from "one";
import { File, FileCreateFlags, FileQueryInfoFlags } from "one/linux/Gio";
import { get_home_dir, mkdir_with_parents } from "one/linux/GLib";
import { generate } from "./windowGenerator.ts";
import { windowStore, type Files } from "./windowStore.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

/** Designs and exported zips live in ~/Documents/screen2app, written through GIO (there is no One.FileSystem on Linux). */
const dir = `${get_home_dir()}/Documents/screen2app`;
const at = (name: string) => File.new_for_path(`${dir}/${name}`);
const ready = () => void mkdir_with_parents(dir, 0o755);
const text = (f: { load_contents(c: null): [boolean, Uint8Array, string] }) => new TextDecoder().decode(f.load_contents(null)[1]);
const put = (name: string, bytes: Uint8Array) => { ready(); at(name).replace_contents(bytes, null, false, FileCreateFlags.NONE, null); };
/** the size of the file on disk, or null when it is not there */
const sizeOf = (name: string): number | null => (at(name).query_exists(null) ? at(name).query_info("standard::size", FileQueryInfoFlags.NONE, null).get_size() : null);

const files: Files = {
  list: async () => {
    ready();
    const names: string[] = [];
    const e = File.new_for_path(dir).enumerate_children("standard::name", FileQueryInfoFlags.NONE, null);
    for (let i = e.next_file(null); i; i = e.next_file(null)) if (i.get_name().endsWith(".json")) names.push(i.get_name());
    return names.sort();
  },
  read: async (name) => (at(name).query_exists(null) ? text(at(name)) : null),
  write: async (name, body) => put(name, new TextEncoder().encode(body)),
  pick: async () => {
    const r = await One.DocumentPicker.getDocument({ type: ["application/json", "text/plain"] });
    return r.canceled ? null : { name: r.assets[0].name, text: text(File.new_for_uri(r.assets[0].uri)) };
  },
  deliver: async (name, bytes) => {
    put(name, bytes);
    if (sizeOf(name) !== bytes.length) throw new Error(`${name} was not written to ${dir}`);
    return `Saved ${dir}/${name}`;
  },
};

export const store = windowStore(files, generate);
