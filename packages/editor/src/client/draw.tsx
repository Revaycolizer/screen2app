import type { ReactElement } from "react";
import type { Layout, Node, Part, Screen as ScreenModel } from "../../../screen2app/src/core/model.ts";
import { emitPart } from "../../../screen2app/src/targets/one/parts.ts";
import { isFixed, placeProps } from "../../../screen2app/src/targets/one/screen.ts";
import labels from "../../../screen2app/labels/en.json";
import { Place, Screen } from "../../../screen2app/src/targets/one/runtime/ui/layout.tsx";
import { Tint } from "../../../screen2app/src/targets/one/runtime/ui/Tint.tsx";
import { tintVars } from "../../../screen2app/src/core/partcolors.ts";
import { CustomBox } from "./CustomBox.tsx";
import { REGISTRY } from "./registry.ts";

const noop = () => {};
const isCode = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length === 1 && "code" in v;

/** props as the generator writes them, turned into live props: code (handlers) becomes a no-op, empty values are dropped */
const liveProps = (props: [string, unknown][]) =>
  Object.fromEntries(props.flatMap(([k, v]) => (v === undefined || v === null ? [] : [[k, isCode(v) ? noop : v]])));

export const posOf = (i: number, n: number) => (n === 1 ? "single" : i === 0 ? "first" : i === n - 1 ? "last" : "middle");

/** what drawing a part needs to know about the layout it is in */
export type View = { id: string; w: number; form: Layout["form"] };

export function drawPart(p: Part, s: View, pos: string): ReactElement {
  if (p.custom) return <CustomBox key={p.id} part={p.id} name={p.custom.name} values={p.custom.props} width={p.size ?? 380} height={p.size2 ?? 120} />;
  const e = emitPart({ ...p, validate: undefined }, { frameW: s.w, screenId: s.id, pos, submitId: s.form?.submit ?? null, labels });
  const C = REGISTRY[e.file] ?? REGISTRY.Unsupported;
  const v = tintVars(p.kind, p.variant, p.fill, p.colors);
  const el = <C key={p.id} {...liveProps(e.props)} />;
  return v ? <Tint key={p.id} vars={v}>{el}</Tint> : el;
}

export function drawNode(n: Node, s: View): ReactElement {
  const parts = n.type === "list" ? n.list.rows : n.parts;
  const axis = n.type === "list" ? "y" : n.axis;
  const w = n.type === "list" ? n.box.w : isFixed(n.parts) ? n.box.w : undefined;
  return <Place key={n.id} {...placeProps(n, s.w, w, axis)}>{parts.map((p, i) => drawPart(p, s, posOf(i, parts.length)))}</Place>;
}

/** one layout of a screen (the Phone layout by default), exactly as the generator lays it out */
export const drawScreen = (s: ScreenModel, l: Layout = s): ReactElement => (
  <Screen id={s.id} bg={s.bg} {...(l === s ? {} : { width: l.w })} height={l.h} length={l.length} label={s.name}>
    {l.nodes.map((n) => drawNode(n, { id: s.id, w: l.w, form: l.form }))}
  </Screen>
);
