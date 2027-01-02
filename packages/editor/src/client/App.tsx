import { useEffect, useMemo, useRef } from "react";
import { Canvas } from "./Canvas.tsx";
import { Inspector } from "./Inspector.tsx";
import { Layers } from "./Layers.tsx";
import { PreviewBar } from "./PreviewBar.tsx";
import { SizeSwitch } from "./SizeSwitch.tsx";
import { PreviewCanvas } from "./PreviewCanvas.tsx";
import { Popups } from "./Popups.tsx";
import { Rail } from "./Rail.tsx";
import { StatusBar } from "./StatusBar.tsx";
import { Tools } from "./Tools.tsx";
import { TopBar } from "./TopBar.tsx";
import { build, type Built } from "./build.ts";
import { useShortcuts } from "./shortcuts.ts";
import { store } from "./store";
import { colorList } from "../ops/colors.ts";
import { LeftTabs } from "./LeftTabs.tsx";
import { VariablesPanel } from "./VariablesPanel.tsx";
import { useWindowTitle } from "./useWindowTitle";
import { screenFrames } from "../ops/layouts.ts";
import { design, history, layoutOf } from "./state.ts";
import { addLargeFor, commandsFor, convertFor, dropScreen, pitchOf, removeLargeFor } from "./useCommands.ts";
import { useAi } from "./useAi.ts";
import { useEditor } from "./useEditor.ts";
import { iconFamily } from "./iconFamily.ts";
import { useFontLinks } from "./useFontLinks.ts";
import { CompactBar } from "./CompactBar.tsx";
import { useCompact } from "./useCompact";
import { useHeld } from "./useHeld.ts";
import { useUi } from "./useUi.ts";
import { extent, fitZoom } from "./zoom.ts";

const none = () => {};

