export type Where = "before" | "after" | "inside";
export type Drag = { id: string | null; set: (id: string | null) => void };
type Over = { id: string; where: Where } | null;

/** A touch screen has no HTML5 drag and drop: rows are moved with the move buttons instead. */
export function treeDnd(_target: string, _box: boolean, _movable: boolean, _drag: Drag, _setOver: (o: Over) => void, _onMove: (id: string, target: string, where: Where) => void) {
  return {};
}
