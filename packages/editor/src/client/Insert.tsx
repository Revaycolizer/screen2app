import { useState } from "react";
import { INSERTABLE, words } from "./kinds.ts";
import type { Actions } from "./useEditor.ts";

export function Insert({ act }: { act: Actions }) {
  const [q, setQ] = useState("");
  const shown = INSERTABLE.filter((k) => words(k).includes(q.trim().toLowerCase()));
  return (
    <>
      <h2>Insert</h2>
      <input className="search" placeholder="Search kinds" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search kinds" />
      <div className="tiles">
        {shown.map((k) => <button key={k} className="tile" onClick={() => act.insert(k)}>{words(k)}</button>)}
        {!shown.length && <p className="muted">No kind matches.</p>}
      </div>
    </>
  );
}
