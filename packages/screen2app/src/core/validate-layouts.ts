// Large layouts: a frame with `of` and `size` is the Large layout of another screen, not a screen of its own.
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** the width (px) of the window from which the Large layout is shown */
export const LARGE_FROM = 768;
/** the size a Large frame has when the design does not say */
export const LARGE_SIZE = { w: 1280, h: 800 };

export const isLarge = (f: Record<string, unknown>) => f.of !== undefined || f.size !== undefined;

const positive = (v: unknown) => v === undefined || (typeof v === "number" && Number.isFinite(v) && v > 0);

/** what is wrong with the Large frames of a design (the frames are already known to have id, name, x and y) */
export function layoutProblems(frames: unknown[]): string[] {
  const out: string[] = [];
  const list = frames.filter(isObj);
  const bases = new Map(list.filter((f) => !isLarge(f)).map((f) => [String(f.id), f]));
  const seen = new Set<string>();
  frames.forEach((f, i) => {
    if (!isObj(f) || !isLarge(f)) return;
    const at = `frames[${i}]`;
    if (typeof f.of !== "string" || f.size === undefined) return void out.push(`${at}: a large layout needs both "of" (the screen it belongs to) and "size"`);
    if (f.size !== "large") out.push(`${at}: size "${String(f.size)}" is not "large"`);
    if (!bases.has(f.of)) out.push(list.some((x) => x.id === f.of) ? `${at}: "of" names another large layout` : `${at}: "of" names no screen "${f.of}"`);
    else if (seen.has(f.of)) out.push(`${at}: screen "${f.of}" already has a large layout`);
    seen.add(f.of);
    for (const k of ["w", "h", "length"]) if (!positive(f[k])) out.push(`${at}: ${k} must be a positive number`);
  });
  return out;
}
