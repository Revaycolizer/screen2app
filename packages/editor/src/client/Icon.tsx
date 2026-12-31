import { KIND_ICONS } from "./kind-icons.ts";
import { UI_ICONS, type UiIcon } from "./icons.ts";

const FALLBACK = "M4 4h16v16H4z";

/** a line icon drawn in the current text colour */
export function Icon({ name, kind, size = 16 }: { name?: UiIcon; kind?: string; size?: number }) {
  const d = name ? UI_ICONS[name] : (kind && KIND_ICONS[kind]) || FALLBACK;
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
