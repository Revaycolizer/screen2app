import { colorRef } from "../../../screen2app/src/core/colors.ts";
import { colorList } from "../ops/colors.ts";
import type { Design } from "../ops/types.ts";
import { ColorField } from "./ColorField.tsx";

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Where a colour comes from, as buttons (a phone's drop-down list hides its later rows): the theme's own (Default, when the
 * property can be unset), a colour of its own, or one of the design's variables. The hex field follows for an own colour.
 */
export function ColorChoice({ design, label, value, unset, onChange }: { design: Design; label: string; value: string | undefined; unset: boolean; onChange: (v: string | null) => void }) {
  const vars = colorList(design);
  const ref = value ? colorRef(value) : null;
  const shown = ref ? vars.find(([n]) => n === ref)?.[1].light : undefined;
  const own = !!value && !ref;
  const pick = (on: boolean, text: string, go: () => void, swatch?: string) => (
    <button key={text} type="button" className={on ? "cc on" : "cc"} aria-pressed={on} onClick={go}>{swatch && <i className="swatch" style={{ backgroundColor: swatch }} />}{text}</button>
  );
  return (
    <div className="colorchoice" role="group" aria-label={label}>
      <div className="ccs">
        {unset && pick(!value, "Default", () => onChange(null))}
        {pick(own, "Own color", () => !own && onChange(shown ?? "#116a5e"))}
        {vars.map(([n, v]) => pick(ref === n, n, () => onChange(`$${n}`), v.light))}
        {ref && shown === undefined && pick(true, `Missing: ${ref}`, () => onChange(value!))}
      </div>
      {own && <ColorField label={label} value={HEX.test(value!) ? value! : "#116a5e"} onChange={onChange} />}
    </div>
  );
}
