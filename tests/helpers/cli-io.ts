// Helpers for the CLI tests: an in-memory Io, a tree hash, and flag shortcuts.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "../../packages/screen2app/bin/flags.ts";
import type { Io } from "../../packages/screen2app/bin/stages.ts";
import type { Runner } from "../../packages/screen2app/src/net/index.ts";
import { mkTmp } from "./tmp.ts";

export const root = new URL("../..", import.meta.url).pathname;
export const tmp = () => join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "cli-")), "a", "b");
export const ok: Runner = async () => ({ code: 0, stderr: "" });
export const failing = (stderr: string): Runner => async () => ({ code: 1, stderr });

export function fakeIo(o: { runner?: Runner; env?: Record<string, string> } = {}) {
  const out: string[] = [], err: string[] = [];
  const io: Io = {
    stdout: { write: (s) => out.push(s) }, stderr: { write: (s) => err.push(s) }, env: o.env ?? {},
    runner: o.runner ?? ok, interrupt: { requested: () => false, signal: new AbortController().signal },
  };
  return { io, out: () => out.join(""), err: () => err.join("") };
}

export const flags = (out: string, ...x: string[]) =>
  parseArgs([join(root, "examples/pantry/design.json"), "--out", out, "--target", "one", "--page-size", "2", ...x]);

/** every file below dir (sorted): path + sha256, folded into one string */
export function tree(dir: string, rel = ""): string[] {
  return readdirSync(join(dir, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => {
    const p = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? tree(dir, p) : [`${p} ${createHash("sha256").update(readFileSync(join(dir, p))).digest("hex")}`];
  });
}
