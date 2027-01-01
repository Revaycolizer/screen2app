// Is a node of a screen's tree a generated list (rows from a backend)? Only a list sets columns and gap.
import { leavesOf } from "../../../screen2app/src/core/flow-build.ts";
import { build } from "../client/build.ts";
import { locateNode } from "./flow-tree.ts";
import type { Design } from "./types.ts";

export function isListLeaf(d: Design, id: string): boolean {
  const gid = locateNode(d, id)?.node.group;
  if (typeof gid !== "string") return false;
  const m = build(d, null).model;
  return !!m?.screens.some((s) => s.flow && leavesOf(s.flow.root).some((n) => n.type === "list" && n.id === gid));
}
