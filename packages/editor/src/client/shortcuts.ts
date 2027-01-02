import { useRef } from "react";
import { useCommand } from "one";
import type { Actions } from "./useEditor.ts";
import type { State } from "./state.ts";

type Ui = { insert: () => void; escape: () => void; tool: (t: "select" | "hand") => void; palette: () => void; project: (m: "new" | "rename") => void; projects: () => void; exportIt: () => void; variables: () => void };

/** The same keys as the browser editor, as One commands (they are also the window's menu bar, see windowCommands.ts) */
export function useShortcuts(s: State | null, act: Actions, ui: Ui) {
  // a command keeps the handler it was first given, so each one reads the latest state through this ref
  const now = useRef({ s, act, ui });
  now.current = { s, act, ui };
  const run = (f: (s: State, a: Actions, u: Ui) => void) => () => { const n = now.current; if (n.s) f(n.s, n.act, n.ui); };
  useCommand("file.new", () => now.current.ui.project("new"));
  useCommand("file.open", () => now.current.ui.projects());
  useCommand("file.rename", () => now.current.ui.project("rename"));
  useCommand("file.export", () => now.current.ui.exportIt());
  useCommand("file.save", () => void now.current.act.save());
  useCommand("edit.undo", run((_, a) => a.undo()));
  useCommand("edit.redo", run((_, a) => a.redo()));
  useCommand("edit.duplicate", run((s, a) => s.selected && a.duplicate(s.selected)));
  useCommand("edit.delete", run((s, a) => s.selected && a.remove(s.selected)));
  useCommand("edit.deselect", () => { now.current.act.select(null); now.current.ui.escape(); });
  useCommand("view.zoomIn", run((s, a) => a.zoom(s.zoom + 0.1)));
  useCommand("view.zoomOut", run((s, a) => a.zoom(s.zoom - 0.1)));
  useCommand("view.variables", () => now.current.ui.variables());
  useCommand("view.commands", () => now.current.ui.palette());
  useCommand("tool.select", () => now.current.ui.tool("select"));
  useCommand("tool.hand", () => now.current.ui.tool("hand"));
  useCommand("insert.part", () => now.current.ui.insert());
}
