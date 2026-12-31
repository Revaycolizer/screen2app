import { useEffect, useMemo, useRef } from "react";
import { Canvas } from "./Canvas.tsx";
import { ExportDialog } from "./ExportDialog.tsx";
import { Insert } from "./Insert.tsx";
import { Inspector } from "./Inspector.tsx";
import { Layers } from "./Layers.tsx";
import { Palette } from "./Palette.tsx";
import { Rail } from "./Rail.tsx";
import { StatusBar } from "./StatusBar.tsx";
import { Tools } from "./Tools.tsx";
import { TopBar } from "./TopBar.tsx";
import { build, type Built } from "./build.ts";
import { useShortcuts } from "./shortcuts.ts";
import { design, history } from "./state.ts";
import { commandsFor, dropScreen, pitchOf } from "./useCommands.ts";
import { useEditor } from "./useEditor.ts";
import { useHeld } from "./useHeld.ts";
import { useUi } from "./useUi.ts";
import { extent, fitZoom } from "./zoom.ts";

const link = (href: string) => Object.assign(document.createElement("link"), { rel: "stylesheet", href });
const none = () => {};

export function App() {
  const { s, error, act, dirty } = useEditor();
  const ui = useUi();
  const space = useHeld("Space");
  const good = useRef<Built | null>(null);
  const center = useRef<HTMLElement>(null);
  const fitted = useRef(false);
  const built = useMemo(() => (s ? build(design(s), s.fonts.iconFontFamily ?? null) : null), [s && design(s), s?.fonts]);
  if (built?.model) good.current = built;
  const shown = good.current;
  const preview = ui.mode === "preview";
  const fit = () => {
    const el = center.current;
    if (el && shown?.model && s) act.zoom(fitZoom({ w: el.clientWidth, h: el.clientHeight - 56 }, extent(shown.model, design(s))));
  };
  useShortcuts(s, act, {
    insert: () => !preview && ui.setInserting(true), palette: () => ui.setPalette(true), tool: ui.setTool,
    escape: () => { ui.setInserting(false); ui.setPalette(false); ui.setMode("design"); },
  });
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
  const model = shown?.model;
  const newScreen = () => act.addScreen(pitchOf(model));
  const toggleDrawer = () => ui.setDrawer(!ui.drawer);
  return (
    <div className={"app" + (ui.panel ? "" : " no-left") + (preview ? " preview" : "")}>
      <style>{shown?.css}</style>
      <TopBar file={s.file} dirty={dirty} note={s.note} undo={history(s).undo} redo={history(s).redo} zoom={s.zoom} problems={problems.length} mode={ui.mode} act={act} onMode={ui.setMode} onExport={() => ui.setExporting(true)} onCommand={() => ui.setPalette(true)} onProblems={toggleDrawer} />
      <Rail panel={ui.panel} problems={problems.length} theme={ui.theme} onPanel={() => ui.setPanel(!ui.panel)} onInsert={() => ui.setInserting(true)} onCommand={() => ui.setPalette(true)} onProblems={toggleDrawer} onTheme={ui.flip} />
      <aside className="left"><div className="scroll">{model && <Layers model={model} screen={s.screen} selected={s.selected} act={act} onAddScreen={newScreen} />}</div></aside>
      <main className="center" ref={center}>
        {model && <Canvas model={model} design={d} selected={preview ? null : s.selected} screen={s.screen} zoom={s.zoom} hand={ui.tool === "hand" || space} onSelect={preview ? none : act.select} onMove={preview ? none : act.move} onScreen={act.screen} onZoom={act.zoom} onDuplicate={act.duplicate} onRemove={act.remove} />}
        {problems.length > 0 && <div className="banner">Showing the last valid version. Fix the problems to see your latest edit.</div>}
        {ui.drawer && <section className="drawer"><h2>Problems</h2>{problems.length ? <ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="muted">Nothing to fix.</p>}</section>}
        {!preview && <Tools tool={ui.tool} hasSelection={!!s.selected} onTool={ui.setTool} onInsert={() => ui.setInserting(true)} onScreen={newScreen} onDuplicate={() => s.selected && act.duplicate(s.selected)} onRemove={() => s.selected && act.remove(s.selected)} onFit={fit} />}
        {ui.inserting && <Insert onPick={(k) => { act.insert(k); ui.setInserting(false); }} onClose={() => ui.setInserting(false)} />}
      </main>
      <aside className="right"><Inspector design={d} selected={s.selected} screenId={s.screen} act={act} onRemoveScreen={dropScreen(s, model, act)} /></aside>
      <StatusBar dirty={dirty} note={s.note} file={s.file} screens={d.frames.length} parts={d.groups.reduce((n, g) => n + g.items.length, 0)} problems={problems.length} />
      {ui.exporting && <ExportDialog title={String(d.title ?? "app")} act={act} onClose={() => ui.setExporting(false)} />}
      {ui.palette && <Palette list={commandsFor(s, model, act, ui, problems.length, fit)} onClose={() => ui.setPalette(false)} />}
    </div>
  );
}
