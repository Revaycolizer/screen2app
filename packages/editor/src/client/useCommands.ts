import type { Model } from "../../../screen2app/src/core/model.ts";
import { buildCommands, type Command } from "./commands.ts";
import { ownedIds } from "./owned.ts";
import { design, dirty, history, type State } from "./state.ts";
import type { Ui } from "./useUi.ts";
import type { Actions } from "./useEditor.ts";

/** the width of a screen plus the gap, so a new screen lands next to the last one */
export const pitchOf = (m: Model | null | undefined) => (m?.screens[0]?.w ?? 412) + 80;

/** the screen being edited, and the call that deletes it together with the parts drawn on it */
export function dropScreen(s: State, m: Model | null | undefined, act: Actions): () => void {
  return () => {
    const cur = m?.screens.find((x) => x.id === s.screen) ?? m?.screens[0];
    if (cur) act.removeScreen(cur.id, ownedIds(cur));
  };
}

/** the commands the command bar can run right now */
export function commandsFor(s: State, m: Model | null | undefined, act: Actions, ui: Ui, problems: number, fit: () => void): Command[] {
  const h = history(s);
  return buildCommands({
    screens: design(s).frames.map((f) => ({ id: f.id, name: f.name })),
    selected: !!s.selected, canUndo: h.undo, canRedo: h.redo, dirty: dirty(s), problems,
    theme: ui.theme, preview: ui.mode === "preview", panel: ui.panel, tool: ui.tool,
    go: {
      save: act.save, undo: act.undo, redo: act.redo, duplicate: () => s.selected && act.duplicate(s.selected), remove: () => s.selected && act.remove(s.selected),
      insert: () => ui.setInserting(true), ask: () => ui.setAsking(true), aiSettings: () => ui.setAiSettings(true), newScreen: () => act.addScreen(pitchOf(m)), exportDesign: () => ui.setExporting(true), fit,
      zoom: act.zoom, zoomBy: (d) => act.zoom(s.zoom + d), togglePanel: () => ui.setPanel(!ui.panel),
      togglePreview: () => ui.setMode(ui.mode === "preview" ? "design" : "preview"), flipTheme: ui.flip, showProblems: () => ui.setDrawer(true),
      tool: ui.setTool, goto: act.screen,
    },
  });
}
