import type { Design } from "./types.ts";

/** a new design: one empty screen, ready for parts */
export const blankDesign = (title: string): Design => ({
  title,
  brief: "",
  frame: "phone",
  platform: "web",
  frames: [{ id: "home", name: "Home", x: 0, y: 0, note: "" }],
  groups: [],
});
