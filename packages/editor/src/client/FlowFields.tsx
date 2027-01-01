import { useState } from "react";
import { SIZES, type Size } from "../../../screen2app/src/core/flow-model.ts";
import { isBox, type Raw } from "../ops/flow.ts";
import { Prop, Switch } from "./Controls.tsx";
import { SIZE_LABEL } from "./sizes.ts";
import type { Actions } from "./useEditor.ts";

const SCOPE: Record<Size, string> = { phone: "All sizes", tablet: "Tablet and up", desktop: "Desktop and up" };
const ALIGN = ["start", "center", "end", "stretch"];
const JUSTIFY = ["start", "center", "end", "between", "around"];

/** what a node sets at one size, and what it inherits from the sizes below */
const own = (n: Raw, size: Size, key: string): unknown => (size === "phone" ? n : ((n.at ?? {}) as Record<string, Raw>)[size] ?? {})[key];
const inherited = (n: Raw, size: Size, key: string): unknown => SIZES.slice(0, SIZES.indexOf(size) + 1).reduce<unknown>((v, z) => own(n, z, key) ?? v, undefined);
const dimMode = (v: unknown) => (typeof v === "number" ? "fixed" : v === undefined ? "auto" : String(v));

type Props = { id: string; node: Raw; act: Actions; /** a generated list: its rows are a grid with columns and a gap */ list?: boolean };

/** a node's layout settings: pick the size they apply from, change them, say where it shows */
export function FlowFields({ id, node, act, list }: Props) {
  const [size, setSize] = useState<Size>("phone");
  const box = isBox(node) && node.box !== "free";
  const set = (key: string, v: string | number | boolean | undefined) => act.setNode(id, size, key, v);
  const hint = (key: string) => (size === "phone" ? undefined : String(inherited(node, SIZES[SIZES.indexOf(size) - 1], key) ?? "auto"));
  const num = (key: string, label: string) => (
    <Prop label={label}><input type="number" min={0} value={own(node, size, key) === undefined ? "" : String(own(node, size, key))} placeholder={hint(key)} onChange={(e) => set(key, e.target.value === "" ? undefined : Number(e.target.value))} /></Prop>
  );
  const pick = (key: string, label: string, options: string[]) => (
    <Prop label={label}><select value={String(own(node, size, key) ?? "")} onChange={(e) => set(key, e.target.value || undefined)}><option value="">{hint(key) ? `as ${hint(key)}` : "default"}</option>{options.map((o) => <option key={o}>{o}</option>)}</select></Prop>
  );
  const dim = (key: "width" | "height", label: string) => {
    const v = own(node, size, key);
    return (
      <Prop label={label}>
        <span className="pair">
          <select aria-label={`${label} mode`} value={dimMode(v)} onChange={(e) => set(key, e.target.value === "auto" ? undefined : e.target.value === "fixed" ? 320 : e.target.value)}>{["auto", "fill", "hug", "fixed"].map((o) => <option key={o}>{o}</option>)}</select>
          {typeof v === "number" && <input type="number" min={1} aria-label={`${label} in px`} value={v} onChange={(e) => set(key, Number(e.target.value) || undefined)} />}
        </span>
      </Prop>
    );
  };
  const shown = (node.show as Size[] | undefined) ?? SIZES;
  return (
    <>
      <div className="insp-sec"><h3>Layout</h3>
        <div className="seg" role="group" aria-label="Edit for">{SIZES.map((z) => <button key={z} className={z === size ? "seg-b on" : "seg-b"} aria-pressed={z === size} onClick={() => setSize(z)} title={z === "phone" ? "Settings that apply at every size unless a larger size changes them" : `Changes only from ${SIZE_LABEL[z].toLowerCase()} width up`}>{SCOPE[z]}</button>)}</div>
        {box && size !== "phone" && node.box !== "grid" && pick("dir", "Direction", ["row", "column"])}
        {(list || (box && node.box === "grid")) && num("columns", "Columns")}
        {(list || box) && num("gap", "Gap")}{box && num("pad", "Padding")}
        {box && pick("align", "Align", ALIGN)}{box && pick("justify", "Justify", JUSTIFY)}
        {box && node.box !== "grid" && <Prop label="Wrap"><Switch on={inherited(node, size, "wrap") === true} label="Wrap" onChange={(v) => set("wrap", v ? true : undefined)} /></Prop>}
        {dim("width", "Width")}{dim("height", "Height")}{num("maxWidth", "Max width")}
      </div>
      <div className="insp-sec"><h3>Shown on</h3>
        {SIZES.map((z) => <Prop key={z} label={SIZE_LABEL[z]}><Switch on={shown.includes(z)} label={`Show on ${SIZE_LABEL[z]}`} onChange={(v) => act.setShow(id, z, v)} /></Prop>)}
      </div>
    </>
  );
}
