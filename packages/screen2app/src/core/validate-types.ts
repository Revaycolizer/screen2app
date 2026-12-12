// A textField's `x-validate` (design JSON): builtin rules or a named Standard Schema. Checked here, at parse time.
export const KEYWORDS = ["required", "type", "minLength", "maxLength", "minimum", "maximum", "pattern", "format", "enum", "messages", "server"] as const;
export type BuiltinRules = {
  required?: boolean;
  type?: "number" | "integer" | "string";
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  format?: "date";
  enum?: unknown[];
  messages?: Record<string, string>;
  server?: Omit<BuiltinRules, "server">;
};
/** `examples` (optional): sample inputs for the generated flow tests, since a schema name hides its rules */
export type SchemaExamples = { valid?: string; invalid?: string[] };
export type SchemaRef = { schema: string; serverSchema?: string; examples?: SchemaExamples };
export type PartValidate = BuiltinRules | SchemaRef;

export const isSchemaRef = (v: PartValidate): v is SchemaRef => "schema" in v;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const NUM = ["minLength", "maxLength", "minimum", "maximum"];

function regexBad(p: unknown): boolean {
  try { new RegExp(String(p)); return typeof p !== "string"; } catch { return true; }
}

const UNBOUNDED = "(?:[+*]|\\{\\d+,\\d*\\})";
const NESTED = new RegExp(`\\((?:[^()\\\\]|\\\\.)*${UNBOUNDED}(?:[^()\\\\]|\\\\.)*\\)${UNBOUNDED}`);
/** a group that repeats without bound inside a repeat, like (a+)+ : backtracks exponentially on the request body */
export const nestedQuantifier = (p: string): boolean => NESTED.test(p.replace(/\[(?:\\.|[^\]\\])*\]/g, "x"));

const UNSAFE_ID = /^(?:__proto__|constructor|prototype)$/;

/** problems of one rules object (`where` prefixes the keyword path); nested = inside `server` */
function rulesProblems(r: Record<string, unknown>, where: string, nested: boolean): string[] {
  const out: string[] = [];
  for (const k of Object.keys(r)) {
    if (!(KEYWORDS as readonly string[]).includes(k) || (nested && k === "server")) out.push(`unknown keyword "${where}${k}"`);
  }
  const bad = (k: string, why: string) => r[k] !== undefined && out.push(`${where}${k} ${why}`);
  if (r.required !== undefined && typeof r.required !== "boolean") bad("required", "must be true or false");
  if (r.type !== undefined && !["number", "integer", "string"].includes(String(r.type))) bad("type", 'must be "number", "integer" or "string"');
  for (const k of NUM) if (r[k] !== undefined && !(typeof r[k] === "number" && Number.isFinite(r[k]))) bad(k, "must be a number");
  if (r.pattern !== undefined && regexBad(r.pattern)) bad("pattern", "must be a valid regular expression string");
  else if (typeof r.pattern === "string" && nestedQuantifier(r.pattern)) bad("pattern", "has a nested quantifier like (a+)+ that can run for minutes on a long input: rewrite it without a repeated repeat");
  if (r.format !== undefined && r.format !== "date") bad("format", 'must be "date"');
  if (r.enum !== undefined && !Array.isArray(r.enum)) bad("enum", "must be an array");
  if (r.messages !== undefined && !(isObj(r.messages) && Object.values(r.messages).every((m) => typeof m === "string"))) bad("messages", "must map keywords to text");
  if (isObj(r.server)) out.push(...rulesProblems(r.server, "server.", true));
  else if (r.server !== undefined) bad("server", "must be an object");
  return out;
}

/** normalises the raw `x-validate` of an item; undefined when absent; throws a design error naming the part id */
export function validateOf(id: string, kind: string, raw: unknown): PartValidate | undefined {
  if (raw === undefined) return undefined;
  const fail = (why: string): never => { throw new Error(`invalid design:\n  - x-validate on ${id}: ${why}`); };
  if (UNSAFE_ID.test(id)) fail(`the part id "${id}" is reserved (it would make the validator pass everything): rename the part`);
  if (kind !== "textField") fail("only a textField can be validated");
  if (!isObj(raw)) return fail("must be an object");
  if (raw.schema === undefined && raw.serverSchema === undefined) {
    const p = rulesProblems(raw, "", false);
    return p.length ? fail(p.join("; ")) : (raw as BuiltinRules);
  }
  const extra = Object.keys(raw).filter((k) => !["schema", "serverSchema", "examples"].includes(k));
  if (extra.length) fail(`unknown keyword "${extra[0]}" (a schema name cannot be mixed with builtin rules)`);
  if (typeof raw.schema !== "string" || raw.schema === "") fail("schema must be a non-empty name");
  if (raw.serverSchema !== undefined && typeof raw.serverSchema !== "string") fail("serverSchema must be a name");
  const ex = raw.examples;
  if (ex !== undefined && !(isObj(ex) && (ex.valid === undefined || typeof ex.valid === "string") && (ex.invalid === undefined || (Array.isArray(ex.invalid) && ex.invalid.every((x) => typeof x === "string")))))
    fail("examples must be { valid?: text, invalid?: text[] }");
  return raw as SchemaRef;
}
