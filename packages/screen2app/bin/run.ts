// The generator run: phases in the brief's order, every line of output through @screen2app/progress.
//   validate -> generate -> init -> copy -> install -> build -> done
// Resume: a re-run with the same generated files skips init and copy when the last run finished them.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve, sep } from "node:path";
import { attach, colorEnabled, createProgress, pickMode } from "../../progress/index.ts";
import { checkReplace } from "../src/core/write.ts";
import { writeOutputAsync } from "../src/core/writeasync.ts";
import { generate, getTarget, parseDesign, readComponentFiles } from "../src/index.ts";
import { Interrupted } from "../src/net/index.ts";
import { buildPhase, checkInterrupt, installPhase, type Ctx, type Io } from "./stages.ts";
import { validationExtra, type Flags } from "./flags.ts";
import { nativeExtra } from "./nativeflags.ts";
import { CliError, explain, stage } from "./phases.ts";
import { closeState, openState, resumable, saveState, type State } from "./state.ts";
import { extraFiles, pauseHook } from "./testhooks.ts";

const lines = (files: Map<string, string>) => [...files.values()].reduce((n, b) => n + b.split("\n").length - 1, 0);
const hashOf = (files: Map<string, string>) => createHash("sha256").update(JSON.stringify([...files])).digest("hex");

export async function runGenerate(f: Flags, io: Io): Promise<number> {
  const started = performance.now();
  const mode = pickMode({ isTTY: io.stderr.isTTY, json: f.bool.json, plain: f.bool.plain });
  const p = createProgress();
  const { stop, tick } = attach(p, mode === "json" ? io.stdout : io.stderr, { mode, quiet: f.bool.quiet, color: colorEnabled(io.env, io.stderr.isTTY), out: io.stdout });
  const timer = mode === "tty" && tick ? setInterval(tick, 100) : null;
  timer?.unref();
  const out = resolve(f.val.out), base = out + ".base";
  let st: State | null = null, opened = false;
  const mark = (phase: string, ok: boolean, why?: string) => {
    if (!st) return;
    st.phases[phase] = ok ? "done" : "failed";
    if (why) st.error = why; else delete st.error;
    if (opened) saveState(out, st);
  };
  const c: Ctx = { f, io, p, out, mark, finished: (ph) => !!st && opened && st.phases[ph] === "done" };
  try {
    const design = await stage(p, "validate", "validating the design", () => {
      if (out.split(sep).filter(Boolean).length < 3 || out === homedir()) throw new Error(`refusing to replace ${out}: pick a project folder`);
      const json = JSON.parse(readFileSync(f.rest[0], "utf8"));
      parseDesign(json);
      getTarget(f.val.target);
      return json;
    });
    const g = await stage(p, "generate", "generating the files", () => {
      const v = validationExtra(f);
      const r = generate(design, {
        target: f.val.target, pageSize: f.val["page-size"] ? Number(f.val["page-size"]) : undefined,
        labels: f.val.labels ? JSON.parse(readFileSync(f.val.labels, "utf8")) : undefined,
        iconFontCss: f.val["icon-font-css"], iconFontFamily: f.val["icon-font-family"], fontCss: f.val["font-css"],
        extra: { components: readComponentFiles(f.rest[0]), ...(f.val.client ? { client: JSON.parse(readFileSync(f.val.client, "utf8")) } : {}), ...(v ? { validation: v } : {}), ...nativeExtra(f, design) },
      });
      for (const w of r.warnings) io.stderr.write("screen2app: " + w + "\n");
      return { model: r.model, files: extraFiles(r.files, io.env) };
    });
    const inputHash = hashOf(g.files);
    const prior = f.bool.fresh ? null : resumable(out, inputHash, g.files.get("package.json"));
    const resume = !!prior;
    st = prior ?? { v: 1, inputHash, phases: {} };
    opened = resume;
    if (resume) p.skipped("init", "resuming the last run: same design, files already copied");
    else await stage(p, "init", "preparing the output folder", () => { checkInterrupt(c); checkReplace(out, f.bool.force); checkReplace(base, f.bool.force); });
    if (resume) p.skipped("copy", "already copied by the last run");
    else {
      const pause = pauseHook(io.env);
      await stage(p, "copy", `copying ${g.files.size} files`, async () => {
        await writeOutputAsync(g.files, out, undefined, f.bool.force === true, {
          interrupted: io.interrupt.requested,
          onFile: async (s) => { if (s.i % 10 === 0 || s.i === s.total) p.progress("copy", { count: s.i, total: s.total }); await pause?.(s); },
        });
        openState(out, st!);
        opened = true;
      }, (ok, why) => ok && mark("copy", true, why));
    }
    const next = await installPhase(c);
    await buildPhase(c);
    closeState(out);
    const ms = Math.round(performance.now() - started);
    const { screens, lists } = g.model;
    p.done({ files: g.files.size, lines: lines(g.files), ms, next: [...(next.length ? next : [`cd ${out}`]), "one dev"] },
      `screen2app: ${screens.length} screens, ${lists.length} lists -> ${g.files.size} files, ${lines(g.files)} lines in ${out} (base: ${base}) in ${ms} ms`);
    return 0;
  } catch (e) {
    if (e instanceof CliError) return e.exit;
    io.stderr.write(`screen2app: internal error: ${explain(e).cause}\n`);
    return e instanceof Interrupted ? 130 : 1;
  } finally {
    stop();
    if (timer) clearInterval(timer);
  }
}
