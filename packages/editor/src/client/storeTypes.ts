import type { Design } from "../ops/types.ts";
import type { Fonts } from "./state.ts";

export type Loaded = { file: string; design?: Design; error?: string; fonts: Fonts; componentFiles: string[] };
export type ExportReply = { ok: boolean; text: string };

/**
 * Where the design is read and saved, and where the exported project goes. The browser editor asks its server; a
 * phone or desktop window with no server keeps the design in its own folder and writes the project as a zip.
 */
/** what a store with no server adds: several designs kept in the app's folder */
export type Designs = {
  list(): Promise<string[]>;
  open(name: string): Promise<Loaded>;
  /** a new design file named after the title (Untitled when none is given) */
  create(title?: string): Promise<Loaded>;
  /** the system file picker (windows only); null when it is closed without a choice */
  pick?(): Promise<Loaded | null>;
};

export type Store = {
  /** what Export produces: a folder next to the design file, or a zip */
  kind: "folder" | "zip";
  load(): Promise<Loaded>;
  /** the files in components/ beside the design, or null when they cannot be listed */
  componentFiles(): Promise<string[] | null>;
  save(design: Design): Promise<{ ok: boolean; componentFiles?: string[] }>;
  exportProject(design: Design, options: object): Promise<ExportReply>;
  designs?: Designs;
};
