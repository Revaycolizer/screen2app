import { SIZES, type Size } from "../../../screen2app/src/core/flow-model.ts";
import type { UiIcon } from "./icons.ts";
import { SIZE_LABEL } from "./sizes.ts";
import type { Theme } from "./theme.ts";

export type Tool = "select" | "hand";
export type Command = { id: string; group: string; title: string; icon: UiIcon; keys?: string; run: () => void };

/** what the editor knows right now, and what each command is allowed to do about it */
export type Ctx = {
  screens: { id: string; name: string }[];
  selected: boolean; canUndo: boolean; canRedo: boolean; dirty: boolean; problems: number;
  theme: Theme; preview: boolean; panel: boolean; tool: Tool;
  hasLarge: boolean; layout: "phone" | "large";
  /** the current screen is built from containers, drawn at `size` */
  flowed: boolean; size: Size;
  /** what the selection is in a screen of containers: nothing, a part, or a container (`top` for a screen's first) */
  tree: "none" | "part" | "box" | "top"; convertible: boolean;
  go: {
    save: () => void; undo: () => void; redo: () => void; duplicate: () => void; remove: () => void; insert: () => void; ask: () => void; aiSettings: () => void; variables?: () => void; newProject?: () => void; projects?: () => void; rename?: () => void;
    newScreen: () => void; newFlowScreen: () => void; convert: () => void; wrap: (k: "row" | "column" | "grid") => void; ungroup: () => void; reorder: (d: -1 | 1) => void; addLarge: (copy: boolean) => void; removeLarge: () => void; layout: (l: "phone" | "large") => void; size: (s: Size) => void; exportDesign: () => void; fit: () => void; zoom: (z: number) => void; zoomBy: (d: number) => void;
    togglePanel: () => void; togglePreview: () => void; flipTheme: () => void; showProblems: () => void; tool: (t: Tool) => void; goto: (id: string) => void;
  };
};

const c = (group: string, id: string, title: string, icon: UiIcon, run: () => void, keys?: string): Command => ({ group, id, title, icon, run, keys });

/** every command that can run right now: a command that cannot (nothing to undo, nothing selected) is left out, not greyed */
export function buildCommands(x: Ctx): Command[] {
  const g = x.go;
  const list: (Command | false)[] = [
    c("Create", "insert", "Insert a part…", "plus", g.insert, "I"),
    c("Create", "screen", "New screen", "phone", g.newScreen),
    c("Create", "screen-flow", "New responsive screen", "frame", g.newFlowScreen),
    x.convertible && c("Edit", "convert", "Make this screen responsive (containers)", "group", g.convert),
    x.tree !== "none" && c("Edit", "wrap-row", "Wrap the selection in a row", "group", () => g.wrap("row")),
    x.tree !== "none" && c("Edit", "wrap-col", "Wrap the selection in a column", "group", () => g.wrap("column")),
    x.tree !== "none" && c("Edit", "wrap-grid", "Wrap the selection in a grid", "group", () => g.wrap("grid")),
    x.tree === "box" && c("Edit", "ungroup", "Ungroup the selected container", "group", g.ungroup),
    (x.tree === "part" || x.tree === "box") && c("Edit", "earlier", "Move the selection earlier", "up", () => g.reorder(-1)),
    (x.tree === "part" || x.tree === "box") && c("Edit", "later", "Move the selection later", "down", () => g.reorder(1)),
    !x.hasLarge && !x.flowed && c("Create", "large", "Add a large layout (copy of the phone layout)", "frame", () => g.addLarge(true)),
    !x.hasLarge && !x.flowed && c("Create", "large-empty", "Add an empty large layout", "frame", () => g.addLarge(false)),
    x.hasLarge && x.layout === "phone" && c("View", "to-large", "Edit the large layout", "frame", () => g.layout("large")),
    x.hasLarge && x.layout === "large" && c("View", "to-phone", "Edit the phone layout", "phone", () => g.layout("phone")),
    x.hasLarge && c("Edit", "rm-large", "Remove the large layout", "trash", g.removeLarge),
    ...SIZES.map((z) => x.flowed && z !== x.size && c("View", `size-${z}`, `Draw at ${SIZE_LABEL[z].toLowerCase()} size`, "frame", () => g.size(z))),
    c("AI", "ask", "Ask AI to change the design…", "sparkle", g.ask),
    ...(g.newProject ? [c("Project", "project-new", "New project…", "file", g.newProject), c("Project", "project-open", "Open project…", "file", g.projects!), c("Project", "project-rename", "Rename project…", "file", g.rename!)] : []),
    ...(g.variables ? [c("Project", "variables", "Color variables", "design", g.variables)] : []),
    c("AI", "ai-set", "AI provider, key and model…", "design", g.aiSettings),
    x.selected && c("Edit", "dup", "Duplicate the selected part", "copy", g.duplicate, "Ctrl D"),
    x.selected && c("Edit", "del", "Delete the selected part", "trash", g.remove, "Del"),
    x.canUndo && c("Edit", "undo", "Undo", "undo", g.undo, "Ctrl Z"),
    x.canRedo && c("Edit", "redo", "Redo", "redo", g.redo, "Ctrl Shift Z"),
    ...x.screens.map((s) => c("Go to", `go-${s.id}`, `Go to ${s.name}`, "phone", () => g.goto(s.id))),
    c("View", "fit", "Fit every screen in the window", "fit", g.fit),
    c("View", "z100", "Zoom to 100%", "search", () => g.zoom(1)),
    c("View", "zin", "Zoom in", "plus", () => g.zoomBy(0.1), "Ctrl ="),
    c("View", "zout", "Zoom out", "minus", () => g.zoomBy(-0.1), "Ctrl -"),
    x.tool !== "hand" && c("View", "hand", "Hand tool: drag to move around", "hand", () => g.tool("hand"), "H"),
    x.tool !== "select" && c("View", "select", "Select tool", "cursor", () => g.tool("select"), "V"),
    c("View", "panel", x.panel ? "Hide screens and layers" : "Show screens and layers", "layers", g.togglePanel),
    c("View", "preview", x.preview ? "Back to Design" : "Preview without the panels", "eye", g.togglePreview),
    c("View", "theme", `Switch to the ${x.theme === "dark" ? "light" : "dark"} theme`, x.theme === "dark" ? "sun" : "moon", g.flipTheme),
    x.problems > 0 && c("View", "problems", `Show ${x.problems} problem${x.problems > 1 ? "s" : ""}`, "problems", g.showProblems),
    x.dirty && c("File", "save", "Save", "save", g.save, "Ctrl S"),
    x.problems === 0 && c("File", "export", "Export the One app…", "export", g.exportDesign),
  ];
  return list.filter((v): v is Command => !!v);
}

/** every word typed must appear in the group or the title */
export function filterCommands(list: Command[], q: string): Command[] {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((k) => w.every((t) => `${k.group} ${k.title}`.toLowerCase().includes(t)));
}
