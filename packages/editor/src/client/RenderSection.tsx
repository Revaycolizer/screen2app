import { appMode, MODE_WORDS, RENDER_MODES, screenMode, type RenderMode } from "../ops/render.ts";
import type { Frame } from "../ops/types.ts";
import type { Design } from "../ops/types.ts";
import { Prop } from "./Controls.tsx";
import type { Actions } from "./useEditor.ts";

const opts = (every: string | null) => [...(every ? [<option key="" value="">{every}</option>] : []), ...RENDER_MODES.map((m) => <option key={m} value={m}>{MODE_WORDS[m].name}</option>)];

/** how the web version renders: the app's mode, and this screen's own (or the app's) */
export function RenderSection({ design, screen, act }: { design: Design; screen: Frame | undefined; act: Actions }) {
  const app = appMode(design);
  const own = screen && typeof screen.render === "string" ? (screen.render as RenderMode) : "";
  const mode = screen ? screenMode(design, screen.id) : app;
  return (
    <div className="insp-sec"><h3>Web rendering</h3>
      <Prop label="App"><select aria-label="App render mode" value={app} onChange={(e) => act.setRenderMode(null, e.target.value as RenderMode)}>{opts(null)}</select></Prop>
      {screen && <Prop label="This screen"><select aria-label="Screen render mode" value={own} onChange={(e) => act.setRenderMode(screen.id, (e.target.value || null) as RenderMode | null)}>{opts("Same as the app")}</select></Prop>}
      <p className="insp-note">{MODE_WORDS[mode].hint} Only the web version uses this; the Android and Linux apps draw on the device.</p>
    </div>
  );
}
