// The expense schemas in Valibot (pinned in package.json); default export = the `--schemas` file shape.
import * as v from "valibot";
import { MAX, SERVER_MAX, amountError, dateError, formError, noteError, takenError } from "./rules.ts";

const text = (fn: (s: string) => string | null) =>
  v.pipe(v.string(), v.rawCheck(({ dataset, addIssue }) => {
    const m = dataset.typed ? fn(dataset.value) : null;
    if (m) addIssue({ message: m });
  }));

export const asyncUnique = v.pipeAsync(v.string(), v.checkAsync(async (s) => !(await takenError(s)), "Already used"));

export default {
  "expense.amount": text((s) => amountError(s, MAX)),
  "expense.amount.server": text((s) => amountError(s, SERVER_MAX)),
  "expense.note": text(noteError),
  "expense.date": text(dateError),
  $form: v.pipe(
    v.looseObject({ "det-note": v.optional(v.string()), "det-date": v.optional(v.string()) }),
    v.forward(v.check((x) => formError(x) === null, formError({ "det-note": "x" }) ?? ""), ["det-date"]),
  ),
};
