// The expense schemas in Zod (pinned in package.json); default export = the `--schemas` file shape.
import { z } from "zod";
import { MAX, SERVER_MAX, amountError, dateError, formError, noteError, takenError } from "./rules.ts";

const text = (fn: (s: string) => string | null) =>
  z.string().superRefine((s, ctx) => {
    const m = fn(s);
    if (m) ctx.addIssue({ code: "custom", message: m });
  });

export const asyncUnique = z.string().refine(async (s) => !(await takenError(s)), "Already used");

export default {
  "expense.amount": text((s) => amountError(s, MAX)),
  "expense.amount.server": text((s) => amountError(s, SERVER_MAX)),
  "expense.note": text(noteError),
  "expense.date": text(dateError),
  $form: z.looseObject({ "det-note": z.string().optional(), "det-date": z.string().optional() }).superRefine((v, ctx) => {
    const m = formError(v);
    if (m) ctx.addIssue({ code: "custom", path: ["det-date"], message: m });
  }),
};
