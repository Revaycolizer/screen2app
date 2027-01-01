// A part that a press opens is wrapped in <Overlay>, which draws nothing until the press.
import type { Part } from "../../core/model.ts";
import { lit } from "./jsx.ts";

export const overlaid = (p: Part, jsx: string, indent: string): string => (p.overlay ? `${indent}<Overlay part=${lit(p.id)}>\n${jsx}\n${indent}</Overlay>` : jsx);
