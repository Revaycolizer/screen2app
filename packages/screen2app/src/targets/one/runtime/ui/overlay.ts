// Which parts are open: a press opens one (`go("open:<part id>")` in nav.ts), its own buttons or a tap outside close it.
import { useSyncExternalStore } from "react";

const open = new Set<string>();
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());

export const openPart = (id: string) => { open.add(id); tell(); };
export const closePart = (id: string) => { open.delete(id); tell(); };
export const useOpen = (id: string): boolean => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => open.has(id), () => false); // closed when rendered on the server
