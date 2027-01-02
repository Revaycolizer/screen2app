import { useEffect, useState } from "react";
import { NATIVE } from "./platform.ts";

const HEX = /^#[0-9a-f]{6}$/i;

/** a colour: the hex text is the truth (it works everywhere); the browser adds its colour picker, a window shows a swatch (its picker does not draw there) */
export function ColorField({ value, label, onChange }: { value: string; label: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const put = (t: string) => { setText(t); if (HEX.test(t)) onChange(t.toLowerCase()); };
  return (
    <span className="colorfield">
      {NATIVE && <i className="swatch" style={{ backgroundColor: HEX.test(text) ? text : value }} />}
      <input aria-label={label} value={text} maxLength={7} spellCheck={false} className={HEX.test(text) ? "" : "bad"} onChange={(e) => put(e.target.value)} onBlur={() => setText(value)} />
      {!NATIVE && <input type="color" aria-label={`${label} picker`} value={HEX.test(value) ? value : "#000000"} onChange={(e) => put(e.target.value)} />}
    </span>
  );
}
