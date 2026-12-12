// Merge of keyed block trees (A1 delete-vs-edit conflicts, A2 theirs order, A3 trailers stay).
import { merge3Lines } from "./lines3.ts";
import { conflict } from "./markers.ts";
import { MergeError, type Node } from "./types.ts";

export const flat = (n: Node): string[] => [...n.head, ...n.kids.flatMap(flat), ...n.tail];
const same = (a: Node, b: Node) => JSON.stringify(a) === JSON.stringify(b);
const clash = (key: string, o: Node | null, t: Node | null): Node => ({
  key: "!" + key,
  head: conflict(o ? flat(o) : [], t ? flat(t) : []),
  kids: [],
  tail: [],
});

function byKey(kids: Node[], side: string): Map<string, Node> {
  const m = new Map<string, Node>();
  for (const k of kids) {
    if (k.key === null || m.has(k.key)) throw new MergeError(`duplicate part id ${k.key} in ${side}`);
    m.set(k.key, k);
  }
  return m;
}

/** throws on a duplicate key anywhere in the tree */
export function checkKeys(n: Node, side: string): void {
  byKey(n.kids, side);
  n.kids.forEach((k) => checkKeys(k, side));
}

export function mergeNode(b: Node, o: Node, t: Node): [Node, number] {
  if (same(o, b)) return [t, 0];
  if (same(t, b) || same(o, t)) return [o, 0];
  const head = merge3Lines(b.head, o.head, t.head);
  const tail = merge3Lines(b.tail, o.tail, t.tail);
  const [kids, kc] = mergeKids(b.kids, o.kids, t.kids);
  return [{ key: o.key, head: head.lines, kids, tail: tail.lines }, head.conflicts + tail.conflicts + kc];
}

export function mergeKids(B: Node[], O: Node[], T: Node[]): [Node[], number] {
  const [b, o, t] = [byKey(B, "base"), byKey(O, "ours"), byKey(T, "theirs")];
  let conflicts = 0;
  const out: { id: string; node: Node }[] = [];
  for (const tn of T) {
    const id = tn.key!;
    const [on, bn] = [o.get(id), b.get(id)];
    let node: Node | null = tn;
    if (on && bn) {
      const [n, c] = mergeNode(bn, on, tn);
      [node, conflicts] = [n, conflicts + c];
    } else if (on && !same(on, tn)) [node, conflicts] = [clash(id, on, tn), conflicts + 1];
    else if (on) node = on;
    else if (bn) [node, conflicts] = same(bn, tn) ? [null, conflicts] : [clash(id, null, tn), conflicts + 1];
    if (node) out.push({ id, node });
  }
  O.forEach((on, i) => {
    const id = on.key!;
    if (t.has(id)) return;
    const bn = b.get(id);
    if (bn && same(bn, on)) return; // the design deleted a part nobody touched
    if (bn) conflicts++;
    let at = 0;
    for (let j = i - 1; j >= 0 && !at; j--) at = out.findIndex((x) => x.id === O[j].key) + 1;
    out.splice(at, 0, { id, node: bn ? clash(id, on, null) : on });
  });
  return [out.map((x) => x.node), conflicts];
}
