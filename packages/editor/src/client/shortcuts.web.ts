import { useEffect } from "react";
import type { Actions } from "./useEditor.ts";
import type { State } from "./state.ts";

const typing = (e: KeyboardEvent) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");

type Ui = { insert: () => void; escape: () => void; tool: (t: "select" | "hand") => void; palette: () => void; project?: (m: "new" | "rename") => void; projects?: () => void; exportIt?: () => void; variables?: () => void };

/** I, V, H, Ctrl+K, Esc, Delete, Ctrl+Z / Ctrl+Shift+Z, Ctrl+D, Ctrl+S, Ctrl+= / Ctrl+-: keys never act while a field has focus, except Ctrl+S */
export function useShortcuts(s: State | null, act: Actions, ui: Ui) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === "s") return e.preventDefault(), void act.save();
      if (typing(e) || !s) return;
      if (mod && k === "z") return e.preventDefault(), void (e.shiftKey ? act.redo() : act.undo());
      if (mod && k === "d" && s.selected) return e.preventDefault(), void act.duplicate(s.selected);
      if (mod && (k === "=" || k === "+")) return e.preventDefault(), void act.zoom(s.zoom + 0.1);
      if (mod && k === "-") return e.preventDefault(), void act.zoom(s.zoom - 0.1);
      if (mod && k === "k") return e.preventDefault(), void ui.palette();
      if (!mod && !e.altKey && (k === "v" || k === "h")) return e.preventDefault(), void ui.tool(k === "h" ? "hand" : "select");
      if (!mod && !e.altKey && k === "i") return e.preventDefault(), void ui.insert();
      if (k === "escape") { act.select(null); ui.escape(); }
      if ((k === "delete" || k === "backspace") && s.selected) return e.preventDefault(), void act.remove(s.selected);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [s, act, ui]);
}
