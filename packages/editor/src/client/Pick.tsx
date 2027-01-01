import * as UI from "one/ui";
import { item, popup } from "./pickStyle.ts";

export type Option = string | { value: string; label: string };
type Props = { value: string; options: readonly Option[]; onChange: (value: string) => void; label?: string; id?: string };

// a Select item cannot be the empty string, and the editor uses "" for "not set": it travels as this word
const NONE = "__none__";
const to = (v: string) => (v === "" ? NONE : v);
const items = (options: readonly Option[]) => options.map((o) => (typeof o === "string" ? { value: to(o), label: o } : { value: to(o.value), label: o.label }));

/** One choice from a list: One's Select on a phone or desktop window. */
export function Pick({ value, options, onChange, label, id }: Props) {
  const list = items(options);
  return (
    <UI.Select.Root items={list} value={to(value)} onValueChange={(v: string | null) => { if (typeof v === "string") onChange(v === NONE ? "" : v); }}>
      <UI.Select.Trigger id={id} aria-label={label}><UI.Select.Value /></UI.Select.Trigger>
      <UI.Select.Popup style={popup}>
        {list.map((o) => <UI.Select.Item key={o.value} value={o.value} style={item}><UI.Select.ItemText>{o.label}</UI.Select.ItemText></UI.Select.Item>)}
      </UI.Select.Popup>
    </UI.Select.Root>
  );
}
