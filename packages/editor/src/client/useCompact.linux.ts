/** The Linux window keeps the three-pane layout at any width: One's window-size values freeze the window there, so the phone layout (useCompact.ts) is not used. */
export function useCompact(): boolean {
  return false;
}
