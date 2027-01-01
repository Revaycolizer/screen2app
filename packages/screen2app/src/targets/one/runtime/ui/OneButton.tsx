// button, drawn by One's own Button (`one/ui`) with the kit's Material look and behaviour (submit, toggle, double press).
import * as UI from "one/ui";
import { useRef, useState } from "react";
import { useForm } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, iconName, resetButton, runRadius, shadow, tag, variantStyle } from "./kit.ts";
import type { ButtonProps } from "./Button.tsx";

export function OneButton({ part, label, icon, variant = "filled", width, pos = "single", submit, toggle, onPress }: ButtonProps) {
  const form = useForm();
  const [flipped, setFlipped] = useState(false);
  const look = flipped && toggle ? { label: toggle.label ?? label, icon: toggle.icon ?? icon, variant: toggle.variant ?? variant } : { label, icon, variant };
  const pending = useRef(false);
  const press = async () => {
    if (pending.current) return;
    pending.current = true;
    try {
      if (toggle) setFlipped(!flipped);
      if (submit && form && !(await form.submit())) return;
      onPress?.();
    } finally {
      pending.current = false;
    }
  };
  return (
    <span style={{ position: "relative", display: "inline-flex", flex: width ? 1 : undefined, width: width ? "100%" : undefined }}>
      <UI.Button {...tag(part)} aria-label={look.label ? undefined : iconName(look.icon)} aria-pressed={toggle ? flipped : undefined} aria-busy={submit && form?.busy ? true : undefined} onClick={press}
        style={{ ...resetButton, ...variantStyle(look.variant), height: 56, width: width ? "100%" : undefined, padding: "0 24px", gap: 8, fontSize: 16, fontWeight: 500, borderRadius: runRadius(pos, "x", 28, 8), boxShadow: look.variant === "elevated" ? shadow.low : "none", whiteSpace: "nowrap" }}>
        <Icon name={look.icon} size={24} />
        {look.label}
      </UI.Button>
      {submit && form?.error && <span role="alert" style={{ position: "absolute", top: 60, fontSize: 12, color: c("error") }}>{form.error}</span>}
    </span>
  );
}
