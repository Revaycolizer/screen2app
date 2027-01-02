import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

type Build = { onResolve: (o: { filter: RegExp }, f: (a: { path: string; importer: string }) => { path: string } | undefined) => void };

/**
 * Bun bundle plugin: `./x.ts` or `./x` becomes `./x.web.ts` (or .web.tsx) when that file exists, as One does for the web.
 * The same client code then runs in the browser here and in One's web, Linux and Android builds.
 */
export const webSuffix = {
  name: "web-suffix",
  setup(build: Build) {
    build.onResolve({ filter: /^\.\.?\/[^?]*$/ }, ({ path, importer }) => {
      const base = resolve(dirname(importer), path);
      const stem = base.replace(/\.tsx?$/, "");
      const ext = /\.tsx$/.test(base) ? ["tsx"] : /\.ts$/.test(base) ? ["ts"] : ["ts", "tsx"];
      const web = ext.map((e) => `${stem}.web.${e}`).find((f) => existsSync(f));
      return web ? { path: web } : undefined;
    });
  },
};
