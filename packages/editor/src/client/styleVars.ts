import type { CSSProperties } from "react";

/** a style that may carry custom properties (--z): what both React's and One's style types accept */
export type Style = CSSProperties & { [name: `--${string}`]: string | number | undefined };
