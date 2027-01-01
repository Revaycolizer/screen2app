import { useCallback } from "react";
import { addEntry, removeEntry, renameEntry, type Entry } from "../ops/items.ts";
import { setCustomProp } from "../ops/custom.ts";
import * as data from "../ops/data.ts";
import * as server from "../ops/server.ts";
import { setListRender, type ListRender } from "../ops/listrender.ts";
import { setRenderMode, type RenderMode } from "../ops/render.ts";
import { addCommand, removeCommand, setCommand, setWindow } from "../ops/desktop.ts";
import type { Command } from "../../../screen2app/src/core/desktop.ts";
import type { Value } from "../../../screen2app/src/core/components.ts";
import { setLink, type Link } from "../ops/links.ts";
import type { Design } from "../ops/types.ts";
import { design, edit, type State } from "./state.ts";

/** edits of a part's links and its own list of items; one that cannot be done leaves the design alone and says why in the status bar */
export function useItemActions(up: (f: (x: State) => State) => void) {
  const attempt = useCallback((f: (x: State) => State) => up((x) => { try { return f(x); } catch (e) { return { ...x, note: e instanceof Error ? e.message : "could not do that" }; } }), [up]);
  const put = (f: (d: Design) => Design, key?: string) => attempt((x) => edit(x, f(design(x)), x.selected, key));
  return {
    setLink: (id: string, slot: string, link: Link | null) => put((d) => setLink(d, id, slot, link), `link:${id}:${slot}`),
    renameEntry: (id: string, i: number, patch: Partial<Entry>) => put((d) => renameEntry(d, id, i, patch), `entry:${id}:${i}:${Object.keys(patch)[0]}`),
    setCustomProp: (id: string, key: string, v: Value | null) => put((d) => setCustomProp(d, id, key, v), `prop:${id}:${key}`),
    setWindow: (p: { title?: string; menu?: string; size?: [number, number] | null }) => put((d) => setWindow(d, p), `window:${Object.keys(p)[0]}`),
    setRenderMode: (screenId: string | null, mode: RenderMode | null) => put((d) => setRenderMode(d, screenId, mode), `render:${screenId ?? "app"}`),
    addTable: () => put(data.addTable), removeTable: (i: number) => put((d) => data.removeTable(d, i)),
    renameTable: (i: number, n: string) => put((d) => data.renameTable(d, i, n)), setPublic: (i: number, on: boolean) => put((d) => data.setPublic(d, i, on)),
    addColumn: (i: number) => put((d) => data.addColumn(d, i)), removeColumn: (i: number, c: number) => put((d) => data.removeColumn(d, i, c)),
    setColumn: (i: number, c: number, p: data.ColumnPatch) => put((d) => data.setColumn(d, i, c, p)),
    setSecurityHeaders: (on: boolean) => put((d) => server.setSecurityHeaders(d, on)), setAnySite: (on: boolean) => put((d) => server.setAnySite(d, on)),
    addOrigin: (o: string) => put((d) => server.addOrigin(d, o)), setOrigin: (i: number, o: string) => put((d) => server.setOrigin(d, i, o)), removeOrigin: (i: number) => put((d) => server.removeOrigin(d, i)),
    setListRender: (id: string, m: ListRender) => put((d) => setListRender(d, id, m), `lists:${id}`),
    addCommand: () => put(addCommand),
    setCommand: (i: number, p: Partial<Command>) => put((d) => setCommand(d, i, p), `command:${i}:${Object.keys(p)[0]}`),
    removeCommand: (i: number) => put((d) => removeCommand(d, i)),
    addEntry: (id: string) => put((d) => addEntry(d, id)),
    removeEntry: (id: string, i: number) => put((d) => removeEntry(d, id, i)),
  };
}
