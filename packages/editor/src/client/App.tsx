import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "./Canvas.tsx";
import { ExportDialog } from "./ExportDialog.tsx";
import { Insert } from "./Insert.tsx";
import { Inspector } from "./Inspector.tsx";
import { Layers } from "./Layers.tsx";
import { Rail } from "./Rail.tsx";
import { StatusBar } from "./StatusBar.tsx";
import { Tools } from "./Tools.tsx";
import { TopBar, type Mode } from "./TopBar.tsx";
import { build, type Built } from "./build.ts";
import { useShortcuts } from "./shortcuts.ts";
import { design, history } from "./state.ts";
import { applyTheme, other, type Theme } from "./theme.ts";
import { useEditor } from "./useEditor.ts";
import { extent, fitZoom } from "./zoom.ts";

const link = (href: string) => Object.assign(document.createElement("link"), { rel: "stylesheet", href });

export function App() {
  const { s, error, act, dirty } = useEditor();
  const [exporting, setExporting] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState(true);
  const [inserting, setInserting] = useState(false);
  const [mode, setMode] = useState<Mode>("design");
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) ?? "light");
  const good = useRef<Built | null>(null);
  const center = useRef<HTMLElement>(null);
  const fitted = useRef(false);
  const built = useMemo(() => (s ? build(design(s), s.fonts.iconFontFamily ?? null) : null), [s && design(s), s?.fonts]);
  if (built?.model) good.current = built;
  const shown = good.current;
  const preview = mode === "preview";
  const fit = () => {
    const el = center.current;
    if (el && shown?.model && s) act.zoom(fitZoom({ w: el.clientWidth, h: el.clientHeight - 56 }, extent(shown.model, design(s))));
  };
  useShortcuts(s, act, { insert: () => !preview && setInserting(true), escape: () => (setInserting(false), setMode("design")) });
  useEffect(() => { if (shown?.model && !fitted.current) { fitted.current = true; fit(); } });
  useEffect(() => {
    const urls = [s?.fonts.fontCss, s?.fonts.iconFontCss].filter((u): u is string => !!u);
    const tags = urls.map((u) => document.head.appendChild(link(u)));
    return () => tags.forEach((t) => t.remove());
  }, [s?.fonts]);

  if (error) return <div className="fatal"><h1>Cannot open the design</h1><pre>{error}</pre></div>;
  if (!s || !built) return <div className="fatal">Loading...</div>;
  const problems = built.problems;
  const d = design(s);
  const none = () => {};
  const flip = () => { const t = other(theme); applyTheme(t); setTheme(t); };
  return (
    <div className={"app" + (panel ? "" : " no-left") + (preview ? " preview" : "")}>
      <style>{shown?.css}</style>
      <TopBar file={s.file} dirty={dirty} note={s.note} undo={history(s).undo} redo={history(s).redo} zoom={s.zoom} problems={problems.length} mode={mode} act={act} onMode={setMode} onExport={() => setExporting(true)} onProblems={() => setDrawer(!drawer)} />
      <Rail panel={panel} problems={problems.length} theme={theme} onPanel={() => setPanel(!panel)} onInsert={() => setInserting(true)} onProblems={() => setDrawer(!drawer)} onTheme={flip} />
      <aside className="left"><div className="scroll">{shown?.model && <Layers model={shown.model} screen={s.screen} selected={s.selected} act={act} />}</div></aside>
      <main className="center" ref={center}>
        {shown?.model && <Canvas model={shown.model} design={d} selected={preview ? null : s.selected} screen={s.screen} zoom={s.zoom} onSelect={preview ? none : act.select} onMove={preview ? none : act.move} onDuplicate={act.duplicate} onRemove={act.remove} />}
        {problems.length > 0 && <div className="banner">Showing the last valid version. Fix the problems to see your latest edit.</div>}
        {drawer && <section className="drawer"><h2>Problems</h2>{problems.length ? <ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="muted">Nothing to fix.</p>}</section>}
        {!preview && <Tools hasSelection={!!s.selected} onInsert={() => setInserting(true)} onDuplicate={() => s.selected && act.duplicate(s.selected)} onRemove={() => s.selected && act.remove(s.selected)} onFit={fit} />}
        {inserting && <Insert onPick={(k) => { act.insert(k); setInserting(false); }} onClose={() => setInserting(false)} />}
      </main>
      <aside className="right"><Inspector design={d} selected={s.selected} act={act} /></aside>
      <StatusBar dirty={dirty} note={s.note} file={s.file} screens={d.frames.length} parts={d.groups.reduce((n, g) => n + g.items.length, 0)} problems={problems.length} />
      {exporting && <ExportDialog title={String(d.title ?? "app")} act={act} onClose={() => setExporting(false)} />}
    </div>
  );
}
