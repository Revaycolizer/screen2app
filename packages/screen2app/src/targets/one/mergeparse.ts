// One screens/lists as keyed blocks. A line with part="id" opens block p:id, <Place id="x" block g:x.
// Deeper lines belong to the block (kids), a same-level closer is its tail, and unkeyed lines at the
// same indent after a block stay with it (hand-added code survives). Printing is byte-exact.
import { flat } from "../../merge/keyed.ts";
import type { Node } from "../../merge/types.ts";

const keyOf = (l: string): string | null => {
  const p = /\bpart="([^"]+)"/.exec(l);
  const g = /^\s*<Place id="([^"]+)"/.exec(l);
  return p ? "p:" + p[1] : g ? "g:" + g[1] : null;
};
/** blank lines never end a block */
const indent = (l: string) => (l.trim() === "" ? Infinity : l.length - l.trimStart().length);

function block(L: string[], st: { i: number }, key: string | null, m: number): Node {
  const n: Node = { key, head: [], kids: [], tail: [] };
  if (key !== null) n.head.push(L[st.i++]);
  while (st.i < L.length && keyOf(L[st.i]) === null && indent(L[st.i]) > m) n.head.push(L[st.i++]);
  let closing = false;
  while (st.i < L.length) {
    const [l, k, d] = [L[st.i], keyOf(L[st.i]), indent(L[st.i])];
    if (k !== null && d > m && !closing) n.kids.push(block(L, st, k, d));
    else if ((k === null && d >= m) || m < 0) {
      n.tail.push(l);
      st.i++;
      closing = true;
    } else break;
  }
  return n;
}

export function parseScreen(text: string): Node {
  const L = text.split("\n");
  const end = L[L.length - 1] === "" ? L.pop() : undefined;
  const root = block(L, { i: 0 }, null, -1);
  if (end !== undefined) root.tail.push(end);
  return root;
}

export const printScreen = (n: Node): string => flat(n).join("\n");
