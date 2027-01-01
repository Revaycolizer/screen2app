import type { Model } from "../../../screen2app/src/core/model.ts";
import { buildCommands, type Command } from "./commands.ts";
import { isFlowed } from "../ops/flow.ts";
import { largeFrame, screenFrames } from "../ops/layouts.ts";
import { ownedAll, ownedIds } from "./owned.ts";
import { design, dirty, history, layoutOf, type State } from "./state.ts";
import type { Ui } from "./useUi.ts";
import type { Actions } from "./useEditor.ts";

/** the width of a screen plus the gap, so a new screen lands next to the last one */
export const pitchOf = (m: Model | null | undefined) => (m?.screens[0]?.w ?? 412) + 80;

/** the screen being edited, and the call that deletes it together with the parts drawn on it */
export function dropScreen(s: State, m: Model | null | undefined, act: Actions): () => void {
  return () => {
    const cur = m?.screens.find((x) => x.id === s.screen) ?? m?.screens[0];
    if (cur) act.removeScreen(cur.id, ownedAll(cur));
  };
}

const current = (s: State, m: Model | null | undefined) => m?.screens.find((x) => x.id === s.screen) ?? m?.screens[0];

/** add the current screen's Large layout, empty or as a copy of its Phone layout */
export const addLargeFor = (s: State, m: Model | null | undefined, act: Actions) => (copy: boolean) => {
  const cur = current(s, m);
  if (cur) act.addLarge(cur.id, copy ? { owned: ownedIds(cur), width: cur.w } : undefined);
};

/** remove the current screen's Large layout with the parts drawn on it */
export const removeLargeFor = (s: State, m: Model | null | undefined, act: Actions) => () => {
  const cur = current(s, m);
  if (cur?.large) act.removeLarge(cur.id, ownedIds(cur.large));
};

/** the commands the command bar can run right now */
export function commandsFor(s: State, m: Model | null | undefined, act: Actions, ui: Ui, problems: number, fit: () => void): Command[] {
  const h = history(s);
  return buildCommands({
    screens: screenFrames(design(s)).map((f) => ({ id: f.id, name: f.name })),
    hasLarge: !!(s.screen && largeFrame(design(s), s.screen)), layout: layoutOf(s),
    flowed: isFlowed(design(s).frames.find((f) => f.id === s.screen)), size: s.size,
    selected: !!s.selected, canUndo: h.undo, canRedo: h.redo, dirty: dirty(s), problems,
    theme: ui.theme, preview: ui.mode === "preview", panel: ui.panel, tool: ui.tool,
    go: {
      save: act.save, undo: act.undo, redo: act.redo, duplicate: () => s.selected && act.duplicate(s.selected), remove: () => s.selected && act.remove(s.selected),
      insert: () => ui.setInserting(true), ask: () => ui.setAsking(true), aiSettings: () => ui.setAiSettings(true), newScreen: () => act.addScreen(pitchOf(m)), addLarge: addLargeFor(s, m, act), removeLarge: removeLargeFor(s, m, act), layout: act.layout, size: act.size, exportDesign: () => ui.setExporting(true), fit,
      zoom: act.zoom, zoomBy: (d) => act.zoom(s.zoom + d), togglePanel: () => ui.setPanel(!ui.panel),
      togglePreview: () => ui.setMode(ui.mode === "preview" ? "design" : "preview"), flipTheme: ui.flip, showProblems: () => ui.setDrawer(true),
      tool: ui.setTool, goto: act.screen,
    },
  });
}
