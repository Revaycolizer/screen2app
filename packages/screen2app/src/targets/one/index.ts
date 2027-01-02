// The One (onestack.dev, v3) target: everything One-specific lives under this folder.
import { tintVars } from "../../core/partcolors.ts";
import type { Part } from "../../core/model.ts";
import { customFiles, customWarnings } from "./custom.ts";
import { partsOf } from "./flowtest.ts";
import { oneFile, oneKinds } from "./onefiles.ts";
import type { Model } from "../../core/model.ts";
import type { FileMap, GenerateOptions, Target } from "../../core/target.ts";
import { emitFlowTest } from "./flowtest.ts";
import { flowFileName, splitFlow } from "./flowsplit.ts";
import { emitFlowMotion } from "./flowmotion.ts";
import { emitMotion } from "./motion.ts";
import { emitList } from "./lists.ts";
import { emitProject, type ClientTuning } from "./project.ts";
import { emitNative } from "./native/emit.ts";
import { copyRuntime, defaultRuntime, type RuntimeDirs } from "./runtime.ts";
import { emitServer, serverWarnings } from "./serverfiles.ts";
import { emitServerLists, hasServerLists, SERVER_UI, serverListWarnings } from "./serverlists.ts";
import { oneMerge } from "./merge.ts";
import { resolveNative } from "./native/config.ts";
import { iconWarnings } from "./native/icons.ts";
import { emitScreen } from "./screen.ts";
import type { ValidationOptions } from "./validation.ts";
import { emitValidationFiles } from "./validationrt.ts";
import { SUPPORTED } from "./parts.ts";
import { themeCss } from "./themecss.ts";
import { leavesOf } from "../../core/flow-build.ts";

/** network tuning written into the app's net.ts; override with options.extra.client */
const DEFAULT_TUNING: ClientTuning = {
  timeoutMs: 8000,
  retry: { attempts: 2, baseDelayMs: 150, maxDelayMs: 2000 },
  breaker: { failureThreshold: 3, resetTimeoutMs: 5000 },
  limiter: { capacity: 20, refillPerSecond: 10, maxWaitMs: 3000 },
};

/** kinds this target draws with a dedicated component; the rest render as <Unsupported/> */
export const oneSupportedKinds = (): string[] => Object.keys(SUPPORTED).sort();

export const oneTarget: Target = {
  name: "one",
  description: "One 3.x web app (React + HTML/CSS), file routes, +api mock endpoints",
  mergeAdapter: oneMerge,
  emit(model: Model, o: GenerateOptions): FileMap {
    const flowed = model.screens.find((x) => x.flow);
    const files: FileMap = new Map();
    const add = (m: Map<string, string>) => m.forEach((v, k) => files.set(k, v));
    const tuning = (o.extra.client as ClientTuning | undefined) ?? DEFAULT_TUNING;
    const runtime = { ...defaultRuntime(), ...((o.extra.runtime as Partial<RuntimeDirs> | undefined) ?? {}) };
    const native = resolveNative(model.title, o.extra.native);
    add(emitProject(model, o, tuning, native));
    files.set("theme/theme.css", themeCss(model, o.iconFontFamily));
    for (const s of model.screens) add(emitScreen(model, s, o.labels));
    const flowLists = new Set(model.screens.flatMap((x) => (x.flow ? leavesOf(x.flow.root) : [])).flatMap((n) => (n.type === "list" ? [n.list.id] : [])));
    const served = new Set(model.screens.filter((x) => x.serverLists && !x.flow).flatMap((x) => model.lists.filter((l) => l.screenId === x.id).map((l) => l.id)));
    for (const l of model.lists) add(emitList(model, l, o.pageSize, o.labels, flowLists.has(l.id), served.has(l.id)));
    add(emitServerLists(model, o.labels));
    splitFlow(emitFlowTest(model, o.labels)).forEach((t, i) => files.set(flowFileName(i), t));
    add(emitMotion(model));
    const motionTest = emitFlowMotion(model);
    if (motionTest) files.set("tests/motion.one.test.ts", motionTest);
    add(copyRuntime(runtime));
    // runtime files for features a design does not use are left out, so such a design is generated as before
    if (!model.screens.some((s) => s.large)) files.delete("ui/Responsive.tsx");
    if (!model.kinds.includes("navRail")) files.delete("ui/NavRail.tsx");
    if (!model.kinds.includes("accordion")) files.delete("ui/Accordion.tsx");
    for (const k of ["popover", "sheet"]) if (!model.kinds.includes(k)) files.delete(`ui/${k[0].toUpperCase()}${k.slice(1)}.tsx`);
    if (!["menu", "popover", "sheet"].some((k) => model.kinds.includes(k))) files.delete("ui/Menu.tsx");
    if (!model.overlays?.length) for (const f of ["ui/Overlay.tsx", "ui/overlay.ts"]) files.delete(f);
    const uses = (f: (p: Part) => boolean) => model.screens.some((x) => partsOf(x).some(f));
    for (const k of oneKinds) if (!uses((p) => p.source === "one" && p.kind === k)) files.delete(oneFile(k));
    if (!uses((p) => tintVars(p.kind, p.variant, p.fill, p.colors) !== null)) files.delete("ui/Tint.tsx");
    if (!uses((p) => p.kind === "datePicker" || p.kind === "timePicker")) files.delete("ui/DateField.tsx");
    if (!hasServerLists(model)) for (const f of SERVER_UI) files.delete(f);
    add(customFiles(model, o.extra));
    add(emitServer(model));
    add(emitValidationFiles(model, o.extra.validation as ValidationOptions | undefined));
    if (native) for (const [k, v] of emitNative(model, native, tuning, o, files)) files.set(k, v);
    if (!flowed) files.delete("ui/FlowScreen.tsx"); // after the native files, which hold their own
    return files;
  },
  warnings(model: Model, o: GenerateOptions): string[] {
    return [...(resolveNative(model.title, o.extra.native) ? iconWarnings(model) : []), ...customWarnings(model, o.extra), ...serverWarnings(model), ...serverListWarnings(model)];
  },
};
