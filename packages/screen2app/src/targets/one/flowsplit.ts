// Splits the generated flow test into as many files as needed so each stays within the line cap.
// Generic: cuts only between `test(` blocks, repeats the shared head in every file, keeps order.
// Names: tests/flow.one.test.ts, tests/flow.2.one.test.ts, tests/flow.3.one.test.ts, ...
export const MAX_FLOW_LINES = 100;

export const flowFileName = (i: number): string => (i === 0 ? "tests/flow.one.test.ts" : `tests/flow.${i + 1}.one.test.ts`);

export function splitFlow(text: string, max = MAX_FLOW_LINES): string[] {
  const lines = text.split("\n");
  if (lines.length <= max) return [text];
  const first = lines.findIndex((l) => l.startsWith("test("));
  const head = lines.slice(0, first - 1); // everything before the blank line that precedes the first test
  const blocks: string[][] = [];
  for (let i = first - 1; i < lines.length; i++) {
    if (lines[i + 1]?.startsWith("test(") && lines[i] === "") blocks.push([]);
    blocks[blocks.length - 1].push(lines[i]);
  }
  const files: string[][] = [];
  for (const b of blocks) {
    const cur = files[files.length - 1];
    if (cur && cur.length + b.length <= max) cur.push(...b);
    else {
      if (head.length + b.length > max) throw new Error(`flow test block of ${b.length} lines cannot fit in ${max}`);
      files.push([...head, ...b]);
    }
  }
  return files.map((f) => f.join("\n"));
}
