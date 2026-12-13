// Text field props that depend on the platform, kept free of React so a plain test can run them.
type Input = { part: string; error?: string | null; supporting?: string | null; inputMode?: string; last?: boolean; native: boolean };

/** the one place that spells the invalid colour */
export const errorColour = (_native: boolean): string => "var(--md-error)";

export function fieldProps({ part, error, supporting, inputMode, last, native }: Input) {
  const hintId = `${part}-hint`;
  const hint = error || supporting;
  const input: Record<string, unknown> = {};
  if (error) input["aria-invalid"] = true;
  if (hint) input["aria-describedby"] = hintId;
  const box: { borderColor?: string } = {};
  let hintRole: "alert" | undefined;
  if (native) {
    if (inputMode) input.inputMode = inputMode;
    input.enterKeyHint = last ? "done" : "next";
    if (error) {
      input["aria-errormessage"] = hintId;
      box.borderColor = errorColour(native);
      hintRole = "alert";
    }
  }
  return { hintId, hint, input, box, hintRole };
}
