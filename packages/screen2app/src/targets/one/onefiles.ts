// The runtime file that draws each kind when its part has `source: "one"`.
import { ONE_KINDS } from "../../core/source.ts";

const NAMES: Record<string, string> = { switch: "Switch", checkbox: "Checkbox", radio: "Radio", slider: "Slider", button: "Button", textField: "TextField", toolbar: "Toolbar", accordion: "Accordion" };

/** `ui/OneSwitch.tsx`, ... by kind */
export const oneFile = (kind: string): string => `ui/One${NAMES[kind]}.tsx`;
export const oneKinds = ONE_KINDS;
