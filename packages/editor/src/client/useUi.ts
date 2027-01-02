import type { LeftTab } from "./LeftTabs.tsx";
import type { View } from "./CompactBar.tsx";
import { useState } from "react";
import type { Tool } from "./commands.ts";
import type { Mode } from "./TopBar.tsx";
import { other, type Theme } from "./theme.ts";
import { loadTheme, saveTheme } from "./themeStore";

/** everything about the window that is not the design: which panels and popups are open, the tool, the theme */
export function useUi() {
  const [exporting, setExporting] = useState(false);
  const [designs, setDesigns] = useState(false);
  const [tab, setTab] = useState<LeftTab>("layers");
  const [project, setProject] = useState<"new" | "rename" | null>(null);
  const [view, setView] = useState<View>("canvas");
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState(true);
  const [inserting, setInserting] = useState(false);
  const [palette, setPalette] = useState(false);
  const [asking, setAsking] = useState(false);
  const [aiSettings, setAiSettings] = useState(false);
  const [mode, setMode] = useState<Mode>("design");
  const [tool, setTool] = useState<Tool>("select");
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const flip = () => { const t = other(theme); saveTheme(t); setTheme(t); };
  return { view, setView, exporting, setExporting, designs, setDesigns, tab, setTab, project, setProject, drawer, setDrawer, panel, setPanel, inserting, setInserting, palette, setPalette, asking, setAsking, aiSettings, setAiSettings, mode, setMode, tool, setTool, theme, flip };
}

export type Ui = ReturnType<typeof useUi>;
