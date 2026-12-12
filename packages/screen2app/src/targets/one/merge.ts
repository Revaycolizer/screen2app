// The One target's merge adapter: screens and list files merge by part id.
import type { Adapter } from "../../merge/types.ts";
import { parseScreen, printScreen } from "./mergeparse.ts";

export const oneMerge: Adapter = {
  name: "one",
  handles: (path) => /(^|\/)(screens|lists)\/[^/]+\.tsx$/.test(path),
  parse: parseScreen,
  print: printScreen,
};
