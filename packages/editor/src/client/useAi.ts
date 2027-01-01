import { useCallback, useEffect, useState } from "react";
import type { PublicSettings } from "../ai/providers.ts";
import type { Design } from "../ops/types.ts";
import { post, apiUrl } from "./api.ts";

export type Draft = { provider: string; wire: string; baseUrl: string; model: string; key?: string; clearKey?: boolean };

/** the AI provider settings (the key can be sent to the server, never read back) and the call that asks the model */
export function useAi() {
  const [settings, setSettings] = useState<PublicSettings | null | undefined>(undefined);
  useEffect(() => {
    fetch(apiUrl("/api/ai/settings")).then((r) => r.json()).then((j) => setSettings(j.settings ?? null)).catch(() => setSettings(null));
  }, []);
  const save = useCallback(async (d: Draft) => {
    const r = await post("/api/ai/settings", "PUT", d);
    if (r.ok) setSettings(r.body.settings);
    return r;
  }, []);
  const models = useCallback((d: Omit<Draft, "model">) => post("/api/ai/models", "POST", d), []);
  const ask = useCallback((request: string, design: Design, signal: AbortSignal) => post("/api/ai/ask", "POST", { request, design }, signal), []);
  return { settings, save, models, ask };
}

export type Ai = ReturnType<typeof useAi>;
