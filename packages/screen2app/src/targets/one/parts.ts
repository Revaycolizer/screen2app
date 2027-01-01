// Part kind -> UI kit component and its props. One entry per kind the kit draws; anything else
// renders as <Unsupported/> so it stays visible.
import { defaultSize } from "../../core/kinds.ts";
import type { Link, Part } from "../../core/model.ts";
import { code, type PropValue } from "./jsx.ts";
import { customEmit } from "./custom.ts";
import { ONE_KINDS } from "../../core/source.ts";

export type Ctx = { frameW: number; screenId: string; pos: string; submitId: string | null; labels: Record<string, string>; rowVar?: string };
export type Props = [string, PropValue][];
export type Emit = { component: string; file: string; props: Props };

const go = (l: Link | null | undefined): PropValue => (!l ? undefined : l.open ? code(`() => go(${JSON.stringify("open:" + l.open)})`) : code(`() => go(${JSON.stringify(l.route ?? "back")}, ${JSON.stringify(l.transition)})`));
const tabGo = (p: Part): PropValue => {
  const map = Object.entries(p.actions).filter(([k, l]) => k.startsWith("tab:") && !l.open).map(([k, l]) => [Number(k.slice(4)), [l.route ?? "back", l.transition]]);
  return map.length ? code(`tabs(${JSON.stringify(Object.fromEntries(map))})`) : undefined;
};
const tabs = (p: Part) => p.tabs.map((t) => ({ label: t.label, icon: t.icon }));
const name = (p: Part) => p.label || p.note || p.kind;
const pos = (c: Ctx): PropValue => (c.pos === "single" ? undefined : c.pos);

