import type { Design } from "../ops/types.ts";
import { ColorChoice } from "./ColorChoice.tsx";

/** one colour of a part: the theme's own (Default), a colour of its own, or one of the design's variables */
export function SlotColor({ design, label, value, onChange }: { design: Design; label: string; value: string | undefined; onChange: (v: string | null) => void }) {
  return <ColorChoice design={design} label={label} value={value} unset onChange={onChange} />;
}
