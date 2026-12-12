// Route slugs and identifiers from free-form design ids, collision-safe and deterministic.

const RESERVED = new Set(["api", "index", "_layout", "layout", "_middleware", "screens", "ui", "lists", "data", "tests", "theme"]);

export function slugify(raw: string): string {
  const s = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "screen";
}

export function pascal(raw: string): string {
  const s = slugify(raw)
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
  return /^[0-9]/.test(s) ? "S" + s : s;
}

/** routes for screens in design order: the first is "/", the others "/<slug>", all unique */
export function routesFor(ids: string[]): Map<string, { route: string; ident: string }> {
  const out = new Map<string, { route: string; ident: string }>();
  const taken = new Set<string>();
  const identTaken = new Set<string>();
  ids.forEach((id, i) => {
    let slug = slugify(id);
    if (RESERVED.has(slug)) slug += "-screen";
    let n = 2;
    const base = slug;
    while (taken.has(slug)) slug = `${base}-${n++}`;
    taken.add(slug);
    let ident = pascal(slug) + "Screen";
    while (identTaken.has(ident)) ident += "X";
    identTaken.add(ident);
    out.set(id, { route: i === 0 ? "/" : "/" + slug, ident });
  });
  return out;
}

/** a file-safe name for a list or other per-id file */
export const fileId = (id: string) => slugify(id);
