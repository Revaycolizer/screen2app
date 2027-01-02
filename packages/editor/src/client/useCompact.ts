import { useWindowValues } from "one";
import { useCurrent, useDerive } from "one/values";

/** A narrow window (a phone) shows one pane at a time instead of three. Re-renders only when the width crosses 760. */
export function useCompact(): boolean {
  const { width } = useWindowValues();
  return useCurrent(useDerive(() => width.get() <= 760, [width]));
}
