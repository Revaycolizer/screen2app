// Where a screen's lists are drawn on the web: in the app (paged) or on the server (in the page). A change the checker would refuse
// (server lists on a screen built in the browser, or on a Large layout or a screen built from containers) is refused with the reason.
import { LIST_RENDERS, listRenderProblems, SERVER_ROWS, type ListRender } from "../../../screen2app/src/core/listrender.ts";
import { parseDesign } from "../../../screen2app/src/core/parse.ts";
import { clone } from "./find.ts";
import { screenFrames } from "./layouts.ts";
import type { Design } from "./types.ts";

export { LIST_RENDERS, SERVER_ROWS };
export type { ListRender };

export const LIST_WORDS: Record<ListRender, { name: string; hint: string }> = {
  client: { name: "In the app", hint: "Rows load page by page once the app is running. This is also what a phone or desktop app always does." },
  server: { name: "On the server", hint: `The first ${SERVER_ROWS} rows come in the page itself, so they show before the app starts and with scripts off. There is no "load more".` },
};

export const listRenderOf = (d: Design, id: string): ListRender => (screenFrames(d).find((f) => f.id === id)?.renderLists === "server" ? "server" : "client");

/** does this screen have a list (a run of rows the generator loads from a backend)? */
export function screenHasLists(d: Design, id: string): boolean {
  try { return parseDesign(d).lists.some((l) => l.screenId === id); } catch { return false; }
}

/** refuse a design the list rule would reject, in plain words */
export function checkListRender(d: Design): void {
  const bad = listRenderProblems(d as unknown as Parameters<typeof listRenderProblems>[0]);
  if (bad.length) throw new Error(bad[0].replace(/^frames\[\d+\]\.renderLists: /, "").replace(/^\w/, (c) => c.toUpperCase()));
}

export function setListRender(d: Design, screenId: string, mode: ListRender): Design {
  if (!LIST_RENDERS.includes(mode)) throw new Error(`lists must be one of ${LIST_RENDERS.join(", ")}`);
  const next = clone(d);
  const f = screenFrames(next).find((x) => x.id === screenId);
  if (!f) throw new Error(`no screen "${screenId}"`);
  if (mode === "client") delete f.renderLists; else f.renderLists = mode;
  checkListRender(next);
  return next;
}
