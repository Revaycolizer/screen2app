// A file that moves (the design renamed it) keeps its hand edits: what the merge sees is the same file under a new path.
type Tree = Map<string, string>;

/** base and ours with each renamed file moved to its new path; `key` says which paths are the same file. Inputs are not changed. */
export function followRenames(base: Tree, ours: Tree, theirs: Tree, key: ((p: string) => string) | undefined): [Tree, Tree] {
  if (!key) return [base, ours];
  const b = new Map(base), o = new Map(ours);
  const fresh = [...theirs.keys()].filter((p) => !base.has(p) && !ours.has(p));          // only in the new version
  const gone = [...base.keys()].filter((p) => ours.has(p) && !theirs.has(p));            // still ours, no longer theirs
  for (const to of fresh) {
    const from = gone.filter((p) => key(p) === key(to) && b.has(p));
    if (from.length !== 1) continue;                                                      // two candidates: do not guess
    b.set(to, b.get(from[0])!); o.set(to, o.get(from[0])!);
    b.delete(from[0]); o.delete(from[0]);
  }
  return [b, o];
}
