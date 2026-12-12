// The expense schemas in ArkType (pinned in package.json); default export = the `--schemas` file shape.
// ArkType validation is synchronous only: there is no async refinement (documented limit).
import { type } from "arktype";
import { MAX, SERVER_MAX, amountError, dateError, formError, noteError } from "./rules.ts";

const text = (fn: (s: string) => string | null) =>
  type("string").narrow((s, ctx) => {
    const m = fn(s);
    return m ? ctx.reject({ message: m }) : true;
  });

export default {
  "expense.amount": text((s) => amountError(s, MAX)),
  "expense.amount.server": text((s) => amountError(s, SERVER_MAX)),
  "expense.note": text(noteError),
  "expense.date": text(dateError),
  $form: type({ "det-note?": "string", "det-date?": "string" }).narrow((x, ctx) => {
    const m = formError(x);
    return m ? ctx.reject({ message: m, path: ["det-date"] }) : true;
  }),
};
