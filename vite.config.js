// fastwsp.com: Vite bundles and minifies every page and content-hashes every asset. The wasm is copied as a
// file and never inlined, so the bytes served are the bytes npm published (tools/verify.sh checks this).
// Every page, written by hand or by tools/pages.mjs, gets the same head, header and footer (tools/site.mjs).
import { defineConfig } from "vite";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { frame } from "./tools/site.mjs";
import { playgrounds } from "./tools/playgrounds.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
// a folder whose name starts with _ or . is never a page: local work kept there stays out of every build,
// so a build here is the build CI makes from the repository
const SKIP = new Set(["node_modules", "dist", "tools", "public", "src", "tests", "examples"]);
const pages = (dir, out = []) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (!SKIP.has(n) && !/^[_.]/.test(n)) pages(p, out); } else if (n.endsWith(".html")) out.push(p);
  }
  return out;
};
const read = (f, or) => (existsSync(join(root, f)) ? JSON.parse(readFileSync(join(root, f), "utf8")) : or);
const library = read("src/data/library.json");
const PG = playgrounds();

export default defineConfig({
  appType: "mpa",
  plugins: [
    { name: "fastwsp-frame", transformIndexHtml: { order: "pre", handler: (html) => frame(html, library, PG) } },
    // how the algorithms stack, for the map on each algorithm's page (src/site/stack-explore.js): a code, its name, its
    // level and what it rests on, from the library's own record
    {
      name: "stack-graph",
      resolveId: (id) => (id === "virtual:stack-graph" ? "\0virtual:stack-graph" : null),
      load: (id) => (id === "\0virtual:stack-graph" ? `export default ${JSON.stringify(Object.fromEntries(library.capabilities.map((c) => [c.code, { n: c.name, l: c.level, r: c.rests_on }])))};` : null),
    },
  ],
  // the home page's Worker is a module, so it can load the package; and it reads the package's own glue, which the
  // package's exports do not name, for the memory of the instance the package made (src/text/text-worker.js)
  worker: { format: "es" },
  resolve: { alias: { "fastwsp-glue": join(root, "node_modules/@fastwsp/fastwsp/pkg/fastwsp.js") } },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    sourcemap: false,
    chunkSizeWarningLimit: 8000,
    rolldownOptions: { input: Object.fromEntries(pages(root).map((p) => [relative(root, p).replace(/\.html$/, "").replace(/\\/g, "/"), p])) },
  },
});
