import type { ReactElement } from "react";
import type { Node, Part, Screen as ScreenModel } from "../../../screen2app/src/core/model.ts";
import { emitPart } from "../../../screen2app/src/targets/one/parts.ts";
import { isFixed, placeProps } from "../../../screen2app/src/targets/one/screen.ts";
import labels from "../../../screen2app/labels/en.json";
import { Place, Screen } from "../../../screen2app/src/targets/one/runtime/ui/layout.tsx";
import { REGISTRY } from "./registry.ts";

const noop = () => {};
const isCode = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length === 1 && "code" in v;

/** props as the generator writes them, turned into live props: code (handlers) becomes a no-op, empty values are dropped */
const liveProps = (props: [string, unknown][]) =>
  Object.fromEntries(props.flatMap(([k, v]) => (v === undefined || v === null ? [] : [[k, isCode(v) ? noop : v]])));

const posOf = (i: number, n: number) => (n === 1 ? "single" : i === 0 ? "first" : i === n - 1 ? "last" : "middle");

export function drawPart(p: Part, s: ScreenModel, pos: string): ReactElement {
  const e = emitPart({ ...p, validate: undefined }, { frameW: s.w, screenId: s.id, pos, submitId: s.form?.submit ?? null, labels });
  const C = REGISTRY[e.file] ?? REGISTRY.Unsupported;
  return <C key={p.id} {...liveProps(e.props)} />;
}

function drawNode(n: Node, s: ScreenModel): ReactElement {
  const parts = n.type === "list" ? n.list.rows : n.parts;
  const axis = n.type === "list" ? "y" : n.axis;
  const w = n.type === "list" ? n.box.w : isFixed(n.parts) ? n.box.w : undefined;
  return <Place key={n.id} {...placeProps(n, s.w, w, axis)}>{parts.map((p, i) => drawPart(p, s, posOf(i, parts.length)))}</Place>;
}

/** one screen, exactly as the generator lays it out */
export const drawScreen = (s: ScreenModel): ReactElement => (
  <Screen id={s.id} bg={s.bg} height={s.h} length={s.length} label={s.name}>
    {s.nodes.map((n) => drawNode(n, s))}
  </Screen>
);
