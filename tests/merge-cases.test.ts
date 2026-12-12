// Regenerate scenarios on pantry: hand edit + design edit, merged by part id (cases A to C and more).
import { test } from "node:test";
import assert from "node:assert/strict";
import { getMergeAdapter } from "../packages/screen2app/src/index.ts";
import { mergeText } from "../packages/screen2app/src/merge/index.ts";
import { count, edit, group, read, scenario, SCREEN, type Doc } from "./helpers/regen.ts";

const adapter = getMergeAdapter("one");
const run = (s: ReturnType<typeof scenario>) => {
  const [b, o, t] = [s.base, s.ours, s.theirs].map((d) => read(d));
  return mergeText(b, o, t, adapter, SCREEN);
};
const btns = (doc: Doc) => group(doc, "g-detail-btns");
const hand = (s: string) => count(s, "// hand-added");

test("A (a conflict in the first merge design): design edits the neighbouring button, merges clean", () => {
  const r = run(scenario({ design: (d) => (btns(d).items[1].label = "Change") }));
  assert.equal(r.conflicts, 0);
  assert.equal([count(r.text, 'label="Use one now"'), count(r.text, 'label="Change"'), hand(r.text)].join(), "1,1,1");
});

test("B: design edits the same button label as the hand edit: one conflict, hand line outside", () => {
  const r = run(scenario({ design: (d) => (btns(d).items[0].label = "Take one") }));
  const block = /<<<<<<< ours\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> theirs/.exec(r.text)!;
  assert.equal(r.conflicts, 1);
  assert.match(block[1], /Use one now/);
  assert.match(block[2], /Take one/);
  assert.equal(hand(block[0]), 0);
  assert.equal(hand(r.text), 1);
});

test("C: design deletes the dialog: clean, hand edit kept", () => {
  const r = run(scenario({ design: (d) => (d.groups = d.groups.filter((g) => g.id !== "g-detail-dialog")) }));
  assert.equal(r.conflicts, 0);
  assert.equal(count(r.text, "detail-dialog"), 0);
  assert.equal([count(r.text, "Use one now"), hand(r.text)].join(), "1,1");
});

test("neighbouring (more): design edits a chip and the stock text, hand edit on a button", () => {
  const r = run(scenario({ design: (d) => {
    group(d, "g-detail-chips").items[1].label = "No dairy";
    group(d, "g-detail-text").items[0].label = "3 cartons left";
  } }));
  assert.equal(r.conflicts, 0);
  assert.equal([count(r.text, "No dairy"), count(r.text, "3 cartons left"), count(r.text, "Use one now")].join(), "1,1,1");
});

test("reordered: design swaps the buttons, theirs order wins, hand edit kept", () => {
  const r = run(scenario({ design: (d) => btns(d).items.reverse() }));
  assert.equal(r.conflicts, 0);
  assert.ok(r.text.indexOf('part="btn-edit"') < r.text.indexOf('part="btn-use"'));
  assert.equal(count(r.text, "Use one now"), 1);
});

test("A1: the design deletes a hand-edited part: one conflict, ours kept, theirs side empty", () => {
  const s = scenario({ design: (d) => (d.groups = d.groups.filter((g) => g.id !== "g-detail-dialog")), hand: (o) => edit(o, SCREEN, (x) => x.replace('label="Running low"', 'label="Low!"')) });
  const r = run(s);
  assert.equal(r.conflicts, 1);
  assert.match(r.text, /<<<<<<< ours\n[\s\S]*label="Low!"[\s\S]*\n=======\n>>>>>>> theirs\n/);
  assert.equal(count(r.text, 'label="Running low"'), 0);
  assert.equal(hand(r.text), 1);
});

test("added: the design adds a third button, hand edit and a hand-added chip survive", () => {
  const s = scenario({
    design: (d) => btns(d).items.push({ id: "btn-more", kind: "button", label: "More", icon: "add", variant: "text", size: 100 }),
    hand: (o) => edit(o, SCREEN, (x) => x.replace(/^( +<Chip part="chip-bf".*\n)/m, '$1        <Chip part="chip-x" label="X" variant="filled" />\n')),
  });
  const r = run(s);
  assert.equal(r.conflicts, 0);
  assert.equal([count(r.text, 'part="btn-more"'), count(r.text, 'part="chip-x"'), count(r.text, "Use one now")].join(), "1,1,1");
});
