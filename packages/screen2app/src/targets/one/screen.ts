// One file per screen: an absolutely placed frame of groups, lists through generated glue,
// inputs inside a FormScope when the screen is a form. Long screens split into section files.
import type { Model, Node, Part, Screen } from "../../core/model.ts";
import { emitPart } from "./parts.ts";
import { element, header, lit, prop } from "./jsx.ts";
import { listIdent } from "./lists.ts";
import { uiDir, validatedForm } from "./screenvalid.ts";

const FIXED = new Set(["topAppBar", "bottomNav", "tabs", "searchBar", "textField", "select", "listItem", "card", "box", "bottomSheet", "dialog", "snackbar", "slider", "divider", "linearProgress", "image", "camera", "map", "fab", "iconButton", "circularProgress", "loadingIndicator", "badge", "navRail", "toolbar"]);
const MAX_BODY = 60;

/** a group of these kinds (or sized parts) keeps its own width; any other group sizes to its content */
export const isFixed = (parts: Part[]) => parts.every((p) => FIXED.has(p.kind) || p.size !== null);

export type PlaceProps = { id: string; frameW: number; x: number; y: number; w: number | undefined; axis: "x" | "y"; right: boolean };

/** how a node sits on its screen: the one rule the generator writes into screen files and the editor draws with */
export function placeProps(n: Node, frameW: number, w: number | undefined, axis: "x" | "y"): PlaceProps {
  const b = n.box;
  const right = w !== undefined && b.x > frameW / 2 && b.x + b.w >= frameW - 24 && b.w < frameW - 1;
  return { id: n.id, frameW, x: b.x, y: b.y, w, axis, right };
}

type Block = { lines: string[]; ui: Set<string>; lists: Set<string> };

function placeOpen(n: Node, frameW: number, w: number | undefined, axis: "x" | "y") {
  const p = placeProps(n, frameW, w, axis);
  return `      <Place ${Object.entries(p).map(([k, v]) => prop(k, v)).filter(Boolean).join(" ")}>`;
}

function blockOf(n: Node, s: Screen, labels: Record<string, string>): Block {
  const ui = new Set<string>(["layout"]);
  const lists = new Set<string>();
  if (n.type === "list") {
    lists.add(listIdent(n.list));
    return { ui, lists, lines: [placeOpen(n, s.w, n.box.w, "y"), `        <${listIdent(n.list)} go={go} />`, "      </Place>"] };
  }
  const fixed = isFixed(n.parts);
  const lines = [placeOpen(n, s.w, fixed ? n.box.w : undefined, n.axis)];
  n.parts.forEach((p, i) => {
    const pos = n.parts.length === 1 ? "single" : i === 0 ? "first" : i === n.parts.length - 1 ? "last" : "middle";
    const e = emitPart(p, { frameW: s.w, screenId: s.id, pos, submitId: s.form?.submit ?? null, labels });
    ui.add(e.file);
    lines.push(element(e.component, e.props, "        "));
  });
  lines.push("      </Place>");
  return { ui, lists, lines };
}

const uiImports = (files: Set<string>, from: string) =>
  [...files].sort().map((f) => (f === "layout" ? `import { Place, Screen } from "${from}ui/layout.tsx";` : `import { ${f} } from "${from}${uiDir(f)}/${f}.tsx";`));
const listImports = (lists: Set<string>, from: string) => [...lists].sort().map((l) => `import { ${l} } from "${from}lists/${l}.tsx";`);

function sections(blocks: Block[]): Block[][] {
  const out: Block[][] = [[]];
  let size = 0;
  for (const b of blocks) {
    if (size + b.lines.length > MAX_BODY && out[out.length - 1].length) out.push([]), (size = 0);
    out[out.length - 1].push(b);
    size += b.lines.length;
  }
  return out;
}

export function emitScreen(model: Model, s: Screen, labels: Record<string, string>): Map<string, string> {
  const files = new Map<string, string>();
  const parts = sections(s.nodes.map((n) => blockOf(n, s, labels)));
  const body: string[] = [];
  const ui = new Set<string>(["layout"]);
  const lists = new Set<string>();
  if (parts.length === 1) parts[0].forEach((b) => (b.lines.forEach((l) => body.push(l)), b.ui.forEach((u) => ui.add(u)), b.lists.forEach((l) => lists.add(l))));
  else parts.forEach((chunk, k) => {
    const name = `${s.ident}Part${k + 1}`;
    const cu = new Set<string>(["layout"]);
    const cl = new Set<string>();
    chunk.forEach((b) => (b.ui.forEach((u) => cu.add(u)), b.lists.forEach((l) => cl.add(l))));
    files.set(`screens/${name}.tsx`, [header(`screen ${lit(s.name)}, section ${k + 1}`, model.title), ...uiImports(cu, "../"), ...listImports(cl, "../"),
      "", `export function ${name}({ go, tabs }: { go: (to: string, t?: string) => void; tabs: (map: Record<number, [string, string?]>) => (i: number) => void }) {`,
      "  void tabs;", "  return (", "    <>", ...chunk.flatMap((b) => b.lines), "    </>", "  );", "}"].join("\n"));
    body.push(`      <${name} go={go} tabs={tabs} />`);
  });
  const form = s.form;
  const vf = form ? validatedForm(s, body, labels.submitError) : null;
  const inner = vf ? vf.inner : form ? [`      <FormScope onSubmit={(values) => client.postJson(${lit(`/api/forms/${s.ident}`)}, values)} errorText={${lit(labels.submitError)}}>`, ...body.map((l) => "  " + l), "      </FormScope>"] : body;
  files.set(`screens/${s.ident}.tsx`, [
    header(`screen ${lit(s.name)} (${lit(s.id)})${s.note ? ": " + s.note : ""}`, model.title),
    `import { useGo, useTabs } from "../nav.ts";`,
    ...(vf ? vf.imports : form ? [`import { client } from "../net.ts";`, `import { FormScope } from "../ui/Form.tsx";`] : []),
    ...uiImports(ui, "../"), ...listImports(lists, "../"),
    ...(parts.length > 1 ? parts.map((_, k) => `import { ${s.ident}Part${k + 1} } from "./${s.ident}Part${k + 1}.tsx";`) : []),
    "", `export default function ${s.ident}() {`, "  const go = useGo();", "  const tabs = useTabs(go);", "  void tabs;", "  return (",
    `    <Screen ${prop("id", s.id)} ${prop("bg", s.bg)} ${prop("height", s.h)} ${prop("length", s.length)} ${prop("label", s.name)}>`,
    ...inner, "    </Screen>", "  );", "}",
  ].join("\n"));
  return files;
}
