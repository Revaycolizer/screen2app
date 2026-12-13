// Generate an example with and without the native flag, in memory.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../../packages/screen2app/src/index.ts";
import { root } from "./cli-io.ts";

export const example = (name: string): unknown => JSON.parse(readFileSync(join(root, "examples", name, "design.json"), "utf8"));
export const NATIVE = { platform: "android" } as const;

/** the files of `design`; `extra` (merged over the default native request) switches the native build on, null keeps it off */
export function withNative(design: unknown, extra: Record<string, unknown> | null = {}, pageSize = 2) {
  const native = extra === null ? {} : { native: { ...NATIVE, ...extra } };
  return generate(design, { target: "one", pageSize, extra: native }).files;
}
