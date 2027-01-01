// A design with a component of the designer's own (Rating), and the files that component is made of.
import { generate } from "../../packages/screen2app/src/index.ts";
import { pantry } from "./flow.ts";

export const RATING = { props: { stars: { type: "number", default: 5 }, title: { type: "text", default: "Rate it" }, tint: { type: "color" }, readonly: { type: "boolean" }, mode: { type: "choice", options: ["star", "heart"], default: "star" } }, size: { w: 200, h: 48 } };
export const SRC = { "components/Rating.tsx": 'import { Stars } from "./Stars.tsx";\nexport function Rating(p: { stars?: number }) { return <Stars n={p.stars ?? 0} />; }\n', "components/Stars.tsx": "export const Stars = (p: { n: number }) => <b>{p.n}</b>;\n" };
export const design = (props: Record<string, unknown> = { stars: 4 }, extra: Record<string, unknown> = {}) => {
  const d = pantry() as Record<string, unknown> & ReturnType<typeof pantry>;
  const f = d.frames.find((x) => x.id === "add") as { x: number; y: number };
  d.components = { Rating: RATING };
  d.groups.push({ id: "g-r", x: f.x + 16, y: f.y + 400, axis: "y", items: [{ id: "r1", kind: "custom:Rating", label: "", props, ...extra }] });
  return d;
};
export const gen = (d: unknown, files: Record<string, string> = SRC) => generate(d as never, { target: "one", pageSize: 2, extra: { components: files } });
export const screen = (f: Map<string, string>) => [...f].filter(([k]) => k.startsWith("screens/")).map(([, v]) => v).join("\n");
