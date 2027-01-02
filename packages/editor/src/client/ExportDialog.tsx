import { useState } from "react";
import { store } from "./store";
import type { Actions, ExportReply } from "./useEditor.ts";

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app";

/** pick a folder name next to the design file and, optionally, the Android options; a second export merges into the first */
export function ExportDialog({ title, act, onClose }: { title: string; act: Actions; onClose: () => void }) {
  const [name, setName] = useState(slug(title) + "-app");
  const [android, setAndroid] = useState(false);
  const [appName, setAppName] = useState("");
  const [androidId, setAndroidId] = useState("");
  const [reply, setReply] = useState<ExportReply | null>(null);
  const [busy, setBusy] = useState(false);
  const zip = store.kind === "zip";
  const run = async () => {
    setBusy(true);
    setReply(await act.export({ name, native: android ? { appName: appName || undefined, androidId: androidId || undefined } : null }));
    setBusy(false);
  };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label="Export" onClick={(e) => e.stopPropagation()}>
        <h2>{zip ? "Export the One app as a zip" : "Export the One app"}</h2>
        <label className="field"><span>{zip ? "Name of the zip" : "Folder (next to the design file)"}</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={android} onChange={(e) => setAndroid(e.target.checked)} /> Also prepare the Android app</label>
        {android && <>
          <label className="field"><span>App name</span><input value={appName} onChange={(e) => setAppName(e.target.value)} placeholder={title} /></label>
          <label className="field"><span>Android id</span><input value={androidId} onChange={(e) => setAndroidId(e.target.value)} placeholder="dev.screen2app.name" /></label>
        </>}
        <p className="muted">{zip ? "Creates a zip of the whole One project. Pick where to save it when the share sheet opens (on Android), or find it in Documents/screen2app (on a computer). Unzip it, then run bun install and one dev." : "If the folder was made by this tool, your hand edits are kept and the design changes are merged in."}</p>
        {reply && <pre className={reply.ok ? "result ok" : "result bad"}>{reply.text}</pre>}
        <div className="buttons"><button onClick={onClose}>Close</button><button className="primary" disabled={busy} onClick={run}>{busy ? "Exporting..." : "Export"}</button></div>
      </div>
    </div>
  );
}
