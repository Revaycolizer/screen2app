import type { CSSProperties } from "react";

/** true in the phone and desktop windows: no DOM events from the drawn parts, touch gestures instead */
export const NATIVE = true;
/** the drawn screens take the touch as a whole; parts under the finger are found by their boxes (hitPart) */
export const INERT = { pointerEvents: "box-only" } as unknown as CSSProperties;
