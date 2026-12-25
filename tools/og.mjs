// fastwsp.com's link previews: the pictures pages name as og:image and twitter:image, drawn from the library's data at
// the version the site pins, so they say the same version and counts as the pages. public/og/fastwsp.png is the
// site's; the design, the people, the score and the notebooks each have their own (public/og/<section>.png, cardOf),
// drawn from what their pages are made of: the design's contents, the works credited, the bands, the laws.
//
// npm run og          draw them again (after npm run library or npm run lld, at each pin)
//
// It draws in the installed Chrome, headless, as the lab's tests do, with the site's own fonts and colours, at
// 1200 × 630, and writes what it drew from into each picture as a PNG text chunk, `fastwsp-og`: the site's tests read
// it back, so a picture left from another version, count or drawing stops the deploy.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";
import { createHash } from "node:crypto";
import { lldPlan } from "./lld-pages.mjs";
import { firstName, tenth } from "./site.mjs";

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

const frame = ({ kicker, h1, lede, foot, board: art }) => `<!doctype html><html><head><meta charset="utf-8"><style>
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
.l { font: 400 15px "Inter"; fill: #e9e2d8; }
.lh { font: 600 15px "Inter"; fill: #f5c242; }
.ln { font: 400 14px ui-monospace, Menlo, monospace; fill: #b8ad9f; }
.lnh { font: 600 14px ui-monospace, Menlo, monospace; fill: #f5c242; }
.tk { font: 400 15px "Inter"; fill: #2c2824; text-anchor: middle; }
.tkb { font: 600 15px "Inter"; fill: #2c2824; text-anchor: middle; }
</style></head><body>
<p class="kicker">${kicker}</p>
<h1>${h1}</h1>
<p class="lede">${lede}</p>
<p class="foot">${foot}</p>
${art}
</body></html>`;
export const page = (L) => frame({ kicker: `fastwsp <b>${L.version}</b> · Rust · Python · WebAssembly`, h1: "Fast<br><b>Weight-Space</b><br>Programming", lede: `${L.capabilities.length} algorithms to play with, each with the people who first worked it out.`, foot: "<b>fastwsp.com</b>write a network's weights by hand", board });

// ---------------------------------------------------------------- a card for each section whose pages are about
// something the site's card does not show: the design, the people, the score and the notebooks, each drawn from the
// data its pages are made from. The site's card stays on the home page, the algorithms, the lab and the rest.
export const CARDS = ["fastwsp", "lld", "people", "wspds", "notebook"];
export const cardOf = (section) => `/og/${CARDS.includes(section) ? section : "fastwsp"}.png`;
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// the chalkboard every card draws on, its title line, and what goes under it
const slate = (title, right, inner, under = "") => `
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="673" y="93" width="474" height="314" rx="20" fill="#7a5433"/>
  <rect x="687" y="107" width="446" height="286" rx="8" fill="#2c2824"/>
  <text x="710" y="144" class="m">${esc(title)}</text>
  <text x="1110" y="144" class="r">${esc(right)}</text>
  ${inner}
  ${under}
</svg>`;
const tiles = (list, y = 432) => { let x = 1147 - list.reduce((a, [, w]) => a + w + 8, -8); return list.map(([t, w, on]) => { const r = `<rect x="${x}" y="${y}" width="${w}" height="44" rx="6" fill="${on ? "#f5c242" : "#ebdfcd"}" stroke="#7a5433" stroke-width="2"/><text x="${x + w / 2}" y="${y + 28}" class="${on ? "tkb" : "tk"}">${esc(t)}</text>`; x += w + 8; return r; }).join(""); };

