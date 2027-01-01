// screen2app merge <base> <ours> <theirs> [-o out] [--target one]
// base = stored generated (<out>.base), ours = hand-edited, theirs = regenerated. 3 files or 3 folders.
// Exit 0 clean, 1 conflicts (markers in the output), 2 usage error or duplicate part id.
// Merged text goes to stdout (data); every status line goes through @screen2app/progress to stderr.
import { readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { homedir } from "node:os";
import { attach, createProgress, type Out } from "../../progress/index.ts";
import { getMergeAdapter, mergeDirs, mergeText } from "../src/index.ts";
import { applyTree, checkOut, writeAtomic } from "../src/merge/apply.ts";
import { readTree } from "../src/merge/index.ts";
import { MergeError } from "../src/merge/types.ts";
import { unfinished } from "./state.ts";

const USAGE = "usage: screen2app merge <base> <ours> <theirs> [-o out] [--target one]   (3 files, or 3 folders with -o)";

export function runMerge(argv: string[], io: { stdout: Out; stderr: Out } = { stdout: process.stdout, stderr: process.stderr }): number {
  const paths: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "-o" || argv[i].startsWith("--")) flags[argv[i] === "-o" ? "o" : argv[i].slice(2)] = argv[++i] ?? "";
    else paths.push(argv[i]);
  }
  const p = createProgress({ phases: ["merge", "done"] });
  const { stop } = attach(p, io.stderr, { mode: "plain", out: io.stderr });
  const at = performance.now();
  const finish = (files: number, headline: string, code: number) => {
    p.success("merge");
    p.done({ files, ms: Math.round(performance.now() - at), next: [] }, headline);
    return code;
  };
  p.start("merge", "merging three versions");
  try {
    if (paths.length !== 3) throw new MergeError(USAGE);
    const dirs = paths.map((q) => statSync(q).isDirectory());
    if (dirs.some((d) => d !== dirs[0])) throw new MergeError("merge: give three files or three folders, not a mix");
    const adapter = getMergeAdapter(flags.target ?? "one");
    if (!dirs[0]) {
      const [b, o, t] = paths.map((q) => readFileSync(q, "utf8"));
      const r = mergeText(b, o, t, adapter, paths[1].split(sep).join("/"));
      if (flags.o) writeAtomic(flags.o, r.text);
      else io.stdout.write(r.text);
      return finish(1, `merge: 1 file, ${r.conflicts ? 0 : 1} clean, ${r.conflicts} conflicts`, r.conflicts ? 1 : 0);
    }
    if (!flags.o) throw new MergeError(USAGE);
    const out = resolve(flags.o);
    if (out.split(sep).filter(Boolean).length < 3 || out === homedir()) throw new MergeError(`refusing to replace ${out}: pick a project folder`);
    checkOut(out, sep);
    for (const d of [...paths, out]) if (unfinished(d)) throw new MergeError(`${d} holds an unfinished screen2app run: run screen2app again first`);
    const r = mergeDirs(paths[0], paths[1], paths[2], adapter);
    const [tb, to] = [readTree(paths[0]), readTree(paths[1])];
    const gone = [...tb.keys(), ...to.keys()].filter((q) => !r.files.has(q));
    const [written, deleted] = applyTree(out, r.files, gone);
    p.progress("merge", { message: `merge: wrote ${written}, deleted ${deleted}; other files in ${out} left untouched` });
    for (const w of adapter?.warnings?.(tb, readTree(paths[2])) ?? []) p.progress("merge", { message: `warning: ${w}` });
    for (const q of r.conflicted) p.progress("merge", { message: `conflict: ${q}` });
    return finish(r.files.size, `merge: ${r.files.size} files, ${r.files.size - r.conflicted.length} clean, ${r.conflicts} conflicts`, r.conflicts ? 1 : 0);
  } catch (e) {
    p.failed("merge", { cause: e instanceof Error ? e.message : String(e), hint: "check the arguments against the usage line" });
    return 2;
  } finally {
    stop();
  }
}
