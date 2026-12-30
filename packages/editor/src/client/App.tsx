import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "./Canvas.tsx";
import { ExportDialog } from "./ExportDialog.tsx";
import { Insert } from "./Insert.tsx";
import { Inspector } from "./Inspector.tsx";
import { Pages } from "./Pages.tsx";
import { TopBar } from "./TopBar.tsx";
import { build, type Built } from "./build.ts";
import { useShortcuts } from "./shortcuts.ts";
import { design, history } from "./state.ts";
import { useEditor } from "./useEditor.ts";

const link = (href: string) => Object.assign(document.createElement("link"), { rel: "stylesheet", href });

export function App() {
  const { s, error, act, dirty } = useEditor();
  const [exporting, setExporting] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const good = useRef<Built | null>(null);
  const built = useMemo(() => (s ? build(design(s), s.fonts.iconFontFamily ?? null) : null), [s && design(s), s?.fonts]);
  if (built?.model) good.current = built;
  useShortcuts(s, act);
  useEffect(() => {
    const urls = [s?.fonts.fontCss, s?.fonts.iconFontCss].filter((u): u is string => !!u);
    const tags = urls.map((u) => document.head.appendChild(link(u)));
    return () => tags.forEach((t) => t.remove());
  }, [s?.fonts]);

  if (error) return <div className="fatal"><h1>Cannot open the design</h1><pre>{error}</pre></div>;
  if (!s || !built) return <div className="fatal">Loading...</div>;
  const shown = good.current;
  const problems = built.problems;
  return (
    <div className="app">
      <style>{shown?.css}</style>
      <TopBar file={s.file} dirty={dirty} note={s.note} {...{ undo: history(s).undo, redo: history(s).redo }} zoom={s.zoom} problems={problems.length} act={act} onExport={() => setExporting(true)} onProblems={() => setDrawer(!drawer)} />
      <aside className="left">{shown?.model && <Pages model={shown.model} screen={s.screen} selected={s.selected} act={act} />}<Insert act={act} /></aside>
      <main className="center">
        {shown?.model && <Canvas model={shown.model} design={design(s)} selected={s.selected} screen={s.screen} zoom={s.zoom} onSelect={act.select} onMove={act.move} />}
        {problems.length > 0 && <div className="banner">Showing the last valid version. Fix the problems to see your latest edit.</div>}
        {drawer && <section className="drawer"><h2>Problems</h2>{problems.length ? <ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="muted">Nothing to fix.</p>}</section>}
      </main>
      <aside className="right"><Inspector design={design(s)} selected={s.selected} act={act} /></aside>
      {exporting && <ExportDialog title={String(design(s).title ?? "app")} act={act} onClose={() => setExporting(false)} />}
    </div>
  );
}
