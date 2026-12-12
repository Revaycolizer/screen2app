import type { Errors } from "../../packages/validation/index.ts";
export declare const client: { request(url: string, init?: RequestInit): Promise<unknown> };
export declare const tap: { take(key: string): Errors | null };
