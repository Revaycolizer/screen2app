import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultAndroidId, JAVA_WORDS, validateAndroidId, validateAppName } from "../packages/screen2app/src/targets/one/native/ids.ts";

test("valid Android ids pass", () => {
  for (const id of ["dev.screen2app.pantry", "a.b", "a_b.c1", "com.Example.app"]) assert.equal(validateAndroidId(id), null, id);
});

test("invalid Android ids name the problem", () => {
  const bad = ["pantry", "", "a..b", ".a.b", "a.b.", "1a.b", "a.1b", "_a.b", "a.b-c", "a.b c", "a.é", `a.${"b".repeat(199)}`];
  for (const id of bad) assert.match(validateAndroidId(id) ?? "", /./, JSON.stringify(id));
  assert.match(validateAndroidId("pantry") ?? "", /two segments/);
});

test("every Java keyword or literal as a segment is rejected", () => {
  assert.equal(JAVA_WORDS.size, 54);
  for (const w of JAVA_WORDS) {
    assert.match(validateAndroidId(`a.${w}`) ?? "", /reserved/, w);
    assert.match(validateAndroidId(`${w}.a`) ?? "", /reserved/, w);
  }
});

test("default ids are derived from the title and always valid", () => {
  const want: Record<string, string> = { Pantry: "dev.screen2app.pantry", "My Fridge!": "dev.screen2app.myfridge", "2go": "dev.screen2app.app2go", Class: "dev.screen2app.classapp" };
  for (const [t, id] of Object.entries(want)) assert.equal(defaultAndroidId(t), id);
  for (const t of ["", "!!!", "日本", "a".repeat(300)]) assert.equal(validateAndroidId(defaultAndroidId(t)), null, t);
});

test("app names", () => {
  assert.equal(validateAppName("Pantry"), null);
  assert.equal(validateAppName("Pantry Pro 2"), null);
  for (const n of ["", "   ", "x".repeat(51), "A&B", "It's", "a\nb", "a<b", 'a"b', "a\\b"]) assert.match(validateAppName(n) ?? "", /./, JSON.stringify(n));
});
