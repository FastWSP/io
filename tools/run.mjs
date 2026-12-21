// Each algorithm's JavaScript example as a browser runs it, at "Run it here" on its page. The program's imports from
// @fastwsp/fastwsp become names taken from the module the page's Worker has loaded, and the program becomes an async
// function given that module and a console that records each line. Served at /run/<slug>.mjs by the build (a Vite
// plugin in vite.config.js), so it needs nothing the site's Content-Security-Policy does not already allow. An example
// that imports anything else, a file read with node:fs, runs only in Node, and its page shows what Node printed.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*"@fastwsp\/fastwsp";?[ \t]*$/gm;
export const runnable = (src) => !/^\s*import[\s{*]/m.test(src.replace(IMPORT, "")) && !/\bimport\s*\(/.test(src);
export const wrap = (slug, src) => `// examples/js/${slug}.mjs, as a browser runs it: given the fastwsp module and a console\nexport default async function (fw, console) {\n${src.replace(IMPORT, (_, names) => `const {${names}} = fw;`).replace(/\s+$/, "")}\n}\n`;

// every runnable example, slug to source
export function runs(root) {
  const dir = join(root, "examples", "js");
  if (!existsSync(dir)) return new Map();
  return new Map(readdirSync(dir).filter((f) => f.endsWith(".mjs") && !f.startsWith("_")).map((f) => [f.slice(0, -4), readFileSync(join(dir, f), "utf8")]).filter(([, src]) => runnable(src)));
}

// The library's own examples, as the docs give them and as examples/docs/js writes them in JavaScript (tools/docs.mjs),
// served at /run/docs/<slug>.mjs: the program checks itself with node:assert/strict, so in a browser it is given an
// assert of the page's own (src/site/assert.js), which counts the checks it makes. Runnable when that and the package
// are all it imports.
const ASSERT = /^import\s+assert\s+from\s*"node:assert\/strict";?[ \t]*\n?/m;
export const runnableDoc = (src) => ASSERT.test(src) && runnable(src.replace(ASSERT, ""));
export const wrapDoc = (slug, src) => `// examples/docs/js/${slug}.mjs, as a browser runs it: given the fastwsp module and an assert that counts\nexport default async function (fw, assert) {\n${src.replace(ASSERT, "").replace(IMPORT, (_, names) => `const {${names}} = fw;`).replace(/\s+$/, "")}\n}\n`;
// every runnable doc example, slug to source
export function docRuns(root) {
  const dir = join(root, "examples", "docs", "js");
  if (!existsSync(dir)) return new Map();
  return new Map(readdirSync(dir).filter((f) => f.endsWith(".mjs")).map((f) => [f.slice(0, -4), readFileSync(join(dir, f), "utf8")]).filter(([, src]) => runnableDoc(src)));
}

// For the home page, which runs them all: each runnable example's name, and a digest of what it printed in Node, Python
// and Rust (the first 16 hex digits of the SHA-256 of the text), with how Python's and Rust's compare with Node's: the
// same bytes; the same values in the language's own spelling (True or true, None or null, 0.0 or 0); or other.
const digest = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const spelled = (t) => t.replace(/\b(true|True)\b/g, "T").replace(/\b(false|False)\b/g, "F").replace(/\b(null|None)\b/g, "N").replace(/\b(\d+)\.0\b/g, "$1");
export function digests(root, names = {}) {
  const out = (slug, l) => { const f = join(root, "examples", "out", `${slug}.${l}.txt`); return existsSync(f) ? readFileSync(f, "utf8").replace(/\s+$/, "") : null; };
  return [...runs(root).keys()].sort().map((s) => {
    const js = out(s, "js"), kind = (t) => (t === null ? "none" : t === js ? "same" : spelled(t) === spelled(js) ? "spelling" : "other");
    return { s, n: names[s] || s, j: digest(js), py: kind(out(s, "py")), rs: kind(out(s, "rs")) };
  });
}
