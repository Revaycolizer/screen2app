/** One's Windows host runs the app's JavaScript in Bun, but a native build may not import a Node module: the few Bun calls the store needs are made through the global, and typed here. */
type BunGlob = { scanSync(o: { cwd: string }): Iterable<string> };
type BunFile = { text(): Promise<string>; exists(): Promise<boolean>; size: number };
type BunApi = {
  write(path: string, data: Uint8Array | string): Promise<number>;
  file(path: string): BunFile;
  Glob: new (pattern: string) => BunGlob;
};

const bun = (): BunApi => {
  const b = (globalThis as { Bun?: BunApi }).Bun;
  if (!b) throw new Error("this Windows host has no Bun global, so designs cannot be saved");
  return b;
};

export const env = (name: string): string => (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[name] ?? "";
export const writeBytes = (path: string, data: Uint8Array | string) => bun().write(path, data);
export const readText = async (path: string): Promise<string | null> => (await bun().file(path).exists() ? bun().file(path).text() : null);
/** the size of the file on disk, or null when it is not there */
export const sizeOf = async (path: string): Promise<number | null> => ((await bun().file(path).exists()) ? bun().file(path).size : null);
export const listJson = (dir: string): string[] => [...new (bun().Glob)("*.json").scanSync({ cwd: dir })].sort();
