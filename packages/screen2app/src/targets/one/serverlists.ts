// Lists drawn on the server (a screen's `renderLists: "server"`): the rows as a server component per list, and a web-only route
// variant whose loader renders them. The route variant is `routes/<route>.web.tsx`: a phone or desktop app never sees it and keeps
// the paged list, because a list asks for served rows and draws its own when it gets none.
import type { ListSource, Model } from "../../core/model.ts";
import { SERVER_ROWS } from "../../core/listrender.ts";
import { fileId } from "../../core/slug.ts";
import { header, lit } from "./jsx.ts";
import { listIdent } from "./lists.ts";
import { routeFile } from "./project.ts";

export const SERVER_UI = ["ui/ListItemStatic.tsx", "ui/StaticFeed.tsx", "ui/ServerLists.tsx"];
export const serverListsOf = (m: Model, screenId: string): ListSource[] => (m.screens.find((s) => s.id === screenId)?.serverLists ? m.lists.filter((l) => l.screenId === screenId) : []);
export const hasServerLists = (m: Model): boolean => m.lists.some((l) => serverListsOf(m, l.screenId).includes(l));
export const rowsIdent = (l: ListSource) => `${listIdent(l)}Rows`;

const ROW = {
  listItem: "<Linked key={r.id} to={r.to}><ListItemStatic part={r.id} label={r.label} supporting={r.supporting} icon={r.icon} icon2={r.icon2} pos={runPosOf(i, page.length)} /></Linked>",
  card: "<Linked key={r.id} to={r.to}><Card part={r.id} label={r.label} supporting={r.supporting} icon={r.icon} variant={r.variant} height={r.height ?? 223} noImage={r.noImage} src={r.src} fill={r.fill} /></Linked>",
};

function rows(m: Model, l: ListSource, labels: Record<string, string>): string {
  const id = fileId(l.id), card = l.itemKind === "card";
  return [
    header(`server rows of list ${lit(l.id)}: drawn on the server, no JavaScript goes to the browser`, m.title),
    `import { rows } from "../data/${id}.ts";`, `import { Linked, StaticFeed } from "../ui/StaticFeed.tsx";`,
    card ? `import { Card } from "../ui/Card.tsx";` : `import { ListItemStatic } from "../ui/ListItemStatic.tsx";`,
    ...(card ? [] : [`import { runPosOf } from "../ui/kit.ts";`]), "",
    `/** the first ${SERVER_ROWS} rows; read them from your own database or service here */`,
    `export async function ${rowsIdent(l)}() {`, `  const page = rows.slice(0, ${SERVER_ROWS});`, "  return (",
    `    <StaticFeed id=${lit(l.id)} columns={${l.columns}} count={page.length} empty=${lit(labels.empty ?? "Nothing here yet.")}>`,
    `      {page.map((${card ? "r" : "r, i"}) => ${ROW[l.itemKind]})}`,
    "    </StaticFeed>", "  );", "}",
  ].join("\n");
}

export function emitServerLists(m: Model, labels: Record<string, string>): Map<string, string> {
  const f = new Map<string, string>();
  for (const s of m.screens.filter((x) => x.serverLists)) {
    const ls = serverListsOf(m, s.id);
    if (ls.length === 0) continue;
    for (const l of ls) f.set(`lists/${listIdent(l)}Rows.tsx`, rows(m, l, labels));
    f.set(routeFile(s, m.renderMode).replace(/\.tsx$/, ".web.tsx"), [
      header(`route ${s.route} on the web: a loader draws the lists of screen ${lit(s.id)} on the server`, m.title),
      `import { renderJSX, useLoader } from "one";`, `import { ServerLists } from "../ui/ServerLists.tsx";`, `import Screen from "../screens/${s.ident}.tsx";`,
      ...ls.map((l) => `import { ${rowsIdent(l)} } from "../lists/${listIdent(l)}Rows.tsx";`), "",
      "export async function loader() {", "  return {", "    lists: {",
      ...ls.map((l) => `      ${lit(l.id)}: await renderJSX(<${rowsIdent(l)} />),`), "    },", "  };", "}", "",
      "export default function Route() {", "  const { lists } = useLoader(loader);", "  return <ServerLists value={lists}><Screen /></ServerLists>;", "}",
    ].join("\n"));
  }
  return f;
}

export function serverListWarnings(m: Model): string[] {
  return m.screens.filter((s) => s.serverLists).flatMap((s) => {
    const ls = serverListsOf(m, s.id);
    if (ls.length === 0) return [`screen "${s.id}": renderLists is "server" but the screen has no list, so nothing is drawn on the server`];
    return ls.filter((l) => l.rows.length > SERVER_ROWS).map((l) => `list "${l.id}" has ${l.rows.length} rows: drawn on the server it shows the first ${SERVER_ROWS} and has no "load more"`);
  });
}
