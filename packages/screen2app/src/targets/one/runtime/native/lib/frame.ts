// The phone window: its height in dp and the system bar insets. Zeros on the web and without a window.
import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "one";

export type Frame = { windowH: number; top: number; bottom: number };
const none: Frame = { windowH: 0, top: 0, bottom: 0 };
const height = () => (typeof window === "undefined" ? 0 : window.innerHeight || 0);

function usePhoneFrame(): Frame {
  const [windowH, setWindowH] = useState(height);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => setWindowH(height());
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  return { windowH, top: insets.top, bottom: insets.bottom };
}

export const useFrame: () => Frame = process.env.ONE_PLATFORM === "web" ? () => none : usePhoneFrame;
