// How a node sits on its screen: the one rule the generator writes into screen files and the editor draws with.
import type { Node, Part } from "../../core/model.ts";

const FIXED = new Set(["topAppBar", "bottomNav", "navRail", "tabs", "searchBar", "textField", "select", "datePicker", "timePicker", "accordion", "listItem", "card", "box", "bottomSheet", "dialog", "snackbar", "slider", "divider", "linearProgress", "image", "camera", "map", "fab", "iconButton", "circularProgress", "loadingIndicator", "badge", "navRail", "toolbar"]);

/** a group of these kinds (or sized parts) keeps its own width; any other group sizes to its content */
export const isFixed = (parts: Part[]) => parts.every((p) => FIXED.has(p.kind) || p.size !== null);

export type PlaceProps = { id: string; frameW: number; x: number; y: number; w: number | undefined; axis: "x" | "y"; right: boolean; fill?: true; bottom?: number };

/** how a node sits on its screen: the one rule the generator writes into screen files and the editor draws with */
export function placeProps(n: Node, frameW: number, w: number | undefined, axis: "x" | "y", anchorH?: number): PlaceProps {
  const b = n.box;
  const right = w !== undefined && b.x > frameW / 2 && b.x + b.w >= frameW - 24 && b.w < frameW - 1;
  const rail = n.type === "group" && n.parts.length === 1 && n.parts[0].kind === "navRail";
  // a floating button in the lower part of a layout that grows with the window keeps its distance from the bottom edge
  const float = anchorH !== undefined && n.type === "group" && n.parts.length === 1 && n.parts[0].kind === "fab" && b.y > anchorH / 2;
  return { id: n.id, frameW, x: b.x, y: b.y, w, axis, right, ...(rail ? { fill: true as const } : {}), ...(float ? { bottom: anchorH - b.y - b.h } : {}) };
}
