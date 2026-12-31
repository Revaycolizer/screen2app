import { parseDesign } from "../../../screen2app/src/core/parse.ts";
import type { Design } from "../ops/types.ts";
import { AiError, complete, type Cfg, type Msg } from "./ai-call.ts";
import { extractJson, fixMessage, SYSTEM, userMessage } from "./ai-prompt.ts";
import { isDesign } from "./files.ts";

const lines = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^invalid design:\n\s*- /, "").split(/\n\s*- /);

/** what is wrong with a reply, or an empty list if the generator accepts it */
function review(text: string, original: Design): { problems: string[]; design?: Design; summary?: string } {
  let v: any;
  try { v = extractJson(text); } catch (e) { return { problems: [`the reply was not valid JSON (${lines(e)[0]})`] }; }
  const next = v && typeof v === "object" && "design" in v ? v.design : v;
  if (!isDesign(next)) return { problems: ['the reply must be {"summary": ..., "design": {"frames": [...], "groups": [...]}}'] };
  const design = { ...original, ...next } as Design; // top-level fields the model dropped (theme, palette) stay as they were
  try { parseDesign(design); } catch (e) { return { problems: lines(e) }; }
  const said = typeof v.summary === "string" ? v.summary.trim().slice(0, 400) : "";
  return { problems: [], design, summary: said || "Updated the design." };
}

/** ask the model to change the design; one automatic second try if the generator rejects the first answer */
export async function askModel(cfg: Cfg, request: string, design: Design, signal?: AbortSignal): Promise<{ design: Design; summary: string }> {
  const messages: Msg[] = [{ role: "user", content: userMessage(request, design) }];
  let last: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await complete(cfg, SYSTEM, messages, signal);
    const r = review(text, design);
    if (r.design) return { design: r.design, summary: r.summary! };
    last = r.problems;
    messages.push({ role: "assistant", content: text }, { role: "user", content: fixMessage(last) });
  }
  throw new AiError("The model's answer could not be used, so nothing was changed.", last);
}
