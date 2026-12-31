/** line icons for the editor's own controls: 24 x 24 grid, drawn with a 1.6 stroke (see Icon.tsx) */
export const UI_ICONS = {
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "M6 6l12 12M18 6L6 18", check: "M5 12.5l4.5 4.5L19 7.5",
  copy: "M9 9h10v10H9zM5 15V5h10", trash: "M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3", redo: "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4", down: "M6 9l6 6 6-6", up: "M6 15l6-6 6 6", right: "M9 6l6 6-6 6",
  phone: "M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zM11 18h2",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", file: "M7 3h7l5 5v13H7zM14 3v5h5",
  save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6", export: "M12 15V3M7 8l5-5 5 5M5 15v4a2 2 0 002 2h10a2 2 0 002-2v-4",
  fit: "M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4", more: "M5 12h.01M12 12h.01M19 12h.01",
  problems: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 8v5M12 16h.01",
  ok: "M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 12.5l2.5 2.5 4.5-5",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 100 16 8 8 0 0010.5-5.5z", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  design: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", group: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  cursor: "M5 3.5l13 6.5-5.8 1.8L10 18z", sparkle: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  hand: "M8 13V6.5a1.5 1.5 0 013 0V11M11 10.5V4.5a1.5 1.5 0 013 0V11M14 10.5V6a1.5 1.5 0 013 0v7.5M17 9.5a1.5 1.5 0 013 0V14a7 7 0 01-7 7h-.5a6 6 0 01-5-2.7L4.6 14a1.5 1.5 0 012.4-1.8L8 13.5",
  command: "M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3z", frame: "M8 3v18M16 3v18M3 8h18M3 16h18",
} as const;

export type UiIcon = keyof typeof UI_ICONS;
