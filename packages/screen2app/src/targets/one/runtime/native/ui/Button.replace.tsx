// Android: the glyph does not inherit the button's text colour, so it is passed down.
// button: M3 Expressive button (56dp), any variant, connected runs, optional toggle look.
// A button marked `submit` sends the surrounding form first and only then runs onPress.
import { useRef, useState } from "react";
import { useForm } from "./Form.tsx"; import { submitLook } from "../native/buttonState.ts";
import { Icon } from "./Icon.tsx";
import { c, iconName, resetButton, runRadius, shadow, tag, variantStyle, type PartProps, type Press, type RunPos } from "./kit.ts";

export type Toggle = { label?: string; icon?: string | null; variant?: string };
export type ButtonProps = PartProps & {
  label: string;
  icon?: string | null;
  variant?: string;
  /** fixed width in dp; omitted = sized to the label */
  width?: number;
  pos?: RunPos;
  submit?: boolean;
  toggle?: Toggle;
  onPress?: Press;
};

export function Button({ part, label, icon, variant = "filled", width, pos = "single", submit, toggle, onPress }: ButtonProps) {
  const form = useForm();
  const [flipped, setFlipped] = useState(false);
  const look = flipped && toggle ? { label: toggle.label ?? label, icon: toggle.icon ?? icon, variant: toggle.variant ?? variant } : { label, icon, variant };
  const pending = useRef(false);
  const press = async () => {
    if (pending.current) return;   // double click: one post, one onPress
    pending.current = true;
    try {
      await run();
    } finally {
      pending.current = false;
    }
  };
  const run = async () => {
    if (toggle) setFlipped(!flipped);
    if (submit && form && !(await form.submit())) return;
    onPress?.();
  };
  return (
    <span style={{ position: "relative", display: "inline-flex", flex: width ? 1 : undefined, width: width ? "100%" : undefined }}>
    <button
      {...tag(part)}
      type="button"
      aria-label={look.label ? undefined : iconName(look.icon)}
      aria-pressed={toggle ? flipped : undefined}
      aria-busy={submit && form?.busy ? true : undefined} aria-disabled={process.env.ONE_PLATFORM !== "web" && submit && form?.busy ? true : undefined}
      onClick={press}
      style={{
        ...resetButton, ...variantStyle(look.variant), height: 56, width: width ? "100%" : undefined,
        padding: "0 24px", gap: 8, fontSize: 16, fontWeight: 500,
        borderRadius: runRadius(pos, "x", 28, 8), boxShadow: look.variant === "elevated" ? shadow.low : "none",
        whiteSpace: "nowrap", ...(process.env.ONE_PLATFORM !== "web" && submit ? submitLook(!!form?.busy) : {}),
      }}
    >
      <Icon name={look.icon} size={24} color={variantStyle(look.variant).color} />
      {look.label}
    </button>
    {submit && form?.error && <span role="alert" style={{ position: "absolute", top: 60, fontSize: 12, color: c("error") }}>{form.error}</span>}
    </span>
  );
}
