// Pager states: failed page keeps its cursor, transient errors absorbed, in-flight dedupe, reset.
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeCursor } from "../packages/pagination/mockBackend.ts";
import { createPager } from "../packages/pagination/pager.ts";
import { httpFetchPage } from "../packages/pagination/http.ts";
import { drive } from "./helpers/fakes.ts";
import { labels, rows, setup, type Row } from "./helpers/paging.ts";

test("a failed page keeps its cursor; retry asks for the same page", async () => {
  const { backend, client, clock, requests } = setup(rows(5));
  // page 1 answers 503 twice: both client attempts fail, so the pager shows an error
  const fetchPage = httpFetchPage<Row>(client.getJson, "/api/rows", { fault: "t1:1:2" });
  const pager = createPager<Row>({ fetchPage, limit: 2, key: (r) => r.seq });
  await drive(clock, pager.loadMore());
  const cursor = pager.getState().cursor;
  await drive(clock, pager.loadMore());
  assert.equal(pager.getState().status, "error");
  assert.equal(pager.getState().cursor, cursor, "cursor unchanged after the failure");
  assert.deepEqual(labels(pager.getState()), ["row 0", "row 1"]);
  await drive(clock, pager.loadMore());
  assert.equal(pager.getState().status, "error", "loadMore does not skip past an error");
  await drive(clock, pager.retry());
  const last = requests[requests.length - 1];
  assert.equal(last.searchParams.get("cursor"), cursor, "retry re-sends the same cursor");
  assert.deepEqual(labels(pager.getState()), ["row 0", "row 1", "row 2", "row 3"]);
  assert.equal(backend.size(), 5);
});

test("one transient 503 is absorbed by the client retry; the pager never sees it", async () => {
  const { client, clock, requests } = setup(rows(3));
  const pager = createPager<Row>({ fetchPage: httpFetchPage(client.getJson, "/api/rows", { fault: "t2:0:1" }), limit: 2, key: (r) => r.seq });
  const states: string[] = [];
  pager.subscribe(() => states.push(pager.getState().status));
  await drive(clock, pager.loadMore());
  assert.deepEqual(states, ["loading", "idle"]);
  assert.equal(requests.length, 2);
});

test("duplicate in-flight requests are ignored; reset on query change", async () => {
  const { pager, requests, clock } = setup(rows(6));
  const a = pager.loadMore();
  const b = pager.loadMore();
  assert.equal(a, b, "same promise while in flight");
  assert.equal(pager.getState().status, "loading");
  await drive(clock, a);
  assert.equal(requests.length, 1);
  pager.reset("row 5");
  assert.deepEqual(pager.getState().items, []);
  await drive(clock, pager.loadMore());
  assert.deepEqual(labels(pager.getState()), ["row 5"]);
  assert.equal(requests[1].searchParams.get("q"), "row 5");
  assert.equal(requests[1].searchParams.get("cursor"), null);
});
