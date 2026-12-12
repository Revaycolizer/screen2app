// One-line conflicts: when all three sides are a single line, merge their attribute tokens
// (a design edit and a hand edit on different attributes of the same element are not a conflict).
type Merge3 = (b: string[], o: string[], t: string[], tokens: boolean) => { lines: string[]; conflicts: number };

/** splits on spaces outside quotes and brackets */
export function tokens(s: string): string[] {
  const out: string[] = [];
  let cur = "";
  let depth = 0;
  let q = "";
  for (const ch of s) {
    if (q) {
      if (ch === q) q = "";
    } else if (ch === '"' || ch === "'" || ch === "`") q = ch;
    else if ("{([".includes(ch)) depth++;
    else if ("})]".includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === " " && !q && depth === 0) {
      if (cur) out.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

const indentOf = (l: string) => l.slice(0, l.length - l.trimStart().length);

/** position by position when the token counts match (adjacent attributes), else by diff3 */
function mergeAligned(b: string[], o: string[], t: string[], merge: Merge3): string[] | null {
  if (b.length !== o.length || b.length !== t.length) {
    const r = merge(b, o, t, false);
    return r.conflicts ? null : r.lines;
  }
  const out: string[] = [];
  for (let i = 0; i < b.length; i++) {
    if (o[i] === b[i] || o[i] === t[i]) out.push(t[i]);
    else if (t[i] === b[i]) out.push(o[i]);
    else return null;
  }
  return out;
}

/** the merged line, or null when not applicable or the tokens conflict too */
export function mergeTokens(b: string[], o: string[], t: string[], merge: Merge3): string[] | null {
  if (b.length !== 1 || o.length !== 1 || t.length !== 1) return null;
  const r = mergeAligned(tokens(b[0]), tokens(o[0]), tokens(t[0]), merge);
  return r && [indentOf(o[0]) + r.join(" ")];
}
