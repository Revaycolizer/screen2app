import { parseDesign } from "../../../screen2app/src/core/parse.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { themeCss } from "../../../screen2app/src/targets/one/themecss.ts";
import type { Design } from "../ops/types.ts";

import { usedComponents } from "../../../screen2app/src/targets/one/custom.ts";
import { componentFile } from "../../../screen2app/src/core/components.ts";

/** `problems` stop the design from building; `notes` are things to fix that leave it drawable */
export type Built = { model: Model | null; problems: string[]; notes: string[]; css: string };

const lines = (e: unknown) =>
  String(e instanceof Error ? e.message : e).replace(/^invalid design:\n\s*- /, "").split(/\n\s*- /);

/** what the generator would understand from this design, or why it would refuse: run on every edit */
export function build(design: Design, iconFamily: string | null, files: string[] = []): Built {
  try {
    const model = parseDesign(design);
    const notes = usedComponents(model).filter((n) => !files.includes(componentFile(n))).map((n) => `component "${n}": ${componentFile(n)} is not beside the design, so the app cannot be built until it is added`);
    return { model, problems: [], notes, css: themeCss(model, iconFamily) };
  } catch (e) {
    return { model: null, problems: lines(e), notes: [], css: "" };
  }
}
