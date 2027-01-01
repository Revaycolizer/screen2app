// A list drawn on the server: the rows in the kit's scroll box and grid, a note when there are none, and no "load more".
import type { ReactNode } from "react";
import { c } from "./kit.ts";
import { ListScroll } from "./ListScroll.tsx";

export function StaticFeed({ id, columns = 1, count, empty, children }: { id: string; columns?: number; count: number; empty: string; children?: ReactNode }) {
  return (
    <ListScroll>
      <section data-list={id} data-server="" style={{ display: "flex", flexDirection: "column", gap: 3, width: "100%" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: columns > 1 ? 16 : 3 }}>{children}</div>
        {count === 0 && <p role="status" style={{ margin: 0, padding: "8px 16px", fontSize: 13, color: c("onSurfaceVariant") }}>{empty}</p>}
      </section>
    </ListScroll>
  );
}

/** a row that goes to another screen is a plain link (no handler); a row that goes nowhere, or back, is not */
export function Linked({ to, children }: { to: string | null; children?: ReactNode }) {
  return to && to !== "back" ? <a href={to} style={{ color: "inherit", textDecoration: "none" }}>{children}</a> : <>{children}</>;
}
