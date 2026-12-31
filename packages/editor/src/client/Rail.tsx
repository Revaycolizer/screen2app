import { Icon } from "./Icon.tsx";
import { other, type Theme } from "./theme.ts";

type Props = { panel: boolean; problems: number; theme: Theme; onPanel: () => void; onInsert: () => void; onCommand: () => void; onProblems: () => void; onTheme: () => void };

/** the narrow strip of tools down the left edge: show or hide the panel, insert, problems, light or dark */
export function Rail({ panel, problems, theme, onPanel, onInsert, onCommand, onProblems, onTheme }: Props) {
  return (
    <nav className="rail" aria-label="Tools">
      <button className={panel ? "ib on" : "ib"} onClick={onPanel} aria-pressed={panel} title="Screens and layers" aria-label="Screens and layers"><Icon name="layers" size={18} /></button>
      <button className="ib" onClick={onInsert} title="Insert a part (I)" aria-label="Insert a part"><Icon name="plus" size={18} /></button>
      <button className="ib" onClick={onCommand} title="Command bar (Ctrl K)" aria-label="Command bar"><Icon name="command" size={18} /></button>
      <span className="grow" />
      <button className={problems ? "ib badge" : "ib"} onClick={onProblems} title={problems ? `${problems} to fix` : "No problems"} aria-label="Problems"><Icon name="problems" size={18} /></button>
      <button className="ib" onClick={onTheme} title={`Switch to the ${other(theme)} theme`} aria-label={`Switch to the ${other(theme)} theme`}><Icon name={theme === "dark" ? "sun" : "moon"} size={18} /></button>
    </nav>
  );
}
