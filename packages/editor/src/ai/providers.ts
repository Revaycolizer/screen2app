export type Wire = "openai" | "anthropic";
export const WIRES: Wire[] = ["openai", "anthropic"];

/** a provider the editor can talk to: most speak the OpenAI chat format, Anthropic has its own */
export type Preset = { id: string; name: string; wire: Wire; baseUrl: string; needsKey: boolean };

export const PRESETS: Preset[] = [
  { id: "openai", name: "OpenAI", wire: "openai", baseUrl: "https://api.openai.com/v1", needsKey: true },
  { id: "anthropic", name: "Anthropic", wire: "anthropic", baseUrl: "https://api.anthropic.com/v1", needsKey: true },
  { id: "mistral", name: "Mistral", wire: "openai", baseUrl: "https://api.mistral.ai/v1", needsKey: true },
  { id: "gemini", name: "Google Gemini", wire: "openai", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", needsKey: true },
  { id: "openrouter", name: "OpenRouter", wire: "openai", baseUrl: "https://openrouter.ai/api/v1", needsKey: true },
  { id: "groq", name: "Groq", wire: "openai", baseUrl: "https://api.groq.com/openai/v1", needsKey: true },
  { id: "deepseek", name: "DeepSeek", wire: "openai", baseUrl: "https://api.deepseek.com/v1", needsKey: true },
  { id: "ollama", name: "Ollama (this computer)", wire: "openai", baseUrl: "http://localhost:11434/v1", needsKey: false },
  { id: "custom", name: "Other (your own address)", wire: "openai", baseUrl: "", needsKey: true },
];

/** what the editor may know about the saved settings: never the key itself */
export type PublicSettings = { provider: string; wire: Wire; baseUrl: string; model: string; hasKey: boolean };

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * A base URL the key may be sent to: https, or http only on this computer. No login in the address, no query,
 * no fragment, so nothing secret can ride in the URL and nothing is hidden in it.
 */
export function checkBaseUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return { ok: false, error: "that is not a web address (start with https://)" }; }
  if (u.protocol !== "https:" && !(u.protocol === "http:" && LOOPBACK.has(u.hostname))) return { ok: false, error: "use https:// (http:// is only allowed for this computer)" };
  if (u.username || u.password) return { ok: false, error: "do not put a name or password in the address" };
  if (u.search || u.hash) return { ok: false, error: "the address must not have a ? or # part" };
  return { ok: true, url: u.origin + u.pathname.replace(/\/+$/, "") };
}