// what each card is drawn from: the library, the design and the second notebook, as the build reads them
export const cardData = (root) => {
  const L = JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8"));
  return { L, SC: JSON.parse(readFileSync(join(root, "src/data/scaffold.json"), "utf8")), plan: lldPlan({ root, L, V: L.version }) };
};
const credited = (L) => L.works.filter((w) => w.credited.length).sort((a, b) => a.year - b.year);
// as the site's credits name a work's people: up to three by name, more as the first et al.
const who = (w) => { const f = w.people.length ? w.people.map((p) => p.family) : [w.org]; return f.length > 3 ? `${f[0]} et al.` : f.length < 3 ? f.join(" & ") : `${f.slice(0, -1).join(", ")} & ${f.at(-1)}`; };
const CARD = {
  // the design: its contents, §6 open on a few of its parts
  lld: ({ L, plan }) => {
    const parts = plan.pages.filter((p) => p.chapter), row = (n, t, deep, hi) => [n, t.replace(/\s*\([^)]*\)$/, ""), deep, hi];
    const rows = [["0", false, false], ["2", false, false], ["4", false, false], ["6", false, true], ...parts.slice(-3).map((p) => [p.top.num, true]), ["9", false, false], ["11", false, false]]
      .map(([n, deep, hi]) => { const h = plan.byNum.get(n); if (!h) throw new Error(`the design has no §${n}`); return row(n, plan.short(h).replace(/[`*]/g, ""), deep, hi); });
    const inner = rows.map(([n, t, deep, hi], k) => { const y = 180 + k * 24, x = deep ? 760 : 712; return `<text x="${x}" y="${y}" class="${hi ? "lnh" : "ln"}">${deep ? n : "§" + n}</text><text x="${x + (deep ? 46 : 40)}" y="${y}" class="${hi ? "lh" : "l"}">${esc(t.length > 40 ? t.slice(0, 39).replace(/\s+\S*$/, "") + "…" : t)}</text>`; }).join("");
    return { kicker: `fastwsp <b>${L.version}</b> · LLD · its design`, h1: "How it is<br><b>built</b>,<br>and why", lede: `Its design in ${plan.pages.length + 1} pages, each opening with the question it answers.`, foot: "<b>fastwsp.com/lld</b>read it part by part",
      board: slate("FASTWSP-SPEC-LLD.md", `v${L.version}`, inner, tiles([[`${plan.chapters.length} chapters`, 120], [`${parts.length} hard parts`, 128, true]])) };
  },
  // the people: a few of the works by year, over every credited work's year on one line
  people: ({ L }) => {
    const ws = credited(L), first = ws[0].year, last = ws.at(-1).year;
    const pick = [["Fisher", 1925], ["McCulloch", 1943], ["Dantzig", 1951], ["Land", 1960], ["Porter", 1980], ["Haber", 1991], ["Chen", 2015], ["Dettmers", 2022]]
      .map(([f, y]) => { const w = ws.find((x) => x.year === y && firstName(x) === f); if (!w) throw new Error(`no credited work of ${f}, ${y}`); return w; });
    const inner = pick.map((w, k) => { const y = 178 + k * 22; return `<text x="712" y="${y}" class="${k === 1 ? "lnh" : "ln"}">${w.year}</text><text x="768" y="${y}" class="${k === 1 ? "lh" : "l"}">${esc(who(w))}</text>`; }).join("");
    const x = (yr) => 712 + ((yr - first) / (last - first)) * 396, seen = {};
    const dots = ws.map((w) => { const k = (seen[w.year] = (seen[w.year] || 0) + 1) - 1; return `<circle cx="${x(w.year).toFixed(1)}" cy="${372 - k * 7}" r="3" fill="${w.year === 1943 ? "#f5c242" : "#ece3d3"}"/>`; }).join("");
    return { kicker: `fastwsp <b>${L.version}</b> · ${first} to ${last}`, h1: "The<br><b>people</b><br>behind it", lede: `${ws.length} works that fastwsp's ${L.capabilities.length} algorithms rest on, each credited by name and year.`, foot: "<b>fastwsp.com/people</b>every algorithm, its people",
      board: slate("the works credited", `${first} to ${last}`, inner + `<line x1="712" y1="380" x2="1108" y2="380" stroke="#6b625a" stroke-width="1.5"/>` + dots, tiles([[`${ws.length} works`, 104], [`${L.capabilities.length} algorithms`, 142, true]])),
      who: pick.map((w) => `${w.year} ${who(w)}`) };
  },
  // the score: how many algorithms fall in each band, and how many in each tenth of the scale, by band
  wspds: ({ L }) => {
    const caps = L.capabilities, BANDS = ["Law", "Proof", "Bound", "Trial", "Frontier"], fill = { Law: "#f5c242", Proof: "#ece3d3", Bound: "#e08a3c", Trial: "#b8ad9f", Frontier: "#7d7268" };
    const n = Object.fromEntries(BANDS.map((b) => [b, caps.filter((c) => c.band === b).length]));
    if (BANDS.reduce((a, b) => a + n[b], 0) !== caps.length) throw new Error("an algorithm in no band the card knows");
    const mean = tenth(caps.reduce((a, c) => a + c.cds, 0) / caps.length).toFixed(1);
    let at = 712;
    const bar = BANDS.map((b) => { const w = (n[b] / caps.length) * 396, r = `<rect x="${at.toFixed(1)}" y="168" width="${Math.max(w - 2, 1).toFixed(1)}" height="24" rx="3" fill="${fill[b]}"/>`; at += w; return r; }).join("");
    const legend = BANDS.map((b, k) => { const y = 236 + k * 26; return `<rect x="712" y="${y - 11}" width="12" height="12" rx="2" fill="${fill[b]}"/><text x="734" y="${y}" class="l">${b}</text><text x="870" y="${y}" class="ln" text-anchor="end">${n[b]}</text>`; }).join("");
    // a tenth of the scale a column, 90 to 100 the last; each column stacked by band, its height its count
    const bins = Array.from({ length: 10 }, (_, k) => caps.filter((c) => Math.min(9, Math.floor(c.cds / 10)) === k));
    const top = Math.max(...bins.map((x) => x.length)), unit = 140 / top;
    const cols = bins.map((x, k) => { let y = 372; return BANDS.map((b) => { const h = x.filter((c) => c.band === b).length * unit; if (!h) return ""; y -= h; return `<rect x="${(912 + k * 19.6).toFixed(1)}" y="${y.toFixed(1)}" width="16" height="${h.toFixed(1)}" fill="${fill[b]}"/>`; }).join(""); }).join("");
    return { kicker: `fastwsp <b>${L.version}</b> · WSPDS`, h1: "What<br><b>mathematics</b><br>fixes", lede: `A score from 0 to 100 for each of the ${caps.length} algorithms: how much of its result is fixed.`, foot: "<b>fastwsp.com/wspds</b>the method, the record, the data",
      board: slate("WSPDS = G + K + C + S", `mean ${mean}`, bar + legend + cols + `<line x1="910" y1="373" x2="1108" y2="373" stroke="#6b625a" stroke-width="1.5"/><text x="912" y="390" class="ln">0</text><text x="1108" y="390" class="ln" text-anchor="end">100</text>`, tiles([[`${BANDS.length} bands`, 104], [`${caps.length} algorithms`, 142, true]])) };
  },
  // the notebooks: the second's laws, each held, run again in the browser
  notebook: ({ L, SC }) => {
    const held = SC.laws.filter((l) => l.state === "green").length, cols = 11;
    const inner = SC.laws.map((l, k) => { const x = 712 + (k % cols) * 36, y = 176 + Math.floor(k / cols) * 44, on = l.state === "green"; return `<rect x="${x}" y="${y}" width="30" height="34" rx="5" fill="${on ? "#f5c242" : "#6b625a"}"/><text x="${x + 15}" y="${y + 22}" class="n">${l.n}</text>`; }).join("");
    return { kicker: `fastwsp <b>${L.version}</b> · WebAssembly · Web Workers`, h1: "The<br><b>notebook</b>,<br>live", lede: "fastwsp measures and checks itself in your browser, exactly, at a button.", foot: "<b>fastwsp.com/notebook</b>press a button, watch it run",
      board: slate(SC.file, `${held} of ${SC.laws.length} hold`, inner + `<text x="712" y="294" class="l">Its ${SC.laws.length} laws, each held by a test in the library's gate,</text><text x="712" y="318" class="l">run again here, in a Web Worker, through WebAssembly:</text><rect x="712" y="340" width="200" height="34" rx="8" fill="#f5c242"/><text x="812" y="362" class="tkb">Run the ${SC.laws.length} laws here</text>`, tiles([[`${SC.laws.length} laws`, 96], [`${held} held`, 96, true]])) };
  },
};
// a section card's page, and what its picture records: the card, the version and a digest of the page it was drawn
// from, so a change to the data it shows, or to how it is drawn, asks for it to be drawn again
export const cardPage = (card, D) => (card === "fastwsp" ? page(D.L) : frame(CARD[card](D)));
export const saysOf = (card, D) => (card === "fastwsp" ? says(D.L) : `${card}; version ${D.L.version}; drawn ${createHash("sha256").update(cardPage(card, D)).digest("hex").slice(0, 16)}`);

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
    const D = cardData(root);
    for (const card of CARDS) {
      await p.setContent(cardPage(card, D), { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      const png = withText(await p.screenshot({ type: "png" }), "fastwsp-og", saysOf(card, D));
      writeFileSync(join(root, `public/og/${card}.png`), png);
      console.log(`public/og/${card}.png: ${W} × ${H}, ${saysOf(card, D)}, ${png.length} bytes`);
    }
  } finally {
    await browser.close();
  }
}
