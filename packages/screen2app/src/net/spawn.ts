// The real Runner: spawns the command, keeps the tail of stderr and stdout, kills the child by PID when the
// signal fires (timeout or Ctrl-C): SIGTERM first, SIGKILL if it is still alive after 2 s.
import { spawn } from "node:child_process";
import type { Runner } from "./npm.ts";

export const spawnRunner: Runner = (cmd, o) =>
  new Promise((resolve) => {
    let stderr = "", stdout = "";
    const child = spawn(cmd[0], cmd.slice(1), { cwd: o.cwd, stdio: ["ignore", "pipe", "pipe"], env: process.env });
    child.stdout.on("data", (d: Buffer) => { stdout = (stdout + d.toString()).slice(-65_536); });
    child.stderr.on("data", (d: Buffer) => { stderr = (stderr + d.toString()).slice(-65_536); });
    const stop = () => {
      if (child.pid === undefined || child.exitCode !== null) return;
      process.kill(child.pid, "SIGTERM");
      setTimeout(() => { if (child.exitCode === null && child.signalCode === null) process.kill(child.pid!, "SIGKILL"); }, 2000).unref();
    };
    if (o.signal.aborted) stop(); else o.signal.addEventListener("abort", stop, { once: true });
    child.on("error", (e) => resolve({ code: 127, stderr: `npm error code ${(e as NodeJS.ErrnoException).code ?? "ESPAWN"}\nnpm error ${e.message}` }));
    child.on("close", (code) => resolve({ code: code ?? 1, stderr, stdout }));
  });
