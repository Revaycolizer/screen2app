/** The files the generator ships and reads while it runs (the UI kit, labels, the icon font). Paths start at the packages folder. */
export type Assets = {
  text(path: string): string;
  bytes(path: string): Uint8Array;
  exists(path: string): boolean;
  isDir(path: string): boolean;
  /** names directly inside a folder, sorted */
  list(dir: string): string[];
};
