// Target-neutral merge types. A target describes how its files split into keyed blocks (parts).
/** keyed block: own first lines (head), keyed children, own last lines (tail). Root has key null. */
export type Node = { key: string | null; head: string[]; kids: Node[]; tail: string[] };

export type Adapter = {
  name: string;
  /** true when `path` (relative, "/" separated) is parsed into keyed blocks; other files merge as text */
  handles(path: string): boolean;
  parse(text: string): Node;
  print(n: Node): string;
  /** the name a path keeps when the design renames it (a route's render-mode suffix): a file that goes from one path to another with the same key is a rename, and its edits follow it */
  key?(path: string): string;
  /** things a merge should tell the user that are not conflicts; `base` and `theirs` are the old and the regenerated trees */
  warnings?(base: Map<string, string>, theirs: Map<string, string>): string[];
};

export type Result = { text: string; conflicts: number };

/** thrown for input the merge refuses to guess about (for example a duplicate part id) */
export class MergeError extends Error {}
