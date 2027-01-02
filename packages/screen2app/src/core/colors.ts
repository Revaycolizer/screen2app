// Colour variables of a design (`colors`): named colours any part can use, written once in the theme file as
// `--color-<name>` (a light and an optional dark value). A colour prop of a component may be `$name` instead of #rrggbb.
export type ColorVar = { light: string; dark?: string };
export type Colors = Record<string, ColorVar>;
export type PartColors = { fill?: string; ink?: string };

export const COLOR_NAME = /^[a-z][a-z0-9-]{0,29}$/;
const HEX = /^#[0-9a-f]{6}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** `$brand` -> "brand"; null when the value is not a reference */
export const colorRef = (v: unknown): string | null => (typeof v === "string" && v.startsWith("$") && COLOR_NAME.test(v.slice(1)) ? v.slice(1) : null);
/** the CSS a reference becomes */
export const colorVar = (name: string): string => `var(--color-${name})`;

/** what is wrong with the `colors` block: names are lowercase words, values #rrggbb (they reach theme.css, so they are rejected, never sanitised) */
export function colorProblems(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!isObj(raw)) return ["colors: must be an object of name -> { light, dark }"];
  return Object.entries(raw).flatMap(([name, v]) => {
    const at = `colors.${name}`;
    if (!COLOR_NAME.test(name)) return [`${at}: a colour name is lowercase letters, digits and dashes, starting with a letter (30 at most)`];
    if (!isObj(v)) return [`${at}: must be { light: "#rrggbb", dark: "#rrggbb" }`];
    return [["light", true], ["dark", false]].flatMap(([k, need]) => {
      const x = v[k as string];
      return x === undefined ? (need ? [`${at}.light: needed`] : []) : typeof x === "string" && HEX.test(x) ? [] : [`${at}.${k}: must be #rrggbb`];
    });
  });
}

/** the colours as the model keeps them: names sorted, so the output is the same whatever the order in the file */
export function colorsOf(raw: unknown): Colors | undefined {
  if (!isObj(raw) || colorProblems(raw).length) return undefined;
  const names = Object.keys(raw).sort();
  if (!names.length) return undefined;
  return Object.fromEntries(names.map((n) => { const v = raw[n] as ColorVar; return [n, v.dark ? { light: v.light, dark: v.dark } : { light: v.light }]; }));
}
