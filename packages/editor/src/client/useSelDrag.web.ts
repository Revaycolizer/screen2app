/** the browser drags parts by pointer events (useDrag), so the outline needs nothing */
export function useSelDrag(_start: () => void, _by: (dx: number, dy: number) => void) {
  return { ref: undefined, style: undefined };
}
