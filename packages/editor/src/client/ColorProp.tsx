import { colorList } from "../ops/colors.ts";
import { colorRef } from "../../../screen2app/src/core/colors.ts";
import type { Design } from "../ops/types.ts";
import { ColorField } from "./ColorField.tsx";
import { Pick } from "./Pick.tsx";

/** a component's colour prop: a colour of its own, or one of the design's colour variables (which follows the variable when it changes) */
export function ColorProp({ design, value, label, id, onChange }: { design: Design; value: string; label: string; id: string; onChange: (v: string) => void }) {
  const vars = colorList(design);
  const ref = colorRef(value);
  const options = [{ value: "", label: "Own color" }, ...vars.map(([n]) => ({ value: `$${n}`, label: `Variable: ${n}` })), ...(ref && !vars.some(([n]) => n === ref) ? [{ value, label: `Missing: ${ref}` }] : [])];
  const shown = ref ? vars.find(([n]) => n === ref)?.[1].light : undefined;
  return (
    <span className="colorprop">
      {vars.length > 0 && <Pick id={id} label={`${label} source`} value={ref ? value : ""} options={options} onChange={(v) => onChange(v === "" ? (shown ?? "#000000") : v)} />}
      {ref ? <i className="swatch" title={ref} style={{ backgroundColor: shown ?? "transparent" }} /> : <ColorField label={label} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={onChange} />}
    </span>
  );
}
