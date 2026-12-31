import { useCallback, useEffect, useState } from "react";
import type { Design } from "../ops/types.ts";
import { deleteItem, duplicateItem, moveGroup, setProp, type Value } from "../ops/edit.ts";
import { insertItem } from "../ops/insert.ts";
import { addScreen, removeScreen, setScreen } from "../ops/screens.ts";
import { locate } from "../ops/find.ts";
import { design, dirty, doRedo, doUndo, edit, initial, markSaved, select, zoomTo, type State } from "./state.ts";

const post = (url: string, method: string, body: unknown) =>
  fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, body: await r.json() }));

export type ExportReply = { ok: boolean; text: string };

export function useEditor() {
  const [s, setS] = useState<State | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/design").then((r) => r.json()).then((j) => (j.design ? setS(initial(j.file, j.design, j.fonts ?? {})) : setError(j.error ?? "could not read the design")));
  }, []);
  const up = useCallback((f: (x: State) => State) => setS((x) => (x ? f(x) : x)), []);
  const change = useCallback((f: (d: Design) => Design, key?: string) => up((x) => edit(x, f(design(x)), x.selected, key)), [up]);

  const act = {
    select: (id: string | null) => up((x) => select(x, id)),
    screen: (id: string) => up((x) => ({ ...x, screen: id })),
    zoom: (z: number) => up((x) => zoomTo(x, z)),
    undo: () => up(doUndo),
    redo: () => up(doRedo),
    set: (id: string, key: string, v: Value) => change((d) => setProp(d, id, key, v), `set:${id}:${key}`),
    move: (gid: string, x: number, y: number) => change((d) => moveGroup(d, gid, x, y), `move:${gid}`),
    remove: (id: string) => change((d) => deleteItem(d, id)),
    duplicate: (id: string) => up((x) => { const r = duplicateItem(design(x), id); return edit(x, r.design, r.id); }),
    insert: (kind: string) => up((x) => {
      const sel = x.selected ? locate(design(x), x.selected) : null;
      const target = sel ? { groupId: sel.group.id } : { frameId: x.screen ?? design(x).frames[0].id };
      const r = insertItem(design(x), kind, target);
      return edit(x, r.design, r.id);
    }),
    addScreen: (pitch?: number) => up((x) => {
      const d = design(x);
      const r = addScreen(d, `Screen ${d.frames.length + 1}`, pitch);
      return { ...edit(x, r.design, null), screen: r.id };
    }),
    setScreen: (id: string, patch: { name?: string; note?: string }) => change((d) => setScreen(d, id, patch), `screen:${id}:${Object.keys(patch)[0]}`),
    removeScreen: (id: string, owned: Set<string>) => up((x) => {
      const next = removeScreen(design(x), id, owned);
      return { ...edit(x, next, null), screen: next.frames[0].id };
    }),
    save: async () => {
      if (!s) return;
      const r = await post("/api/design", "PUT", { design: design(s) });
      up((x) => (r.ok ? markSaved(x) : { ...x, note: "Save failed" }));
    },
    export: async (options: object): Promise<ExportReply> => {
      if (!s) return { ok: false, text: "" };
      const r = await post("/api/export", "POST", { design: design(s), options: { ...s.fonts, ...options } });
      const b = r.body;
      if (!r.ok) return { ok: false, text: (b.problems ?? [b.error]).join("\n") };
      return { ok: true, text: `${b.mode === "merged" ? "Merged into" : "Created"} ${b.out} (${b.files} files)${b.conflicts.length ? `. Conflicts in: ${b.conflicts.join(", ")}` : ""}` };
    },
  };
  return { s, error, act, dirty: s ? dirty(s) : false };
}

export type Actions = ReturnType<typeof useEditor>["act"];
