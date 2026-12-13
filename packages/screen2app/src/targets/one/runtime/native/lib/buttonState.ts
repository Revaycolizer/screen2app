// Look of a submit button while its form is sending: dimmed and inert, so a second tap does nothing.
export function submitLook(busy: boolean): { opacity: number; pointerEvents: "none" | "auto" } {
  return busy ? { opacity: 0.6, pointerEvents: "none" } : { opacity: 1, pointerEvents: "auto" };
}
