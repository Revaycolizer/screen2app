// The One (onestack.dev, v3) target: everything One-specific lives under this folder.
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
import { oneMerge } from "./merge.ts";
import { resolveNative } from "./native/config.ts";
import { iconWarnings } from "./native/icons.ts";
import { emitScreen } from "./screen.ts";
import type { ValidationOptions } from "./validation.ts";
import { emitValidationFiles } from "./validationrt.ts";
import { SUPPORTED } from "./parts.ts";
import { themeCss } from "./themecss.ts";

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
    if (flowed && resolveNative(model.title, o.extra.native)) throw new Error(`invalid design:\n  - screen "${flowed.id}" is built from containers (root), which the Android build cannot generate yet`);
    const files: FileMap = new Map();
    const add = (m: Map<string, string>) => m.forEach((v, k) => files.set(k, v));
    const tuning = (o.extra.client as ClientTuning | undefined) ?? DEFAULT_TUNING;
    const runtime = { ...defaultRuntime(), ...((o.extra.runtime as Partial<RuntimeDirs> | undefined) ?? {}) };
    const native = resolveNative(model.title, o.extra.native);
    add(emitProject(model, o, tuning, native));
    files.set("theme/theme.css", themeCss(model, o.iconFontFamily));
    for (const s of model.screens) add(emitScreen(model, s, o.labels));
    for (const l of model.lists) add(emitList(model, l, o.pageSize, o.labels));
    splitFlow(emitFlowTest(model, o.labels)).forEach((t, i) => files.set(flowFileName(i), t));
    add(emitMotion(model));
    const motionTest = emitFlowMotion(model);
    if (motionTest) files.set("tests/motion.one.test.ts", motionTest);
    add(copyRuntime(runtime));
    // runtime files for features a design does not use are left out, so such a design is generated as before
    if (!model.screens.some((s) => s.large)) files.delete("ui/Responsive.tsx");
    if (!model.kinds.includes("navRail")) files.delete("ui/NavRail.tsx");
    if (!flowed) files.delete("ui/FlowScreen.tsx");
    add(emitValidationFiles(model, o.extra.validation as ValidationOptions | undefined));
    if (native) for (const [k, v] of emitNative(model, native, tuning, o, files)) files.set(k, v);
    return files;
  },
  warnings(model: Model, o: GenerateOptions): string[] {
    return resolveNative(model.title, o.extra.native) ? iconWarnings(model) : [];
  },
};
