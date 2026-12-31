import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { PublicSettings, Wire } from "../ai/providers.ts";

/** what is kept on disk. The key lives here and nowhere else: not in the design, not in the browser, not in an export. */
export type Stored = { provider: string; wire: Wire; baseUrl: string; model: string; key?: string; keyOrigin?: string };

/** the user's own config folder: $XDG_CONFIG_HOME, %APPDATA%, or ~/.config */
export function defaultDir(): string {
  const base = process.env.SCREEN2APP_CONFIG_DIR || process.env.XDG_CONFIG_HOME || process.env.APPDATA || join(homedir(), ".config");
  return process.env.SCREEN2APP_CONFIG_DIR ? base : join(base, "screen2app");
}

const file = (dir: string) => join(dir, "ai.json");

export function readStored(dir: string): Stored | null {
  const p = file(dir);
  if (!existsSync(p)) return null;
  try {
    if (process.platform !== "win32" && statSync(p).mode & 0o077) chmodSync(p, 0o600); // someone loosened it: close it again
    const v = JSON.parse(readFileSync(p, "utf8"));
    return v && typeof v === "object" && typeof v.baseUrl === "string" ? (v as Stored) : null;
  } catch {
    return null;
  }
}

/** written to a private temp file first and then moved into place, so the key is never readable by others, even briefly */
export function writeStored(dir: string, s: Stored): void {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = file(dir) + `.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(s, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, file(dir));
  if (process.platform !== "win32") chmodSync(file(dir), 0o600);
}

/** the only view of the settings that leaves the server */
export const publicView = (s: Stored): PublicSettings => ({ provider: s.provider, wire: s.wire, baseUrl: s.baseUrl, model: s.model, hasKey: !!s.key });

/** the key, but only for the address it was entered for */
export const keyFor = (s: Stored, baseUrl: string = s.baseUrl): string | undefined =>
  s.key && s.keyOrigin === new URL(baseUrl).origin ? s.key : undefined;
