// Backend lists: seed data, a cursor endpoint on the mock backend, and the glue component that
// renders rows through usePaged + resilience/client (via net.ts).
import type { ListSource, Model } from "../../core/model.ts";
import { fileId, pascal } from "../../core/slug.ts";
import { header, lit } from "./jsx.ts";

export const listIdent = (l: ListSource) => (pascal(l.id).endsWith("List") ? pascal(l.id) : pascal(l.id) + "List");

function rowOf(r: ListSource["rows"][number]) {
  const to = r.action ? r.action.route ?? "back" : null;
  return { id: r.id, seq: r.seq, label: r.label, supporting: r.supporting, icon: r.icon, icon2: r.icon2, variant: r.variant, to, t: r.action ? r.action.transition : null, height: r.size2, noImage: r.noImage, src: r.src, fill: r.fill };
}

/** the options of every list backend: the +api.ts route and the native sample data share them */
export const BACKEND_OPTS = "{ key: (r) => r.seq, maxLimit: 50 }";

const ROW_TYPE = "export type Row = { id: string; seq: string; label: string; supporting: string | null; icon: string | null; icon2: string | null; variant: string; to: string | null; t: string | null; height: number | null; noImage: boolean; src: string | null; fill: string | null };";

const TEMPLATES = {
  listItem: `<ListItem key={r.id} part={r.id} label={r.label} supporting={r.supporting} icon={r.icon} icon2={r.icon2} pos={runPosOf(i, list.items.length)} onPress={r.to ? () => go(r.to as string, r.t ?? undefined) : undefined} />`,
  card: `<Card key={r.id} part={r.id} label={r.label} supporting={r.supporting} icon={r.icon} variant={r.variant} height={r.height ?? 223} noImage={r.noImage} src={r.src} fill={r.fill} onPress={r.to ? () => go(r.to as string, r.t ?? undefined) : undefined} />`,
};

export function emitList(model: Model, l: ListSource, pageSize: number, labels: Record<string, string>, flow = false, served = false): Map<string, string> {
  const id = fileId(l.id);
  const name = listIdent(l);
  const comp = l.itemKind === "card" ? "Card" : "ListItem";
  const text = ["loading", "error", "retry", "more", "empty", "paused"].map((k) => `${k}: ${lit(labels[k])}`).join(", ");
  const files = new Map<string, string>();
  files.set(`data/${id}.ts`, [
    header(`seed rows of list ${lit(l.id)} on screen ${lit(l.screenId)}, served by the mock backend`, model.title),
    ROW_TYPE, "", "export const rows: Row[] = [", ...l.rows.map((r) => `  ${JSON.stringify(rowOf(r))},`), "];",
  ].join("\n"));
  files.set(`routes/api/lists/${id}+api.ts`, [
    header(`cursor-paged endpoint for list ${lit(l.id)}`, model.title),
    `import { createAPIRoute } from "one";`,
    `import { createMockBackend } from "../../../pagination/mockBackend.ts";`,
    `import { rows } from "../../../data/${id}.ts";`, "",
    `const backend = createMockBackend(rows, ${BACKEND_OPTS});`, "",
    "export const GET = createAPIRoute((request) => {",
    "  const r = backend.serve(new URL(request.url));",
    "  return Response.json(r.body, { status: r.status });", "});",
  ].join("\n"));
  files.set(`lists/${name}.tsx`, [
    header(`list ${lit(l.id)}: rows load page by page (cursor) through resilience/client.ts`, model.title),
    `import { useMemo } from "react";`, `import { useSearchParams } from "one";`,
    `import { httpFetchPage } from "../pagination/http.ts";`, `import { usePaged } from "../pagination/usePaged.ts";`,
    `import { client, useBreaker } from "../net.ts";`, `import type { Row } from "../data/${id}.ts";`,
    `import { Feed } from "../ui/Feed.tsx";`, `import { ListScroll } from "../ui/ListScroll.tsx";`, `import { ${comp} } from "../ui/${comp}.tsx";`,
    ...(comp === "ListItem" ? [`import { runPosOf } from "../ui/kit.ts";`] : []), "",
    `const text = { ${text} };`, "",
    ...(served ? [`import { useServerList } from "../ui/ServerLists.tsx";`, ""] : []),
    flow ? `export function ${name}({ go, gridClass }: { go: (to: string, t?: string) => void; gridClass?: string }) {` : `${served ? "" : "export "}function ${served ? "Paged" : ""}${name}({ go }: { go: (to: string, t?: string) => void }) {`,
    `  const fault = useSearchParams().get("fault");`,
    `  const fetchPage = useMemo(() => httpFetchPage<Row>(client.getJson, ${lit(`/api/lists/${id}`)}, fault ? { fault } : {}), [fault]);`,
    `  const list = usePaged({ fetchPage, limit: ${pageSize}, key: (r: Row) => r.seq });`,
    "  const breaker = useBreaker();",
    "  return (",
    `    <ListScroll>`,
    `    <Feed id=${lit(l.id)} status={list.status} hasMore={list.hasMore} count={list.items.length} breaker={breaker} columns={${l.columns}}${flow ? " gridClass={gridClass}" : ""} text={text} onMore={list.loadMore} onRetry={list.retry}>`,
    `      {list.items.map((${l.itemKind === "card" ? "r" : "r, i"}) => ${TEMPLATES[l.itemKind]})}`,
    "    </Feed>", "    </ListScroll>", "  );", "}",
    ...(served ? ["", "/** the rows the server drew, when the web route gave them; else the paged list (a phone or desktop app has no server) */",
      `export function ${name}({ go }: { go: (to: string, t?: string) => void }) {`, `  const served = useServerList(${lit(l.id)});`, `  return served ?? <Paged${name} go={go} />;`, "}"] : []),
  ].join("\n"));
  return files;
}
