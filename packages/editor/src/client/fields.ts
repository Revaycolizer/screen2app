import type { Value } from "../ops/edit.ts";

export type Field = { key: string; label: string; type: "text" | "select" | "number" | "bool" };

export const VARIANTS = ["filled", "tonal", "elevated", "outlined", "text"];

const DEFS: Record<string, Field> = {
  label: { key: "label", label: "Label", type: "text" },
  supporting: { key: "supporting", label: "Supporting text", type: "text" },
  icon: { key: "icon", label: "Icon", type: "text" },
  icon2: { key: "icon2", label: "Second icon", type: "text" },
  variant: { key: "variant", label: "Style", type: "select" },
  checked: { key: "checked", label: "Checked", type: "bool" },
  selected: { key: "selected", label: "Selected index", type: "number" },
  value: { key: "value", label: "Value", type: "number" },
  size: { key: "size", label: "Size", type: "number" },
  bold: { key: "bold", label: "Bold", type: "bool" },
};

/** which properties the generator reads for each kind (parts.ts): the inspector shows only these */
const KEYS: Record<string, string[]> = {
  topAppBar: ["label", "icon", "icon2"], bottomNav: ["selected"], tabs: ["selected"], toolbar: ["label"],
  listItem: ["label", "supporting", "icon", "icon2", "checked"], button: ["label", "icon", "variant", "size"],
  iconButton: ["icon", "variant"], fab: ["label", "icon", "variant", "size"], extendedFab: ["label", "icon", "variant"],
  chip: ["label", "icon", "variant", "checked"], card: ["label", "supporting", "icon", "variant"],
  textField: ["label", "supporting", "icon", "variant"], select: ["label", "supporting", "variant", "selected"],
  accordion: ["selected"], menu: ["size"], popover: ["label", "supporting", "size"], sheet: ["label", "supporting", "size"], datePicker: ["label", "supporting", "variant"], timePicker: ["label", "supporting", "variant"],
  switch: ["label", "checked", "size"], checkbox: ["label", "checked"], radio: ["label", "checked"], slider: ["label", "value"],
  text: ["label", "size", "bold"], dialog: ["label", "supporting", "icon", "size"], snackbar: ["label"], searchBar: ["label"],
};

/** a component of your own takes only the props it declares, so it has no built-in fields */
export const fieldsFor = (kind: string): Field[] => (kind.startsWith("custom:") ? [] : KEYS[kind] ?? ["label"]).map((k) => DEFS[k]);

/** what to store for a value typed into a field: empty optional text is removed, empty icon is null */
export function coerce(f: Field, raw: string | boolean): Value {
  if (f.type === "bool") return raw === true || undefined;
  if (f.type === "number") return raw === "" || Number.isNaN(Number(raw)) ? undefined : Number(raw);
  if (raw === "" && f.key === "icon") return null;
  if (raw === "" && f.key !== "label" && f.key !== "variant") return undefined;
  return String(raw);
}
