import type { Design } from "./types.ts";

export const TITLE_MAX = 60;

/** a project name as typed: trimmed, one line, at most TITLE_MAX characters; empty when there is nothing to keep */
export const cleanTitle = (t: string): string => t.replace(/\s+/g, " ").trim().slice(0, TITLE_MAX);

/** the file a project's name gives: letters, digits, dot, dash and underscore, e.g. "My shop!" -> "my-shop"; never starts with a dot, so it cannot be the hidden ".last" */
export const fileStem = (t: string): string => cleanTitle(t).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|-+$/g, "") || "untitled";

/** the design with a new project name */
export const setTitle = (d: Design, title: string): Design => ({ ...d, title: cleanTitle(title) || "Untitled" });
