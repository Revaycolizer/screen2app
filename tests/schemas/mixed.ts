// One schemas file, three libraries: Zod (amount), Valibot (note), ArkType (date).
// Self-contained on purpose: it is copied alone into a generated app, so it imports no sibling file.
import { type } from "arktype";
import * as v from "valibot";
import { z } from "zod";

const amount = (max: number) =>
  z.string().superRefine((s, ctx) => {
    const t = s.trim();
    const n = Number(t);
    const say = (message: string) => ctx.addIssue({ code: "custom", message });
    if (t === "") say("Required");
    else if (!/^-?\d+(\.\d+)?$/.test(t)) say("Enter a number");
    else if (n <= 0) say("Must be greater than 0");
    else if (n > max) say(`Must be at most ${max}`);
  });

const note = v.pipe(v.string(), v.maxLength(80, "At most 80 characters"));

const isDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return !!m && !!d && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};
const date = type("string").narrow((s, ctx) => (isDate(s) ? true : ctx.reject({ message: "Enter a valid date (YYYY-MM-DD)" })));

export default {
  "expense.amount": amount(99_999_999),
  "expense.amount.server": amount(1_000_000),
  "expense.note": note,
  "expense.date": date,
};
