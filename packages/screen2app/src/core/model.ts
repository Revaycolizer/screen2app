// The neutral model: what a design means, with no framework in it. Targets read only this.
import type { DesignBlocks } from "./blocks.ts";
import type { ScreenFlow } from "./flow-model.ts";
import type { Colors, PartColors } from "./colors.ts";
import type { ThemeModel } from "./theme-model.ts";
/** `to` is a screen id or "back"; `route` is that screen's route (null for back); `open` names a part to open instead */
export type Link = { to: string; route: string | null; transition: string; open?: string };

export type Tab = { label: string; icon: string | null; text?: string };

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
  overlay?: true; // hidden until a link opens it
  custom?: { name: string; props: Record<string, string | number | boolean> }; colors?: PartColors; // custom: a component of the designer's own; colors: the part's own fill and ink
  /** drawn by One's own control (skinned from the theme); absent means our kit */
  source?: "one";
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

/** one arrangement of a screen: the Phone layout is the screen itself, a Large layout hangs off `Screen.large` */
export type Layout = {
  w: number;
  h: number;
  /** scrollable content length (>= h) */
  length: number;
  nodes: Node[];
  /** the layout holds inputs; `submit` is the part that sends them */
  form: { submit: string | null } | null;
};

export type Screen = Layout & {
  id: string;
  name: string;
  note: string | null;
  route: string;
  render?: import("./render.ts").RenderMode; // this screen's web render mode; absent = the app's
  serverLists?: true; // its lists arrive in the page from the server (web); absent = loaded by the app
  ident: string; // file-safe, unique per design (PascalCase)
  bg: string;
  swipe: Record<string, Link>;
  /** the layout shown in windows 768 px wide and up; absent for a screen designed once */
  large?: Layout;
  /** the screen built from containers (`frame.root`); then `nodes` is its parts and groups in order */
  flow?: ScreenFlow;
};

export type { ThemeModel } from "./theme-model.ts";

export type Model = DesignBlocks & {
  title: string;
  brief: string;
  screens: Screen[];
  lists: ListSource[];
  theme: ThemeModel;
  colors?: Colors; // the design's colour variables; absent when it has none
  overlays?: string[]; // ids of the parts a press opens, sorted; absent when none
  kinds: string[]; // every kind the design uses, sorted
};
