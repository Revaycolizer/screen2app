import { useCallback, useEffect, useState } from "react";
import type { Design } from "../ops/types.ts";
import { deleteItem, duplicateItem, moveGroup, setProp, type Value } from "../ops/edit.ts";
import { insertItem } from "../ops/insert.ts";
import { addLarge, largeFrame, removeLarge, screenFrames, setLarge } from "../ops/layouts.ts";
import { addScreen, removeScreen, setScreen } from "../ops/screens.ts";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import { locate } from "../ops/find.ts";
import { boxes, isFlowed, prune, withBoxIds } from "../ops/flow.ts";
import { deleteBox, insertFlowed, parentBox, placeCopy } from "../ops/flow-edit.ts";
import { store, type ExportReply, type Loaded } from "./store";
import { useItemActions } from "./useItemActions.ts";
import { useColorActions } from "./useColorActions.ts";
import { useFlowActions } from "./useFlowActions.ts";
import { design, dirty, doRedo, doUndo, edit, initial, layoutOf, markSaved, select, zoomTo, type State } from "./state.ts";

export type { ExportReply };

export function useEditor() {
  const [s, setS] = useState<State | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    store.load().then((j) => (j.design ? setS(initial(j.file, j.design, j.fonts ?? {}, j.componentFiles ?? [])) : setError(j.error ?? "could not read the design")));
  }, []);
  const up = useCallback((f: (x: State) => State) => setS((x) => (x ? f(x) : x)), []);
  useEffect(() => { // a file added to components/ while the editor is open: look again when the window is back in front
    const look = () => void store.componentFiles().then((f) => f && up((x) => (JSON.stringify(x.files) === JSON.stringify(f) ? x : { ...x, files: f })));
    window.addEventListener("focus", look);
    return () => window.removeEventListener("focus", look);
  }, [up]);
  const change = useCallback((f: (d: Design) => Design, key?: string) => up((x) => edit(x, f(design(x)), x.selected, key)), [up]);

  const act = {
    ...useFlowActions(up, change),
    ...useItemActions(up),
    ...useColorActions(change, () => (s ? design(s) : null)),
    select: (id: string | null) => up((x) => select(x, id)),
    screen: (id: string, layout?: "phone" | "large") => up((x) => ({ ...x, screen: id, ...(layout ? { layout } : {}) })),
    layout: (layout: "phone" | "large") => up((x) => ({ ...x, layout })),
    size: (size: Size) => up((x) => ({ ...x, size })),
    zoom: (z: number) => up((x) => zoomTo(x, z)),
    undo: () => up(doUndo),
    redo: () => up(doRedo),
    set: (id: string, key: string, v: Value) => change((d) => setProp(d, id, key, v), `set:${id}:${key}`),
    move: (gid: string, x: number, y: number) => change((d) => moveGroup(d, gid, x, y), `move:${gid}`),
    remove: (id: string) => change((d) => (locate(d, id) ? prune(deleteItem(d, id)) : boxes(d).get(id)?.parent ? deleteBox(d, id) : d.groups.some((g) => g.id === id) ? prune({ ...d, groups: d.groups.filter((g) => g.id !== id) }) : d)),
    duplicate: (id: string) => up((x) => {
      if (!locate(design(x), id)) return x; // a container is not duplicated
      const r = duplicateItem(design(x), id);
      return edit(x, placeCopy(r.design, id, r.id), r.id);
    }),
    insert: (kind: string) => up((x) => {
      const sel = x.selected ? locate(design(x), x.selected) : null;
      const lf = layoutOf(x) === "large" && x.screen ? largeFrame(design(x), x.screen) : undefined;
      const frameId = x.screen ?? screenFrames(design(x))[0].id;
      if (isFlowed(design(x).frames.find((f) => f.id === frameId))) {
        const into = x.selected && boxes(design(x)).has(x.selected) ? x.selected : x.selected ? parentBox(design(x), x.selected) : null;
        const r = insertFlowed(design(x), kind, frameId, into);
        return edit(x, r.design, r.id);
      }
      const target = sel ? { groupId: sel.group.id } : { frameId: lf?.id ?? frameId };
      const r = insertItem(design(x), kind, target);
      return edit(x, r.design, r.id);
    }),
    apply: (d: Design) => up((x) => ({ ...edit(x, withBoxIds(d), null), screen: screenFrames(d).some((f) => f.id === x.screen) ? x.screen : (screenFrames(d)[0]?.id ?? null) })),
    addScreen: (pitch?: number) => up((x) => {
      const d = design(x);
      const r = addScreen(d, `Screen ${screenFrames(d).length + 1}`, pitch);
      return { ...edit(x, r.design, null), screen: r.id };
    }),
    setScreen: (id: string, patch: { name?: string; note?: string }) => change((d) => setScreen(d, id, patch), `screen:${id}:${Object.keys(patch)[0]}`),
    removeScreen: (id: string, owned: Set<string>) => up((x) => {
      const next = removeScreen(design(x), id, owned);
      return { ...edit(x, next, null), screen: screenFrames(next)[0].id, layout: "phone" };
    }),
    addLarge: (screenId: string, copy?: { owned: Set<string>; width: number }) => up((x) => {
      const r = addLarge(design(x), screenId, copy);
      return { ...edit(x, r.design, null), screen: screenId, layout: "large" };
    }),
    removeLarge: (screenId: string, owned: Set<string>) => up((x) => ({ ...edit(x, removeLarge(design(x), screenId, owned), null), layout: "phone" })),
    setLarge: (screenId: string, patch: { w?: number; h?: number }) => change((d) => setLarge(d, screenId, patch), `large:${screenId}:${Object.keys(patch)[0]}`),
    save: async () => {
      if (!s) return;
      const r = await store.save(design(s));
      up((x) => (r.ok ? { ...markSaved(x), files: r.componentFiles ?? x.files } : { ...x, note: "Save failed" }));
    },
    /** switch to another design (from the Designs dialog): save the open one first, so nothing is lost */
    openDesign: async (get: () => Promise<Loaded | null>) => {
      if (s && dirty(s)) { const r = await store.save(design(s)); if (!r.ok) return up((x) => ({ ...x, note: "Save failed" })); }
      const l = await get();
      if (!l) return;
      if (l.design) setS(initial(l.file, l.design, l.fonts ?? {}, l.componentFiles ?? []));
      else up((x) => ({ ...x, note: l.error ?? "not a design" }));
    },
    export: async (options: object): Promise<ExportReply> => (s ? store.exportProject(design(s), { ...s.fonts, ...options }) : { ok: false, text: "" }),
  };
  return { s, error, act, dirty: s ? dirty(s) : false };
}

export type Actions = ReturnType<typeof useEditor>["act"];
