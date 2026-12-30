import { parseDesign } from "../../../screen2app/src/core/parse.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { themeCss } from "../../../screen2app/src/targets/one/themecss.ts";
import type { Design } from "../ops/types.ts";

export type Built = { model: Model | null; problems: string[]; css: string };

const lines = (e: unknown) =>
  String(e instanceof Error ? e.message : e).replace(/^invalid design:\n\s*- /, "").split(/\n\s*- /);

/** what the generator would understand from this design, or why it would refuse: run on every edit */
export function build(design: Design, iconFamily: string | null): Built {
  try {
    const model = parseDesign(design);
    return { model, problems: [], css: themeCss(model, iconFamily) };
  } catch (e) {
    return { model: null, problems: lines(e), css: "" };
  }
}
