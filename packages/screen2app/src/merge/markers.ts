// Conflict block. An empty side stays empty (for example "deleted by the design").
// In a CRLF file the marker lines carry the CR too, so line endings stay uniform.
export const conflict = (ours: string[], theirs: string[]): string[] => {
  const cr = [...ours, ...theirs].some((l) => l.endsWith("\r")) ? "\r" : "";
  return [`<<<<<<< ours${cr}`, ...ours, `=======${cr}`, ...theirs, `>>>>>>> theirs${cr}`];
};
