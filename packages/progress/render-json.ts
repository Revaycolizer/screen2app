// JSON mode: one event per line (newline-delimited JSON), the whole stream is the API for a UI.
// `quiet` is ignored on purpose: a consumer decides what to show.
import type { Out } from "./format.ts";
import type { Event } from "./types.ts";

export const renderJson = (stream: Out) => (e: Event) => void stream.write(JSON.stringify(e) + "\n");
