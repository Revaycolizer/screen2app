import type { Design } from "../ops/types.ts";
import { namesOf } from "../ops/custom.ts";
import { AiPanel } from "./AiPanel.tsx";
import { AiSettings } from "./AiSettings.tsx";
import type { Command } from "./commands.ts";
import { SettingsDialog } from "./SettingsDialog.tsx";
import { ProjectDialog } from "./ProjectDialog.tsx";
import { DesignsDialog } from "./DesignsDialog.tsx";
import { ExportDialog } from "./ExportDialog.tsx";
import { Insert } from "./Insert.tsx";
import { Palette } from "./Palette.tsx";
import type { Ai } from "./useAi.ts";
import type { Actions } from "./useEditor.ts";
import type { Ui } from "./useUi.ts";

type Props = { file: string; d: Design; act: Actions; ui: Ui; ai: Ai; commands: () => Command[] };

/** everything that opens over the editor: the part menu, the command bar, export, and the AI box and its settings */
export function Popups({ file, d, act, ui, ai, commands }: Props) {
  return (
    <>
      {ui.inserting && <Insert components={namesOf(d)} onPick={(k) => { act.insert(k); ui.setInserting(false); }} onClose={() => ui.setInserting(false)} />}
      {ui.asking && <AiPanel ai={ai} design={d} onApply={act.apply} onUndo={act.undo} onSettings={() => ui.setAiSettings(true)} onClose={() => ui.setAsking(false)} />}
      {ui.aiSettings && <AiSettings ai={ai} onClose={() => ui.setAiSettings(false)} />}
      {ui.settings && <SettingsDialog design={d} act={act} onClose={() => ui.setSettings(false)} />}
      {ui.project && <ProjectDialog mode={ui.project} title={String(d.title ?? "")} act={act} onClose={() => ui.setProject(null)} />}
      {ui.designs && <DesignsDialog file={file} act={act} onNew={() => { ui.setDesigns(false); ui.setProject("new"); }} onClose={() => ui.setDesigns(false)} />}
      {ui.exporting && <ExportDialog title={String(d.title ?? "app")} act={act} onClose={() => ui.setExporting(false)} />}
      {ui.palette && <Palette list={commands()} onClose={() => ui.setPalette(false)} />}
    </>
  );
}
