import type { ReactNode } from "react";

/** a property row: a name on the left, the control on the right (the label makes the whole row clickable) */
export const Prop = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="prop"><span>{label}</span>{children}</label>
);

export function Seg({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="seg" role="group">
      {options.map((o) => <button key={o} className={o === value ? "seg-b on" : "seg-b"} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
);
