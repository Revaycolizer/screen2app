// Ask AI knows the container format: the rules it is sent describe it, a reply built from containers is used,
// and a reply with a bad tree is sent back once with the checker's own words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chat, editor, fake } from "./ai-fake.ts";
import { setBreakpoints, setNodeProp } from "../packages/editor/src/ops/flow-props.ts";
import { boxes, withBoxIds } from "../packages/editor/src/ops/flow.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow } from "./helpers/flow.ts";

const SECRET = "sk-tes...CRET";
const base = () => withBoxIds(withFlow() as unknown as Design);
const reply = (design: unknown) => chat(JSON.stringify({ summary: "Changed it.", design }));
const setup = async (answer: Parameters<typeof fake>[0]) => {
  const p = await fake(answer);
  const e = editor(base());
  await e.settings({ provider: "custom", wire: "openai", model: "m1", baseUrl: p.url, key: SECRET });
  return { p, e };
};
const ask = (e: ReturnType<typeof editor>, request: string) => e.call("POST", "/api/ai/ask", { request, design: base() });

test("the rules sent to the model describe containers, sizes and what a responsive screen does not have", async () => {
  const { p, e } = await setup(() => reply(base()));
  await ask(e, "make the list two columns on tablets");
  const rules: string = p.seen[0].body.messages[0].content;
  for (const word of ["root", "row", "column", "grid", "free", "breakpoints", "tablet", "desktop", "at:", "show", "maxWidth", "group", "part"]) assert.ok(rules.includes(word), `mentions ${word}`);
  assert.match(rules, /no Large layout/);
  assert.match(p.seen[0].body.messages[1].content, /"root"/, "the current tree is in the design it is sent");
  await p.close();
});

test("a reply that changes a container's settings per size, and the breakpoints, is used as it is", async () => {
  const d = base();
  const grid = [...boxes(d)].find(([, b]) => b.node.box === "row" && b.parent)![0];
  const next = setBreakpoints(setNodeProp(d, grid, "desktop", "gap", 64), { tablet: 700 });
  const { p, e } = await setup(() => reply(next));
  const out = JSON.parse(await (await ask(e, "more space on desktop, tablets from 700")).text());
  assert.deepEqual(out.design.breakpoints, { tablet: 700, desktop: 1024 });
  assert.equal((boxes(out.design).get(grid)!.node.at as Record<string, { gap: number }>).desktop.gap, 64);
  await p.close();
});

test("a tree that names a group that does not exist is sent back once with the reason, then the fix is used", async () => {
  const bad = base();
  (bad.frames.find((f) => f.id === "home")!.root as { children: unknown[] }).children.push({ group: "g-nowhere" });
  let n = 0;
  const { p, e } = await setup(() => reply(n++ === 0 ? bad : base()));
  const r = await ask(e, "add something");
  assert.equal(r.status, 200);
  assert.equal(p.seen.length, 2);
  assert.match(p.seen[1].body.messages.at(-1).content, /g-nowhere/);
  await p.close();
});
