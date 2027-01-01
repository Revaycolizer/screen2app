import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import { locate } from "../ops/find.ts";
import { withBoxIds } from "../ops/flow.ts";
import { locateNode } from "../ops/flow-tree.ts";
import { amend, canRedo, canUndo, commit, redo, start, undo, type History } from "../ops/history.ts";
import { largeFrame, screenFrames } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";

export type Fonts = { fontCss?: string; iconFontCss?: string; iconFontFamily?: string };
export type State = {
  h: History<Design>;
  saved: string;
  file: string;
  fonts: Fonts;
  /** the files in `components/` beside the design */
  files: string[];
  selected: string | null;
  screen: string | null;
  /** which layout of the screen is being edited; "large" only counts while the screen has one */
  layout: "phone" | "large";
  /** the size a screen of containers is drawn and edited at */
  size: Size;
  zoom: number;
  note: string;
  /** the gesture the last edit belonged to, so a burst of edits (typing, dragging) is one undo step */
  last: { key: string; at: number } | null;
};

const BURST_MS = 1000;

export const initial = (file: string, raw: Design, fonts: Fonts, files: string[] = []): State => withIds(raw, (d) => ({
  h: start(d), saved: JSON.stringify(d), file, fonts, files, selected: null, screen: screenFrames(d)[0]?.id ?? null, layout: "phone", size: "phone", zoom: 0.6, note: "", last: null,
}));

/** every container gets an id written in the file before the first edit, so ids do not move when the tree does */
const withIds = (d: Design, make: (d: Design) => State): State => make(withBoxIds(d));

export const design = (s: State): Design => s.h.present;
/** the layout being edited: the Large one only if the current screen has it */
export const layoutOf = (s: State): "phone" | "large" => (s.layout === "large" && s.screen && largeFrame(design(s), s.screen) ? "large" : "phone");
export const dirty = (s: State) => JSON.stringify(s.h.present) !== s.saved;
export const history = (s: State) => ({ undo: canUndo(s.h), redo: canRedo(s.h) });

/** drop a selection that no longer exists (after delete, undo or redo) */
const settle = (s: State): State => (s.selected && !locate(design(s), s.selected) && !locateNode(design(s), s.selected) ? { ...s, selected: null } : s);

/** apply an edit. With a `key`, edits with the same key less than a second apart amend the last undo step. */
export function edit(s: State, next: Design, select: string | null = s.selected, key?: string, now = Date.now()): State {
  const merge = !!key && s.last?.key === key && now - s.last.at < BURST_MS;
  return settle({ ...s, h: merge ? amend(s.h, next) : commit(s.h, next), selected: select, note: "", last: key ? { key, at: now } : null });
}
export const doUndo = (s: State) => settle({ ...s, h: undo(s.h), last: null });
export const doRedo = (s: State) => settle({ ...s, h: redo(s.h), last: null });
export const markSaved = (s: State): State => ({ ...s, saved: JSON.stringify(design(s)), note: "Saved" });
export const select = (s: State, id: string | null): State => ({ ...s, selected: id });
export const zoomTo = (s: State, z: number): State => ({ ...s, zoom: Math.min(2, Math.max(0.2, Math.round(z * 100) / 100)) });
