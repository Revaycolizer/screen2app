// The native replacement for the validated field: only for validated apps, only over a file the web tree has.
import type { Model } from "../../../core/model.ts";
import { isValidated } from "../netvalid.ts";
import { copyNativeForms } from "../runtime.ts";

export function nativeForms(model: Model, files: Map<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  if (!isValidated(model)) return out;
  for (const [k, v] of copyNativeForms()) if (files.has(k)) out.set(k, v);
  return out;
}
