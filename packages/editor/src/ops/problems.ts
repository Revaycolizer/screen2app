/** an error's message as a list of problems: the generator writes "invalid design:\n - a\n - b" */
export const problems = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^invalid design:\n\s*- /, "").split(/\n\s*- /);
