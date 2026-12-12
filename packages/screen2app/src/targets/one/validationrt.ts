// What a validated app carries besides validation/config.ts: the validation package (copied as validation/)
// and the form runtime (forms/). Nothing is added unless some part holds x-validate.
import { fileURLToPath } from "node:url";
import type { Model } from "../../core/model.ts";
import { splitFlow } from "./flowsplit.ts";
import { copyRuntime } from "./runtime.ts";
import { emitValidation, type ValidationOptions } from "./validation.ts";
import { emitValidationTest } from "./validationtest.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export function emitValidationFiles(model: Model, o: ValidationOptions | undefined): Map<string, string> {
  const files = emitValidation(model, o);
  if (!files.size) return files;
  const copy = copyRuntime({ forms: here("./runtime/forms/"), validation: here("../../../../validation/") });
  copy.forEach((v, k) => files.has(k) || files.set(k, v));
  const test = emitValidationTest(model);
  if (test) splitFlow(test).forEach((t, i) => files.set(i === 0 ? "tests/validation.one.test.ts" : `tests/validation.${i + 1}.one.test.ts`, t));
  return files;
}
