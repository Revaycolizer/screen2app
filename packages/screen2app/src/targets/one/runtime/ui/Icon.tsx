// Material Symbols icon by ligature name. The icon font comes from the generated theme
// (--md-icon-font); without it the name shows as text.
export type IconProps = { name: string | null | undefined; size?: number; fill?: boolean; color?: string };

export function Icon({ name, size = 24, fill = false, color }: IconProps) {
  if (!name) return null;
  return (
    <span
      aria-hidden="true"
      className="md-icon"
      style={{
        fontFamily: "var(--md-icon-font)",
        fontSize: size,
        lineHeight: 1,
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        whiteSpace: "nowrap",
        color,
        fontVariationSettings: fill ? "'FILL' 1" : "'FILL' 0",
        flex: "0 0 auto",
        userSelect: "none",
      }}
    >
      {name}
    </span>
  );
}
