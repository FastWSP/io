// Each algorithm's JavaScript example as a browser runs it, at "Run it here" on its page. The program's imports from
// @fastwsp/fastwsp become names taken from the module the page's Worker has loaded, and the program becomes an async
// function given that module and a console that records each line. Served at /run/<slug>.mjs by the build (a Vite
// plugin in vite.config.js), so it needs nothing the site's Content-Security-Policy does not already allow. An example
// that imports anything else, a file read with node:fs, runs only in Node, and its page shows what Node printed.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*"@fastwsp\/fastwsp";?[ \t]*$/gm;
export const runnable = (src) => !/^\s*import[\s{*]/m.test(src.replace(IMPORT, "")) && !/\bimport\s*\(/.test(src);
export const wrap = (slug, src) => `// examples/js/${slug}.mjs, as a browser runs it: given the fastwsp module and a console\nexport default async function (fw, console) {\n${src.replace(IMPORT, (_, names) => `const {${names}} = fw;`).replace(/\s+$/, "")}\n}\n`;

// every runnable example, slug to source
export function runs(root) {
  const dir = join(root, "examples", "js");
  if (!existsSync(dir)) return new Map();
  return new Map(readdirSync(dir).filter((f) => f.endsWith(".mjs") && !f.startsWith("_")).map((f) => [f.slice(0, -4), readFileSync(join(dir, f), "utf8")]).filter(([, src]) => runnable(src)));
}
