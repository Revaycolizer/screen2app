import { useRef, useState, type KeyboardEvent } from "react";
import type { Design } from "../ops/types.ts";
import { Icon } from "./Icon.tsx";
import type { Ai } from "./useAi.ts";

type Result = { ok: boolean; text: string; undo?: boolean } | null;
const IDEAS = ["Add a checkout screen with an address form and a Pay button", "Make every button outlined", "Add a bottom navigation bar to each screen"];

type Props = { ai: Ai; design: Design; onApply: (d: Design) => void; onUndo: () => void; onSettings: () => void; onClose: () => void };

/** the Ask AI box: say what you want, the model's edit is checked and applied as one undo step */
export function AiPanel({ ai, design, onApply, onUndo, onSettings, onClose }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result>(null);
  const stop = useRef<AbortController | null>(null);
  const live = useRef(design);
  live.current = design;
  const cfg = ai.settings;
  const send = async () => {
    if (!text.trim() || busy) return;
    const sent = JSON.stringify(design);
    const ctl = (stop.current = new AbortController());
    setBusy(true); setRes(null);
    const r = await ai.ask(text, design, ctl.signal);
    setBusy(false);
    if (ctl.signal.aborted) return setRes({ ok: false, text: "Stopped. Nothing was changed." });
    if (!r.ok) return setRes({ ok: false, text: [r.body.error, ...(r.body.problems ?? []).slice(0, 4).map((p: string) => "• " + p)].join("\n") });
    if (JSON.stringify(live.current) !== sent) return setRes({ ok: false, text: "The design changed while the AI was working, so its answer was not applied: it would have overwritten your newer edits. Ask again." });
    onApply(r.body.design);
    setText("");
    setRes({ ok: true, text: r.body.summary, undo: true });
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onClose();
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
  };
  return (
    <>
      <div className="pop-scrim" onClick={onClose} />
      <div className="pop ask" role="dialog" aria-label="Ask AI" onKeyDown={key}>
        <div className="ask-head"><Icon name="sparkle" /><b>Ask AI</b><span className="grow" />
          {cfg && <button className="chipbtn" onClick={onSettings} title="Change provider, key or model">{cfg.model} · {new URL(cfg.baseUrl).host}</button>}
          <button className="ib" onClick={onSettings} aria-label="AI provider settings" title="AI provider settings"><Icon name="design" /></button>
          <button className="ib" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        {cfg === undefined && <p className="muted">Loading…</p>}
        {cfg === null && <div className="ask-body"><p className="muted">Connect an AI provider to use this. You choose the provider, its address and your own key.</p><button className="primary" onClick={onSettings}>Set up a provider</button></div>}
        {cfg && <div className="ask-body">
          <textarea autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell the AI what to change in this design…" disabled={busy} aria-label="Request" />
          {!text && !busy && !res && <div className="ideas">{IDEAS.map((i) => <button key={i} className="idea" onClick={() => setText(i)}>{i}</button>)}</div>}
          {res && <p className={res.ok ? "result ok" : "result bad"}>{res.text}{res.undo && <button className="linkish" onClick={() => { onUndo(); setRes(null); }}>Undo</button>}</p>}
          <div className="ask-foot"><span className="hint">Enter to send · Shift+Enter for a new line</span><span className="grow" />
            {busy ? <button onClick={() => stop.current?.abort()}>Stop</button> : <button className="primary" onClick={send} disabled={!text.trim()}>Send</button>}</div>
        </div>}
      </div>
    </>
  );
}
