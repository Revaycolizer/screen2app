// Android: a native view has no range input, so the value is set from DOM touch events on the slider div (touch only,
// no TalkBack adjust action), read against the element's bounding box; web keeps the input described below.
// slider: M3 Expressive slider (16dp track split around a 4dp handle bar); a transparent native
// range input on top keeps it keyboard and pointer accessible.
import { sliderTouch } from "../native/sliderValue.ts";
import { useField } from "./Form.tsx";
import { c, tag, type PartProps } from "./kit.ts";

export type SliderProps = PartProps & { value?: number | null; label: string };

export function Slider({ part, value, label }: SliderProps) {
  const [v, setV] = useField(part, value ?? 40);
  const web = process.env.ONE_PLATFORM === "web";
  const touch = sliderTouch(setV);
  const at = `calc(2px + (100% - 4px) * ${Math.max(0, Math.min(100, v)) / 100})`;
  return (
    <div {...tag(part)} style={{ height: 44, width: "100%", position: "relative" }}
      {...(web ? {} : { role: "slider", "aria-label": label, "aria-valuenow": v, "aria-valuemin": 0, "aria-valuemax": 100,
        onTouchStart: touch, onTouchMove: touch })}>
      <span style={{ position: "absolute", left: 0, width: `max(0px, calc(${at} - 8px))`, top: 14, height: 16, borderRadius: "8px 2px 2px 8px", background: c("primary") }} />
      <span style={{ position: "absolute", left: `calc(${at} + 8px)`, right: 0, top: 14, height: 16, borderRadius: "2px 8px 8px 2px", background: c("secondaryContainer") }} />
      <span style={{ position: "absolute", right: 6, top: 20, width: 4, height: 4, borderRadius: 2, background: c("onSecondaryContainer") }} />
      <span style={{ position: "absolute", left: `calc(${at} - 2px)`, top: 0, width: 4, height: 44, borderRadius: 2, background: c("primary") }} />
      {web && <input
        type="range"
        min={0}
        max={100}
        value={v}
        aria-label={label}
        onChange={(e) => setV(Number(e.currentTarget.value))}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", margin: 0, opacity: 0, cursor: "pointer" }}
      />}
    </div>
  );
}
