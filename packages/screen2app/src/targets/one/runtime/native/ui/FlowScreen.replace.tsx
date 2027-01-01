// Android: the frame of a screen built from containers also clears the status bar.
// The frame of a screen built from containers: it fills the window and grows with its content;
// the containers inside lay themselves out (flex and grid, with the rules in the screen's stylesheet).
import type { ReactNode } from "react";
import { c, font } from "./kit.ts";

export type FlowScreenProps = { id: string; bg: string; label: string; /** the least height, in px; the window height when absent (the editor draws a screen in a frame) */ height?: number; children?: ReactNode };

export function FlowScreen({ id, bg, label, height, children }: FlowScreenProps) {
  const tall = height === undefined ? "100dvh" : `${height}px`;
  return (
    <main
      data-screen={id}
      aria-label={label}
      style={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", minHeight: tall, paddingTop: "env(safe-area-inset-top)", background: c(bg), color: c("onSurface"), fontFamily: font, boxSizing: "border-box", ["--screen-h" as string]: tall }}
    >
      {children}
    </main>
  );
}
