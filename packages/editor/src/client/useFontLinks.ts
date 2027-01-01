type Fonts = { fontCss?: string; iconFontCss?: string } | undefined;

/** A phone or desktop window has no page to link fonts into; the app bundles its fonts. */
export function useFontLinks(_fonts: Fonts) {}
