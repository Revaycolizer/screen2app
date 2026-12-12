// Decides whether a failed `npm install` is worth retrying. Transient = the network or the registry
// had a bad moment; permanent = asking again gives the same answer. An unknown code is permanent:
// never hammer a registry over something we do not understand.
export type Classification = { kind: "transient" | "permanent"; code?: string; cause: string; hint: string; waitMs?: number };

const TRANSIENT = new Set(["ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ENOTFOUND", "ECONNABORTED", "EPIPE", "ERR_SOCKET_TIMEOUT", "E429", "E500", "E502", "E503", "E504"]);
const HINTS: Record<string, string> = {
  E404: "check the package name and version (--deps, the schemas file imports)",
  ETARGET: "that version does not exist: check the version in --deps",
  EINTEGRITY: "the download is corrupt or was tampered with: clear the npm cache (npm cache clean --force) and run again",
  ERESOLVE: "the dependencies conflict: change the versions in --deps",
  E401: "the registry wants a login: run npm login", E403: "the registry refused access: check your npm token",
  EACCES: "no permission to write in the output folder", EJSONPARSE: "package.json is not valid JSON",
};
const NOISE = /^(code|syscall|errno|path|A complete log|\s*$)/;

/** first line after `npm error` that says what happened (code/syscall lines skipped) */
export function npmCause(stderr: string): string {
  const errs = stderr.split("\n").filter((l) => /^npm (error|ERR!)/.test(l));   // npm warn lines are not the cause
  const lines = (errs.length ? errs : stderr.split("\n")).map((l) => l.replace(/^npm (error|ERR!) ?/, "")).filter((l) => !NOISE.test(l));
  return (lines[0] ?? stderr.trim().split("\n")[0] ?? "").trim().slice(0, 160);
}

export function classifyNpm(exitCode: number, stderr: string): Classification {
  const code = /npm (?:error|ERR!) code (\w+)/.exec(stderr)?.[1];
  const cause = [code, npmCause(stderr) || `npm exited with code ${exitCode}`].filter(Boolean).join(": ");
  const net = /socket hang up|network (?:request|socket|timeout)|getaddrinfo|ERR_SOCKET_TIMEOUT/i.test(stderr);
  if ((code && TRANSIENT.has(code)) || (!code && net)) {
    return { kind: "transient", code, cause, hint: "check your network or the registry; run again later, or use --offline and install by hand" };
  }
  return { kind: "permanent", code, cause, hint: (code && HINTS[code]) || "fix the cause above and run again (npm's own log has the details)" };
}
