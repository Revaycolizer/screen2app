// How a screen is rendered on the web: built ahead of time (ssg), on the server per visit (ssr), or in the browser (spa).
// Neutral data: no target code here. The design sets `renderMode` for the whole app and `render` on a screen.
export const RENDER_MODES = ["ssg", "ssr", "spa"] as const;
export type RenderMode = (typeof RENDER_MODES)[number];
export const DEFAULT_RENDER: RenderMode = "ssg";

export const isRenderMode = (v: unknown): v is RenderMode => typeof v === "string" && (RENDER_MODES as readonly string[]).includes(v);

const bad = (at: string, v: unknown) => `${at}: must be one of ${RENDER_MODES.join(", ")}, not ${JSON.stringify(v)}`;

/** problems with `renderMode` and with each screen's `render`; a Large layout is drawn by its screen's route, so it has none of its own */
export function renderProblems(doc: { renderMode?: unknown; frames: Record<string, unknown>[] }): string[] {
  const out: string[] = [];
  if (doc.renderMode !== undefined && !isRenderMode(doc.renderMode)) out.push(bad("renderMode", doc.renderMode));
  doc.frames.forEach((f, i) => {
    if (f.render === undefined) return;
    if (!isRenderMode(f.render)) out.push(bad(`frames[${i}].render`, f.render));
    else if (typeof f.of === "string") out.push(`frames[${i}].render: a Large layout follows its screen's route; set render on screen "${f.of}"`);
  });
  return out;
}