export const SUPPORTED: Record<string, (p: Part, c: Ctx) => Emit> = {
  topAppBar: (p) => ({ component: "TopAppBar", file: "TopAppBar", props: [["label", p.label], ["icon", p.icon], ["icon2", p.icon2], ["onIcon", go(p.actions.icon)], ["onIcon2", go(p.actions.icon2)], ["height", p.size2]] }),
  bottomNav: (p) => ({ component: "BottomNav", file: "BottomNav", props: [["tabs", tabs(p)], ["selected", p.selected ?? 0], ["onTab", tabGo(p)]] }),
  navRail: (p) => ({ component: "NavRail", file: "NavRail", props: [["tabs", tabs(p)], ["selected", p.selected ?? 0], ["height", defaultSize(p).h], ["onTab", tabGo(p)]] }),
  tabs: (p) => ({ component: "Tabs", file: "Tabs", props: [["tabs", tabs(p)], ["selected", p.selected ?? 0]] }),
  listItem: (p, c) => ({ component: "ListItem", file: "ListItem", props: [["label", p.label], ["supporting", p.supporting], ["icon", p.icon], ["icon2", p.icon2], ["trailingSwitch", p.trailingSwitch], ["checked", p.checked], ["pos", pos(c)], ["onPress", go(p.action)]] }),
  button: (p, c) => ({ component: "Button", file: "Button", props: [["label", p.label], ["icon", p.icon], ["variant", p.variant], ["width", p.size], ["pos", pos(c)], ["submit", c.submitId === p.id], ["onPress", go(p.action)]] }),
  iconButton: (p, c) => ({ component: "IconButton", file: "IconButton", props: [["icon", p.icon], ["variant", p.variant], ["pos", pos(c)], ["onPress", go(p.action)]] }),
  fab: (p) => ({ component: "Fab", file: "Fab", props: [["icon", p.icon], ["label", p.label || p.note], ["size", p.size], ["variant", p.variant], ["onPress", go(p.action)]] }),
  extendedFab: (p) => ({ component: "ExtendedFab", file: "ExtendedFab", props: [["label", p.label], ["icon", p.icon], ["variant", p.variant], ["onPress", go(p.action)]] }),
  chip: (p, c) => ({ component: "Chip", file: "Chip", props: [["label", p.label], ["icon", p.icon], ["checked", p.checked], ["variant", p.variant], ["pos", pos(c)], ["onPress", go(p.action)]] }),
  card: (p) => ({ component: "Card", file: "Card", props: [["label", p.label], ["supporting", p.supporting], ["icon", p.icon], ["variant", p.variant], ["height", defaultSize(p).h], ["noImage", p.noImage], ["src", p.src], ["fill", p.fill], ["onPress", go(p.action)]] }),
  textField: (p) => ({ component: p.validate ? "ValidField" : "TextField", file: p.validate ? "ValidField" : "TextField", props: [["label", p.label], ["supporting", p.supporting], ["icon", p.icon], ["variant", p.variant === "filled" ? "filled" : "outlined"]] }),
  select: (p) => ({ component: "Select", file: "Select", props: [["label", p.label], ["options", p.tabs.map((t) => t.label)], ["selected", p.selected], ["supporting", p.supporting], ["variant", p.variant === "filled" ? "filled" : "outlined"]] }),
  datePicker: (p) => ({ component: "DateField", file: "DateField", props: [["label", p.label], ["supporting", p.supporting], ["variant", p.variant], ["type", "date"]] }),
  timePicker: (p) => ({ component: "DateField", file: "DateField", props: [["label", p.label], ["supporting", p.supporting], ["variant", p.variant], ["type", "time"]] }),
  menu: (p) => ({ component: "Menu", file: "Menu", props: [["items", tabs(p)], ["width", p.size], ["onTab", tabGo(p)]] }),
  popover: (p) => ({ component: "Popover", file: "Popover", props: [["label", p.label], ["supporting", p.supporting], ["width", p.size]] }),
  sheet: (p) => ({ component: "Sheet", file: "Sheet", props: [["label", p.label], ["supporting", p.supporting], ["items", tabs(p)], ["width", p.size], ["onTab", tabGo(p)]] }),
  accordion: (p) => ({ component: "Accordion", file: "Accordion", props: [["sections", p.tabs.map((t) => ({ title: t.label, text: t.text ?? "" }))], ["open", p.selected]] }),
  switch: (p) => ({ component: "Switch", file: "Switch", props: [["label", p.label], ["checked", p.checked], ["width", p.size]] }),
  checkbox: (p) => ({ component: "Checkbox", file: "Checkbox", props: [["label", p.label], ["checked", p.checked]] }),
  radio: (p, c) => ({ component: "Radio", file: "Radio", props: [["label", p.label], ["checked", p.checked], ["group", `${c.screenId}-radio`]] }),
  slider: (p) => ({ component: "Slider", file: "Slider", props: [["value", p.value], ["label", name(p)]] }),
  text: (p) => ({ component: "Text", file: "Text", props: [["label", p.label], ["size", p.size], ["bold", p.bold]] }),
  dialog: (p, c) => ({ component: "Dialog", file: "Dialog", props: [["label", p.label], ["supporting", p.supporting], ["icon", p.icon], ["width", p.size], ["height", p.size2], ["actions", [c.labels.cancel, c.labels.ok]], ["onConfirm", go(p.action)]] }),
  box: (p, c) => ({ component: "Box", file: "Box", props: [["sheet", p.checked], ["full", defaultSize(p).w >= c.frameW - 1], ["width", defaultSize(p).w], ["height", defaultSize(p).h], ["fill", p.fill], ["radiusTop", p.radiusTop], ["radiusBottom", p.radiusBottom], ["label", p.label]] }),
  snackbar: (p) => ({ component: "Snackbar", file: "Snackbar", props: [["label", p.label], ["action", p.supporting]] }),
  divider: () => ({ component: "Divider", file: "Divider", props: [] }),
  searchBar: (p) => ({ component: "SearchBar", file: "SearchBar", props: [["label", p.label], ["icon", p.icon], ["icon2", p.icon2], ["variant", p.variant]] }),
  image: (p) => ({ component: "Image", file: "Image", props: [["src", p.src], ["size", p.size], ["label", p.label]] }),
  badge: (p) => ({ component: "Badge", file: "Badge", props: [["label", p.label]] }),
  linearProgress: (p) => ({ component: "LinearProgress", file: "LinearProgress", props: [["value", p.value], ["label", name(p)], ["width", p.size ?? 320], ["wavy", p.wavy], ["thickness", p.trackThickness]] }),
  circularProgress: (p) => ({ component: "CircularProgress", file: "CircularProgress", props: [["value", p.value], ["size", p.size], ["label", name(p)]] }),
  map: (p) => ({ component: "MapArt", file: "MapArt", props: [["width", defaultSize(p).w], ["height", defaultSize(p).h], ["label", name(p)]] }),
  toolbar: (p) => ({ component: "Toolbar", file: "Toolbar", props: [["tabs", tabs(p)], ["variant", p.variant], ["onTab", tabGo(p)]] }),
  loadingIndicator: (p) => ({ component: "LoadingIndicator", file: "LoadingIndicator", props: [["size", p.size], ["contained", p.contained], ["label", name(p)]] }),
  camera: (p) => ({ component: "Placeholder", file: "Placeholder", props: [["kind", "camera"], ["width", defaultSize(p).w], ["height", defaultSize(p).h], ["label", name(p)]] }),
};
SUPPORTED.bottomSheet = (p, c) => SUPPORTED.box({ ...p, checked: true }, c);

export function emitPart(p: Part, c: Ctx): Emit {
  if (p.custom) return { ...customEmit(p), props: [["part", p.id], ...customEmit(p).props] };
  const known = SUPPORTED[p.kind];
  const base = known ? known(p, c) : { component: "Unsupported", file: "Unsupported", props: [["kind", p.kind], ["label", p.label], ["width", defaultSize(p).w], ["height", defaultSize(p).h]] as Props };
  const one = p.source === "one" && ONE_KINDS.includes(p.kind) && !(p.kind === "textField" && p.validate);
  const pick = one ? { component: `One${base.component}`, file: `One${base.file}` } : {};
  return { ...base, ...pick, props: [["part", p.id], ...base.props] };
}
