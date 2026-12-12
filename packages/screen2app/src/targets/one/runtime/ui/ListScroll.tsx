// Scroll box for a backend list. A list Place grows with its data and the screen frame is fixed,
// so without this the rows past the frame are clipped and the sentinel is never reached.
// The box is sized from the design: screen height minus the list's y minus the bottom bar band.
// Short lists keep their natural height, so static screens look the same.
import type { ReactNode } from "react";

/** design dp reserved under the list for the bottom bar (80 nav + 24 gap in the ledger and pantry designs) */
export const BAR_RESERVE = 104;

export function ListScroll({ children }: { children?: ReactNode }) {
  return (
    <div
      data-scroll="list"
      style={{
        width: "100%", overflowX: "hidden", overflowY: "auto", overscrollBehavior: "contain",
        maxHeight: `calc(var(--screen-h, 100vh) - var(--place-y, 0px) - ${BAR_RESERVE}px)`,
      }}
    >
      {children}
    </div>
  );
}
