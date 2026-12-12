// Field errors of one validated form: validate everything (submit) or one field (blur).
import { createContext, useContext, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { check, type Errors, type Values } from "../validation/index.ts";
import { makeValidator } from "./validator.ts";

export type Valid = {
  errors: Errors;
  setErrors: Dispatch<SetStateAction<Errors>>;
  validateAll: (values: Values) => Promise<Errors>;
  blur: (part: string, values: Values) => Promise<void>;
};

export const ValidCtx = createContext<Valid | null>(null);
/** null outside a ValidatedForm: a ValidField then behaves like a plain TextField */
export const useValid = () => useContext(ValidCtx);

const only = (values: Values, ids: string[]): Values => Object.fromEntries(ids.map((id) => [id, values[id]]));

export function useValidation(fields: string[]): Valid {
  const [errors, setErrors] = useState<Errors>({});
  const key = fields.join("|");
  const all = useMemo(() => makeValidator(fields, "client"), [key]);
  return {
    errors,
    setErrors,
    async validateAll(values) {
      const r = await check(all, only(values, fields));
      setErrors(r.errors);
      return r.errors;
    },
    async blur(part, values) {
      const r = await check(makeValidator([part], "client"), only(values, [part]));
      setErrors((prev) => {
        const { [part]: _gone, ...rest } = prev;
        return r.errors[part] ? { ...rest, [part]: r.errors[part] } : rest;
      });
    },
  };
}
