// Cursor pages from the mock backend through the resilience client: first/next/last, empty, inserts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeCursor } from "../packages/pagination/mockBackend.ts";
import { createPager } from "../packages/pagination/pager.ts";
import { httpFetchPage } from "../packages/pagination/http.ts";
import { drive } from "./helpers/fakes.ts";
import { labels, rows, setup, type Row } from "./helpers/paging.ts";

test("first, next and last page: limit and opaque cursor sent, stops at a null cursor", async () => {
  const { pager, requests, load } = setup(rows(5));
  await load();
  assert.deepEqual(labels(pager.getState()), ["row 0", "row 1"]);
  assert.equal(requests[0].searchParams.get("limit"), "2");
  assert.equal(requests[0].searchParams.get("cursor"), null);
  assert.equal(decodeCursor(pager.getState().cursor!), "0010", "cursor encodes the last key");
  await load();
  await load();
  const s = pager.getState();
  assert.deepEqual(labels(s), ["row 0", "row 1", "row 2", "row 3", "row 4"]);
  assert.equal(s.cursor, null);
  assert.equal(s.status, "done");
  await load();
  assert.equal(requests.length, 3, "no request after the last page");
});

test("empty list: one request, done, no items", async () => {
  const { pager, requests, load } = setup([]);
  await load();
  assert.deepEqual(pager.getState().items, []);
  assert.equal(pager.getState().status, "done");
  assert.equal(requests.length, 1);
});

test("items inserted between pages: no duplicates, no gaps", async () => {
  const { pager, backend, load } = setup(rows(4));
  await load(); // row 0, row 1 (cursor after 0010)
  backend.insert({ seq: "0005", label: "new before cursor" });
  backend.insert({ seq: "0025", label: "new after cursor" });
  await load();
  await load();
  const seen = labels(pager.getState());
  assert.deepEqual(seen, ["row 0", "row 1", "row 2", "new after cursor", "row 3"]);
  assert.equal(new Set(seen).size, seen.length, "no duplicates");
  for (const r of rows(4)) assert.ok(seen.includes(r.label), "no original row skipped");
});
