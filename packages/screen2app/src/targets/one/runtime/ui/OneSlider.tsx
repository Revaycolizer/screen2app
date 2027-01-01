// slider, drawn with One's own Slider (pointer, keyboard and screen-reader handling) over the kit's M3 Expressive bars.
import * as UI from "one/ui";
import { useField } from "./Form.tsx";
import { c, tag } from "./kit.ts";
import type { SliderProps } from "./Slider.tsx";

export function OneSlider({ part, value, label }: SliderProps) {
  const [v, setV] = useField(part, value ?? 40);
  const at = `calc(2px + (100% - 4px) * ${Math.max(0, Math.min(100, v)) / 100})`;
  return (
    <UI.Slider.Root {...tag(part)} value={v} onValueChange={(n: number) => setV(n)} min={0} max={100} aria-label={label} style={{ height: 44, width: "100%", position: "relative" }}>
      <span style={{ position: "absolute", left: 0, width: `max(0px, calc(${at} - 8px))`, top: 14, height: 16, borderRadius: "8px 2px 2px 8px", background: c("primary") }} />
      <span style={{ position: "absolute", left: `calc(${at} + 8px)`, right: 0, top: 14, height: 16, borderRadius: "2px 8px 8px 2px", background: c("secondaryContainer") }} />
      <span style={{ position: "absolute", right: 6, top: 20, width: 4, height: 4, borderRadius: 2, background: c("onSecondaryContainer") }} />
      <span style={{ position: "absolute", left: `calc(${at} - 2px)`, top: 0, width: 4, height: 44, borderRadius: 2, background: c("primary") }} />
      <UI.Slider.Control style={{ position: "absolute", inset: 0 }}>
        <UI.Slider.Track style={{ position: "absolute", inset: 0 }}>
          <UI.Slider.Thumb style={{ width: 4, height: 44, opacity: 0 }} />
        </UI.Slider.Track>
      </UI.Slider.Control>
    </UI.Slider.Root>
  );
}
