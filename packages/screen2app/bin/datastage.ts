// The data step of --build and --verify: a design with tables gets its migrations written, applied and checked by One,
// before the build (it is part of the build stage, so a design without tables runs exactly as before).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SCHEMA_FILE } from "../src/targets/one/dbschema.ts";
import { checkInterrupt, type Ctx } from "./stages.ts";

/** the migrations that `one data status` lists as pending (its lines read `pending <name>` or `applied <name>`) */
export const pendingOf = (stdout: string): string[] => stdout.split("\n").filter((l) => l.startsWith("pending ")).map((l) => l.slice(8).trim());

export async function dataSteps(c: Ctx): Promise<void> {
  const { io, out } = c;
  if (!existsSync(join(out, SCHEMA_FILE))) return;
  const run = async (...args: string[]) => {
    checkInterrupt(c);
    const r = await io.runner(["one", "data", ...args], { cwd: out, timeoutMs: 120_000, signal: AbortSignal.any([io.interrupt.signal, AbortSignal.timeout(120_000)]) });
    if (r.code !== 0) throw new Error(`one data ${args[0]} failed (exit ${r.code}): ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
    return r.stdout ?? "";
  };
  await run("generate");
  await run("migrate");
  const left = pendingOf(await run("status"));
  if (left.length) throw new Error(`migrations still pending after migrate: ${left.join(", ")}`);
}
