import { isFlowed } from "../ops/flow.ts";
import { largeFrame, screenFrames } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";
import { Prop } from "./Controls.tsx";
import { DataSection } from "./DataSection.tsx";
import { ServerSection } from "./ServerSection.tsx";
import { DesktopSection } from "./DesktopSection.tsx";
import { RenderSection } from "./RenderSection.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** what the Layouts section can do for the current screen */
export type LayoutCtl = { addLarge: (copy: boolean) => void; removeLarge: () => void; convert: () => void };

type Props = { design: Design; screenId: string | null; act: Actions; onRemoveScreen: () => void; lc: LayoutCtl };

const px = (v: unknown, dflt: number) => (typeof v === "number" ? v : dflt);

/** what the right panel shows when no part is selected: the current screen, its layouts, then the design as a whole */
export function Overview({ design, screenId, act, onRemoveScreen, lc }: Props) {
  const screens = screenFrames(design);
  const frame = screens.find((f) => f.id === screenId) ?? screens[0];
  const large = frame ? largeFrame(design, frame.id) : undefined;
  const flowed = isFlowed(frame);
  const bp = { tablet: 600, desktop: 1024, ...((design.breakpoints as object | undefined) ?? {}) };
  const parts = design.groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <div className="insp-head"><span className="tile"><Icon name="phone" size={18} /></span><div><h2>{frame ? frame.name || "Untitled screen" : "Design"}</h2><small>{frame ? `screen · ${frame.id}` : String(design.title ?? "")}</small></div></div>
      {frame && <div className="insp-sec"><h3>Screen</h3>
        <Prop label="Name"><input value={frame.name} onChange={(e) => act.setScreen(frame.id, { name: e.target.value })} /></Prop>
        <Prop label="Note"><input value={String(frame.note ?? "")} placeholder="What this screen is for" onChange={(e) => act.setScreen(frame.id, { note: e.target.value })} /></Prop>
        <button className="danger wide" onClick={onRemoveScreen} disabled={screens.length < 2} title={screens.length < 2 ? "A design needs at least one screen" : "Delete this screen, both layouts and the parts on them"}><Icon name="trash" />Delete screen</button>
      </div>}
      {frame && flowed && <div className="insp-sec"><h3>Sizes</h3>
        <Prop label="Tablet from (px)"><input type="number" min={320} value={bp.tablet} onChange={(e) => act.setBreakpoints({ tablet: Number(e.target.value) })} /></Prop>
        <Prop label="Desktop from (px)"><input type="number" min={320} value={bp.desktop} onChange={(e) => act.setBreakpoints({ desktop: Number(e.target.value) })} /></Prop>
        <p className="insp-note">One layout that changes at these widths. Switch the size to draw in the left panel.</p>
      </div>}
      {frame && !flowed && <div className="insp-sec"><h3>Layouts</h3>
        {large ? <>
          <Prop label="Large width"><input type="number" min={320} value={px(large.w, 1280)} onChange={(e) => act.setLarge(frame.id, { w: Number(e.target.value) })} /></Prop>
          <Prop label="Large height"><input type="number" min={320} value={px(large.h, 800)} onChange={(e) => act.setLarge(frame.id, { h: Number(e.target.value) })} /></Prop>
          <p className="insp-note">Shown in windows 768 px wide and up. The phone layout is shown below that.</p>
          <button className="danger wide" onClick={lc.removeLarge}><Icon name="trash" />Remove large layout</button>
        </> : <>
          <p className="insp-note">Phone layout only. A large layout is shown in windows 768 px wide and up, so the app can fit tablets, desktops and the web.</p>
          <button className="wide" onClick={() => lc.addLarge(true)}><Icon name="copy" />Add large layout (copy of phone)</button>
          <button className="wide" onClick={() => lc.addLarge(false)}><Icon name="frame" />Add an empty large layout</button>
          <button className="wide" onClick={lc.convert} title="One layout of rows and columns that changes at phone, tablet and desktop widths. Every part stays."><Icon name="group" />Make responsive with containers</button>
        </>}
      </div>}
      <RenderSection design={design} screen={frame} act={act} />
      <DataSection design={design} act={act} />
      <ServerSection design={design} act={act} />
      <DesktopSection design={design} act={act} />
      <div className="insp-sec"><h3>Overview</h3><dl className="facts"><dt>Design</dt><dd>{String(design.title ?? "untitled")}</dd><dt>Screens</dt><dd>{screens.length}</dd><dt>Groups</dt><dd>{design.groups.length}</dd><dt>Parts</dt><dd>{parts}</dd></dl></div>
      <div className="insp-sec"><h3>Get started</h3>
        <ul className="hint-list"><li><kbd>click</kbd>a part on the canvas to edit it</li><li><kbd>I</kbd>insert a part</li><li><kbd>H</kbd>hand tool, or hold <kbd>Space</kbd> and drag</li><li><kbd>Ctrl K</kbd>every command</li></ul></div>
    </>
  );
}
