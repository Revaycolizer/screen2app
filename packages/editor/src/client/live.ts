// Live preview: what a press does in the running app, answered inside the editor. The generator writes every handler as
// code: `() => go("/detail", "slide")`, `() => go("open:<part id>")` and `tabs({"1":["/map","fade"]})`. This reads those
// strings, so the preview follows the design's own links and plays the same transitions as the exported app.
import { DEFAULT_LINK, DEFAULT_TAB } from "../../../motion/spec.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";

export type Handler =
  | { kind: "go"; to: string; transition?: string }
  | { kind: "open"; part: string }
  | { kind: "tabs"; map: Record<string, [string, string?]> };

/** what a live part can do: open a screen (or "back"), or open an overlay part (a dialog, sheet, menu, snackbar) */
export type Actions = { go(to: string, transition?: string): void; open(part: string): void };

export function parseHandler(code: string): Handler | null {
  try {
    const g = /^\(\) => go\((.+)\)$/s.exec(code);
    if (g) {
      const [to, transition] = JSON.parse(`[${g[1]}]`) as [string, string?];
      return to.startsWith("open:") ? { kind: "open", part: to.slice(5) } : { kind: "go", to, transition };
    }
    const t = /^tabs\((.+)\)$/s.exec(code);
    return t ? { kind: "tabs", map: JSON.parse(t[1]) } : null;
  } catch {
    return null;
  }
}

/** the function a part's handler becomes in the live preview; code this cannot read does nothing, as in the canvas */
export function resolve(code: string, a: Actions): (...args: unknown[]) => void {
  const h = parseHandler(code);
  if (!h) return () => {};
  if (h.kind === "go") return () => a.go(h.to, h.transition);
  if (h.kind === "open") return () => a.open(h.part);
  return (i) => { const e = h.map[String(i)]; if (e) a.go(e[0], e[1] ?? DEFAULT_TAB); };
}

/** the screens opened so far, each with the transition that opened it; the last one is showing */
export type Trail = { stack: { id: string; t: string }[] };
export type Move = { trail: Trail; t: string; dir: "forward" | "back"; from: string };

export const start = (id: string): Trail => ({ stack: [{ id, t: "none" }] });
export const showing = (tr: Trail): string => tr.stack[tr.stack.length - 1].id;

/** a press that opens a screen by route (or "back"): the new trail and the transition to play, or null when nothing opens */
export function move(model: Model, tr: Trail, to: string, t: string = DEFAULT_LINK): Move | null {
  const from = showing(tr);
  if (to === "back") {
    if (tr.stack.length < 2) return null;
    return { trail: { stack: tr.stack.slice(0, -1) }, t: tr.stack[tr.stack.length - 1].t, dir: "back", from };
  }
  const s = model.screens.find((x) => x.route === to);
  return s && s.id !== from ? { trail: { stack: [...tr.stack, { id: s.id, t }] }, t, dir: "forward", from } : null;
}
