import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import type { Style } from "./styleVars.ts";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model, Screen } from "../../../screen2app/src/core/model.ts";
import type { Design } from "../ops/types.ts";
import { drawScreen } from "./draw.tsx";
import { drawFlow } from "./drawFlow.tsx";
import type { Actions } from "./live.ts";
import { cssVars, plan } from "./liveMotion.ts";
import { previewZoom, spotOf } from "./preview.ts";
import type { Anim } from "./useLive.ts";

type Props = { model: Model; design: Design; screen: string | null; layout: "phone" | "large"; size: Size; live: Actions; anim: Anim | null };

/** the screen being previewed, alone and centred, drawn with the app's own components at the chosen size: it responds to presses */
export function PreviewCanvas({ model, design, screen, layout, size, live, anim }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSpace({ w: el.clientWidth, h: el.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const s = model.screens.find((x) => x.id === screen) ?? model.screens[0];
  if (!s) return <div className="pv" ref={box} />;
  const large = layout === "large" && !!s.large;
  const spot = spotOf(model, design, s, size, layout);
  const zoom = previewZoom(space, spot);
  const draw = (x: Screen): ReactElement => (x.flow ? drawFlow(x, size, spot, live) : drawScreen(x, large && x.large ? x.large : x, live));
  const from = anim ? model.screens.find((x) => x.id === anim.from) : undefined;
  const p = anim && from ? plan(anim.kind, anim.dir) : null;
  const layer = (x: Screen, f: "enter" | "exit") => <div key={`${x.id}-${f}`} className="pv-move" style={cssVars(p![f], p!) as CSSProperties}>{draw(x)}</div>;
  return (
    <div className="pv" ref={box}>
      <div className="pv-slot" style={{ width: spot.w * zoom, height: spot.h * zoom }}>
        <div className="stage" style={{ width: spot.w, height: spot.h, transform: `scale(${zoom})`, "--z": zoom } as Style}>
          <div className="frame" data-frame={s.id} data-layout={large ? "large" : "phone"} style={{ left: 0, top: 0, width: spot.w, height: spot.h }}>
            <div className={s.flow && size !== "phone" ? "shot flow wide" : s.flow ? "shot flow" : "shot"}>{p && from ? <>{layer(from, "exit")}{layer(s, "enter")}</> : draw(s)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
