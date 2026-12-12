// Form scope: inputs register their values by part id; a submit sends them through a
// caller-supplied function (in generated apps: resilience/client.ts). No network code here.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type Values = Record<string, unknown>;
type Scope = { values: { current: Values }; submit: () => Promise<boolean>; busy: boolean; error: string | null };

const FormContext = createContext<Scope | null>(null);

export type FormScopeProps = {
  /** sends the collected values; resolve to finish, reject to show `errorText` */
  onSubmit: (values: Values) => Promise<unknown>;
  errorText: string;
  children?: ReactNode;
};

export function FormScope({ onSubmit, errorText, children }: FormScopeProps) {
  const values = useRef<Values>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);
  const submit = useCallback(async () => {
    if (inflight.current) return false;   // re-entrancy guard: a second click while posting is dropped
    inflight.current = true;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...values.current });
      return true;
    } catch {
      setError(errorText);
      return false;
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }, [onSubmit, errorText]);
  const scope = useMemo(() => ({ values, submit, busy, error }), [submit, busy, error]);
  return <FormContext.Provider value={scope}>{children}</FormContext.Provider>;
}

/** local state for an input, mirrored into the surrounding form when there is one */
export function useField<T>(part: string, initial: T): [T, (v: T) => void] {
  const scope = useContext(FormContext);
  const [value, setValue] = useState<T>(initial);
  if (scope && !(part in scope.values.current)) scope.values.current[part] = initial;
  const set = (v: T) => {
    setValue(v);
    if (scope) scope.values.current[part] = v;
  };
  return [value, set];
}

/** the form a submit button belongs to, if any */
export const useForm = () => useContext(FormContext);
