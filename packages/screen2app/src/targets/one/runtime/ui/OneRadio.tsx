// radio, drawn by One's own control (`one/ui`), skinned like the kit's Radio; the group's choice is shared like the kit's.
import * as UI from "one/ui";
import { c, tag } from "./kit.ts";
import type { RadioProps } from "./Radio.tsx";
import { useRadio } from "./useRadio.ts";

export function OneRadio({ part, label, checked, group }: RadioProps) {
  const [on, pick] = useRadio(group, label, checked);
  return (
    <UI.RadioGroup value={on ? label : ""} onValueChange={pick} style={{ display: "flex" }}>
      <UI.Radio.Root {...tag(part)} value={label} style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 4px 0 10px", border: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, cursor: "pointer" }}>
        <span aria-hidden="true" style={{ width: 20, height: 20, boxSizing: "border-box", borderRadius: 10, border: `2px solid ${on ? c("primary") : c("onSurfaceVariant")}`, display: "grid", placeItems: "center" }}>
          {on && <span style={{ width: 10, height: 10, borderRadius: 5, background: c("primary") }} />}
        </span>
        {label}
      </UI.Radio.Root>
    </UI.RadioGroup>
  );
}
