// Where a screen's lists are drawn on the web: in the app (`client`, rows load page by page) or on the server (`server`, the first
// rows arrive in the page and ship no JavaScript). Neutral data: no target code here. A phone or desktop app has no server, so it
// always keeps the paged list.
export const LIST_RENDERS = ["client", "server"] as const;
export type ListRender = (typeof LIST_RENDERS)[number];
/** a server list shows this many rows and has no "load more" (the cap of the mock backend) */
export const SERVER_ROWS = 50;

type Frame = Record<string, unknown>;
const at = (i: number) => `frames[${i}].renderLists`;

/** problems with `renderLists` on each screen; `mode` is the screen's own render mode, else the app's, else ssg */
export function listRenderProblems(doc: { renderMode?: unknown; frames: Frame[] }): string[] {
  const out: string[] = [];
  doc.frames.forEach((f, i) => {
    if (f.renderLists === undefined) return;
    if (!(LIST_RENDERS as readonly unknown[]).includes(f.renderLists)) return void out.push(`${at(i)}: must be one of ${LIST_RENDERS.join(", ")}, not ${JSON.stringify(f.renderLists)}`);
    if (f.renderLists !== "server") return;
    if (typeof f.of === "string") out.push(`${at(i)}: a Large layout follows its screen; set renderLists on screen "${f.of}"`);
    else if ((f.render ?? doc.renderMode ?? "ssg") === "spa") out.push(`${at(i)}: a server list needs the screen built ahead (ssg) or on the server (ssr), not in the browser (spa)`);
    else if (f.root !== undefined) out.push(`${at(i)}: a screen built from containers keeps its lists in the app for now`);
  });
  return out;
}
