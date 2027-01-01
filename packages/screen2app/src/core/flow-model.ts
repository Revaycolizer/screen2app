// Responsive screens built from containers: the neutral model of `frame.root`. Targets read only this.
import type { Node } from "./model.ts";

export type Size = "phone" | "tablet" | "desktop";
export const SIZES: Size[] = ["phone", "tablet", "desktop"];

/** min-widths in px: tablet from `tablet`, desktop from `desktop`; below `tablet` is phone */
export type Breakpoints = { tablet: number; desktop: number };
export const DEFAULT_BREAKPOINTS: Breakpoints = { tablet: 600, desktop: 1024 };

export type Dim = "fill" | "hug" | number;
export type Align = "start" | "center" | "end" | "stretch";
export type Justify = "start" | "center" | "end" | "between" | "around";

/** what a container can set, at Phone (its own fields) or from a larger size up (`at`) */
export type BoxProps = { dir?: "row" | "column"; gap?: number; pad?: number; align?: Align; justify?: Justify; wrap?: boolean; columns?: number; width?: Dim; height?: Dim; /** px; the box is centred when it is wider than this */ maxWidth?: number };
/** what a part, group or free container can set */
export type LeafProps = { width?: Dim; height?: Dim; maxWidth?: number; /** a generated list only: its rows in this many columns, and the space between them */ columns?: number; gap?: number };

export type Over<T> = { tablet?: T; desktop?: T };
type Common<T> = { id: string; props: T; at: Over<T>; /** sizes it is visible at; null = all */ show: Size[] | null };

export const FIELDS = ["dir", "gap", "pad", "align", "justify", "wrap", "columns", "width", "height", "maxWidth"] as const;
export const LEAF_FIELDS = ["width", "height", "maxWidth"] as const;
/** what a generated list (rows from a backend) sets besides: a run of list rows drawn as a grid */
export const LIST_FIELDS = [...LEAF_FIELDS, "columns", "gap"] as const;

export type Flow =
  | (Common<BoxProps> & { type: "box"; kind: "row" | "column" | "grid"; children: Flow[] })
  | (Common<LeafProps> & { type: "leaf"; node: Node })
  /** absolute layout (today's): the children are groups placed by their own x and y inside a w x h box */
  | (Common<LeafProps> & { type: "free"; w: number; h: number; children: Flow[] });

export type ScreenFlow = { root: Flow; breakpoints: Breakpoints };