export function App() {
  const { s, error, act, dirty } = useEditor();
  const ui = useUi();
  const compact = useCompact();
  const ai = useAi();
  const space = useHeld("Space");
  const good = useRef<Built | null>(null);
  const center = useRef<HTMLElement>(null);
  const fitted = useRef(false);
  const built = useMemo(() => (s ? build(design(s), iconFamily(s.fonts), s.files) : null), [s && design(s), s?.fonts, s?.files]);
  if (built?.model) good.current = built;
  const shown = good.current;
  const preview = ui.mode === "preview";
  const fit = () => {
    const el = center.current;
    if (el && shown?.model && s) act.zoom(fitZoom({ w: el.clientWidth, h: el.clientHeight - 56 }, extent(shown.model, design(s), s.size)));
  };
  useShortcuts(s, act, {
    project: ui.setProject, projects: () => ui.setDesigns(true), exportIt: () => ui.setExporting(true), variables: () => { ui.setPanel(true); ui.setView("layers"); ui.setTab("variables"); },
    insert: () => !preview && ui.setInserting(true), palette: () => ui.setPalette(true), tool: ui.setTool,
    escape: () => { ui.setInserting(false); ui.setPalette(false); ui.setMode("design"); },
  });
  useEffect(() => { if (shown?.model && !fitted.current) { fitted.current = true; fit(); } });
  useEffect(() => { if (fitted.current) fit(); }, [s?.size]); // eslint-disable-line react-hooks/exhaustive-deps
  useFontLinks(s?.fonts);
  useWindowTitle(String(s ? design(s).title ?? "" : ""), dirty);

  if (error) return <div className="fatal"><h1>Cannot open the design</h1><pre>{error}</pre></div>;
  if (!s || !built) return <div className="fatal">Loading...</div>;
  const problems = [...built.problems, ...built.notes];
  const d = design(s);
  const model = shown?.model;
  const newScreen = () => act.addScreen(pitchOf(model));
  const layout = layoutOf(s);
  const lc = { addLarge: addLargeFor(s, model, act), removeLarge: removeLargeFor(s, model, act), convert: convertFor(s, model, act) };
  const hasLarge = !!model?.screens.find((x) => x.id === s.screen)?.large;
  const toggleDrawer = () => ui.setDrawer(!ui.drawer);
  return (
    <div className={"app" + (ui.panel ? "" : " no-left") + (preview ? " preview" : "") + (compact ? ` compact view-${ui.view}` : "") + (ui.theme === "dark" ? " theme-dark" : "")}>
      <style>{shown?.css}</style>
      <TopBar center={model && <SizeSwitch model={model} screen={s.screen} size={s.size} layout={layout} act={act} onConvert={lc.convert} />} file={store.designs ? String(d.title ?? s.file) : s.file} dirty={dirty} note={s.note} undo={history(s).undo} redo={history(s).redo} zoom={s.zoom} problems={problems.length} mode={ui.mode} act={act} onMode={ui.setMode} onExport={() => ui.setExporting(true)} onDesigns={() => ui.setDesigns(true)} onCommand={() => ui.setPalette(true)} onProblems={toggleDrawer} />
      <Rail panel={ui.panel} problems={problems.length} theme={ui.theme} onPanel={() => ui.setPanel(!ui.panel)} onInsert={() => ui.setInserting(true)} onCommand={() => ui.setPalette(true)} onProblems={toggleDrawer} onTheme={ui.flip} />
      <aside className="left"><div className="scroll"><LeftTabs tab={ui.tab} onTab={ui.setTab} count={colorList(d).length} />{ui.tab === "variables" ? <VariablesPanel design={d} act={act} /> : model && <Layers model={model} screen={s.screen} layout={layout} size={s.size} selected={s.selected} act={act} onAddScreen={newScreen} onAddFlow={() => act.addFlowScreen(pitchOf(model))} onLarge={() => (hasLarge ? act.layout("large") : lc.addLarge(true))} />}</div></aside>
      <main className="center" ref={center}>
        {model && preview && <><PreviewCanvas model={model} design={d} screen={s.screen} layout={layout} size={s.size} /><PreviewBar model={model} screen={s.screen} size={s.size} layout={layout} act={act} /></>}
        {model && !preview && <Canvas shown={compact ? ui.view : ""} model={model} design={d} selected={preview ? null : s.selected} screen={s.screen} layout={layout} size={s.size} zoom={s.zoom} hand={ui.tool === "hand" || space} onSelect={preview ? none : act.select} onMove={preview ? none : act.move} onScreen={act.screen} onZoom={act.zoom} onDuplicate={act.duplicate} onRemove={act.remove} />}
        {built.problems.length > 0 && <div className="banner">Showing the last valid version. Fix the problems to see your latest edit.</div>}
        {ui.drawer && <section className="drawer"><h2>Problems</h2>{problems.length ? <ul>{problems.map((p, i) => <li key={i}>{p}</li>)}</ul> : <p className="muted">Nothing to fix.</p>}</section>}
        {!preview && <Tools tool={ui.tool} hasSelection={!!s.selected} onTool={ui.setTool} onInsert={() => ui.setInserting(true)} onScreen={newScreen} onAsk={() => ui.setAsking(true)} onDuplicate={() => s.selected && act.duplicate(s.selected)} onRemove={() => s.selected && act.remove(s.selected)} onFit={fit} />}
      </main>
      <aside className="right"><Inspector design={d} selected={s.selected} screenId={s.screen} act={act} onRemoveScreen={dropScreen(s, model, act)} lc={lc} /></aside>
      {compact && <CompactBar view={ui.view} preview={preview} onView={ui.setView} onPreview={() => ui.setMode(preview ? "design" : "preview")} onCommand={() => ui.setPalette(true)} />}
      <StatusBar dirty={dirty} note={s.note} file={s.file} screens={screenFrames(d).length} parts={d.groups.reduce((n, g) => n + g.items.length, 0)} problems={problems.length} />
      <Popups file={s.file} d={d} act={act} ui={ui} ai={ai} commands={() => commandsFor(s, model, act, ui, problems.length, fit)} />
    </div>
  );
}
