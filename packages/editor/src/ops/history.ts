// Undo and redo as snapshots of the whole document: a design file is small, so a snapshot is simpler than patches.
export type History<T> = { past: T[]; present: T; future: T[] };

const LIMIT = 100;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const start = <T>(present: T): History<T> => ({ past: [], present, future: [] });

/** record a change; an edit that changes nothing is not recorded */
export function commit<T>(h: History<T>, next: T): History<T> {
  if (same(h.present, next)) return h;
  return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [] };
}

/** change the newest entry instead of adding one: for a drag or a burst of typing, which should undo as one step */
export function amend<T>(h: History<T>, next: T): History<T> {
  return same(h.present, next) ? h : { ...h, present: next, future: [] };
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}

export const canUndo = <T>(h: History<T>) => h.past.length > 0;
export const canRedo = <T>(h: History<T>) => h.future.length > 0;
