// The neutral model: what a design means, with no framework in it. Targets read only this.
import type { Palette } from "../theme/scheme.ts";

export type Link = {
  /** a screen id, or "back" */
  to: string;
  /** the target screen's route ("/" or "/slug"); null for back */
  route: string | null;
  transition: string;
};

export type Tab = { label: string; icon: string | null };

export type Part = {
  id: string;
  kind: string;
  label: string;
  icon: string | null;
  icon2: string | null;
  variant: string;
  supporting: string | null;
  tabs: Tab[];
  selected: number | null;
  checked: boolean;
  value: number | null;
  size: number | null;
  size2: number | null;
  fill: string | null;
  bold: boolean;
  src: string | null;
  noImage: boolean;
  trailingSwitch: boolean;
  radiusTop: number | null;
  radiusBottom: number | null;
  contained: boolean;
  wavy: boolean;
  trackThickness: number | null;
  note: string | null;
  action: Link | null;
  /** links keyed by slot: `tab:N`, `icon`, `icon2` */
  actions: Record<string, Link>;
  validate?: import("./validate-types.ts").PartValidate;
};

/** a rectangle in dp, relative to its screen's top-left corner */
export type Box = { x: number; y: number; w: number; h: number };

/** rows a screen shows from a backend; each row keeps its part id */
export type ListSource = {
  id: string;
  screenId: string;
  itemKind: "listItem" | "card";
  columns: number;
  rows: (Part & { seq: string })[];
};

export type Node =
  | { type: "group"; id: string; axis: "x" | "y"; box: Box; parts: Part[] }
  | { type: "list"; id: string; box: Box; list: ListSource };

export type Screen = {
  id: string;
  name: string;
  note: string | null;
  route: string;
  /** file-safe identifier, unique per design (PascalCase) */
  ident: string;
  w: number;
  h: number;
  /** scrollable content length (>= h) */
  length: number;
  bg: string;
  swipe: Record<string, Link>;
  nodes: Node[];
  /** the screen holds inputs; `submit` is the part that sends them */
  form: { submit: string | null } | null;
};

export type ThemeModel = {
  modes: "both" | "light" | "dark";
  light: Palette;
  dark: Palette;
  contrast: string;
  shape: "square" | "rounded" | "full";
  font: "roboto" | "robotoFlex" | "robotoSerif" | "system";
  motion: "standard" | "expressive";
  emphasized: boolean;
};

export type Model = {
  title: string;
  brief: string;
  screens: Screen[];
  lists: ListSource[];
  theme: ThemeModel;
  /** every kind the design uses, sorted */
  kinds: string[];
};
