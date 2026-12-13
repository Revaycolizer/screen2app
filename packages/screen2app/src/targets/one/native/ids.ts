// Validators for the two names a native build needs: the Android application id and the app name.
import { slugify } from "../../../core/slug.ts";

/** the 50 Java keywords plus the three literals and `_`: none may be an id segment */
export const JAVA_WORDS: ReadonlySet<string> = new Set(
  ("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if " +
    "implements import instanceof int interface long native new package private protected public return short static strictfp super switch " +
    "synchronized this throw throws transient try void volatile while true false null _").split(" "));

const SEGMENT = /^[A-Za-z][A-Za-z0-9_]*$/;
const MAX_ID = 200;

/** a message when `id` is not a usable applicationId, else null */
export function validateAndroidId(id: string): string | null {
  const parts = id.split(".");
  if (parts.length < 2) return `Android id ${JSON.stringify(id)} needs at least two segments separated by dots, like dev.screen2app.pantry`;
  if (id.length > MAX_ID) return `Android id is longer than ${MAX_ID} characters`;
  const word = parts.find((p) => JAVA_WORDS.has(p));
  if (word) return `Android id segment "${word}" is a reserved Java word`;
  const bad = parts.find((p) => !SEGMENT.test(p));
  if (bad !== undefined) return `Android id segment ${JSON.stringify(bad)} must start with a letter and use only letters, digits and _`;
  return null;
}

/** dev.screen2app.<title slug without dashes>; a leading digit gets `app` before it, a keyword `app` after it */
export function defaultAndroidId(title: string): string {
  let seg = slugify(title).replace(/-/g, "").slice(0, 60);
  if (/^[0-9]/.test(seg)) seg = `app${seg}`;
  if (JAVA_WORDS.has(seg)) seg += "app";
  return `dev.screen2app.${seg}`;
}

/** the name reaches Android resources, so the check is conservative */
export function validateAppName(name: string): string | null {
  const t = name.trim();
  if (t.length < 1 || t.length > 50) return "app name must be 1 to 50 characters";
  if (/[<>&"'\\\u0000-\u001f\u007f]/.test(t)) return "app name must not contain < > & \" ' \\ or control characters";
  return null;
}

/** false when the title has no letter or digit a slug could keep (the slug would be a shared fallback) */
export const titleHasSlug = (title: string): boolean => /[a-z0-9]/.test(title.normalize("NFKD").toLowerCase());
