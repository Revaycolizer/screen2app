// Target-neutral 3-way merge by part id. Imports no target; a target supplies an Adapter.
export { isText, mergeText, mergeDirs, mergeTrees, readTree } from "./files.ts";
export { mergeNode, mergeKids, flat } from "./keyed.ts";
export { merge3Lines } from "./lines3.ts";
export { conflict } from "./markers.ts";
export { MergeError } from "./types.ts";
export type { Adapter, Node, Result } from "./types.ts";
export type { TreeResult } from "./files.ts";
