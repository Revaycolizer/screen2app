// Android: validates through the input's own onBlur (no wrapper element to carry the event) and picks the keyboard from the field's builtin rule.
import { useForm } from "../ui/Form.tsx";
import { TextField, type TextFieldProps } from "../ui/TextField.tsx";
import { inputModeFor, type RuleKind } from "../native/inputKind.ts";
import * as config from "../validation/config.ts";
import { useValid } from "./useValidation.ts";

const rules = (config as { rules?: Record<string, RuleKind> }).rules ?? {};

export function ValidField(props: TextFieldProps) {
  const valid = useValid();
  const form = useForm();
  if (!valid) return <TextField {...props} />;
  return <TextField {...props} error={valid.errors[props.part] ?? props.error} inputMode={inputModeFor(rules[props.part])} onBlur={() => void valid.blur(props.part, { ...form?.values.current })} />;
}
