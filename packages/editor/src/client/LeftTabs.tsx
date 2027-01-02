export type LeftTab = "layers" | "variables";

/** what the left panel shows: the screens and layers, or the colour variables */
export function LeftTabs({ tab, onTab, count }: { tab: LeftTab; onTab: (t: LeftTab) => void; count: number }) {
  return (
    <div className="lefttabs-wrap"><div className="seg lefttabs" role="group" aria-label="Left panel">
      <button className={tab === "layers" ? "seg-b on" : "seg-b"} aria-pressed={tab === "layers"} onClick={() => onTab("layers")}>Layers</button>
      <button className={tab === "variables" ? "seg-b on" : "seg-b"} aria-pressed={tab === "variables"} onClick={() => onTab("variables")}>Variables{count > 0 ? ` · ${count}` : ""}</button>
    </div></div>
  );
}
