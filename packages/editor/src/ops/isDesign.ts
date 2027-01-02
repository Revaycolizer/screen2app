import type { Design } from "./types.ts";

/** the file must at least look like a design: the generator does the real validation */
export const isDesign = (v: unknown): v is Design =>
  !!v && typeof v === "object" && Array.isArray((v as Design).frames) && Array.isArray((v as Design).groups);
