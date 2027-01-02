import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import type { Design } from "../ops/types.ts";
import { PreviewBar } from "./PreviewBar.tsx";
import { PreviewCanvas } from "./PreviewCanvas.tsx";
import type { Actions } from "./useEditor.ts";
import { useLive } from "./useLive.ts";

type Props = { model: Model; design: Design; screen: string | null; size: Size; layout: "phone" | "large"; act: Actions };

/** Preview: the screen runs. A press opens the screen its link names, with the link's transition; dialogs and menus open; fields take text */
export function Preview({ model, design, screen, size, layout, act }: Props) {
  const live = useLive(model, screen, (id) => act.screen(id, "phone"));
  return (
    <>
      <PreviewCanvas model={model} design={design} screen={screen} layout={layout} size={size} live={live.actions} anim={live.anim} />
      <PreviewBar model={model} screen={screen} size={size} layout={layout} act={act} canBack={live.canBack} onBack={live.back} onRestart={live.restart} />
    </>
  );
}
