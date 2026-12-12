// A TextField whose rules come from x-validate: shows the error through TextField (aria-invalid and
// aria-describedby) and validates itself when it loses focus. Outside a ValidatedForm it is a plain field.
import { useForm } from "../ui/Form.tsx";
import { TextField, type TextFieldProps } from "../ui/TextField.tsx";
import { useValid } from "./useValidation.ts";

export function ValidField(props: TextFieldProps) {
  const valid = useValid();
  const form = useForm();
  if (!valid) return <TextField {...props} />;
  return (
    <div style={{ display: "contents" }} onBlur={() => void valid.blur(props.part, { ...form?.values.current })}>
      <TextField {...props} error={valid.errors[props.part] ?? props.error} />
    </div>
  );
}
