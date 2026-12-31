import { useState } from "react";
import { SIZES, type Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Screen } from "../../../screen2app/src/core/model.ts";
import { FlowTree } from "./FlowTree.tsx";
import { SIZE_LABEL, widthOf } from "./sizes.ts";

type Props = { screen: Screen; size: Size; selected: string | null; find: string; onSize: (s: Size) => void; onSelect: (id: string) => void; onMove: (id: string, target: string, where: "before" | "after" | "inside") => void };

/** a screen of containers: the size to draw and edit at, and its tree */
export function FlowLayers({ screen, size, selected, find, onSize, onSelect, onMove }: Props) {
  const [shut, setShut] = useState<Set<string>>(new Set());
  const flow = screen.flow!;
  const from = { phone: "below", tablet: `from ${flow.breakpoints.tablet} px`, desktop: `from ${flow.breakpoints.desktop} px` };
  const toggle = (id: string) => setShut((x) => { const n = new Set(x); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <>
      <div className="seg" role="group" aria-label="Size">
        {SIZES.map((z) => (
          <button key={z} className={z === size ? "seg-b on" : "seg-b"} aria-pressed={z === size} onClick={() => onSize(z)} title={`Draw at ${widthOf(z, flow.breakpoints)} px; the app uses it ${from[z] === "below" ? `below ${flow.breakpoints.tablet} px` : from[z]}`}>{SIZE_LABEL[z]}</button>
        ))}
      </div>
      <ul className="rows"><FlowTree flow={flow.root} selected={selected} shut={shut} find={find} onSelect={onSelect} onToggle={toggle} onMove={onMove} /></ul>
    </>
  );
}
