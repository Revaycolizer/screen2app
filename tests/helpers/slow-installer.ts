#!/usr/bin/env node
// A stand-in for `npm` (set S2A_NPM to this file). Writes its pid to $SLOW_PID_FILE, then sleeps 60 s
// (killed by SIGTERM from the generator on Ctrl-C), or exits at once with SLOW_MODE=ok.
import { writeFileSync } from "node:fs";

if (process.env.SLOW_PID_FILE) writeFileSync(process.env.SLOW_PID_FILE, String(process.pid));
if (process.env.SLOW_MODE === "ok") process.exit(0);
setTimeout(() => process.exit(0), 60_000);
