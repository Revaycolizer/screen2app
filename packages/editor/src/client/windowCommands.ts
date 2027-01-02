/**
 * The editor's commands for a desktop window: one table feeds the menu bar and the key handlers.
 * A window has no "unless a text field has focus" rule, so keys a field types with (letters, Delete) use Ctrl combinations. Alt combinations did not reach the window under weston.
 */
export const COMMANDS = {
  "file.new": { label: "New project...", shortcut: "Mod+N" },
  "file.open": { label: "Open project...", shortcut: "Mod+O" },
  "file.rename": { label: "Rename project...", shortcut: "Mod+Shift+R" },
  "file.settings": { label: "Project settings...", shortcut: "Mod+Shift+P" },
  "file.save": { label: "Save", shortcut: "Mod+S" },
  "file.export": { label: "Export...", shortcut: "Mod+E" },
  "edit.undo": { label: "Undo", shortcut: "Mod+Z" },
  "edit.redo": { label: "Redo", shortcut: "Mod+Shift+Z" },
  "edit.duplicate": { label: "Duplicate", shortcut: "Mod+D" },
  "edit.delete": { label: "Delete", shortcut: "Mod+Shift+X" },
  "edit.deselect": { label: "Deselect", shortcut: "Escape" },
  "view.zoomIn": { label: "Zoom in", shortcut: "Mod+=" },
  "view.zoomOut": { label: "Zoom out", shortcut: "Mod+-" },
  "view.commands": { label: "Commands", shortcut: "Mod+K" },
  "tool.select": { label: "Select tool", shortcut: "Mod+1" },
  "tool.hand": { label: "Hand tool", shortcut: "Mod+2" },
  "insert.part": { label: "Insert a part", shortcut: "Mod+I" },
} as const;

export const MENU = [
  { label: "File", items: ["file.new", "file.open", "file.rename", "file.settings", "file.save", "file.export"] },
  { label: "Edit", items: ["edit.undo", "edit.redo", "edit.duplicate", "edit.delete", "edit.deselect"] },
  { label: "View", items: ["view.zoomIn", "view.zoomOut", "view.commands"] },
  { label: "Tools", items: ["tool.select", "tool.hand", "insert.part"] },
] as const;
