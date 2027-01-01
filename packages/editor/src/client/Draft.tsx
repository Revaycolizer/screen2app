import { useState } from "react";

/** a text box that keeps what is typed until you leave it or press Enter; the edit is refused (and the box goes back) when it is not valid yet */
export function Draft({ value, label, onCommit, ...rest }: { value: string; label: string; onCommit: (v: string) => void; placeholder?: string; type?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => { if (draft !== null && draft !== value) onCommit(draft); setDraft(null); };
  return <input aria-label={label} {...rest} value={draft ?? value} onChange={(e) => setDraft(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setDraft(null); }} />;
}
