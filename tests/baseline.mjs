#!/usr/bin/env node
// The addresses fastwsp.com has published, so that none of them ever stops working: every file it serves (but the
// content-hashed assets, which change by design) and every id on every page that a link can point at.
//
//   node tests/baseline.mjs          add what the build in dist/ serves that the baseline lacks, and say what
//   node tests/baseline.mjs --check  only say what the build would add; change nothing
//
// It never removes anything. tests/site.test.mjs fails when an address or an anchor in the baseline is no longer
// built. Run it after a build that adds pages, and commit what it writes with them.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const file = (n) => join(root, "tests", "baseline", n);

export function served(dir = dist) {
  const urls = [], anchors = {};
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) { if (p !== join(dir, "assets")) walk(p); continue; }
      const rel = "/" + relative(dir, p).split("\\").join("/");
      const url = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
      urls.push(url);
      if (n.endsWith(".html")) anchors[url] = [...new Set([...readFileSync(p, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))].sort();
    }
  };
  walk(dir);
  return { urls: urls.sort(), anchors };
}

export function baseline() {
  const urls = existsSync(file("urls.txt")) ? readFileSync(file("urls.txt"), "utf8").split("\n").filter((l) => l && !l.startsWith("#")) : [];
  const anchors = existsSync(file("anchors.json")) ? JSON.parse(readFileSync(file("anchors.json"), "utf8")) : {};
  return { urls, anchors };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(dist)) { console.error("no dist/: run npm run build first"); process.exit(1); }
  const now = served(), was = baseline();
  const newUrls = now.urls.filter((u) => !was.urls.includes(u));
  const anchors = { ...was.anchors };
  let newIds = 0;
  for (const [u, ids] of Object.entries(now.anchors)) {
    const had = new Set(anchors[u] || []);
    const add = ids.filter((i) => !had.has(i));
    if (add.length) { anchors[u] = [...had, ...add].sort(); newIds += add.length; }
  }
  const sorted = Object.fromEntries(Object.keys(anchors).sort().map((k) => [k, anchors[k]]));
  console.log(`baseline: ${was.urls.length} addresses, ${newUrls.length} new${newUrls.length ? `: ${newUrls.join(" ")}` : ""}; ${newIds} new anchors`);
  if (!process.argv.includes("--check")) {
    writeFileSync(file("urls.txt"), `# Every address fastwsp.com has served (content-hashed assets aside). Never remove a line: tests/site.test.mjs\n# fails when one is no longer built. tests/baseline.mjs adds new ones.\n${[...new Set([...was.urls, ...now.urls])].sort().join("\n")}\n`);
    writeFileSync(file("anchors.json"), JSON.stringify(sorted, null, 0).replace(/\],"/g, '],\n"') + "\n");
  }
}
