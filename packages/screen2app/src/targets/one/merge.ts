// The One target's merge adapter: screens and list files merge by part id.
import type { Adapter } from "../../merge/types.ts";
import { dataWarnings } from "./dbloss.ts";
import { parseScreen, printScreen } from "./mergeparse.ts";

/** `routes/add+ssr.tsx` and `routes/add.tsx` are one file: a screen's render mode is in its name */
const routeKey = (path: string) => path.replace(/^(routes\/(?:.*\/)?[^/]*?)\+(?:ssg|ssr|spa)(\.tsx)$/, "$1$2");

export const oneMerge: Adapter = {
  name: "one",
  handles: (path) => /(^|\/)(screens|lists)\/[^/]+\.tsx$/.test(path),
  parse: parseScreen,
  print: printScreen,
  key: routeKey,
  warnings: dataWarnings,
};
