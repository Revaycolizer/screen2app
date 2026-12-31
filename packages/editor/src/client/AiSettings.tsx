import { useState } from "react";
import { checkBaseUrl, PRESETS, type Wire } from "../ai/providers.ts";
import type { Ai } from "./useAi.ts";

type Msg = { ok: boolean; text: string } | null;

/** the provider form: the key is typed here, sent once, and never shown again */
export function AiSettings({ ai, onClose }: { ai: Ai; onClose: () => void }) {
  const cur = ai.settings;
  const first = PRESETS.find((p) => p.id === cur?.provider) ?? PRESETS[0];
  const [provider, setProvider] = useState(first.id);
  const [wire, setWire] = useState<Wire>(cur?.wire ?? first.wire);
  const [baseUrl, setBaseUrl] = useState(cur?.baseUrl ?? first.baseUrl);
  const [model, setModel] = useState(cur?.model ?? "");
  const [key, setKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const preset = PRESETS.find((p) => p.id === provider) ?? PRESETS[0];
  const addr = checkBaseUrl(baseUrl);
  const kept = !!cur?.hasKey && addr.ok && new URL(addr.url).origin === new URL(cur.baseUrl).origin;
  const host = addr.ok ? new URL(addr.url).host : "the provider";
  const draft = (more: object = {}) => ({ provider, wire, baseUrl, model, key: key || undefined, ...more });
  const run = async (f: () => Promise<{ ok: boolean; body: any }>, done: (b: any) => Msg | void) => {
    setBusy(true);
    const r = await f();
    setBusy(false);
    setMsg(r.ok ? done(r.body) ?? null : { ok: false, text: r.body.error ?? "failed" });
  };
  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
    setProvider(id); setWire(p.wire); setBaseUrl(p.baseUrl); setModel(""); setModels([]); setMsg(null); setKey("");
  };
  const load = () => run(() => ai.models(draft()), (b) => (setModels(b.models), { ok: true, text: `Connected: ${b.models.length} models found.` }));
  const save = () => run(() => ai.save(draft()), () => (setKey(""), onClose()));
  const forget = () => run(() => ai.save(draft({ key: undefined, clearKey: true })), () => ({ ok: true, text: "The saved key was removed." }));
  return (
    <div className="scrim" onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="dialog" role="dialog" aria-label="AI provider" onClick={(e) => e.stopPropagation()}>
        <h2>AI provider</h2>
        <label className="field"><span>Provider</span><select value={provider} onChange={(e) => pick(e.target.value)}>{PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        {provider === "custom" && <label className="field"><span>Protocol</span><select value={wire} onChange={(e) => setWire(e.target.value as Wire)}><option value="openai">OpenAI-compatible</option><option value="anthropic">Anthropic</option></select></label>}
        <label className="field"><span>Base URL</span><input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.example.com/v1" spellCheck={false} />{!addr.ok && baseUrl && <small className="bad">{addr.error}</small>}</label>
        <label className="field"><span>API key{preset.needsKey ? "" : " (not needed here)"}</span>
          <input type="password" autoComplete="new-password" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder={kept ? "Saved. Type a new key to replace it" : "Paste your key"} /></label>
        {kept && <button className="linkish" onClick={forget}>Remove the saved key</button>}
        <label className="field"><span>Model</span><input list="ai-models" value={model} onChange={(e) => setModel(e.target.value)} placeholder="Test the connection to list models, or type one" spellCheck={false} /><datalist id="ai-models">{models.map((m) => <option key={m} value={m} />)}</datalist></label>
        {msg && <p className={msg.ok ? "result ok" : "result bad"}>{msg.text}</p>}
        <p className="muted fine">Your key is saved only in a file on this computer that only you can read. It is sent to {host} and nowhere else, and it is never shown again or put in your design or exports. When you ask the AI, your request and this design are sent to {host}.</p>
        <div className="buttons"><button onClick={load} disabled={busy || !addr.ok || (preset.needsKey && !key && !kept)}>Test connection</button><span className="grow" /><button onClick={onClose}>Cancel</button><button className="primary" onClick={save} disabled={busy || !addr.ok || !model.trim()}>Save</button></div>
      </div>
    </div>
  );
}
