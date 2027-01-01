import { INSERTABLE } from "./kinds.ts";

/** how the Insert menu groups the kinds, each with a short plain description */
export const GROUPS: { name: string; kinds: Record<string, string> }[] = [
  { name: "Actions", kinds: { button: "Filled, tonal, outlined or text", iconButton: "An icon you can tap", fab: "The main action of a screen", extendedFab: "A main action with a label", chip: "A filter or a small choice" } },
  { name: "Inputs", kinds: { textField: "Label, hint and validation", searchBar: "A field to search with", select: "Pick one from a list", switch: "On or off", checkbox: "Tick one or many", radio: "Pick exactly one", slider: "Choose a value on a range", datePicker: "Pick a date", timePicker: "Pick a time" } },
  { name: "Navigation", kinds: { topAppBar: "A title and its actions", bottomNav: "Up to five destinations", navRail: "Destinations down the side of a large layout", tabs: "Switch between views", toolbar: "A row of actions" } },
  { name: "Content", kinds: { text: "A line or a paragraph", listItem: "A row with icon and text", card: "A grouped block of content", accordion: "Sections that open and close", menu: "A short list of actions", popover: "A small card with a note", sheet: "A panel that rises from the bottom", image: "A picture", map: "A map area", camera: "A camera preview", divider: "A thin line between parts", box: "An empty container" } },
  { name: "Feedback", kinds: { dialog: "Ask or confirm", snackbar: "A short message", bottomSheet: "A panel from the bottom", circularProgress: "A spinner", linearProgress: "A progress bar", loadingIndicator: "A busy indicator" } },
];

export type Entry = { kind: string; group: string; hint: string };

/** the kinds that match a search, in menu order, grouped; a kind missing from GROUPS still shows under "More" */
export function entries(query: string): Entry[] {
  const q = query.trim().toLowerCase();
  const known = new Set(GROUPS.flatMap((g) => Object.keys(g.kinds)));
  const all: Entry[] = [
    ...GROUPS.flatMap((g) => Object.entries(g.kinds).map(([kind, hint]) => ({ kind, group: g.name, hint }))),
    ...INSERTABLE.filter((k) => !known.has(k)).map((kind) => ({ kind, group: "More", hint: "" })),
  ].filter((e) => INSERTABLE.includes(e.kind));
  const spaced = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return all.filter((e) => !q || spaced(`${e.kind} ${e.hint} ${e.group}`).includes(q));
}

/** the designer's own components, as Insert entries under their own heading */
export const customEntries = (names: string[], query: string): Entry[] =>
  names.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase())).map((n) => ({ kind: `custom:${n}`, group: "Your components", hint: "A component of your own" }));
