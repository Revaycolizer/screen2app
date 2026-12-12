// The one interface generated forms call: validate(values) -> { ok, errors }, sync or async.
export type Values = Record<string, unknown>;
export type Errors = Record<string, string>;
export type Result = { ok: boolean; errors: Errors };
export interface Validator {
  validate(values: Values): Result | Promise<Result>;
}

/** builds a Result whose `ok` is true iff there are no errors */
export const toResult = (errors: Errors, ok = Object.keys(errors).length === 0): Result => ({ ok, errors: { ...errors } }); // spread: plain object, own data property even for "__proto__"

/** errors map safe for any key (`__proto__`, `toString`): no prototype, so assignment makes an own data property */
export const newErrors = (): Errors => Object.create(null);

/** runs any validator and always returns a Promise<Result>; a throwing validator rejects (never a silent ok) */
export async function check(v: Validator, values: Values): Promise<Result> {
  const r = await v.validate(values);
  return toResult({ ...r.errors }, r.ok && Object.keys(r.errors).length === 0);
}
