type Props = { dirty: boolean; note: string; file: string; screens: number; parts: number; problems: number };

export function StatusBar({ dirty, note, file, screens, parts, problems }: Props) {
  return (
    <footer className="status">
      <i className={dirty ? "dot unsaved" : "dot"} />
      <span>{dirty ? "Unsaved changes" : note || "Saved"}</span>
      <span>{screens} screens · {parts} parts</span>
      <span className="grow" />
      <span className="mono">{file}</span>
      <span>{problems ? `${problems} problem${problems > 1 ? "s" : ""}` : "No problems"}</span>
    </footer>
  );
}
