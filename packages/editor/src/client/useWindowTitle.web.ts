import { useEffect } from "react";

/** the tab shows the project's name, with a dot while there are unsaved changes */
export function useWindowTitle(title: string, dirty: boolean) {
  useEffect(() => { document.title = (title || "Untitled") + (dirty ? " \u2022" : ""); }, [title, dirty]);
}
