#!/usr/bin/env node
// Checks that fastwsp.com serves the site as built: every file of dist/, byte for byte. A deploy to GitHub Pages can
// be reported done and still serve some of its files empty (on 2026-12-13 one served 55 of its 163 files with no
// bytes), so the pages workflow runs this after every deploy; by hand: npm run build && node tools/served.mjs [base].
// It asks past the CDN's cache, with a query the site ignores, and asks again for a while before it calls a file
// wrong, as a fresh deploy reaches the servers.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const base = (process.argv[2] || "https://fastwsp.com").replace(/\/$/, "");
const fresh = process.env.GITHUB_SHA || String(Date.now());
const ROUNDS = +(process.env.SERVED_ROUNDS || 8), PAUSE = 30_000, AT_ONCE = 8;

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const sha = (b) => createHash("sha256").update(b).digest("hex");
const files = walk(dist).map((p) => relative(dist, p).split("\\").join("/")).sort();
const built = new Map(files.map((p) => [p, readFileSync(join(dist, p))]));
// a page is served at its folder: index.html at /, algorithms/x/index.html at /algorithms/x/
const url = (p) => `${base}/${p.replace(/(^|\/)index\.html$/, "$1")}?served=${fresh}`;

const ask = async (p) => {
  try {
    const r = await fetch(url(p), { headers: { "User-Agent": "fastwsp.com served check" } });
    const body = Buffer.from(await r.arrayBuffer());
    if (r.status !== 200) return `HTTP ${r.status}`;
    const want = built.get(p);
    if (body.length !== want.length) return `${body.length} bytes, built ${want.length}`;
    return sha(body) === sha(want) ? null : `${body.length} bytes, other than built`;
  } catch (e) {
    return `no answer: ${e.cause?.code || e.message}`;
  }
};

let left = files, wrong = new Map();
for (let round = 1; round <= ROUNDS && left.length; round++) {
  if (round > 1) await new Promise((ok) => setTimeout(ok, PAUSE));
  wrong = new Map();
  for (let i = 0; i < left.length; i += AT_ONCE) {
    const part = left.slice(i, i + AT_ONCE);
    (await Promise.all(part.map(ask))).forEach((why, k) => { if (why) wrong.set(part[k], why); });
  }
  console.log(`round ${round}: ${left.length - wrong.size} of ${left.length} served as built`);
  left = [...wrong.keys()];
}
if (wrong.size) {
  for (const [p, why] of wrong) console.error(`${url(p).replace(/\?.*$/, "")}: ${why}`);
  console.error(`${wrong.size} of ${files.length} files are not served as built, after ${ROUNDS} rounds`);
  process.exit(1);
}
console.log(`${base} serves all ${files.length} files as built`);
