// fastwsp.com's link preview: the picture every page names as og:image and twitter:image, public/og/fastwsp.png,
// drawn from the library's data at the version the site pins, so it says the same version and count as the pages.
//
// npm run og          draw it again (after npm run library, at each pin)
//
// It draws in the installed Chrome, headless, as the lab's tests do, with the site's own fonts and colours, at
// 1200 × 630, and writes what it drew from into the picture as a PNG text chunk, `fastwsp-og`: the site's tests read
// it back, so a picture left from another version or count stops the deploy.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const L = JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8"));
const font = (f) => `data:font/woff2;base64,${readFileSync(join(root, "public/fonts", f)).toString("base64")}`;
export const W = 1200, H = 630;

// what the picture says, and the text chunk that records it
export const says = (L) => `version ${L.version}; algorithms ${L.capabilities.length}`;

// McCulloch & Pitts' AND, as the board draws it: two inputs, a unit with bias −1, its output, all at 1
const node = (x, y) => `<circle cx="${x}" cy="${y}" r="22" fill="#f5c242" stroke="#fbf1dc" stroke-width="3"/><text x="${x}" y="${y + 6}" class="n">1</text>`;
const board = `
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="673" y="93" width="474" height="314" rx="20" fill="#7a5433"/>
  <rect x="687" y="107" width="446" height="286" rx="8" fill="#2c2824"/>
  <text x="710" y="144" class="m">AND = relu(x0 + x1 − 1)</text>
  <text x="1110" y="144" class="r">4 of 4 right</text>
  <g stroke="#ece3d3" stroke-width="3"><line x1="770" y1="220" x2="920" y2="270"/><line x1="770" y1="320" x2="920" y2="270"/><line x1="920" y1="270" x2="1060" y2="270"/></g>
  <text x="845" y="232" class="w">1</text><text x="845" y="316" class="w">1</text><text x="990" y="260" class="w">1</text><text x="920" y="316" class="w">b −1</text>
  ${node(770, 220)}${node(770, 320)}${node(920, 270)}${node(1060, 270)}
  ${[["0 0", 830, 432], ["0 1", 910, 432], ["1 0", 830, 484], ["1 1", 910, 484]].map(([t, x, y]) =>
    `<rect x="${x}" y="${y}" width="72" height="44" rx="6" fill="${t === "1 1" ? "#f5c242" : "#ebdfcd"}" stroke="#7a5433" stroke-width="2"/><text x="${x + 36}" y="${y + 28}" class="t">${t}</text>`).join("")}
  <text x="1060" y="480" class="who">McCulloch &amp; Pitts</text>
  <text x="1060" y="504" class="year">1943</text>
</svg>`;

export const page = (L) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: "Inter"; font-weight: 400; src: url(${font("inter-latin-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Inter"; font-weight: 600; src: url(${font("inter-latin-600-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Space Grotesk"; font-weight: 500; src: url(${font("space-grotesk-latin-500-normal.woff2")}) format("woff2"); }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
body { position: relative; background: radial-gradient(120% 120% at 20% 10%, #fdf8f1 0%, #fbf5ec 45%, #f3e9da 100%); color: #3d3833; font-family: "Inter", sans-serif; -webkit-font-smoothing: antialiased; }
svg { position: absolute; left: 0; top: 0; }
.kicker { position: absolute; left: 72px; top: 62px; margin: 0; font: 600 19px/1 "Inter"; letter-spacing: 0.14em; text-transform: uppercase; color: #6b625a; }
.kicker b { color: #b85c00; font-weight: 600; }
h1 { position: absolute; left: 68px; top: 104px; margin: 0; font: 500 80px/1.09 "Space Grotesk"; letter-spacing: -0.01em; color: #1c1917; }
h1 b { color: #b85c00; font-weight: 500; }
.lede { position: absolute; left: 72px; top: 398px; width: 540px; margin: 0; font: 400 26px/1.45 "Inter"; color: #3d3833; }
.foot { position: absolute; left: 72px; top: 546px; margin: 0; font: 400 22px/1.3 "Inter"; color: #6b625a; }
.foot b { color: #1c1917; font-weight: 600; margin-right: 12px; }
.m { font: 600 17px ui-monospace, Menlo, monospace; fill: #f5c242; }
.r { font: 400 15px "Inter"; fill: #e9e2d8; text-anchor: end; }
.n { font: 600 17px "Inter"; fill: #2c2824; text-anchor: middle; }
.w { font: 400 15px ui-monospace, Menlo, monospace; fill: #e9e2d8; text-anchor: middle; }
.t { font: 400 16px ui-monospace, Menlo, monospace; fill: #2c2824; text-anchor: middle; }
.who { font: 400 16px "Inter"; fill: #5a5049; text-anchor: middle; }
.year { font: 500 21px "Space Grotesk"; fill: #b85c00; text-anchor: middle; }
</style></head><body>
<p class="kicker">fastwsp <b>${L.version}</b> · Rust · Python · WebAssembly</p>
<h1>Fast<br><b>Weight-Space</b><br>Programming</h1>
<p class="lede">${L.capabilities.length} algorithms to play with, each with the people who first worked it out.</p>
<p class="foot"><b>fastwsp.com</b>write a network's weights by hand</p>
${board}
</body></html>`;

// a PNG text chunk after the header: keyword, a zero byte, the text
export function withText(png, keyword, text) {
  const data = Buffer.concat([Buffer.from(keyword, "latin1"), Buffer.from([0]), Buffer.from(text, "latin1")]);
  const type = Buffer.from("tEXt", "latin1"), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([type, data])) >>> 0);
  const end = 8 + 8 + png.readUInt32BE(8) + 4;   // the signature, then the header chunk
  return Buffer.concat([png.subarray(0, end), len, type, data, crc, png.subarray(end)]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await p.setContent(page(L), { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    const png = withText(await p.screenshot({ type: "png" }), "fastwsp-og", says(L));
    writeFileSync(join(root, "public/og/fastwsp.png"), png);
    console.log(`public/og/fastwsp.png: ${W} × ${H}, ${says(L)}, ${png.length} bytes`);
  } finally {
    await browser.close();
  }
}
