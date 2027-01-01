import { ANY, MAX_ORIGINS, serverOf } from "../ops/server.ts";
import type { Design } from "../ops/types.ts";
import { Draft } from "./Draft.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** what the app's server sends: security headers on every answer, and which other websites may call its API */
export function ServerSection({ design, act }: { design: Design; act: Actions }) {
  const b = serverOf(design);
  const any = b.cors?.[0] === ANY;
  return (
    <div className="insp-sec"><h3>Server</h3>
      <p className="insp-note">Sent by <code>one serve</code>. A static build, plain files on a host, and the phone app do not send them.</p>
      <label className="check"><input type="checkbox" aria-label="Security headers" checked={!!b.securityHeaders} onChange={(e) => act.setSecurityHeaders(e.target.checked)} />Security headers on every page and API answer</label>
      <label className="check"><input type="checkbox" aria-label="Any website may call the API" checked={any} onChange={(e) => act.setAnySite(e.target.checked)} />Any website may call the API</label>
      {!any && (b.cors ?? []).map((o, i) => (
        <div className="entry body" key={o}>
          <Draft label={`Website ${i + 1}`} value={o} onCommit={(v) => act.setOrigin(i, v)} />
          <button className="ib" aria-label={`Remove ${o}`} onClick={() => act.removeOrigin(i)}><Icon name="trash" /></button>
        </div>
      ))}
      {!any && (b.cors?.length ?? 0) < MAX_ORIGINS && <Draft label="Add a website" placeholder="https://app.example.com" value="" onCommit={(v) => act.addOrigin(v)} />}
    </div>
  );
}
