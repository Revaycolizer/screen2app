// Builds the container tree (`frame.root`) of a screen: each part, group and list once, in a Flow.
import { defaultSize } from "./kinds.ts";
import { LEAF_FIELDS, LIST_FIELDS, FIELDS, type Flow, type Over, type Size } from "./flow-model.ts";
import { extractLists } from "./lists.ts";
import type { ListSource, Node, Part } from "./model.ts";

type Raw = Record<string, unknown>;

/** what the tree needs from the design: the nodes of groups and parts, looked up by id */
export type Held = {
  screenId: string;
  /** a group as a node, positioned relative to the screen's top-left corner */
  group: (id: string) => Node;
  part: (id: string) => Part;
};
type State = { ids: Map<Raw, string>; lists: ListSource[] };

const pick = (o: Raw, keys: readonly string[]) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const over = (at: unknown, keys: readonly string[]): Over<never> =>
  Object.fromEntries(Object.entries((at ?? {}) as Raw).map(([size, o]) => [size, pick(o as Raw, keys)])) as Over<never>;
const common = (raw: Raw, id: string, keys: readonly string[]) => ({ id, props: pick(raw, keys), at: over(raw.at, keys), show: (raw.show as Size[] | undefined) ?? null });

/** a group, a part or a backend list as one node: a run of 2+ list rows becomes a generated list */
function leaf(raw: Raw, held: Held, st: State, id: string): Flow {
  let node: Node;
  if (typeof raw.part === "string") {
    const part = held.part(raw.part);
    node = { type: "group", id: part.id, axis: "x", box: { x: 0, y: 0, ...defaultSize(part) }, parts: [part] };
  } else node = held.group(raw.group as string);
  const found = extractLists(held.screenId, [node]); // one node at a time: a feed of cards needs a design to say so
  st.lists.push(...found.lists);
  const kept = found.nodes[0];
  return { type: "leaf", ...common(raw, node.id, kept.type === "list" ? LIST_FIELDS : LEAF_FIELDS), node: kept };
}

function build(raw: Raw, held: Held, st: State): Flow {
  const id = st.ids.get(raw)!;
  if (raw.box === undefined) return leaf(raw, held, st, id);
  const children = (raw.children as Raw[]).map((c) => build(c, held, st));
  if (raw.box === "free") return { type: "free", ...common(raw, id, LEAF_FIELDS), w: raw.w as number, h: raw.h as number, children };
  return { type: "box", kind: raw.box as "row" | "column" | "grid", ...common(raw, id, FIELDS), children };
}

/** the id of every node of a tree, in order: the one it has, or box1, box2... for those without */
export function idsOf(root: Raw): Map<Raw, string> {
  const ids = new Map<Raw, string>();
  let n = 0;
  const walk = (r: Raw) => {
    ids.set(r, typeof r.id === "string" ? r.id : `box${++n}`);
    (Array.isArray(r.children) ? (r.children as Raw[]) : []).forEach(walk);
  };
  walk(root);
  return ids;
}

/** the tree of `root`, and the lists its groups hold */
export const buildFlow = (root: Raw, held: Held): { flow: Flow; lists: ListSource[] } => {
  const st: State = { ids: idsOf(root), lists: [] };
  return { flow: build(root, held, st), lists: st.lists };
};

/** every group and part of a tree, in order: what a screen without containers calls its nodes */
export const leavesOf = (f: Flow): Node[] => (f.type === "leaf" ? [f.node] : f.children.flatMap(leavesOf));

/** ids of the groups a screen's tree uses (by group, or by one of their parts): they are not placed by position */
export function flowedGroups(frames: Raw[], groups: { id: string; items: Raw[] }[]): Set<string> {
  const ids = new Set<string>();
  const walk = (n: Raw) => {
    if (typeof n.group === "string") ids.add(n.group);
    if (typeof n.part === "string") groups.filter((g) => g.items.some((i) => i.id === n.part)).forEach((g) => ids.add(g.id));
    (Array.isArray(n.children) ? (n.children as Raw[]) : []).forEach(walk);
  };
  frames.forEach((f) => f.root && walk(f.root as Raw));
  return ids;
}
