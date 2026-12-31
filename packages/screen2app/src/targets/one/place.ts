// How a node sits on its screen: the one rule the generator writes into screen files and the editor draws with.
import type { Node, Part } from "../../core/model.ts";

const FIXED = new Set(["topAppBar", "bottomNav", "navRail", "tabs", "searchBar", "textField", "select", "listItem", "card", "box", "bottomSheet", "dialog", "snackbar", "slider", "divider", "linearProgress", "image", "camera", "map", "fab", "iconButton", "circularProgress", "loadingIndicator", "badge", "navRail", "toolbar"]);

/** a group of these kinds (or sized parts) keeps its own width; any other group sizes to its content */
export const isFixed = (parts: Part[]) => parts.every((p) => FIXED.has(p.kind) || p.size !== null);

export type PlaceProps = { id: string; frameW: number; x: number; y: number; w: number | undefined; axis: "x" | "y"; right: boolean };

/** how a node sits on its screen: the one rule the generator writes into screen files and the editor draws with */
export function placeProps(n: Node, frameW: number, w: number | undefined, axis: "x" | "y"): PlaceProps {
  const b = n.box;
  const right = w !== undefined && b.x > frameW / 2 && b.x + b.w >= frameW - 24 && b.w < frameW - 1;
  return { id: n.id, frameW, x: b.x, y: b.y, w, axis, right };
}
