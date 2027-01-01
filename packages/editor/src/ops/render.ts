// How the app's screens render on the web: one mode for the app, and optionally one per screen.
import { isRenderMode, RENDER_MODES, type RenderMode } from "../../../screen2app/src/core/render.ts";
import { clone } from "./find.ts";
import { checkListRender } from "./listrender.ts";
import { screenFrames } from "./layouts.ts";
import type { Design } from "./types.ts";

export { RENDER_MODES };
export type { RenderMode };

/** plain words for each mode, for the editor */
export const MODE_WORDS: Record<RenderMode, { name: string; hint: string }> = {
  ssg: { name: "Built ahead", hint: "Built when you build the app: fast, and can be served as plain files." },
  ssr: { name: "On the server", hint: "Built on each visit, so it needs a server running, not just files." },
  spa: { name: "In the browser", hint: "The browser builds it: the page starts empty and the screen appears a moment later." },
};

/** the mode the whole app uses for screens that do not pick their own */
export const appMode = (d: Design): RenderMode => (isRenderMode(d.renderMode) ? d.renderMode : "ssg");

/** the mode a screen really gets */
export const screenMode = (d: Design, id: string): RenderMode => {
  const f = screenFrames(d).find((x) => x.id === id);
  return isRenderMode(f?.render) ? f.render : appMode(d);
};

/** set the app's mode, or one screen's (`null` = the app's); setting the default removes the key, so a design that asks for nothing stays as it was */
export function setRenderMode(d: Design, screenId: string | null, mode: RenderMode | null): Design {
  if (mode !== null && !isRenderMode(mode)) throw new Error(`render mode must be one of ${RENDER_MODES.join(", ")}`);
  const next = clone(d);
  if (screenId === null) {
    if (mode === null || mode === "ssg") delete next.renderMode; else next.renderMode = mode;
    checkListRender(next);
    return next;
  }
  const f = screenFrames(next).find((x) => x.id === screenId);
  if (!f) throw new Error(`no screen "${screenId}"`);
  if (mode === null) delete f.render; else f.render = mode;
  checkListRender(next);
  return next;
}
