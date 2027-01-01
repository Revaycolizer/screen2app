// Route transitions for the One target: theme/motion.web.css from packages/motion, and the nav.ts
// that routes every go()/tabs() call through its navigator. The screen element is
// main[data-screen] (see runtime/ui/layout.tsx); only it animates.
import { motionCss } from "../../../../motion/index.ts";
import type { Model } from "../../core/model.ts";
import { header } from "./jsx.ts";

export const SCREEN = "main[data-screen]";
export const VT_NAME = "s2a-screen";

export const emitMotion = (model: Model): Map<string, string> =>
  new Map([["theme/motion.web.css", motionCss({ motion: model.theme.motion, name: VT_NAME, selector: SCREEN })]]);

export const navSource = (title: string, overlays = false): string =>
  [
    header("navigation used by every screen, with route transitions", title),
    `import { useRouter } from "one";`, `import { createNavigator } from "./motion/run.ts";`, `import { markTransition } from "./ui/TransitionMark.tsx";`, ...(overlays ? ['import { openPart } from "./ui/overlay.ts";'] : []), "",
    "let router: ReturnType<typeof useRouter> | null = null;", "",
    "const navigator = createNavigator({",
    "  navigate: (to) => void router?.navigate(to as never),",
    `  back: () => (router?.canGoBack() ? router.back() : void router?.navigate("/" as never)),`,
    `  screen: ${JSON.stringify(SCREEN)},`,
    "  onEvent: (e) => markTransition(e.ran ? `${e.t} ${e.dir}` : \"none\"),", "});", "",
    "/** go(\"/route\", \"slide\") opens a screen with that transition (none = instant); go(\"back\") goes back, replaying the popped transition reversed */",
    "export function useGo(): (to: string, t?: string) => void {", "  router = useRouter();", ...(overlays ? ['  return (to, t) => (to.startsWith("open:") ? openPart(to.slice(5)) : navigator.go(to, t));'] : ["  return navigator.go;"]), "}", "",
    "/** a navigation bar's onTab: the tab index -> [route, transition] map comes from the design; a tab with none fades */",
    "export function useTabs(go: (to: string, t?: string) => void) {",
    "  return (map: Record<number, [string, string?]>) => (i: number) => {", "    const e = map[i];", `    if (e) go(e[0], e[1] ?? "fade");`, "  };", "}",
  ].join("\n");
