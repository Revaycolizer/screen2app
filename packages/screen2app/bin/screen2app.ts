#!/usr/bin/env node
// screen2app merge <base> <ours> <theirs> [-o out]   (see merge-cmd.ts)
// screen2app <design.json> --out <dir> --target one [--page-size N] [--labels file.json]
//   [--icon-font-css URL --icon-font-family NAME] [--font-css URL] [--client tuning.json] [--force]
//   [--validator builtin|standard-schema] [--schemas file] [--deps name@ver,...]
//   [--native android [--app-name NAME] [--android-id ID] [--data-url URL]]
//   [--offline] [--attempts N] [--install-timeout S] [--fetch-timeout S] [--build] [--verify] [--fresh]
//   [--quiet] [--json] [--plain]
// Progress goes to stderr (--json: events to stdout). Exit: 0 ok, 1 usage/design error, 3 permanent
// install failure, 4 attempts exhausted, 5 breaker open, 130 Ctrl-C. The generator makes no network
// call itself; only `npm install` in the output folder does, and only when the output has a package.json.
import { targetNames } from "../src/index.ts";
import { spawnRunner } from "../src/net/index.ts";
import { parseArgs, UsageError, validationExtra } from "./flags.ts";
import { runMerge } from "./merge-cmd.ts";
import { runGenerate } from "./run.ts";

const USAGE = `usage: screen2app <design.json> --out <dir> --target <${targetNames().join("|")}> [--page-size N] [--labels file.json] [--icon-font-css URL --icon-font-family NAME] [--font-css URL] [--client tuning.json] [--force] [--validator builtin|standard-schema] [--schemas file] [--deps name@ver,...] [--native android [--app-name NAME] [--android-id ID] [--data-url URL]] [--offline] [--attempts N] [--install-timeout S] [--build|--verify] [--fresh] [--quiet|--json|--plain]`;

async function main(): Promise<number> {
  try {
    const f = parseArgs(process.argv.slice(2));
    if (f.rest.length !== 1 || !f.val.out || !f.val.target) throw new UsageError(USAGE);
    validationExtra(f);
    let requested = false;
    const stopper = new AbortController();
    process.on("SIGINT", () => {
      if (requested) process.exit(130);   // second Ctrl-C: leave now
      requested = true;
      stopper.abort();
    });
    return await runGenerate(f, { stdout: process.stdout, stderr: process.stderr, env: process.env, runner: spawnRunner, interrupt: { requested: () => requested, signal: stopper.signal } });
  } catch (e) {
    process.stderr.write((e instanceof Error ? e.message : String(e)) + "\n");   // usage error
    return 1;
  }
}

const first = process.argv[2];
if (first === "--help" || first === "-h") {
  process.stdout.write(USAGE + "\n");
  process.exit(0);
}

process.exit(process.argv[2] === "merge" ? runMerge(process.argv.slice(3)) : await main());
