// The frame of a screen built from containers: it fills the window and grows with its content;
// the containers inside lay themselves out (flex and grid, with the rules in the screen's stylesheet).
import type { ReactNode } from "react";
import { c, font } from "./kit.ts";

export type FlowScreenProps = { id: string; bg: string; label: string; children?: ReactNode };

export function FlowScreen({ id, bg, label, children }: FlowScreenProps) {
  return (
    <main
      data-screen={id}
      aria-label={label}
      style={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", minHeight: "100dvh", background: c(bg), color: c("onSurface"), fontFamily: font, boxSizing: "border-box", ["--screen-h" as string]: "100dvh" }}
    >
      {children}
    </main>
  );
}
