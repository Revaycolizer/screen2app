import type { Design } from "../ops/types.ts";
import { ColorChoice } from "./ColorChoice.tsx";

/** a component's colour prop: a colour of its own, or one of the design's colour variables (which follows the variable when it changes) */
export function ColorProp({ design, value, label, onChange }: { design: Design; value: string; label: string; onChange: (v: string) => void }) {
  return <ColorChoice design={design} label={label} value={value} unset={false} onChange={(v) => v !== null && onChange(v)} />;
}
