import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

type Build = { onResolve: (o: { filter: RegExp }, f: (a: { path: string; importer: string }) => { path: string } | undefined) => void };

/**
 * Bun bundle plugin: `./x.ts` becomes `./x.web.ts` when that file exists, as One does for the web.
 * The same client code then runs in the browser here and in One's web, Linux and Android builds.
 */
export const webSuffix = {
  name: "web-suffix",
  setup(build: Build) {
    build.onResolve({ filter: /^\.\.?\/.*\.tsx?$/ }, ({ path, importer }) => {
      const web = resolve(dirname(importer), path.replace(/\.(tsx?)$/, ".web.$1"));
      return existsSync(web) ? { path: web } : undefined;
    });
  },
};
