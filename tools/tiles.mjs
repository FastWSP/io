// The tile of each place in the lab: a small picture of the device the place builds, as its film shows it, in the
// light theme and the dark, for the cards that lead to it (the home page's playgrounds), so a place can be found by its
// look and a visitor coming back knows the one they played with.
//
// npm run build && npm run tiles      draw them again (after a place is added, or its device or the world changes)
//
// It opens each place in the lab as built in dist/ (served by vite preview on this machine only), in the installed
// Chrome, headless, as the lab's tests do; holds the film at the moment named below, lets the director's camera settle,
// and keeps only what the world draws (no panel, no text of the page): cropped to the device, with air round it, and
// scaled down by halves to 192 × 144, a WebP of a few kilobytes. public/lab/places/<id>-light.webp and -dark.webp.
//
// What each tile was drawn from (its place's source, the systems' kit and the world) is written to
// src/data/tiles.json, and the site's tests read it back: a place without its tiles, or a tile drawn from another
// version of the source, stops the deploy until they are drawn again. A published tile is never taken away.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { playgrounds } from "./playgrounds.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TILE = { w: 192, h: 144, themes: ["light", "dark"], dir: "lab/places" };
export const tileOf = (id, theme) => `/${TILE.dir}/${id}-${theme}.webp`;

// the moment of each place's film its tile shows (seconds): the device whole and lit, as the visitor saw it working
const AT = { logic: 25, curse: 22, dice: 21, ledger: 29, parity: 22, scale: 23, press: 22, gatehouse: 24, field: 30, lectern: 34, track: 38, grow: 25, socket: 44, reading: 30 };

// what a place's tile is drawn from: its own source, the systems' shared kit, and the world (light, colour, labels)
export const drawnFrom = (id) => {
  const h = createHash("sha256");
  for (const f of [`systems/${id}.js`, "systems/kit.js", "world.js"]) h.update(readFileSync(join(root, "src/lab", f)));
  return h.digest("hex").slice(0, 16);
};

// keep, in the page, what the world drew: the colour of its corner is the world's own; the rows and columns with
// more than a speck on them bound the device; a tile of the size's proportion round it, with air, halved down to size
function draw({ w: TW, h: TH }) {
  const src = document.querySelector("#world"), w = src.width, h = src.height;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.drawImage(src, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, bg = [d[0], d[1], d[2]];
  const rows = new Array(h).fill(0), cols = new Array(w).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 30) { rows[y]++; cols[x]++; }
  }
  const first = (a) => a.findIndex((n) => n > 3), last = (a) => a.length - 1 - [...a].reverse().findIndex((n) => n > 3);
  const x0 = first(cols), x1 = last(cols), y0 = first(rows), y1 = last(rows);
  if (x0 < 0 || y0 < 0) return null;
  let bw = (x1 - x0) * 1.1, bh = (y1 - y0) * 1.1;
  if (bw / bh > TW / TH) bh = (bw * TH) / TW; else bw = (bh * TW) / TH;
  let cur = document.createElement("canvas"); cur.width = Math.round(bw); cur.height = Math.round(bh);
  const cg = cur.getContext("2d"); cg.fillStyle = `rgb(${bg})`; cg.fillRect(0, 0, cur.width, cur.height);
  cg.drawImage(c, -((x0 + x1) / 2 - bw / 2), -((y0 + y1) / 2 - bh / 2));
  const half = (from, nw, nh) => { const n = document.createElement("canvas"); n.width = nw; n.height = nh; const ng = n.getContext("2d"); ng.imageSmoothingQuality = "high"; ng.drawImage(from, 0, 0, nw, nh); return n; };
  while (cur.width / 2 >= TW) cur = half(cur, Math.round(cur.width / 2), Math.round(cur.height / 2));
  return half(cur, TW, TH).toDataURL("image/webp", 0.82);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { places } = playgrounds();
  const missing = places.filter((p) => !(p.id in AT)).map((p) => p.id);
  if (missing.length) throw new Error(`tools/tiles.mjs: name the moment each place's tile shows (AT): ${missing.join(", ")}`);
  const PORT = 4183, base = `http://127.0.0.1:${PORT}`;
  const server = spawn(join(root, "node_modules/.bin/vite"), ["preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: ["ignore", "ignore", "pipe"] });
  let said = "", ended = false;
  server.stderr.on("data", (b) => { said += b; });
  server.on("exit", () => { ended = true; });
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const record = { about: "what each place's tile was drawn from: tools/tiles.mjs (npm run tiles) writes it, tests/site.test.mjs reads it", size: [TILE.w, TILE.h], places: {} };
  try {
    for (let i = 0; ; i++) {
      try { if ((await fetch(`${base}/lab/`)).ok) break; } catch (_) { /* not yet */ }
      if (ended || i > 100) throw new Error(`vite preview did not start on ${PORT}${said ? `:\n${said.split("\n").slice(0, 4).join("\n")}` : ""}`);
      await new Promise((r) => setTimeout(r, 200));
    }
    mkdirSync(join(root, "public", TILE.dir), { recursive: true });
    const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => { throw e; });
    for (const p of places) {
      for (const theme of TILE.themes) {
        await page.goto(`${base}/lab/?sys=${p.codes[0]}&theme=${theme}&play=0&embed=1`);
        await page.waitForFunction((id) => window.lab?.ready && window.lab.system() === id, p.id, { timeout: 30000 });
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate((t) => window.lab.seek(t), AT[p.id]);
        // the director's camera glides to the moment's shot: wait until it holds still, and a few frames more
        await page.waitForFunction(() => new Promise((r) => { const a = window.lab.camera(); setTimeout(() => { const b = window.lab.camera(); r(Math.abs(a.radius - b.radius) < 1e-3 && Math.abs(a.alpha - b.alpha) < 1e-4); }, 250); }), null, { timeout: 30000 });
        await page.waitForTimeout(300);
        const url = await page.evaluate(draw, { w: TILE.w, h: TILE.h });
        if (!url || !url.startsWith("data:image/webp;base64,")) throw new Error(`${p.id} (${theme}): the world drew nothing to keep`);
        const out = join(root, "public", tileOf(p.id, theme));
        writeFileSync(out, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
        console.log(`public${tileOf(p.id, theme)}: at ${AT[p.id]} s`);
      }
      record.places[p.id] = { at: AT[p.id], drawn: drawnFrom(p.id) };
    }
    writeFileSync(join(root, "src/data/tiles.json"), JSON.stringify(record, null, 2) + "\n");
    console.log(`src/data/tiles.json: ${places.length} places, ${TILE.themes.length} tiles each, ${TILE.w} × ${TILE.h}`);
  } finally {
    await browser.close();
    server.kill();
  }
}
