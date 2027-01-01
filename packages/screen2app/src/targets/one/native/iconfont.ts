// The icon font of a native build that has no Android icons (Linux): embedded in the theme CSS as a data: URL,
// because a generated file is text and a remote font or @import is not loaded there.
export type IconFont = { mime: string; format: string; base64: string };

const MAX = 6 * 1024 * 1024;
const KINDS: { magic: number[]; mime: string; format: string }[] = [
  { magic: [0x00, 0x01, 0x00, 0x00], mime: "font/ttf", format: "truetype" },
  { magic: [0x4f, 0x54, 0x54, 0x4f], mime: "font/otf", format: "opentype" },
  { magic: [0x77, 0x4f, 0x46, 0x32], mime: "font/woff2", format: "woff2" },
  { magic: [0x77, 0x4f, 0x46, 0x46], mime: "font/woff", format: "woff" },
];

/** a font file's bytes -> what the CSS needs, or the reason it is not usable */
export function checkIconFont(bytes: Uint8Array): IconFont | { error: string } {
  if (bytes.length > MAX) return { error: `the icon font is ${Math.round(bytes.length / 1048576)} MB; the most is ${MAX / 1048576} MB` };
  const kind = KINDS.find((k) => k.magic.every((b, i) => bytes[i] === b));
  if (!kind) return { error: "the icon font must be a .ttf, .otf, .woff or .woff2 file" };
  return { mime: kind.mime, format: kind.format, base64: Buffer.from(bytes).toString("base64") };
}

/** the theme CSS with the font declared under `family`, right after its header line */
export function embedIconFont(css: string, family: string, f: IconFont): string {
  const rule = `@font-face { font-family: ${JSON.stringify(family)}; font-style: normal; font-weight: 400; src: url(data:${f.mime};base64,${f.base64}) format("${f.format}"); }`;
  const i = css.indexOf("\n");
  return i < 0 ? `${css}\n${rule}` : `${css.slice(0, i)}\n${rule}${css.slice(i)}`;
}
