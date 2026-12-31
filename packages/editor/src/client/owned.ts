import type { Layout, Screen } from "../../../screen2app/src/core/model.ts";

/** the ids of every part drawn in one layout, whether it sits in a group or in a generated list */
export const ownedIds = (l: Layout): Set<string> =>
  new Set(l.nodes.flatMap((n) => (n.type === "list" ? n.list.rows : n.parts)).map((p) => p.id));

/** the parts of a screen in both its layouts: what goes when the screen is deleted */
export const ownedAll = (s: Screen): Set<string> => new Set([...ownedIds(s), ...(s.large ? ownedIds(s.large) : [])]);
