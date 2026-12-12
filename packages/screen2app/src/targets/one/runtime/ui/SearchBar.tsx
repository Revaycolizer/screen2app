// searchBar: rounded search field with a leading icon and an optional trailing icon.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, r, tag, type PartProps } from "./kit.ts";

export type SearchBarProps = PartProps & { label: string; icon?: string | null; icon2?: string | null; variant?: string };

export function SearchBar({ part, label, icon, icon2, variant }: SearchBarProps) {
  const [q, setQ] = useField(part, "");
  return (
    <label {...tag(part)} data-field style={{ display: "flex", alignItems: "center", gap: 12, height: 56, width: "100%", boxSizing: "border-box", padding: "0 16px", borderRadius: r(28), background: variant === "outlined" ? c("surface") : c("surfaceContainerHigh"), border: variant === "outlined" ? `1px solid ${c("outline")}` : "none", color: c("onSurface") }}>
      <Icon name={icon ?? "search"} />
      <input
        type="search"
        aria-label={label || "search"}
        placeholder={label}
        value={q}
        onChange={(e) => setQ(e.currentTarget.value)}
        style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16 }}
      />
      <Icon name={icon2} color={c("onSurfaceVariant")} />
    </label>
  );
}
