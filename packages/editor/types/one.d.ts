// The repo-level type check has no One installed: this is the one member the shared client code imports from it.
// `one check` in packages/editor/one uses One's own types instead (this folder is not part of that project).
declare module "one" {
  export function useCommand(id: string, handler: () => void): void;
}

declare module "one/ui" {
  import type { ComponentType } from "react";
  // the parts of Select that Pick.tsx uses; One's own types apply in packages/editor/one
  export const Select: Record<"Root" | "Trigger" | "Value" | "Popup" | "Item" | "ItemText", ComponentType<any>>;
}
