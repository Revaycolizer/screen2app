export const send = (body: string, type: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": type + "; charset=utf-8", "cache-control": "no-store" } });
export const json = (body: unknown, status = 200) => send(JSON.stringify(body), "application/json", status);
export { problems } from "../ops/problems.ts";
const MAX = 4_000_000;

export async function body(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > MAX) throw new Error("request too large");
  const v = JSON.parse(text);
  return v && typeof v === "object" ? v : {};
}
