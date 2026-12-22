// fastwsp.com: Vite bundles and minifies every page and content-hashes every asset. The wasm is copied as a
// file and never inlined, so the bytes served are the bytes npm published (tools/verify.sh checks this).
// Every page, written by hand or by tools/pages.mjs, gets the same head, header and footer (tools/site.mjs).
import { defineConfig } from "vite";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { frame } from "./tools/site.mjs";
import { playgrounds } from "./tools/playgrounds.mjs";
import { runs, wrap, docRuns, wrapDoc } from "./tools/run.mjs";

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
const RUNS = runs(root);
const DOC_RUNS = docRuns(root);

export default defineConfig({
  appType: "mpa",
  plugins: [
    { name: "fastwsp-frame", transformIndexHtml: { order: "pre", handler: (html) => frame(html, library, PG) } },
    // how the algorithms stack, for the map on each algorithm's page (src/site/stack-explore.js): a code, its name, its
    // level, what it rests on, its band and score and its credit, from the library's own record
    {
      name: "stack-graph",
      resolveId: (id) => (id === "virtual:stack-graph" ? "\0virtual:stack-graph" : null),
      load: (id) => (id === "\0virtual:stack-graph" ? `export default ${JSON.stringify(Object.fromEntries(library.capabilities.map((c) => [c.code, { n: c.name, l: c.level, r: c.rests_on, b: c.band, s: c.cds, k: c.credit }])))};` : null),
    },
    // each algorithm's JavaScript example as its page runs it in a Worker, at /run/<slug>.mjs, and each of the library's
    // own examples in its docs, at /run/docs/<slug>.mjs (tools/run.mjs): written into the build, and served the same way
    // by the dev server
    {
      name: "run-here",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const m = /^\/run\/(docs\/)?([a-z0-9-]+)\.mjs$/.exec(req.url || ""), src = m && (m[1] ? DOC_RUNS : RUNS).get(m[2]);
          if (!src) return next();
          res.setHeader("Content-Type", "text/javascript");
          res.end((m[1] ? wrapDoc : wrap)(m[2], src));
        });
      },
      generateBundle() {
        for (const [slug, src] of RUNS) this.emitFile({ type: "asset", fileName: `run/${slug}.mjs`, source: wrap(slug, src) });
        for (const [slug, src] of DOC_RUNS) this.emitFile({ type: "asset", fileName: `run/docs/${slug}.mjs`, source: wrapDoc(slug, src) });
      },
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
