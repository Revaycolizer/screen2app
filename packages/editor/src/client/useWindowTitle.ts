import { useEffect } from "react";
import { useWindow } from "one/desktop";

/** the window's title is the project's name, with a dot while there are unsaved changes */
export function useWindowTitle(title: string, dirty: boolean) {
  const { setTitle } = useWindow();
  useEffect(() => setTitle((title || "Untitled") + (dirty ? " \u2022" : "")), [title, dirty]); // eslint-disable-line react-hooks/exhaustive-deps
}
