// The Windows window reads and writes its designs with node:fs, because One's Windows host runs the app's JavaScript in Bun.
// One's own types do not include Node, so the few calls store.windows.ts makes are declared here (the repo-level check has Node's).
declare module "node:fs" {
  export function mkdirSync(path: string, options?: { recursive?: boolean }): unknown;
  export function readdirSync(path: string): string[];
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function writeFileSync(path: string, data: Uint8Array | string): void;
  export function existsSync(path: string): boolean;
}
declare module "node:os" {
  export function homedir(): string;
}
declare module "node:path" {
  export function join(...parts: string[]): string;
  export function basename(path: string): string;
}
