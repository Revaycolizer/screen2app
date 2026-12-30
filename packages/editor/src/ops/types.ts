// The raw design file, as the editor edits it. Only the fields the editor touches are typed.
export type Item = { id: string; kind: string; label: string; icon: string | null; variant: string; [k: string]: unknown };
export type Group = { id: string; x: number; y: number; axis: "x" | "y"; items: Item[]; [k: string]: unknown };
export type Frame = { id: string; name: string; x: number; y: number; [k: string]: unknown };
export type Design = { frames: Frame[]; groups: Group[]; [k: string]: unknown };

export type Found = { group: Group; index: number; item: Item };
