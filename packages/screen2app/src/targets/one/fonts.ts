// Font tags for the document head: only the icons a design uses are requested from Google Fonts
// (Material Symbols `icon_names=`, sorted), and the font hosts are preconnected.
import type { Model, Part } from "../../core/model.ts";
import { lit } from "./jsx.ts";

/** icons the runtime draws on its own (Placeholder, Checkbox/Switch/Chip check, SearchBar default, Image) */
export const RUNTIME_ICONS = ["check", "image", "map", "photo_camera", "search"];
const NAME = /^[a-z0-9_]{1,64}$/;

/** every icon ligature the generated app can show, sorted and unique */
export function iconNames(model: Model): string[] {
  const parts: Part[] = model.screens.flatMap((s) => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : n.list.rows)));
  const own = [...(parts.some((p) => p.kind === "datePicker") ? ["calendar_today"] : []), ...(parts.some((p) => p.kind === "timePicker") ? ["schedule"] : []), ...(parts.some((p) => p.kind === "accordion") ? ["expand_more"] : [])];
  const all = [...RUNTIME_ICONS, ...own, ...model.lists.flatMap((l) => l.rows), ...parts].flatMap((p) =>
    typeof p === "string" ? [p] : [p.icon, p.icon2, ...p.tabs.map((t) => t.icon)]);
  return [...new Set(all.filter((n): n is string => !!n && NAME.test(n)))].sort();
}

/** adds `icon_names` to a Google Fonts Material Symbols css2 URL; any other URL is returned as is */
export function iconHref(url: string, names: string[]): string {
  let u: URL;
  try { u = new URL(url); } catch { return url; }
  if (u.hostname !== "fonts.googleapis.com" || u.pathname !== "/css2" || !/Material\+?Symbols|Material Symbols/.test(u.search) || u.searchParams.has("icon_names")) return url;
  return `${url}&icon_names=${names.join(",")}`;
}

/** <link> lines for the head: preconnect first, then the text font and the icon subset */
export function fontLinks(model: Model, fontCss: string | null, iconCss: string | null): string[] {
  const hrefs = [fontCss, iconCss && iconHref(iconCss, iconNames(model))].filter((u): u is string => !!u);
  const hosts = [...new Set(hrefs.flatMap((h) => (h.startsWith("https://fonts.googleapis.com/") ? ["https://fonts.googleapis.com", "https://fonts.gstatic.com"] : [])))];
  return [
    ...hosts.map((h) => `        <link rel="preconnect" href=${lit(h)}${h.endsWith("gstatic.com") ? " crossOrigin=\"anonymous\"" : ""} />`),
    ...hrefs.map((u) => `        <link rel="stylesheet" href=${lit(u)} />`),
  ];
}
