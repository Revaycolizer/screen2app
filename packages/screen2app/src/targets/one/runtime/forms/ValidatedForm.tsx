// A form whose fields are validated: the client rules run on submit (errors on the fields, focus to the
// first invalid one, nothing sent), then the values are posted with one Idempotency-Key that is kept until
// the post succeeds or the values change. A 422 is mapped onto the fields by part id. The send-error alert
// is drawn here, and only for a network/server failure: never for a rejected input or a 422.
import { useRef, useState, type ReactNode } from "react";
import { HttpError } from "../resilience/client.ts";
import { client, tap } from "../net.ts";
import { FormScope } from "../ui/Form.tsx";
import { c } from "../ui/kit.ts";
import type { Errors, Values } from "../validation/index.ts";
import { FormAlert } from "./FormAlert.tsx";
import { unmapped } from "./unmapped.ts";
import { ValidCtx, useValidation } from "./useValidation.ts";

export type ValidatedFormProps = { action: string; fields: string[]; errorText: string; children?: ReactNode };

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** focus the first (document order) field that has an error */
function focusFirst(fields: string[], errors: Errors) {
  const selector = fields.filter((f) => errors[f]).map((f) => `[data-part="${f}"] input`).join(",");
  // a selector list matches in document order, so querySelector returns the first invalid field
  (selector ? (document.querySelector(selector) as HTMLElement | null) : null)?.focus();
}

export function ValidatedForm({ action, fields, errorText, children }: ValidatedFormProps) {
  const valid = useValidation(fields);
  const [failed, setFailed] = useState(false);
  const [loose, setLoose] = useState<{ list: string[]; focus: boolean }>({ list: [], focus: false });
  const sent = useRef<{ body: string; key: string } | null>(null);
  /** show what fits no field in the form alert; it takes the focus only when no field has an error */
  const showLoose = (errors: Errors) => setLoose({ list: unmapped(fields, errors), focus: !fields.some((f) => errors[f]) });
  const onSubmit = async (values: Values) => {
    setFailed(false);
    const errors = await valid.validateAll(values);
    showLoose(errors);
    if (Object.keys(errors).length) {
      focusFirst(fields, errors);
      throw new Error("invalid input");   // FormScope turns a throw into "not sent": the step does not continue
    }
    const body = JSON.stringify(values);
    if (sent.current?.body !== body) sent.current = { body, key: newKey() };
    const { key } = sent.current;
    try {
      await client.request(action, { method: "POST", body, headers: { "content-type": "application/json", "idempotency-key": key } });
      sent.current = null;
    } catch (e) {
      const fromServer = e instanceof HttpError && e.status === 422 ? tap.take(key) : null;
      if (fromServer) (valid.setErrors(fromServer), showLoose(fromServer), focusFirst(fields, fromServer));
      else setFailed(true);
      throw e;
    }
  };
  return (
    <ValidCtx.Provider value={valid}>
      <FormScope onSubmit={onSubmit} errorText="">
        {children}
        <FormAlert messages={loose.list} focus={loose.focus} />
        {failed && <div role="alert" style={{ position: "absolute", left: 16, right: 16, bottom: 24, fontSize: 12, color: c("error") }}>{errorText}</div>}
      </FormScope>
    </ValidCtx.Provider>
  );
}
