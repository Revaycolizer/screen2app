#!/usr/bin/env bash
# Prints "name version license" for every package under node_modules (nested included) and the
# workspace packages. Exits 1 and names the package when a licence is missing or not allowed.
# Usage: bash scripts/licenses.sh [root]
set -euo pipefail
ROOT="${1:-$(cd "$(dirname "$0")/.." && pwd)}"
exec node -e '
const fs = require("fs"), path = require("path");
const root = process.argv[1];
const OK = new Set(["MIT", "ISC", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "0BSD", "BlueOak-1.0.0", "CC0-1.0", "MPL-2.0"]);
function allowed(expr) {
  const toks = expr.replace(/[()]/g, " $& ").split(/\s+/).filter(Boolean);
  let i = 0;
  const atom = () => {
    if (toks[i] === "(") { i++; const v = or(); if (toks[i++] !== ")") throw new Error("missing )"); return v; }
    const id = (toks[i++] ?? "").replace(/\+$/, "");
    if (!id || /^(AND|OR|WITH|\(|\))$/.test(id)) throw new Error("expected a license id");
    if (toks[i] === "WITH") { if (!toks[i + 1]) throw new Error("WITH needs an exception"); i += 2; }
    return OK.has(id);
  };
  const and = () => { let v = atom(); while (toks[i] === "AND") { i++; v = atom() && v; } return v; };
  const or = () => { let v = and(); while (toks[i] === "OR") { i++; v = and() || v; } return v; };
  const v = or();
  if (i !== toks.length) throw new Error("unexpected token " + toks[i]);
  return v;
}
const one = (l) => (l && typeof l === "object" ? l.type : l);
function licenseOf(p) {
  const l = p.license ?? p.licenses;
  const parts = (Array.isArray(l) ? l : [l]).map(one).filter(Boolean);
  return parts.length ? parts.join(" OR ") : "";
}
function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.lstatSync(p).isSymbolicLink()) continue;
    if (name.startsWith("@")) { walk(p, out); continue; }
    const m = path.join(p, "package.json");
    if (fs.existsSync(m)) out.push(m);
    walk(path.join(p, "node_modules"), out);
  }
}
const manifests = [];
walk(path.join(root, "node_modules"), manifests);
const pk = path.join(root, "packages");
if (fs.existsSync(pk)) for (const d of fs.readdirSync(pk)) if (fs.existsSync(path.join(pk, d, "package.json"))) manifests.push(path.join(pk, d, "package.json"));
let bad = 0;
for (const m of manifests) {
  let p = {};
  try { p = JSON.parse(fs.readFileSync(m, "utf8")); } catch (e) { console.error("not allowed: " + m + " (unreadable: " + e.message + ")"); bad++; continue; }
  const lic = licenseOf(p);
  console.log(p.name, p.version, lic ? lic.replace(/\s+/g, "_") : "MISSING");
  let ok = false, why = lic || "no license field";
  try { ok = !!lic && allowed(lic); } catch (e) { why = lic + "; unparseable: " + e.message; }
  if (!ok) { console.error("not allowed: " + p.name + "@" + p.version + " (" + why + ")"); bad++; }
}
process.exit(bad ? 1 : 0);
' "$ROOT"
