import { useCallback } from "react";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Screen } from "../../../screen2app/src/core/model.ts";
import { addFlowScreen, convertToFlow } from "../ops/flow-convert.ts";
import { setBreakpoints, setKind, setNodeProp, setShow, type Value } from "../ops/flow-props.ts";
import { moveNode, reorder, ungroup, wrap } from "../ops/flow-tree.ts";
import type { Design } from "../ops/types.ts";
import { design, edit, type State } from "./state.ts";

/** the actions on a screen's container tree; an edit that cannot be done leaves the design alone and says why in the status bar */
export function useFlowActions(up: (f: (x: State) => State) => void, change: (f: (d: Design) => Design, key?: string) => void) {
  const attempt = useCallback((f: (x: State) => State) => up((x) => { try { return f(x); } catch (e) { return { ...x, note: e instanceof Error ? e.message : "could not do that" }; } }), [up]);
  const put = (f: (d: Design) => Design, key?: string) => attempt((x) => edit(x, f(design(x)), x.selected, key));
  return {
    setNode: (id: string, size: Size, key: string, v: Value) => put((d) => setNodeProp(d, id, size, key, v), `node:${id}:${size}:${key}`),
    setShow: (id: string, size: Size, on: boolean) => put((d) => setShow(d, id, size, on)),
    setKind: (id: string, kind: "row" | "column" | "grid") => put((d) => setKind(d, id, kind)),
    moveNode: (id: string, target: string, where: "before" | "after" | "inside") => put((d) => moveNode(d, id, target, where)),
    reorder: (id: string, delta: -1 | 1) => put((d) => reorder(d, id, delta)),
    ungroup: (id: string) => attempt((x) => edit(x, ungroup(design(x), id), null)),
    wrap: (id: string, kind: "row" | "column" | "grid") => attempt((x) => { const r = wrap(design(x), id, kind); return edit(x, r.design, r.id); }),
    setBreakpoints: (patch: { tablet?: number; desktop?: number }) => put((d) => setBreakpoints(d, patch), `breakpoints:${Object.keys(patch)[0]}`),
    convert: (s: Screen) => attempt((x) => ({ ...edit(x, convertToFlow(design(x), s), null), screen: s.id, size: "phone" })),
    addFlowScreen: (pitch?: number) => attempt((x) => {
      const r = addFlowScreen(design(x), `Screen ${design(x).frames.length + 1}`, pitch);
      return { ...edit(x, r.design, null), screen: r.id, size: "phone" };
    }),
  };
}
