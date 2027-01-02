// Checks the shape the generator relies on (a subset of Canvas `isProject`) and the links.
// Returns readable problems instead of throwing deep inside the emitter.
import { ROLES } from "../theme/scheme.ts";
import { colorProblems } from "./colors.ts";
import { partColorProblems } from "./partcolors.ts";
import { componentOf, customName, declProblems, refProblems, setProblems } from "./components.ts";
import { desktopProblems } from "./desktop.ts";
import { renderProblems } from "./render.ts";
import { dataProblems } from "./data.ts";
import { serverProblems } from "./server.ts";
import { listRenderProblems } from "./listrender.ts";
import { isKind } from "./kinds.ts";
import { OPENABLE } from "./overlays.ts";
import { sourceProblem } from "./source.ts";
import { flowProblems } from "./validate-flow.ts";
import { isLarge, layoutProblems } from "./validate-layouts.ts";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);

export type DesignDoc = {
  title?: string;
  brief?: string;
  frame?: string;
  breakpoints?: { tablet: number; desktop: number };
  paletteKey?: string;
  customPalette?: Record<string, string>;
  theme?: Record<string, unknown>;
  components?: Record<string, unknown>;
  colors?: unknown;
  desktop?: unknown;
  renderMode?: unknown;
  data?: unknown;
  server?: unknown;
  frames: Record<string, unknown>[];
  groups: { id: string; x: number; y: number; axis: string; items: Record<string, unknown>[] }[];
};

const HEX = /^#[0-9a-f]{6}$/i;

/** palette roles and seed must be #rrggbb: they reach theme.css, so they are rejected, never sanitised */
function paletteProblems(p: unknown): string[] {
  if (p === undefined) return [];
  if (!isObj(p)) return ["customPalette: must be an object"];
  return [...ROLES, "seed"].filter((k) => p[k] !== undefined && !(typeof p[k] === "string" && HEX.test(p[k] as string))).map((k) => `customPalette.${k}: must be #rrggbb`);
}

export function validateDesign(doc: unknown): { ok: true; doc: DesignDoc } | { ok: false; problems: string[] } {
  const problems: string[] = [];
  if (!isObj(doc)) return { ok: false, problems: ["design is not a JSON object"] };
  if (!Array.isArray(doc.frames) || doc.frames.length === 0) problems.push("frames: need at least one screen");
  if (!Array.isArray(doc.groups)) problems.push("groups: missing");
  if (problems.length) return { ok: false, problems };
  if (doc.frame !== undefined && doc.frame !== "phone") problems.push(`frame: "${String(doc.frame)}" is not "phone"; screens would be ignored`);
  if (doc.title !== undefined && typeof doc.title !== "string") problems.push("title: must be a string");
  problems.push(...paletteProblems(doc.customPalette), ...colorProblems(doc.colors));
  const frameIds = new Set<string>(), ids = new Set<string>();
  const unique = (id: unknown, where: string) => {
    if (typeof id !== "string" || id === "") return problems.push(`${where}: id must be a non-empty string`);
    if (ids.has(id)) problems.push(`${where}: duplicate id "${id}"`);
    ids.add(id);
  };
  (doc.frames as unknown[]).forEach((f, i) => {
    if (!isObj(f) || !isNum(f.x) || !isNum(f.y) || typeof f.name !== "string") return problems.push(`frames[${i}]: needs id, name, x, y`);
    unique(f.id, `frames[${i}]`);
    if (!isLarge(f)) frameIds.add(String(f.id)); // a Large layout is not a screen: nothing can link to it
  });
  problems.push(...declProblems(doc.components));
  problems.push(...desktopProblems(doc.desktop, frameIds));
  problems.push(...dataProblems(doc.data));
  problems.push(...serverProblems(doc.server));
  problems.push(...listRenderProblems(doc as Parameters<typeof listRenderProblems>[0]));
  problems.push(...renderProblems(doc as Parameters<typeof renderProblems>[0]));
  problems.push(...layoutProblems(doc.frames as unknown[]));
  const openable = new Set<string>();
  for (const g of Array.isArray(doc.groups) ? doc.groups : []) for (const it of isObj(g) && Array.isArray(g.items) ? g.items : []) if (isObj(it) && typeof it.id === "string" && OPENABLE.includes(String(it.kind))) openable.add(it.id);
  const linkOk = (a: unknown) => isObj(a) && (typeof a.open === "string" ? openable.has(a.open) : typeof a.to === "string" && (a.to === "back" || frameIds.has(a.to)));
  (doc.groups as unknown[]).forEach((g, gi) => {
    if (!isObj(g) || !isNum(g.x) || !isNum(g.y) || !Array.isArray(g.items) || g.items.length === 0) return problems.push(`groups[${gi}]: needs x, y and items`);
    unique(g.id, `groups[${gi}]`);
    g.items.forEach((it: unknown, ii: number) => {
      const at = `groups[${gi}].items[${ii}]`;
      if (!isObj(it)) return problems.push(`${at}: not an object`);
      unique(it.id, at);
      problems.push(...partColorProblems(it, doc.colors).map((p) => `${at}: ${p}`));
      const cn = customName(it.kind);
      if (cn !== null) {
        if (!isObj(doc.components) || !isObj(doc.components[cn])) problems.push(`${at}: kind "${String(it.kind)}" names a component the design does not declare (components.${cn})`);
        else problems.push(...[...setProblems(componentOf(doc.components[cn]), it.props), ...refProblems(componentOf(doc.components[cn]), it.props, doc.colors)].map((p) => `${at}: ${p}`));
      } else if (!isKind(it.kind)) problems.push(`${at}: unknown kind "${String(it.kind)}"`);
      const sp = sourceProblem(it.kind, it.source, it);
      if (sp) problems.push(`${at}: ${sp}`);
      if (typeof it.label !== "string") problems.push(`${at}: label must be a string`);
      if (it.action !== undefined && !linkOk(it.action)) problems.push(`${at}: action names no screen or openable part`);
      if (isObj(it.actions)) for (const [slot, a] of Object.entries(it.actions)) if (!linkOk(a)) problems.push(`${at}: actions.${slot} names no screen or openable part`);
    });
  });
  problems.push(...flowProblems(doc as Parameters<typeof flowProblems>[0]));
  return problems.length ? { ok: false, problems } : { ok: true, doc: doc as unknown as DesignDoc };
}
