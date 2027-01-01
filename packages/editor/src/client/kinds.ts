import { SUPPORTED } from "../../../screen2app/src/targets/one/parts.ts";

/** the kinds the generator draws AND the design schema accepts (badge is drawn but the schema refuses it) */
export const INSERTABLE = Object.keys(SUPPORTED).filter((k) => k !== "badge").sort();

export const words = (k: string) => (k.startsWith("custom:") ? k.slice(7) : k.replace(/([A-Z])/g, " $1").toLowerCase());
