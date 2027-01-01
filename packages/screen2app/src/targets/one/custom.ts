// The designer's own components: the `components/` folder is copied into the app, and each part of one imports its file.
import { componentFile, customName } from "../../core/components.ts";
import type { Model, Part } from "../../core/model.ts";
import type { Props } from "./parts.ts";

/** every component name the design uses */
export const usedComponents = (model: Model): string[] => model.kinds.flatMap((k) => customName(k) ?? []);

/** path -> text of what the caller read from `components/` (the command line reads the folder beside the design) */
const provided = (extra: Record<string, unknown>): Record<string, string> => (extra.components as Record<string, string> | undefined) ?? {};

const exportsName = (src: string, n: string) => new RegExp(`export\\s+(?:async\\s+)?(?:function|const|class|let|var)\\s+${n}\\b|export\\s*\\{[^}]*\\b${n}\\b[^}]*\\}`).test(src);

/** the folder's files for the app; throws, naming the fix, when a used component's file is missing or exports something else */
export function customFiles(model: Model, extra: Record<string, unknown>): Map<string, string> {
  const files = new Map<string, string>();
  const have = provided(extra);
  const bad: string[] = [];
  for (const n of usedComponents(model)) {
    const f = componentFile(n);
    if (!(f in have)) bad.push(`component "${n}": ${f} was not found beside the design`);
    else if (!exportsName(have[f], n)) bad.push(`component "${n}": ${f} must export a component named ${n} (export function ${n}(props) {...})`);
  }
  if (bad.length) throw new Error(`invalid design:\n  - ${bad.join("\n  - ")}`);
  if (usedComponents(model).length) for (const [k, v] of Object.entries(have)) files.set(k, v);
  return files;
}

/** browser-only names in a file that also runs on Android and Linux: advice, since one inside an effect is fine */
export function customWarnings(model: Model, extra: Record<string, unknown>): string[] {
  const have = provided(extra);
  return usedComponents(model).flatMap((n) => {
    const f = componentFile(n);
    const hit = /\b(window|document|localStorage|sessionStorage|navigator)\./.exec(have[f] ?? "");
    return hit ? [`${f} uses ${hit[1]}, which is not there on Android and Linux: keep it inside an effect, or move it to ${n}.web.tsx`] : [];
  });
}

/** the element of a part of this kind: the component is imported as Custom<Name> so no built-in name can clash */
export function customEmit(p: Part): { component: string; file: string; props: Props } {
  const n = p.custom!.name;
  return { component: `Custom${n}`, file: `Custom:${n}`, props: Object.entries(p.custom!.props).map(([k, v]) => [k, v === false ? { code: "false" } : v]) }; // a built-in defaults to off, a component may default to on: write the false out
}
