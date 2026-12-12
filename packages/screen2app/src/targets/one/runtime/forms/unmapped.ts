// Errors that belong to no field of this form: a cross-field ($form) issue without a path, or a 422 that names
// a part this screen does not have. They cannot sit under a field, so the form shows them in one alert.
import type { Errors } from "../validation/index.ts";

/** the messages (in key order) of every error whose key is not one of `fields` */
export const unmapped = (fields: string[], errors: Errors): string[] =>
  Object.keys(errors).filter((k) => !fields.includes(k)).map((k) => errors[k]);
