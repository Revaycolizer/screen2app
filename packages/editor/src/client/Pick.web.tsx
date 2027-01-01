export type Option = string | { value: string; label: string };
type Props = { value: string; options: readonly Option[]; onChange: (value: string) => void; label?: string; id?: string };

/** One choice from a list: a plain <select> on the web. */
export function Pick({ value, options, onChange, label, id }: Props) {
  return (
    <select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
