// A backend list: rows rendered by the caller, plus loading, error + retry, load-more, an
// end-of-list sentinel (infinite scroll on the web) and the network breaker state.
// All copy comes in through `text`, so the kit ships no UI strings of its own.
import type { ReactNode } from "react";
import { Sentinel } from "./Sentinel.tsx";
import { c, r, resetButton, type Kids } from "./kit.ts";

export type FeedText = { loading: string; error: string; retry: string; more: string; empty: string; paused: string };
export type FeedProps = Kids & {
  id: string;
  status: "idle" | "loading" | "error" | "done";
  hasMore: boolean;
  count: number;
  /** "closed" | "open" | "half-open" from the network client */
  breaker: string;
  columns?: number;
  /** a class of the screen's stylesheet that sets the grid (columns and gap at each window size) */
  gridClass?: string;
  text: FeedText;
  onMore: () => void;
  onRetry: () => void;
};

const note = (children: ReactNode, role = "status") => (
  <p role={role} style={{ margin: 0, padding: "8px 16px", fontSize: 13, color: c("onSurfaceVariant") }}>{children}</p>
);

export function Feed({ id, status, hasMore, count, breaker, columns = 1, gridClass, text, onMore, onRetry, children }: FeedProps) {
  const pill = { ...resetButton, height: 40, padding: "0 16px", border: "none", borderRadius: r(20), background: c("secondaryContainer"), color: c("onSecondaryContainer"), fontSize: 14, fontWeight: 500, alignSelf: "center" } as const;
  return (
    <section data-list={id} aria-busy={status === "loading"} style={{ display: "flex", flexDirection: "column", gap: 3, width: "100%" }}>
      {breaker !== "closed" && note(text.paused, "alert")}
      <div className={gridClass} style={gridClass ? { display: "grid" } : { display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: columns > 1 ? 16 : 3 }}>{children}</div>
      {status === "loading" && note(text.loading)}
      {status === "done" && count === 0 && note(text.empty)}
      {status === "error" && (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {note(text.error, "alert")}
          <button type="button" data-action="retry" onClick={onRetry} style={pill}>{text.retry}</button>
        </div>
      )}
      {status === "idle" && hasMore && (
        <>
          <button type="button" data-action="more" onClick={onMore} style={pill}>{text.more}</button>
          <Sentinel onVisible={onMore} />
        </>
      )}
    </section>
  );
}
