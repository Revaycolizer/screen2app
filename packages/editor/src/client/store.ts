import { apiUrl, post } from "./api.ts";
import type { Store } from "./storeTypes.ts";

export type { Designs, ExportReply, Loaded, Store } from "./storeTypes.ts";

/** The editor's own server (bun run editor): the design is a file beside it, and Export writes a folder next to that file. */
export const serverStore: Store = {
  kind: "folder",
  load: () => fetch(apiUrl("/api/design")).then((r) => r.json()).catch(() => ({ error: "the editor could not be reached", fonts: {}, componentFiles: [], file: "" })),
  componentFiles: () => fetch(apiUrl("/api/design")).then((r) => r.json()).then((j) => (Array.isArray(j.componentFiles) ? j.componentFiles : null)).catch(() => null),
  save: async (design) => {
    const r = await post("/api/design", "PUT", { design });
    return { ok: r.ok, componentFiles: r.body.componentFiles };
  },
  exportProject: async (design, options) => {
    const r = await post("/api/export", "POST", { design, options });
    const b = r.body;
    if (!r.ok) return { ok: false, text: (b.problems ?? [b.error]).join("\n") };
    return { ok: true, text: `${b.mode === "merged" ? "Merged into" : "Created"} ${b.out} (${b.files} files)${b.conflicts.length ? `. Conflicts in: ${b.conflicts.join(", ")}` : ""}` };
  },
};

/** The store of this platform: the server on the web (and here, for tests); a window picks its own in store.linux.ts and store.android.ts. */
export const store: Store = serverStore;
