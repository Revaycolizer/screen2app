import { useEffect, useMemo, useRef, useState } from "react";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { openPart } from "../../../screen2app/src/targets/one/runtime/ui/overlay.ts";
import { move, showing, start, type Actions, type Move, type Trail } from "./live.ts";
import { plan } from "./liveMotion.ts";

/** the screen that is leaving (or, going back, being revealed) while a transition plays */
export type Anim = { from: string; kind: string; dir: "forward" | "back"; key: number };

/**
 * The state of a live Preview: the screens opened so far, and the transition that is playing. A press in the preview
 * opens the screen its link names, plays the link's transition, and tells the editor which screen is showing.
 */
export function useLive(model: Model, screen: string | null, onScreen: (id: string) => void) {
  const first = screen ?? model.screens[0]?.id ?? "";
  const [trail, setTrail] = useState<Trail>(() => start(first));
  const [anim, setAnim] = useState<Anim | null>(null);
  const now = useRef(trail);
  now.current = trail;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useRef(onScreen);
  say.current = onScreen;
  const modelRef = useRef(model);
  modelRef.current = model;

  const reset = (id: string) => {
    if (timer.current) clearTimeout(timer.current);
    now.current = start(id);
    setTrail(now.current);
    setAnim(null);
  };
  // the editor picked another screen (the Screen menu): start over there
  useEffect(() => { if (first && showing(now.current) !== first) reset(first); }, [first]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const run = (m: Move) => {
    now.current = m.trail;
    setTrail(m.trail);
    const p = plan(m.t, m.dir);
    if (timer.current) clearTimeout(timer.current);
    setAnim(p ? { from: m.from, kind: m.t, dir: m.dir, key: Date.now() } : null);
    if (p) timer.current = setTimeout(() => setAnim(null), p.ms + 40);
    say.current(showing(m.trail));
  };
  const actions = useMemo<Actions>(() => ({
    go: (to, t) => { const m = move(modelRef.current, now.current, to, t); if (m) run(m); },
    open: openPart,
  }), []);

  const origin = trail.stack[0].id;
  return {
    actions,
    anim,
    canBack: trail.stack.length > 1,
    back: () => actions.go("back"),
    restart: () => { reset(origin); say.current(origin); },
  };
}
