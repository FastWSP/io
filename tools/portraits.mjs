#!/usr/bin/env node
// Crops each person's photo (src/data/people.json, those that have one) to its focus and writes two square WebP:
// public/people/<slug>.webp, 320 px, for their page, and public/people/<slug>-s.webp, 96 px, beside their name.
// The photo is read from Wikimedia Commons once, at the review size Commons keeps ready (960 px wide), slowly: one
// file every 12 s, and a refusal (429) waits a minute or more. It is kept in .cache/portraits/, so a run that only
// moves a focus asks Commons for nothing. src/data/portraits.json records what each picture was drawn from; a site
// test fails when a picture is missing, or was drawn from another file or focus than people.json now gives.
//
//   npm run portraits
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
export const PORTRAIT = { sizes: [320, 96], dir: "people" };
export const portraitOf = (slug, small = false) => `/${PORTRAIT.dir}/${slug}${small ? "-s" : ""}.webp`;
// the part of a photo a portrait shows: a square, 1/zoom of the photo's shorter side, centred on the focus as far as
// the photo allows (x and y are fractions of its width and height)
export const square = (W, H, f) => {
  const side = Math.min(W, H) / f.zoom;
  const l = Math.min(Math.max(f.x * W - side / 2, 0), W - side), t = Math.min(Math.max(f.y * H - side / 2, 0), H - side);
  return { l, t, side };
};

const UA = { "User-Agent": "portrait-cropper/0.1 (one request at a time)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function fromCommons(file) {
  const url = `https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/${encodeURIComponent(file)}&width=960`;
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
  const P = JSON.parse(readFileSync(join(root, "src/data/people.json"), "utf8")).people;
  const who = Object.values(P).filter((p) => p.photo);
  const cache = join(root, ".cache/portraits"), outDir = join(root, "public", PORTRAIT.dir);
  mkdirSync(cache, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  const { chromium } = require("@playwright/test");
  const b = await chromium.launch({ channel: "chrome", headless: true });
  const record = {};
  try {
    const page = await b.newPage();
    await page.setContent("<!doctype html><title>portraits</title>");
    for (const p of who) {
      const have = readdirSync(cache).find((f) => f.replace(/\.(jpe?g|png|webp)$/i, "") === p.slug);
      let bytes;
      if (have) bytes = readFileSync(join(cache, have));
      else {
        bytes = await fromCommons(p.photo.file);
        const ext = bytes[0] === 0x89 ? "png" : "jpg";
        writeFileSync(join(cache, `${p.slug}.${ext}`), bytes);
        console.log(`  read ${p.photo.file} from Commons`);
      }
      const mime = bytes[0] === 0x89 ? "image/png" : "image/jpeg";
      const urls = await page.evaluate(async ({ src, f, sizes }) => {
        const img = new Image(); img.src = src; await img.decode();
        const W = img.naturalWidth, H = img.naturalHeight;
        const side = Math.min(W, H) / f.zoom;
        const l = Math.min(Math.max(f.x * W - side / 2, 0), W - side), t = Math.min(Math.max(f.y * H - side / 2, 0), H - side);
        const draw = (from, n, crop) => {
          const c = document.createElement("canvas"); c.width = c.height = n;
          const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
          crop ? g.drawImage(from, l, t, side, side, 0, 0, n, n) : g.drawImage(from, 0, 0, n, n);
          return c;
        };
        return sizes.map((S) => {
          // the crop at the largest S·2^k it holds, then halved down to S, so a large photo is averaged, not sampled
          let n = S;
          while (n * 2 <= side) n *= 2;
          let c = draw(img, n, true);
          while (c.width > S) c = draw(c, c.width / 2, false);
          return c.toDataURL("image/webp", 0.84);
        });
      }, { src: `data:${mime};base64,${bytes.toString("base64")}`, f: p.photo.focus, sizes: PORTRAIT.sizes });
      urls.forEach((u, i) => writeFileSync(join(root, "public", portraitOf(p.slug, i === 1).slice(1)), Buffer.from(u.split(",")[1], "base64")));
      record[p.slug] = { file: p.photo.file, drawn: createHash("sha256").update(bytes).digest("hex").slice(0, 16), focus: p.photo.focus };
      console.log(`${p.slug}: ${PORTRAIT.sizes.join(" and ")} px`);
    }
  } finally { await b.close(); }
  // a picture whose person no longer has a photo is removed
  const keep = new Set(who.flatMap((p) => [portraitOf(p.slug).split("/").pop(), portraitOf(p.slug, true).split("/").pop()]));
  for (const f of readdirSync(outDir)) if (!keep.has(f)) { rmSync(join(outDir, f)); console.log(`removed ${f}`); }
  writeFileSync(join(root, "src/data/portraits.json"), JSON.stringify({
    about: "What each person's portrait was drawn from: the Commons file, the first 16 hex of the sha256 of the copy read, and the focus. Written by tools/portraits.mjs.",
    sizes: PORTRAIT.sizes, people: record }, null, 1) + "\n");
  console.log(`${who.length} portraits in public/${PORTRAIT.dir}/`);
}
