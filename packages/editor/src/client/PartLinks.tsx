import { linkAt, openables, OPEN, slotsOf, targets, TRANSITIONS } from "../ops/links.ts";
import type { Item } from "../ops/types.ts";
import type { Design } from "../ops/types.ts";
import { Prop, Seg } from "./Controls.tsx";
import type { Actions } from "./useEditor.ts";

/** where pressing the part (or one of its icons or items) goes: a screen of the design, or back */
export function PartLinks({ design, item, act }: { design: Design; item: Item; act: Actions }) {
  const slots = slotsOf(item);
  if (slots.length === 0) return null;
  const to = targets(design);
  const opens = item.kind === "dialog" ? [] : openables(design).filter((o) => o.id !== OPEN + item.id);
  return (
    <div className="insp-sec"><h3>Goes to</h3>
      {slots.map((s) => {
        const link = linkAt(item, s.key);
        const dflt = s.key.startsWith("tab:") ? "fade" : "slide";
        return (
          <div key={s.key}>
            <Prop label={s.label}>
              <select aria-label={`${s.label} goes to`} value={link?.to ?? ""} onChange={(e) => act.setLink(item.id, s.key, e.target.value ? { to: e.target.value, transition: link?.transition ?? dflt } : null)}>
                <option value="">Nothing</option>
                {to.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                {opens.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Prop>
            {link && !link.to.startsWith(OPEN) && <Prop label="Opens with"><Seg value={link.transition} options={TRANSITIONS} onChange={(t) => act.setLink(item.id, s.key, { to: link.to, transition: t })} /></Prop>}
          </div>
        );
      })}
    </div>
  );
}
