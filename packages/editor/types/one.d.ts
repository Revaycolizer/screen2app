// The repo-level type check has no One installed: this is the one member the shared client code imports from it.
// `one check` in packages/editor/one uses One's own types instead (this folder is not part of that project).
declare module "one" {
  export function useCommand(id: string, handler: () => void): void;
  // device services (FileSystem, DocumentPicker, Share): loosely typed here, `one check` holds the real types
  export const One: any;
  export function useWindowValues(): { width: { get(): number }; height: { get(): number } };
}

declare module "one/values" {
  export function useDerive<T>(f: () => T, deps: unknown[]): unknown;
  export function useCurrent<T>(v: unknown): T;
}

// the GNOME libraries a Linux window uses to read and write files
declare module "one/linux/Gio" {
  export const File: any;
  export const FileCreateFlags: any;
  export const FileQueryInfoFlags: any;
}
declare module "one/linux/GLib" {
  export function get_home_dir(): string;
  export function mkdir_with_parents(path: string, mode: number): number;
}

declare module "one/ui" {
  import type { ComponentType } from "react";
  // the parts of Select that Pick.tsx uses; One's own types apply in packages/editor/one
  export const Select: Record<"Root" | "Trigger" | "Value" | "Popup" | "Item" | "ItemText", ComponentType<any>>;
}

declare module "one/gestures" {
  type Ev = { x: number; y: number; scale: number; translation: { x: number; y: number } };
  type Opts = { wheel?: boolean; onBegin?: (e: Ev) => void; onChange?: (e: Ev) => void; onEnd?: (e: Ev) => void };
  export const Gestures: { pinch(o?: Opts): unknown; pan(o?: Opts): unknown };
  export function useGesture(plan: unknown): (target: unknown) => (() => void) | undefined;
}

declare module "one/desktop" {
  export function useWindow(): { setTitle: (title: string) => void };
}

// the Windows file chooser a Windows window uses to open a design
declare module "one/windows/Windows.Storage.Pickers" {
  export class FileOpenPicker {
    readonly fileTypeFilter: { append(value: string): void };
    pickSingleFileAsync(): Promise<{ readonly name: string; readonly path: string } | null>;
  }
}

// the Android SDK, as One exposes it: androidDownload.ts adds a file to Downloads (`one check --target android` holds the real types)
declare module "one/android-runtime" {
  export function activity(): { getContentResolver(): any };
}
declare module "one/android/android.content" {
  export class ContentValues { put(key: string, value: string | number): void }
}
declare module "one/android/android.os" {
  export const FileUtils: { copy(from: unknown, to: unknown): number };
}
declare module "one/android/android.provider" {
  export const MediaStore_Downloads: { EXTERNAL_CONTENT_URI: unknown };
}
declare module "one/android/java.io" {
  export class FileInputStream { constructor(path: string); close(): void }
}
