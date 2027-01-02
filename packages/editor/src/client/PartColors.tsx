import { customName } from "../../../screen2app/src/core/components.ts";
import { rolesOf, SLOT_LABEL, SLOTS } from "../../../screen2app/src/core/partcolors.ts";
import type { Design, Item } from "../ops/types.ts";
import { Prop } from "./Controls.tsx";
import { SlotColor } from "./SlotColor.tsx";
import type { Actions } from "./useEditor.ts";

/** a part's own fill and text colours: only the ones this kind, in this look, really draws with (a component has its own colour props) */
export function PartColors({ design, item, act }: { design: Design; item: Item; act: Actions }) {
  if (customName(item.kind)) return null;
  const roles = rolesOf(item.kind, String(item.variant ?? "filled"), typeof item.fill === "string" ? item.fill : null);
  const slots = roles ? SLOTS.filter((s) => roles[s].length > 0) : [];
  if (!slots.length) return null;
  const set = (item.colors ?? {}) as Record<string, string>;
  return (
    <div className="insp-sec"><h3>Colors</h3>
      {slots.map((s) => (
        <Prop key={s} label={SLOT_LABEL[s]}><SlotColor design={design} label={SLOT_LABEL[s]} value={set[s]} onChange={(v) => act.setPartColor(item.id, s, v)} /></Prop>
      ))}
    </div>
  );
}
