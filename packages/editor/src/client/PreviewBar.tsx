import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { choices, current } from "./preview.ts";
import type { Actions } from "./useEditor.ts";

type Props = { model: Model; screen: string | null; size: Size; layout: "phone" | "large"; act: Actions };

/** in Preview: which screen, and at which window size to see it */
export function PreviewBar({ model, screen, size, layout, act }: Props) {
  const s = model.screens.find((x) => x.id === screen) ?? model.screens[0];
  const now = current(s, size, layout);
  const pick = (v: string) => (v === "large" ? act.screen(s.id, "large") : (act.screen(s.id, "phone"), act.size(v as Size)));
  return (
    <div className="previewbar" role="toolbar" aria-label="Preview">
      <select aria-label="Screen" value={s?.id} onChange={(e) => act.screen(e.target.value, "phone")}>{model.screens.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <div className="seg" role="group" aria-label="Window size">
        {choices(s).map((c) => <button key={c.id} className={c.id === now ? "seg-b on" : "seg-b"} aria-pressed={c.id === now} title={c.hint} onClick={() => pick(c.id)}>{c.label}</button>)}
      </div>
    </div>
  );
}
