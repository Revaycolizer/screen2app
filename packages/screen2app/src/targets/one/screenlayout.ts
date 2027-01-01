// One layout of a screen (the Phone layout, or the Large layout) as JSX, plus the section files a long layout splits into.
import type { Layout, Model, Node, Part, Screen } from "../../core/model.ts";
import { emitPart } from "./parts.ts";
import { element, header, lit, prop } from "./jsx.ts";
import { listIdent } from "./lists.ts";
import { overlaid } from "./overlaid.ts";
import { isFixed, placeProps } from "./place.ts";
import { uiDir, validatedForm } from "./screenvalid.ts";

const MAX_BODY = 60;

/** what placing and drawing a part needs to know about the layout it is in */
export type View = { id: string; w: number; form: Layout["form"]; /** height of a layout that grows with the window (a Large layout) */ anchorH?: number };

export type Block = { lines: string[]; ui: Set<string>; lists: Set<string> };

function placeOpen(n: Node, frameW: number, w: number | undefined, axis: "x" | "y", anchorH?: number) {
  const p = placeProps(n, frameW, w, axis, anchorH);
  return `      <Place ${Object.entries(p).map(([k, v]) => prop(k, v)).filter(Boolean).join(" ")}>`;
}

/** a run of parts as JSX lines: the part elements, with first/middle/last for connected runs */
export function partLines(parts: Part[], s: View, labels: Record<string, string>, indent: string): { lines: string[]; ui: Set<string> } {
  const ui = new Set<string>();
  const lines = parts.map((p, i) => {
    const pos = parts.length === 1 ? "single" : i === 0 ? "first" : i === parts.length - 1 ? "last" : "middle";
    const e = emitPart(p, { frameW: s.w, screenId: s.id, pos, submitId: s.form?.submit ?? null, labels });
    ui.add(e.file).add(p.overlay ? "Overlay" : e.file);
    return overlaid(p, element(e.component, e.props, indent + (p.overlay ? "  " : "")), indent);
  });
  return { lines, ui };
}

export function blockOf(n: Node, s: View, labels: Record<string, string>): Block {
  const ui = new Set<string>(["layout"]);
  const lists = new Set<string>();
  if (n.type === "list") {
    lists.add(listIdent(n.list));
    return { ui, lists, lines: [placeOpen(n, s.w, n.box.w, "y", s.anchorH), `        <${listIdent(n.list)} go={go} />`, "      </Place>"] };
  }
  const fixed = isFixed(n.parts);
  const lines = [placeOpen(n, s.w, fixed ? n.box.w : undefined, n.axis, s.anchorH)];
  const inner = partLines(n.parts, s, labels, "        ");
  inner.ui.forEach((u) => ui.add(u));
  lines.push(...inner.lines);
  lines.push("      </Place>");
  return { ui, lists, lines };
}

export const uiImports = (files: Set<string>, from: string) =>
  [...files].sort().map((f) => (f.startsWith("Custom:") ? `import { ${f.slice(7)} as Custom${f.slice(7)} } from "${from}components/${f.slice(7)}.tsx";` : f === "layout" ? `import { Place, Screen } from "${from}ui/layout.tsx";` : `import { ${f} } from "${from}${uiDir(f)}/${f}.tsx";`));
export const listImports = (lists: Set<string>, from: string) => [...lists].sort().map((l) => `import { ${l} } from "${from}lists/${l}.tsx";`);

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

/** the body inside the screen's form: a validated form when it has x-validate fields (Phone layout only), else a plain one, else as is */
export function wrapForm(s: Screen, form: "valid" | "plain" | null, body: string[], labels: Record<string, string>): { inner: string[]; formImports: string[] } {
  // a validated form is checked by the server with the Phone layout's ids, so only the Phone layout can be one
  const vf = form === "valid" ? validatedForm(s, body, labels.submitError) : null;
  const scope = [`      <FormScope onSubmit={(values) => client.postJson(${lit(`/api/forms/${s.ident}`)}, values)} errorText={${lit(labels.submitError)}}>`, ...body.map((x) => "  " + x), "      </FormScope>"];
  const inner = vf ? vf.inner : form ? scope : body;
  const formImports = vf ? vf.imports : form ? [`import { client } from "../net.ts";`, `import { FormScope } from "../ui/Form.tsx";`] : [];
  return { inner, formImports };
}

export type Emitted = { files: Map<string, string>; ui: Set<string>; lists: Set<string>; partImports: string[]; formImports: string[]; element: string[] };

export function emitLayout(model: Model, s: Screen, l: Layout, labels: Record<string, string>, large: boolean): Emitted {
  const tag = large ? "Large" : "";
  const files = new Map<string, string>();
  const parts = sections(l.nodes.map((n) => blockOf(n, { id: s.id, w: l.w, form: l.form, ...(large ? { anchorH: l.h } : {}) }, labels)));
  const body: string[] = [];
  const ui = new Set<string>(["layout"]);
  const lists = new Set<string>();
  if (parts.length === 1) parts[0].forEach((b) => (b.lines.forEach((x) => body.push(x)), b.ui.forEach((u) => ui.add(u)), b.lists.forEach((x) => lists.add(x))));
  else parts.forEach((chunk, k) => {
    const name = `${s.ident}${tag}Part${k + 1}`;
    const cu = new Set<string>(["layout"]);
    const cl = new Set<string>();
    chunk.forEach((b) => (b.ui.forEach((u) => cu.add(u)), b.lists.forEach((x) => cl.add(x))));
    files.set(`screens/${name}.tsx`, [header(`screen ${lit(s.name)}${large ? ", large layout" : ""}, section ${k + 1}`, model.title), ...uiImports(cu, "../"), ...listImports(cl, "../"),
      "", `export function ${name}({ go, tabs }: { go: (to: string, t?: string) => void; tabs: (map: Record<number, [string, string?]>) => (i: number) => void }) {`,
      "  void tabs;", "  return (", "    <>", ...chunk.flatMap((b) => b.lines), "    </>", "  );", "}"].join("\n"));
    body.push(`      <${name} go={go} tabs={tabs} />`);
  });
  const { inner, formImports } = wrapForm(s, l.form && !large ? "valid" : l.form ? "plain" : null, body, labels);
  const partImports = parts.length > 1 ? parts.map((_, k) => `import { ${s.ident}${tag}Part${k + 1} } from "./${s.ident}${tag}Part${k + 1}.tsx";`) : [];
  const width = large ? ` ${prop("width", l.w)}` : "";
  const open = `    <Screen ${prop("id", s.id)} ${prop("bg", s.bg)}${width} ${prop("height", l.h)} ${prop("length", l.length)} ${prop("label", s.name)}${large ? " fill" : ""}>`;
  return { files, ui, lists, partImports, formImports, element: [open, ...inner, "    </Screen>"] };
}
