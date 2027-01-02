import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { blankDesign } from "../ops/blank.ts";
import { cleanTitle, fileStem } from "../ops/project.ts";
import { readDesign, writeDesign } from "./files.ts";

const MAX_BYTES = 2_000_000;

/** the design files beside the open one, sorted: a .json that is a design (other JSON files in the folder are left out) */
export function listDesigns(dir: string): string[] {
  return readdirSync(dir).filter((n) => n.endsWith(".json") && !n.startsWith(".") && statSync(join(dir, n)).isFile() && statSync(join(dir, n)).size <= MAX_BYTES && readDesign(join(dir, n)).design).sort();
}

/** a file in `dir` by its name alone: no folders, no dots at the start, must exist; null when the name is not one of those */
export function projectPath(dir: string, name: unknown): string | null {
  if (typeof name !== "string" || name !== basename(name) || !name.endsWith(".json") || name.startsWith(".")) return null;
  const p = resolve(dir, name);
  return p.startsWith(resolve(dir) + sep) && existsSync(p) ? p : null;
}

/** a new design named after `title`, in its own file: my-shop.json, my-shop-2.json, ... (never overwrites one) */
export function createProject(dir: string, title: unknown): string {
  const t = cleanTitle(typeof title === "string" ? title : "") || "Untitled";
  const stem = fileStem(t);
  let name = `${stem}.json`;
  for (let i = 2; existsSync(join(dir, name)); i++) name = `${stem}-${i}.json`;
  writeDesign(join(dir, name), blankDesign(t));
  return join(dir, name);
}
