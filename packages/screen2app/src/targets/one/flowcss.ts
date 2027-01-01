// The CSS of a container tree: one class per node, the Phone rules first, then only what changes at Tablet and Desktop.
import { SIZES, type Breakpoints, type BoxProps, type Dim, type Flow, type Size } from "../../core/flow-model.ts";
import { defaultSize } from "../../core/kinds.ts";

type Decl = Record<string, string>;
const RANK: Record<Size, number> = { phone: 0, tablet: 1, desktop: 2 };
const FLEX = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", between: "space-between", around: "space-around" } as const;
const px = (n: number) => `${n}px`;

const width = (v: Dim | undefined): Decl =>
  v === "fill" ? { width: "100%", "min-width": "0" } : v === "hug" ? { width: "auto" } : typeof v === "number" ? { width: px(v), "max-width": "100%" } : {};
const height = (v: Dim | undefined): Decl =>
  v === "fill" ? { "flex-grow": "1", "align-self": "stretch" } : v === "hug" ? { height: "auto" } : typeof v === "number" ? { height: px(v) } : {};

type Fields = { props: BoxProps; at: { tablet?: BoxProps; desktop?: BoxProps } };

/** what a node's own fields say at one size: Phone, then Tablet's changes, then Desktop's */
const merged = (f: Fields, size: Size): BoxProps => Object.assign({}, f.props, RANK[size] >= 1 ? f.at.tablet : {}, RANK[size] >= 2 ? f.at.desktop : {});

function base(f: Flow, size: Size, root: boolean): Decl {
  const m = merged(f, size);
  // a maximum width with side margins needs a width to fill up to it, or the box shrinks to its content in a column
  const box: Decl = { ...width(m.width ?? (m.maxWidth ? "fill" : undefined)), ...height(m.height), ...(m.maxWidth ? { "max-width": px(m.maxWidth), "margin-left": "auto", "margin-right": "auto" } : {}) };
  if (f.type === "free") return { display: "block", "box-sizing": "border-box", position: "relative", ...width(m.width ?? f.w), height: px(f.h) };
  if (f.type === "leaf") {
    // no width of its own: it stretches in a column and hugs in a row, until the design says `fill` or a number
    if (f.node.type === "list") return { display: "block", ...box };
    const dir = f.node.axis === "y" ? "column" : "row";
    const rail = f.node.parts.some((p) => p.kind === "navRail"); // a rail is a fixed-width column, as drawn
    return { display: "flex", "flex-direction": dir, gap: "3px", ...(rail ? { width: px(defaultSize(f.node.parts[0]).w), "flex-shrink": "0" } : {}), ...box };
  }
  const out: Decl = { display: f.kind === "grid" ? "grid" : "flex", "box-sizing": "border-box", ...(root ? { "flex-grow": "1" } : {}), ...box };
  if (f.kind === "grid") out["grid-template-columns"] = `repeat(${m.columns ?? 1}, minmax(0, 1fr))`;
  else Object.assign(out, { "flex-direction": m.dir ?? f.kind, ...(m.wrap ? { "flex-wrap": "wrap" } : {}) });
  if (m.gap !== undefined) out.gap = px(m.gap);
  if (m.pad !== undefined) out.padding = px(m.pad);
  if (m.align) out["align-items"] = FLEX[m.align];
  if (m.justify) out["justify-content"] = FLEX[m.justify];
  return out;
}

/** the declarations of a node at a size (hidden sizes are `display: none`) */
export const declFor = (f: Flow, size: Size, root = false): Decl => {
  const d = base(f, size, root);
  if (f.show && !f.show.includes(size)) d.display = "none";
  return d;
};

const rule = (sel: string, d: Decl) => `${sel} { ${Object.entries(d).map(([k, v]) => `${k}: ${v};`).join(" ")} }`;

/** the rules for a selector: its Phone declarations, then a media query per larger size holding what differs from the size below */
function ruleSet(sel: string, by: Decl[], bp: Breakpoints): string[] {
  const out = [rule(sel, by[0])];
  for (const i of [1, 2]) {
    const diff = Object.fromEntries(Object.entries(by[i]).filter(([k, v]) => by[i - 1][k] !== v));
    if (Object.keys(diff).length) out.push(`@media (min-width: ${i === 1 ? bp.tablet : bp.desktop}px) { ${rule(sel, diff)} }`);
  }
  return out;
}

/** CSS lines for one node: Phone rules, then a media query per larger size holding what differs from the size below */
export const cssFor = (cls: string, f: Flow, bp: Breakpoints, root = false): string[] => ruleSet(`.${cls}`, SIZES.map((s) => declFor(f, s, root)), bp);

/** a generated list drawn as a grid: its columns and gap at a size (`columns` is the design's own count until the tree sets one) */
export const gridDecl = (f: Flow, size: Size, columns: number): Decl => {
  const m = merged(f, size);
  const n = m.columns ?? columns;
  return { display: "grid", "grid-template-columns": `repeat(${n}, minmax(0, 1fr))`, gap: px(m.gap ?? (n > 1 ? 16 : 3)) };
};

/** the rules of the class a generated list puts on its grid (`<cls>-grid`), Phone first and then what changes at Tablet and Desktop */
export const gridCss = (cls: string, f: Flow, bp: Breakpoints, columns: number): string[] => ruleSet(`.${cls}-grid`, SIZES.map((s) => gridDecl(f, s, columns)), bp);
