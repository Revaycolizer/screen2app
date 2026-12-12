// 3-way line merge (diff3 over LCS matches). Unchanged lines present in all three sides are the
// sync points; between them the side that changed wins, both changed differently = conflict.
import { conflict } from "./markers.ts";
import { mergeTokens } from "./words.ts";

/** index of each `a` line in `b` along a longest common subsequence, or -1 */
function matches(a: string[], b: string[]): number[] {
  const w = b.length + 1;
  const t = new Uint32Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i * w + j] = a[i] === b[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  const m = new Array<number>(a.length).fill(-1);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) m[i++] = j++;
    else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++;
    else j++;
  }
  return m;
}

const eq = (x: string[], y: string[]) => x.length === y.length && x.every((l, i) => l === y[i]);

export function merge3Lines(base: string[], ours: string[], theirs: string[], tokenMerge = true): { lines: string[]; conflicts: number } {
  const mo = matches(base, ours);
  const mt = matches(base, theirs);
  const lines: string[] = [];
  let conflicts = 0;
  let [bi, oi, ti] = [0, 0, 0];
  const chunk = (be: number, oe: number, te: number) => {
    const [B, O, T] = [base.slice(bi, be), ours.slice(oi, oe), theirs.slice(ti, te)];
    if (eq(O, B)) lines.push(...T);
    else if (eq(T, B) || eq(O, T)) lines.push(...O);
    else {
      const w = tokenMerge ? mergeTokens(B, O, T, merge3Lines) : null;
      if (w) lines.push(...w);
      else {
        lines.push(...conflict(O, T));
        conflicts++;
      }
    }
  };
  base.forEach((line, i) => {
    if (mo[i] < 0 || mt[i] < 0) return;
    chunk(i, mo[i], mt[i]);
    lines.push(line);
    [bi, oi, ti] = [i + 1, mo[i] + 1, mt[i] + 1];
  });
  chunk(base.length, ours.length, theirs.length);
  return { lines, conflicts };
}
