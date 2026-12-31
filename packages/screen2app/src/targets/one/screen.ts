// One file per screen: an absolutely placed frame of groups, lists through generated glue,
// inputs inside a FormScope when the screen is a form. Long screens split into section files.
// A screen with a Large layout holds both layouts; the app shows one by window width (ui/Responsive.tsx).
import type { Model, Screen } from "../../core/model.ts";
import { header, lit } from "./jsx.ts";
import { emitFlowScreen } from "./flowscreen.ts";
import { emitLayout, listImports, uiImports } from "./screenlayout.ts";

export { isFixed, placeProps, type PlaceProps } from "./place.ts";

const union = <T>(...sets: Iterable<T>[]) => [...new Set(sets.flatMap((s) => [...s]))];

export function emitScreen(model: Model, s: Screen, labels: Record<string, string>): Map<string, string> {
  if (s.flow) return emitFlowScreen(model, s, labels);
  const phone = emitLayout(model, s, s, labels, false);
  const large = s.large ? emitLayout(model, s, s.large, labels, true) : null;
  const all = large ? [phone, large] : [phone];
  const ui = new Set(union(...all.map((e) => e.ui), large ? ["Responsive"] : []));
  const lists = new Set(union(...all.map((e) => e.lists)));
  const jsx = large
    ? ["    <Responsive", "      phone={", ...phone.element.map((x) => "    " + x), "      }", "      large={", ...large.element.map((x) => "    " + x), "      }", "    />"]
    : phone.element;
  const files = new Map(all.flatMap((e) => [...e.files]));
  files.set(`screens/${s.ident}.tsx`, [
    header(`screen ${lit(s.name)} (${lit(s.id)})${s.note ? ": " + s.note : ""}`, model.title),
    `import { useGo, useTabs } from "../nav.ts";`,
    ...union(...all.map((e) => e.formImports)),
    ...uiImports(ui, "../"), ...listImports(lists, "../"),
    ...all.flatMap((e) => e.partImports),
    "", `export default function ${s.ident}() {`, "  const go = useGo();", "  const tabs = useTabs(go);", "  void tabs;", "  return (",
    ...jsx, "  );", "}",
  ].join("\n"));
  return files;
}
