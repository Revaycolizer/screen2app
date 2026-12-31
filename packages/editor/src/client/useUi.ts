import { useState } from "react";
import type { Tool } from "./commands.ts";
import type { Mode } from "./TopBar.tsx";
import { applyTheme, other, type Theme } from "./theme.ts";

/** everything about the window that is not the design: which panels and popups are open, the tool, the theme */
export function useUi() {
  const [exporting, setExporting] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState(true);
  const [inserting, setInserting] = useState(false);
  const [palette, setPalette] = useState(false);
  const [asking, setAsking] = useState(false);
  const [aiSettings, setAiSettings] = useState(false);
  const [mode, setMode] = useState<Mode>("design");
  const [tool, setTool] = useState<Tool>("select");
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) ?? "light");
  const flip = () => { const t = other(theme); applyTheme(t); setTheme(t); };
  return { exporting, setExporting, drawer, setDrawer, panel, setPanel, inserting, setInserting, palette, setPalette, asking, setAsking, aiSettings, setAiSettings, mode, setMode, tool, setTool, theme, flip };
}

export type Ui = ReturnType<typeof useUi>;
