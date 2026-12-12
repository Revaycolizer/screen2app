// Named Standard Schema entries for design.json: each key is an `x-validate.schema` name.
// Self-contained on purpose: the CLI copies this file alone, so it may import packages but no relative file.
// `<name>.server` replaces `<name>` when the same rule runs on the server.
import { z } from "zod";

export default {
  "user.name": z.string().trim().min(2, "Use at least 2 letters").max(40),
  "user.name.server": z.string().trim().min(2).max(40).regex(/^[A-Za-z][A-Za-z '-]*$/, "Letters only"),
  "user.seats": z.coerce.number().int().min(1).max(20),
};
