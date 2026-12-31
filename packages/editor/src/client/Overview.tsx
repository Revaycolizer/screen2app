import type { Design } from "../ops/types.ts";
import { Prop } from "./Controls.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

type Props = { design: Design; screenId: string | null; act: Actions; onRemoveScreen: () => void };

/** what the right panel shows when no part is selected: the current screen, then the design as a whole */
export function Overview({ design, screenId, act, onRemoveScreen }: Props) {
  const frame = design.frames.find((f) => f.id === screenId) ?? design.frames[0];
  const parts = design.groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <div className="insp-head"><span className="tile"><Icon name="phone" size={18} /></span><div><h2>{frame ? frame.name || "Untitled screen" : "Design"}</h2><small>{frame ? `screen · ${frame.id}` : String(design.title ?? "")}</small></div></div>
      {frame && <div className="insp-sec"><h3>Screen</h3>
        <Prop label="Name"><input value={frame.name} onChange={(e) => act.setScreen(frame.id, { name: e.target.value })} /></Prop>
        <Prop label="Note"><input value={String(frame.note ?? "")} placeholder="What this screen is for" onChange={(e) => act.setScreen(frame.id, { note: e.target.value })} /></Prop>
        <button className="danger wide" onClick={onRemoveScreen} disabled={design.frames.length < 2} title={design.frames.length < 2 ? "A design needs at least one screen" : "Delete this screen and the parts on it"}><Icon name="trash" />Delete screen</button>
      </div>}
      <div className="insp-sec"><h3>Overview</h3><dl className="facts"><dt>Design</dt><dd>{String(design.title ?? "untitled")}</dd><dt>Screens</dt><dd>{design.frames.length}</dd><dt>Groups</dt><dd>{design.groups.length}</dd><dt>Parts</dt><dd>{parts}</dd></dl></div>
      <div className="insp-sec"><h3>Get started</h3>
        <ul className="hint-list"><li><kbd>click</kbd>a part on the canvas to edit it</li><li><kbd>I</kbd>insert a part</li><li><kbd>H</kbd>hand tool, or hold <kbd>Space</kbd> and drag</li><li><kbd>Ctrl K</kbd>every command</li></ul></div>
    </>
  );
}
