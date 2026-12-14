#!/usr/bin/env node
// Draws each figure beside a credited work (src/data/figures.json) into a small picture: public/figures/<key>.webp, the
// whole of the file on white, 4:3, at twice the size a page shows it. The file is read from Wikimedia Commons once, at a
// size Commons keeps ready (500 px wide, one of its standard sizes), slowly: one file every 12 s, and a refusal (429)
// waits a minute or more. It is kept in .cache/figures/ under its key and that width, so a run asks Commons only for a
// new file or a new width. src/data/figures.drawn.json records what each
// picture was drawn from; a site test fails when a picture is missing or was drawn from another file.
//
//   npm run figures
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
export const FIGURE = { w: 384, h: 288, dir: "figures" };
const WIDTH = 500;
export const figureOf = (key) => `/${FIGURE.dir}/${key}.webp`;

const UA = { "User-Agent": "figure-drawer/0.1 (one request at a time)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function fromCommons(file) {
  const url = `https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/${encodeURIComponent(file)}&width=${WIDTH}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = 12000 - (Date.now() - last);
    if (wait > 0) await sleep(wait);
    last = Date.now();
    const r = await fetch(url, { headers: UA, redirect: "follow" });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status !== 429 && r.status !== 503) throw new Error(`${file}: Commons answered ${r.status}`);
    const back = Math.max(60, +(r.headers.get("retry-after") || 0)) * (attempt + 1);
    console.log(`  ${r.status} from Commons, waiting ${back}s`);
    await sleep(back * 1000);
  }
  throw new Error(`${file}: Commons kept refusing`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const F = JSON.parse(readFileSync(join(root, "src/data/figures.json"), "utf8")).figures;
  const cache = join(root, ".cache/figures"), outDir = join(root, "public", FIGURE.dir);
  mkdirSync(cache, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  const { chromium } = require("@playwright/test");
  const b = await chromium.launch({ channel: "chrome", headless: true });
  const record = {};
  try {
    const page = await b.newPage();
    await page.setContent("<!doctype html><title>figures</title>");
    for (const [key, f] of Object.entries(F)) {
      const have = readdirSync(cache).find((n) => n.replace(/\.(jpe?g|png|webp)$/i, "") === `${key}@${WIDTH}`);
      let bytes;
      if (have) bytes = readFileSync(join(cache, have));
      else {
        bytes = await fromCommons(f.file);
        writeFileSync(join(cache, `${key}@${WIDTH}.${bytes[0] === 0x89 ? "png" : "jpg"}`), bytes);
        console.log(`  read ${f.file} from Commons, ${WIDTH} px wide`);
      }
      const mime = bytes[0] === 0x89 ? "image/png" : "image/jpeg";
      const url = await page.evaluate(async ({ src, w, h }) => {
        const img = new Image(); img.src = src; await img.decode();
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
        g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
        // the whole picture, as large as the card holds with a margin of 4%
        const m = Math.round(w * 0.04), s = Math.min((w - 2 * m) / img.naturalWidth, (h - 2 * m) / img.naturalHeight);
        const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
        g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        return c.toDataURL("image/webp", 0.86);
      }, { src: `data:${mime};base64,${bytes.toString("base64")}`, w: FIGURE.w, h: FIGURE.h });
      writeFileSync(join(root, "public", figureOf(key).slice(1)), Buffer.from(url.split(",")[1], "base64"));
      record[key] = { file: f.file, drawn: createHash("sha256").update(bytes).digest("hex").slice(0, 16) };
      console.log(`${key}: ${FIGURE.w} × ${FIGURE.h}`);
    }
  } finally { await b.close(); }
  // a picture no figure names any more is removed
  const keep = new Set(Object.keys(F).map((k) => figureOf(k).split("/").pop()));
  for (const n of readdirSync(outDir)) if (!keep.has(n)) { rmSync(join(outDir, n)); console.log(`removed ${n}`); }
  writeFileSync(join(root, "src/data/figures.drawn.json"), JSON.stringify({
    about: "What each figure's picture was drawn from: the Commons file and the first 16 hex of the sha256 of the copy read. Written by tools/figures.mjs.",
    size: [FIGURE.w, FIGURE.h], figures: record }, null, 1) + "\n");
  console.log(`${Object.keys(F).length} figures in public/${FIGURE.dir}/`);
}
