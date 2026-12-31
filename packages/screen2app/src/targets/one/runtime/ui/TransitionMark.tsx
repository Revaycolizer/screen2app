// Test hook for route transitions: a visually hidden element that says which transition last
// ran ("slide forward", "fade back") or "none" when the swap was instant. Flow tests read it.
import { useSyncExternalStore } from "react";

let text = "none";
const listeners = new Set<() => void>();

/** called by the app's navigator with the text for the transition that just started */
export function markTransition(next: string): void {
  text = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function TransitionMark() {
  const last = useSyncExternalStore(subscribe, () => text, () => "none");
  return (
    <span
      data-testid="transition-last"
      aria-hidden="true"
      style={{ position: "absolute", top: 0, left: 0, width: 1, height: 1, clipPath: "inset(50%)", overflow: "hidden", whiteSpace: "nowrap", pointerEvents: "none" }}
    >
      {last}
    </span>
  );
}
