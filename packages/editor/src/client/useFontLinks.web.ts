import { useEffect } from "react";

type Fonts = { fontCss?: string; iconFontCss?: string } | undefined;

const link = (href: string) => Object.assign(document.createElement("link"), { rel: "stylesheet", href });

/** The web page loads the design's fonts with stylesheet links, and removes them when the fonts change. */
export function useFontLinks(fonts: Fonts) {
  useEffect(() => {
    const urls = [fonts?.fontCss, fonts?.iconFontCss].filter((u): u is string => !!u);
    const tags = urls.map((u) => document.head.appendChild(link(u)));
    return () => tags.forEach((t) => t.remove());
  }, [fonts]);
}
