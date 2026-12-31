import type { Screen } from "../../../screen2app/src/core/model.ts";

/** the ids of every part drawn on a screen, whether it sits in a group or in a generated list */
export const ownedIds = (s: Screen): Set<string> =>
  new Set(s.nodes.flatMap((n) => (n.type === "list" ? n.list.rows : n.parts)).map((p) => p.id));
