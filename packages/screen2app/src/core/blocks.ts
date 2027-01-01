// The optional blocks of a design, as the model holds them. Each is absent when the design does not use it.
import type { DataBlock } from "./data.ts";
import type { Desktop } from "./desktop.ts";
import type { RenderMode } from "./render.ts";
import type { ServerBlock } from "./server.ts";

export type DesignBlocks = {
  renderMode?: RenderMode; // web render mode of screens that set none; absent = ssg
  data?: DataBlock; // tables in a database
  server?: ServerBlock; // security headers and CORS
  desktop?: Desktop; // window title, size, menu commands
};
