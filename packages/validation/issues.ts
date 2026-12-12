// Standard Schema issue paths: a segment is a PropertyKey or { key }.
export type Issue = { message: string; path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> };

/** the first path segment as a field name, or undefined when the issue has no path */
export function pathKey(issue: Issue): string | undefined {
  const seg = issue.path?.[0];
  if (seg === undefined) return undefined;
  const key = typeof seg === "object" ? seg.key : seg;
  return String(key);
}
