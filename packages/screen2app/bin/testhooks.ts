// Test-only hooks, off unless their env var is set (documented in the README, never needed by users).
import { existsSync, writeFileSync } from "node:fs";
import type { FileMap } from "../src/core/target.ts";

/** S2A_TEST_PACKAGE_JSON=1 adds a package.json so the install phase runs for any design (a value that
 *  starts with "{" is used as the file's text instead, for network simulations) */
export function extraFiles(files: FileMap, env: Record<string, string | undefined>): FileMap {
  if (!env.S2A_TEST_PACKAGE_JSON || files.has("package.json")) return files;
  const text = env.S2A_TEST_PACKAGE_JSON.startsWith("{") ? env.S2A_TEST_PACKAGE_JSON : '{ "name": "s2a-test", "private": true }';
  return new Map([...files, ["package.json", text + "\n"]]);
}

/** S2A_TEST_PAUSE_AT=<N>:<file>: after file N write <file>, then wait (async) until <file>.go exists */
export function pauseHook(env: Record<string, string | undefined>) {
  const m = /^(\d+):(.+)$/.exec(env.S2A_TEST_PAUSE_AT ?? "");
  if (!m) return undefined;
  return async (s: { i: number }) => {
    if (s.i !== Number(m[1])) return;
    writeFileSync(m[2], String(process.pid));
    while (!existsSync(m[2] + ".go")) await new Promise((r) => setTimeout(r, 10));
  };
}
