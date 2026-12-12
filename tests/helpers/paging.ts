// Shared setup for pagination tests: mock backend behind the resilience client (fake clock).
import { createMockBackend } from "../../packages/pagination/mockBackend.ts";
import { createPager } from "../../packages/pagination/pager.ts";
import { httpFetchPage } from "../../packages/pagination/http.ts";
import { createClient } from "../../packages/resilience/client.ts";
import { FakeClock } from "../../packages/resilience/clock.ts";
import { drive } from "./fakes.ts";

export type Row = { seq: string; label: string };
export const rows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ seq: String(i * 10).padStart(4, "0"), label: "row " + i }));

export function setup(seed: Row[], limit = 2) {
  const backend = createMockBackend(seed, { key: (r) => r.seq, match: (r, q) => r.label.includes(q) });
  const clock = new FakeClock();
  const requests: URL[] = [];
  const fetch = async (url: string) => {
    const u = new URL(url, "http://mock.test");
    requests.push(u);
    const r = backend.serve(u);
    return new Response(JSON.stringify(r.body), { status: r.status });
  };
  const client = createClient({ fetch, clock, retry: { attempts: 2, random: () => 0 } });
  const pager = createPager<Row>({ fetchPage: httpFetchPage(client.getJson, "/api/rows"), limit, key: (r) => r.seq });
  const load = () => drive(clock, pager.loadMore());
  return { backend, pager, requests, load, clock, client };
}
export const labels = (s: { items: Row[] }) => s.items.map((r) => r.label);

