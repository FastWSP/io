// What fastwsp.com promises, checked on the build in dist/ before it is deployed (npm run verify runs it):
//   - every address it has ever served, every anchor on its pages and every address other sites link to still works;
//   - every link inside the site lands on a page and, with a #, on an id that page has;
//   - search engines, link previews and agents see the same site: the sitemap, robots.txt, llms.txt, each page's
//     title, description, canonical address, Open Graph and Twitter cards and its structured data agree with what is
//     built;
//   - every version it shows is the one it pins, and every number is the library's at that version;
//   - the notices of everything it redistributes are served, and nothing private is.
// It needs no network and no dependency: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { served, baseline } from "./baseline.mjs";
import { SITE, CSP, CARD_ALT, esc, cap, personId, workId, md as docMarkdown, plain as plainWords, tenth } from "../tools/site.mjs";
import { markdown } from "../tools/markdown.mjs";
import { notebook as notebookHtml } from "../tools/ipynb.mjs";
import { PORTRAIT, portraitOf } from "../tools/portraits.mjs";
import { FIGURE, figureOf } from "../tools/figures.mjs";
import { tex, texTerms } from "../tools/tex.mjs";
import { playgrounds } from "../tools/playgrounds.mjs";
import { says, saysOf, cardData, CARDS } from "../tools/og.mjs";
import { TILE, tileOf, drawnFrom } from "../tools/tiles.mjs";
import { runs, wrap, digests, docRuns, wrapDoc } from "../tools/run.mjs";
import { lldPlan } from "../tools/lld-pages.mjs";
import { GUIDE } from "../tools/lld-guide.mjs";
import { OUTSIDE } from "../tools/lld-outside.mjs";
import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const read = (p) => readFileSync(join(root, p), "utf8");
const json = (p) => JSON.parse(read(p));
const L = json("src/data/library.json");
const W = json("src/data/wspds.json");
const PEOPLE = json("src/data/people.json").people;
// the works the attributions say are not yet read here, whose people have no page (people.json's unread)
const UNREAD = json("src/data/people.json").unread || {};
const DRAWN = json("src/data/portraits.json");
const pin = json("package.json").dependencies["@fastwsp/fastwsp"];
const caps = L.capabilities;
const SC = json("src/data/scaffold.json");
const LLD = json("src/data/lld.json");
const slug = (c) => c.code.toLowerCase();

const now = served();
const html = {};       // url -> its text
for (const u of now.urls) if (u.endsWith("/") || u.endsWith(".html")) html[u] = readFileSync(join(dist, u.endsWith("/") ? `${u}index.html` : u), "utf8");
const pages = Object.keys(html);
const content = pages.filter((u) => u !== "/404.html");
const fileOf = (path) => join(dist, path.endsWith("/") ? `${path}index.html` : path);
const isServed = (path) => existsSync(fileOf(path)) && statSync(fileOf(path)).isFile();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const metas = (h, attr, name) => [...h.matchAll(new RegExp(`<meta ${attr}="${name.replace(/[.:]/g, "\\$&")}" content="([^"]*)"`, "g"))].map((m) => decode(m[1]));
const eq = (a, b) => a === b;
const meta1 = (h, attr, name) => { const m = metas(h, attr, name); return m.length === 1 ? m[0] : undefined; };
// the words beside a rule as shown: a text holding a subscript letter left to a stray font (ᵢ ᵣ ᵤ ᵥ ᵦ ᵧ ᵨ ᵩ ᵪ ⱼ, and ₔ to
// ₜ) has every run of subscripts in it set as a subscript of the plain letters, each Unicode subscript read as the
// character it lowers; a text without one is shown as written
const LOWERED = Object.fromEntries("ᵢi ᵣr ᵤu ᵥv ᵦβ ᵧγ ᵨρ ᵩφ ᵪχ ⱼj ₀0 ₁1 ₂2 ₃3 ₄4 ₅5 ₆6 ₇7 ₈8 ₉9 ₊+ ₋− ₌= ₍( ₎) ₐa ₑe ₒo ₓx ₔə ₕh ₖk ₗl ₘm ₙn ₚp ₛs ₜt".split(" ").map((p) => [...p]));
const shownIs = (t) => (/[ᵢᵣᵤᵥᵦᵧᵨᵩᵪⱼₔₕₖₗₘₙₚₛₜ]/u.test(t) ? esc(t).replace(/[ᵢᵣᵤᵥᵦᵧᵨᵩᵪⱼ₀-₉₊₋₌₍₎ₐₑₒₓₔₕₖₗₘₙₚₛₜ]+/gu, (run) => `<sub>${[...run].map((c) => LOWERED[c]).join("")}</sub>`) : esc(t));
const linkHref = (h, rel) => [...h.matchAll(new RegExp(`<link rel="${rel}" href="([^"]*)"`, "g"))].map((m) => m[1]);
const headOf = (h) => (h.match(/<head>([\s\S]*?)<\/head>/) || [, ""])[1];   // an inline <svg> has <title>s of its own
const titleOf = (head) => { const m = [...head.matchAll(/<title>([^<]*)<\/title>/g)]; return m.length === 1 ? decode(m[0][1]) : undefined; };
const ldOf = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const local = (url) => { const u = new URL(url, SITE.url); return u.origin === SITE.url ? { path: u.pathname, hash: decodeURIComponent(u.hash.slice(1)), search: u.searchParams } : null; };

// ------------------------------------------------------------------------------------------- nothing published is lost
test("every address the site has ever served is still built", () => {
  const gone = baseline().urls.filter((u) => !isServed(u));
  assert.deepEqual(gone, [], `no longer built: ${gone.join(" ")}`);
});

test("every anchor a link may point at is still on its page", () => {
  // retired on purpose, each with its reason, and never one that another site links to
  const retired = new Map(read("tests/baseline/retired-anchors.txt").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t")));
  for (const [a, why] of retired) assert.ok(why && why.length > 10, `${a}: retired without a reason`);
  for (const l of read("tests/baseline/inbound.txt").split("\n").filter((x) => x && !x.startsWith("#"))) {
    const u = local(l.split("\t")[0]);
    if (u.hash) assert.ok(!retired.has(`${u.path}#${u.hash}`), `${u.path}#${u.hash} is linked from outside and cannot be retired`);
  }
  const lost = [];
  for (const [u, ids] of Object.entries(baseline().anchors)) {
    const have = new Set(now.anchors[u] || []);
    for (const id of ids) if (!have.has(id) && !retired.has(`${u}#${id}`)) lost.push(`${u}#${id}`);
  }
  assert.deepEqual(lost, [], `anchors gone: ${lost.join(" ")}`);
});

test("every address other sites link to still works, the lab's blocks, places and scenes included", () => {
  const lines = read("tests/baseline/inbound.txt").split("\n").filter((l) => l && !l.startsWith("#"));
  assert.ok(lines.length >= 72, "the list of outside links shrank");
  const registry = json("src/lab/registry.json");
  const codes = new Set(registry.capabilities.map((c) => c.code));
  const PG = playgrounds();
  const lab = read("src/lab/lab.js");
  for (const line of lines) {
    const u = local(line.split("\t")[0]);
    assert.ok(isServed(u.path), `${line}: not built`);
    for (const [k, v] of u.search) {
      assert.ok(lab.includes(`Q.get('${k}')`), `${line}: the lab no longer reads ?${k}`);
      if (k === "block" || k === "sys") assert.ok(codes.has(v), `${line}: ${v} is not in the registry`);
      if (k === "sys") assert.ok(PG.places.some((p) => p.codes.includes(v)), `${line}: ${v} has no place of its own`);
      if (k === "scene") assert.ok(PG.scenes.some((s) => s.id === v), `${line}: no scene ${v}`);
    }
  }
});

test("every link inside the site lands on a page, and on an id that page has", () => {
  const broken = [];
  for (const u of pages) {
    for (const [, attr, href] of html[u].matchAll(/\s(href|src)="([^"]+)"/g)) {
      if (/^(https?:)?\/\//.test(href) && !href.startsWith(SITE.url) && !href.startsWith("//")) continue;
      if (/^(mailto:|data:|#$)/.test(href)) continue;
      const t = local(href.startsWith("#") ? u + href : href);
      if (!t) continue;
      if (!isServed(t.path)) { broken.push(`${u} ${attr}=${href}`); continue; }
      if (t.hash && !(now.anchors[t.path] || []).includes(t.hash) && !t.path.startsWith("/lab/")) broken.push(`${u} ${href} (no id ${t.hash})`);
    }
  }
  assert.deepEqual(broken, [], broken.slice(0, 20).join("\n"));
});

// ---------------------------------------------------------------- what search engines, link previews and agents see
test("the sitemap lists exactly the pages built for reading, and robots.txt points to it", () => {
  const locs = [...read("dist/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, "an address is in the sitemap twice");
  assert.deepEqual([...locs].sort(), content.map((u) => SITE.url + u).sort());
  const robots = read("dist/robots.txt");
  assert.match(robots, new RegExp(`^Sitemap: ${SITE.url}/sitemap.xml$`, "m"));
  assert.doesNotMatch(robots, /^Disallow:\s*\S/m, "robots.txt keeps something from being read");
});

test("each page names itself once and the same way to search engines, link previews and agents", () => {
  const titles = new Map(), canon = new Map(), problems = [];
  const check = (ok, what) => { if (!ok) problems.push(what); };
  for (const u of pages) {
    const page = html[u], h = headOf(page), at = (x) => `${u}: ${x}`;
    check(/^<!doctype html>\n<html lang="en">/.test(page), at("doctype and language"));
    check(/<meta charset="utf-8">/.test(h), at("charset"));
    check(/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(h), at("viewport"));
    check(eq(metas(h, "http-equiv", "Content-Security-Policy")[0], CSP), at("the Content-Security-Policy is the site's"));
    const title = titleOf(h);
    check(title && title.length >= 10 && title.includes("FastWSP"), at(`title "${title}"`));
    const description = meta1(h, "name", "description");
    check(description && description.length >= (u === "/404.html" ? 10 : 40), at("description"));
    check(!/\*\*|`|\[[^\]]*\]\(|&amp;|\$\$|undefined|null|NaN/.test(description + title), at("raw markup or a missing value in the title or description"));
    if (u === "/404.html") { check(meta1(h, "name", "robots") === "noindex", at("not found is not indexed")); continue; }
    check(!metas(h, "name", "robots").length, at("no robots meta on a page for reading"));
    const canonical = linkHref(h, "canonical");
    check(canonical.length === 1 && canonical[0] === SITE.url + u, at("canonical is its own address, once"));
    check(eq(meta1(h, "property", "og:url"), SITE.url + u), at("og:url"));
    check(eq(meta1(h, "property", "og:site_name"), SITE.name), at("og:site_name"));
    check(["website", "article", "profile"].includes(meta1(h, "property", "og:type")), at("og:type"));
    const ogTitle = meta1(h, "property", "og:title"), ogDesc = meta1(h, "property", "og:description");
    check(ogTitle && ogDesc, at("og:title and og:description"));
    check(eq(meta1(h, "name", "twitter:title"), ogTitle), at("twitter:title is og:title"));
    check(meta1(h, "name", "twitter:description"), at("twitter:description"));
    check(eq(meta1(h, "name", "twitter:card"), "summary_large_image"), at("twitter:card"));
    const image = meta1(h, "property", "og:image");
    check(eq(meta1(h, "name", "twitter:image"), image), at("twitter:image is og:image"));
    const img = image && local(image);
    check(img && isServed(img.path), at(`og:image ${image} is served`));
    if (!img || !isServed(img.path)) continue;
    const png = readFileSync(fileOf(img.path));
    check(eq(png.toString("latin1", 1, 4), "PNG"), at("og:image is a PNG"));
    check(eq(String(png.readUInt32BE(16)), meta1(h, "property", "og:image:width")), at("og:image:width is the picture's"));
    check(eq(String(png.readUInt32BE(20)), meta1(h, "property", "og:image:height")), at("og:image:height is the picture's"));
    check(png.length < 5 * 1024 * 1024, at("og:image under 5 MB, as previews require"));
    check(eq(meta1(h, "name", "author"), SITE.author.name), at("author"));
    check(!titles.has(title), at(`same title as ${titles.get(title)}`)); titles.set(title, u);
    check(!canon.has(canonical[0]), at("same canonical as another page")); canon.set(canonical[0], u);
  }
  assert.deepEqual(problems, [], `${problems.length} problems:\n${problems.slice(0, 40).join("\n")}`);
});

test("the picture every link preview shows says the pinned version and the library's count", () => {
  // tools/og.mjs (npm run og) draws it from library.json and writes what it drew from into it, a PNG text chunk; a
  // picture left from another release shows another version and count in the preview of every page, which no other
  // test would see
  const png = readFileSync(join(dist, "og/fastwsp.png")), text = {}, bad = [];
  assert.equal(png.toString("latin1", 0, 8), "\x89PNG\r\n\x1a\n", "og/fastwsp.png is not a PNG");
  for (let at = 8; at < png.length;) {
    const n = png.readUInt32BE(at), type = png.subarray(at + 4, at + 8), data = png.subarray(at + 8, at + 8 + n);
    if ((crc32(Buffer.concat([type, data])) >>> 0) !== png.readUInt32BE(at + 8 + n)) bad.push(type.toString("latin1"));
    if (type.toString("latin1") === "tEXt") { const z = data.indexOf(0); text[data.toString("latin1", 0, z)] = data.toString("latin1", z + 1); }
    at += 12 + n;
  }
  assert.deepEqual(bad, [], "og/fastwsp.png has chunks that do not check");
  assert.equal(text["fastwsp-og"], says(L), "og/fastwsp.png was drawn for another version or count: npm run og");
  assert.equal(text["fastwsp-og"], `version ${pin}; algorithms ${caps.length}`, "og/fastwsp.png is not of the pin");
  assert.ok(readFileSync(join(root, "public/og/fastwsp.png")).equals(png), "the built picture is not public/og/fastwsp.png");
});

test("each section's pages show its own picture in a link preview, drawn from what its pages are made of, at the pin", () => {
  // tools/og.mjs draws a card for the design, the people, the score and the notebooks from their data, and records in
  // each a digest of what it drew; a card left from another release, or from data since changed, stops the deploy
  const D = cardData(root), chunk = (png) => { for (let at = 8; at < png.length;) { const n = png.readUInt32BE(at), type = png.toString("latin1", at + 4, at + 8); if (type === "tEXt") { const data = png.subarray(at + 8, at + 8 + n), z = data.indexOf(0); if (data.toString("latin1", 0, z) === "fastwsp-og") return data.toString("latin1", z + 1); } at += 12 + n; } return null; };
  assert.deepEqual(Object.keys(CARD_ALT).sort(), [...CARDS].sort(), "a picture with no alt, or an alt with no picture");
  for (const card of CARDS) {
    const png = readFileSync(join(dist, `og/${card}.png`));
    assert.equal(chunk(png), saysOf(card, D), `og/${card}.png was drawn from other data, or drawn otherwise: npm run og`);
    assert.ok(chunk(png).includes(`version ${pin}`), `og/${card}.png is not of the pin`);
    assert.ok(readFileSync(join(root, `public/og/${card}.png`)).equals(png), `the built og/${card}.png is not public/og/${card}.png`);
  }
  const want = (u) => (/^\/(lld|people|wspds|notebook)\//.exec(u) || [, "fastwsp"])[1];
  for (const u of content) {
    const image = meta1(headOf(html[u]), "property", "og:image");
    assert.equal(image, `${SITE.url}/og/${want(u)}.png`, `${u}: its link preview shows another section's picture`);
    // and says what it shows, the same to both
    assert.equal(meta1(headOf(html[u]), "property", "og:image:alt"), CARD_ALT[want(u)], `${u}: its picture's alt is not what the picture shows`);
    assert.equal(meta1(headOf(html[u]), "name", "twitter:image:alt"), CARD_ALT[want(u)], `${u}: twitter:image:alt is not og:image:alt`);
  }
});

// a WebP's width and height, from its first chunk (lossy, lossless or extended), or null if it is not one
const webpSize = (b) => {
  if (b.length < 30 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WEBP" || b.readUInt32LE(4) !== b.length - 8) return null;
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : null;
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return b[20] === 0x2f ? [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1] : null; }
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
};

test("each playground on the home page shows its device's tile, in both themes, drawn from the lab as it is", () => {
  // tools/tiles.mjs (npm run tiles) draws them from the lab as built and records what each was drawn from; a place
  // added without its tiles, or a device changed after its tile was drawn, would show nothing or the wrong thing
  const rec = json("src/data/tiles.json"), home = html["/"];
  assert.deepEqual(rec.size, [TILE.w, TILE.h], "src/data/tiles.json is not of the tiles' size");
  for (const p of playgrounds().places) {
    const r = rec.places[p.id];
    assert.ok(r, `${p.id} has no tile: npm run build && npm run tiles`);
    assert.equal(r.drawn, drawnFrom(p.id), `${p.id}'s tile was drawn from another version of its place, the systems' kit or the world: npm run build && npm run tiles`);
    const card = home.match(new RegExp(`<li class="acard place"><a href="/algorithms/${p.codes[0].toLowerCase()}/">(.*?)</a></li>`));
    assert.ok(card, `the home page has no card for ${p.id}`);
    for (const t of TILE.themes) {
      const u = tileOf(p.id, t), b = readFileSync(join(dist, u));
      assert.deepEqual(webpSize(b), [TILE.w, TILE.h], `${u} is not a ${TILE.w} × ${TILE.h} WebP`);
      assert.ok(b.length < 16384, `${u} is ${b.length} bytes, more than a tile should be`);
      assert.ok(readFileSync(join(root, "public", u)).equals(b), `the built ${u} is not public${u}`);
      assert.ok(card[1].includes(`<img class="tile-${t}" src="${u}" width="${TILE.w / 2}" height="${TILE.h / 2}" alt="" loading="lazy" decoding="async">`), `${p.id}'s card does not show ${u} at half its size, as a picture with no words of its own`);
    }
  }
});

test("structured data parses, and every address in it is built", () => {
  for (const u of content) {
    const blocks = ldOf(html[u]);
    assert.ok(blocks.length, `${u}: no structured data`);
    for (const b of blocks) {
      assert.equal(b["@context"], "https://schema.org", `${u}: @context`);
      const walk = (x) => {
        if (Array.isArray(x)) return x.forEach(walk);
        if (x && typeof x === "object") return Object.values(x).forEach(walk);
        if (typeof x === "string" && x.startsWith(SITE.url)) { const t = local(x); assert.ok(isServed(t.path), `${u}: structured data names ${x}, which is not built`); }
      };
      walk(b);
      if (b["@type"] === "BreadcrumbList") {
        const shown = [...html[u].matchAll(/<nav class="crumbs"[\s\S]*?<\/nav>/g)][0][0];
        const names = [...shown.matchAll(/<(?:a href="[^"]*"|span aria-current="page")>([^<]*)</g)].map((m) => decode(m[1]));
        assert.deepEqual(b.itemListElement.map((i) => i.name), names, `${u}: the breadcrumbs shown and in structured data differ`);
        assert.equal(b.itemListElement.at(-1).item, SITE.url + u, `${u}: the last breadcrumb is the page itself`);
      }
    }
  }
});

test("llms.txt describes the site as built: every link lands, every algorithm is there once, at the pinned version", () => {
  const t = read("dist/llms.txt");
  assert.match(t, /^# FastWSP: Fast Weight-Space Programming\n\n> /);
  assert.ok(t.includes(`The library is fastwsp ${pin}:`), "llms.txt names another version");
  const links = [...t.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map((m) => m[1]);
  for (const l of links) { const x = local(l); if (x) assert.ok(isServed(x.path), `llms.txt links ${l}, which is not built`); }
  for (const c of caps) {
    const n = links.filter((l) => l === `${SITE.url}/algorithms/${slug(c)}/`).length;
    assert.equal(n, 1, `llms.txt lists ${c.code} ${n} times`);
  }
  assert.ok(t.includes(`All algorithms](${SITE.url}/algorithms/): the ${caps.length}, by stratum`), "llms.txt counts the algorithms wrongly");
  assert.doesNotMatch(t, /undefined|NaN|\[object/);
});

test("no page's description, nor any line of llms.txt, reads one word twice where a code span's backticks went", () => {
  // a parameter named by the word beside it, "a layer after `after`" or "over `categories` categories", read "after
  // after" in plain text; it keeps a mark there, in quotes. "and and or" names two of logic's operators, and stays
  const twice = (x) => [...x.matchAll(/\b([A-Za-z]{2,})\s+\1\b/gi)].filter((m) => !/^and and$/i.test(m[0]) || !/^\s+(?:or|not)\b/.test(x.slice(m.index + m[0].length))).map((m) => m[0]);
  const bad = [];
  for (const u of content) for (const name of ["description", "og:description", "twitter:description"]) {
    for (const d of [...metas(html[u], "name", name), ...metas(html[u], "property", name)]) for (const w of twice(d)) bad.push(`${u} ${name}: "${w}"`);
  }
  for (const l of read("dist/llms.txt").split("\n")) for (const w of twice(l)) bad.push(`llms.txt: "${w}" in ${l.slice(0, 80)}`);
  assert.deepEqual(bad, [], "a description reads one word twice");
  // the descriptions that read so before, each with its mark
  for (const [u, said] of [["/algorithms/grow-net2deeper/", "An identity layer after “after”."], ["/algorithms/stat-cohen-kappa/", "over “categories” categories:"], ["/algorithms/stat-pk/", "of a text of “units” units against"], ["/algorithms/align-common-run/", "of at least “least” tokens"], ["/algorithms/graph-propagate/", "“steps” steps of"], ["/algorithms/read-decision-list/", "over “inputs” inputs and “outputs” outputs"]]) {
    assert.ok(meta1(html[u], "name", "description")?.includes(said), `${u}: its description does not read "${said}"`);
  }
});

// ------------------------------------------------------------------------------------------ one version, everywhere
test("everything that names a fastwsp version names the pinned one", () => {
  assert.equal(json("node_modules/@fastwsp/fastwsp/package.json").version, pin, "installed npm package");
  for (const dir of ["tools/library", "examples/rust"]) {
    assert.match(read(`${dir}/Cargo.toml`), new RegExp(`fastwsp = (?:\\{ version = )?"=${pin.replace(/\./g, "\\.")}"`), `${dir}/Cargo.toml pins another fastwsp`);
    const lock = read(`${dir}/Cargo.lock`).match(/name = "fastwsp"\nversion = "([^"]+)"/);
    assert.equal(lock && lock[1], pin, `${dir}/Cargo.lock has another fastwsp`);
  }
  assert.equal(L.version, pin, "src/data/library.json");
  assert.equal(L.sources.crate, `fastwsp ${pin} (crates.io)`, "library.json's crate");
  assert.ok(L.sources.python === null || L.sources.python === `fastwsp ${pin} (PyPI)`, `library.json's Python marks are of ${L.sources.python}`);
  assert.ok(L.sources.attributions.includes(`/v${pin}/ATTRIBUTIONS.md`), "library.json's attributions");
  assert.equal(W.version, pin, "src/data/wspds.json");
  assert.ok(W.releases.some((r) => r.version === pin), "the score's record has no row for the pin");
  // every page in the site's frame says the pin in its footer (the lab, in its own chrome, has none)
  for (const u of content) if (u !== "/lab/") assert.ok(html[u].includes(`fastwsp ${pin} ·`), `${u}: the footer names another version`);
  // every version a served file names is the pin, but where it says since when (a score's record)
  const stale = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(html|js|css|txt|xml|json)$/.test(n) && !p.endsWith("/wspds/wspds.json"))
    for (const m of readFileSync(p, "utf8").matchAll(/(since )?fastwsp(?:\/fastwsp)?[ =@"']{1,4}v?(\d+\.\d+\.\d+)/g)) if (m[2] !== pin && !m[1] && !(p.endsWith("/wspds/index.html") && W.releases.some((r) => r.version === m[2]))) stale.push(`${p.slice(dist.length)}: ${m[0]}`); } };
  walk(dist);
  assert.deepEqual(stale, [], `served files name another fastwsp: ${stale.slice(0, 5).join("; ")}`);
  assert.equal(read("src/lab/version.js").match(/VERSION = "([^"]+)"/)?.[1], pin, "the lab's version.js is not the pin");
  // the lab and the bench take their version from the build; a typed one goes stale
  for (const f of ["lab/index.html", "notebook/index.html", ...readdirSync(join(root, "src/lab")).filter((n) => n.endsWith(".js")).map((n) => `src/lab/${n}`)]) {
    const typed = read(f).match(/fastwsp[^\n]{0,4}\b\d+\.\d+\.\d+\b/);
    assert.equal(typed, null, `${f} types a version: ${typed && typed[0]}`);
  }
});

// ------------------------------------------------------------------------------------- the numbers are the library's
test("the score shown is the library's, everywhere, and each release's data stays published", () => {
  const rel = W.releases.find((r) => r.version === pin);
  for (const c of caps) {
    const s = rel.scores.find((x) => x.code === c.code);
    assert.ok(s && s.score === c.cds && s.band === c.band, `${c.code}: the published index and the registry differ`);
    const h = html[`/algorithms/${slug(c)}/`];
    assert.ok(h, `${c.code} has no page`);
    assert.ok(h.includes(`<p class="wb-sum">${c.g.points} + ${c.k.points} + ${c.c.points} + ${c.s.points} = <b>${c.cds}</b></p>`), `${c.code}: the score's box differs from the registry`);
    assert.ok(h.includes(`<h1>${esc(cap(c.name))}</h1>`), `${c.code}: its heading is not its name`);
    const tabs = [...h.matchAll(/<button type="button" role="tab" id="ed-([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(tabs, ["python", "javascript", "rust"], `${c.code}: the code tabs are not Python, JavaScript, Rust`);
  }
  const data = JSON.parse(read("dist/wspds/wspds.json"));
  assert.equal(data.version, pin);
  assert.equal(data.scores.length, caps.length);
  for (const r of W.releases) {
    const f = `dist/wspds/wspds-${r.version}.csv`;
    assert.ok(existsSync(join(root, f)), `${f} is not published`);
    const rows = read(f).trim().split("\n");
    assert.equal(rows[0], "code,name,stratum,module,class,G,K,C,S,WSPDS,band,url", `${f}: its columns changed`);
    assert.equal(rows.length - 1, r.n, `${f}: ${rows.length - 1} rows, the release scored ${r.n}`);
    // row for row the release's own scores, as its index published them
    const got = rows.slice(1).map((x) => x.match(/^([A-Z0-9-]+),.*,(\d+),(\d+),(\d+),(\d+),(\d+),(\w+),[^,]*$/)?.slice(1).join(" "));
    assert.deepEqual(got, r.scores.map((s) => [s.code, s.g, s.k, s.c, s.s, s.score, s.band].join(" ")), `${f}: its rows are not the release's scores`);
  }
  // each release links the index it published, at its own tag: the score's index up to 0.8.8, CAPABILITIES.csv from 0.8.9
  const before = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); const i = [0, 1, 2].find((k) => x[k] !== y[k]); return i !== undefined && x[i] < y[i]; };
  for (const r of W.releases) {
    const file = before(r.version, "0.8.9") ? "FASTWSP-DETERMINISM-SCORE-INDEX.csv" : "CAPABILITIES.csv";
    assert.equal(r.index, file, `${r.version}: read from ${r.index}, it published ${file}`);
    assert.ok(html["/wspds/"].includes(`<th scope="row"><a href="${SITE.repo}/blob/v${r.version}/${file}" rel="noopener">${r.version}</a></th>`), `${r.version}: the record does not link its ${file} at v${r.version}`);
  }
  assert.equal(W.sources.index, `${SITE.repo}/blob/v${pin}/CAPABILITIES.csv`, "the current data is not CAPABILITIES.csv at the pinned tag");
});

test("what the pages say in prose still holds for the library they are built from", () => {
  const home = html["/"];
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  assert.ok(home.includes(`>${words[L.strata.length].replace(/^./, (x) => x.toUpperCase())} questions<`), "the home page counts the strata wrongly");
  const credited = L.works.filter((w) => w.credited.length);
  const years = credited.map((w) => w.year);
  const first = credited.find((w) => w.year === Math.min(...years));
  // the sentence names the earliest credited work by its first author, and its year, and the latest year
  const span = home.match(/from ([^<]*?) in (\d{4}) to the papers of (\d{4})/);
  assert.ok(span && +span[2] === first.year && +span[3] === Math.max(...years) && span[1].includes(first.people[0].family), "the home page's span of years is not the credited works'");
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  assert.ok(html["/wspds/"].includes(`The position reader scores ${byCode["READ-POSITION"].cds} `) && html["/wspds/"].includes(`interface scores ${byCode["SOCKET-PROGRAMMER"].cds} `), "the WSPDS page's example scores are not the registry's");
  assert.ok(W.sources.design.endsWith("#4-the-core-determinism-score-cds"), "the design no longer names the score CDS in §4's heading; the WSPDS page says it does");
  // the works no algorithm is credited with stand under the attributions' own section names, word for word
  const people = html["/people/"];
  for (const w of L.works.filter((x) => !x.credited.length && !x.label)) {
    assert.ok(people.includes(`>${esc(w.section)}</h2>`), `/people/: no section "${w.section}" for ${w.title}`);
    assert.ok(people.includes(esc(w.title)), `/people/: ${w.title} is not shown`);
  }
  assert.doesNotMatch(people, /who started it/i, "/people/ frames a work as an origin");
  assert.ok(people.includes(`, ${Math.min(...years)} to ${Math.max(...years)} | FastWSP</title>`), "/people/'s title is not the span of the credited works");
  // no page claims that every number on it is computed in the browser: the scores and the programs' output are not
  for (const u of content) assert.doesNotMatch(html[u], /every number[^.<]*(?:computed|in your browser)/i, `${u} claims every number is computed in the browser`);
  // the lab's library panel counts what the registry holds
  assert.ok(html["/lab/"].includes(`data-title="the library: ${caps.length} blocks"`), "the lab's library panel counts the blocks wrongly");
  // every playground names algorithms the library has
  const PG = playgrounds();
  for (const p of PG.places) for (const code of p.codes) assert.ok(byCode[code], `the place ${p.id} names ${code}, which the library does not have`);
  for (const s of PG.scenes) for (const code of s.caps) assert.ok(byCode[code], `the scene ${s.id} names ${code}, which the library does not have`);
  for (const code of PG.tools) assert.ok(byCode[code], `the bench's tool ${code} is not in the library`);
  const named = ["McCulloch", "Pitts", "Land", "Doig", "Moore", "Haber", "Stornetta", "Chen", "Goodfellow", "Shlens"];
  for (const n of named) assert.ok(credited.some((w) => w.people.some((p) => p.family === n)), `the people page's description names ${n}, who is no longer credited`);
});

test("every work's link is whole as the attributions wrote it, and each page that shows the work names it without linking out", () => {
  // a DOI may hold parentheses (Misra & Gries: 10.1016/0167-6423(82)90012-0); a reader that stops at the first ")"
  // publishes a link to nowhere and a note that starts with the rest of the address
  const depth = (s) => [...s].reduce((d, ch) => (d < 0 ? d : d + (ch === "(") - (ch === ")")), 0);
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  for (const w of L.works.filter((x) => x.link)) {
    const u = new URL(w.link);
    assert.match(u.protocol, /^https?:$/, `${w.title}: its link is not to the web: ${w.link}`);
    assert.equal(depth(w.link), 0, `${w.title}: its link's parentheses do not close: ${w.link}`);
    if (u.hostname === "doi.org") assert.match(decodeURIComponent(u.pathname), /^\/10\.\d{4,9}\/\S+$/, `${w.title}: not a DOI: ${w.link}`);
    assert.doesNotMatch(w.note, /^[^\s(]*\)/, `${w.title}: its note starts with the end of an address: "${w.note.slice(0, 30)}"`);
    if (w.label) continue;   // a dataset the attributions name, which the site does not show
    // the user, 2026-12-20: a work is named here, its people, year and venue, and not linked out; its address stays
    // whole in the data and the pages' structured data (JSON-LD), for machines, but no page sends a reader to it
    const href = `href="${esc(w.link)}"`, title = `<p class="credit-title">${esc(w.title)}</p>`;
    const shown = [...(w.credited.length ? [] : ["/people/"]), ...(w.credited.length && !UNREAD[workId(w)] ? w.people.map((p) => `/people/${PEOPLE[personId(p)].slug}/`) : []), ...w.credited.map((code) => `/algorithms/${slug(byCode[code])}/`)];
    for (const u of shown) {
      assert.ok(html[u] && html[u].includes(title), `${u} does not name ${w.title}`);
      assert.ok(!html[u].includes(href), `${u} links ${w.title} out, at ${w.link}`);
    }
  }
  // nor does any page about the work or its people link out but where a licence asks it: the library's own pages
  // (GitHub, its notebook in Colab), and a photograph's or a picture's credit (its file page and its licence)
  const allowed = /^https:\/\/(github\.com\/FastWSP\/|colab\.research\.google\.com\/github\/FastWSP\/|commons\.wikimedia\.org\/wiki\/File:|creativecommons\.org\/|www\.flickr\.com\/commons\/usage)/;
  for (const [u, page] of Object.entries(html)) {
    if (!/^\/(algorithms|people)\//.test(u)) continue;
    const main = page.slice(page.indexOf("<main"), page.indexOf("</main>"));
    for (const [, out] of main.matchAll(/href="(https?:[^"]+)"/g)) assert.match(out.replace(/&amp;/g, "&"), allowed, `${u} links out to ${out}`);
  }
});

test("each algorithm's page says the published method it computes and how, in the registry's words", () => {
  // the eleven descriptions with room in 0.9.2 to say how the method is computed (relation and method from the data)
  const SAYS_HOW = ["BUILD-MCCULLOCH-PITTS", "BUILD-STEP", "EDIT-PROGRAM", "EDIT-PROJECT", "GROW-NET2DEEPER", "LEX-PORTER", "LP-SIMPLEX", "READ-DECISION-LIST", "STAT-OPTIMIZERS-CURSE", "SYM-CANONICAL", "TEXT-GRAMMAR"];
  let told = 0;
  // since 0.4.0 each registry entry names its method and its relation: as published, extended with the departure
  // named, or fastwsp's own; the build refuses a relation it does not know, and this holds what the pages then say
  const RELATIONS = { "as published": "as published", extended: "extended", own: "fastwsp's own" };
  const llms = read("dist/llms.txt").split("\n");
  for (const c of caps) {
    const h = html[`/algorithms/${slug(c)}/`];
    assert.ok(c.relation in RELATIONS, `${c.code}: a relation the site does not know: "${c.relation}"`);
    assert.equal(!c.method, c.relation === "own", `${c.code}: ${c.relation}, method "${c.method}"`);
    assert.equal(!c.departure, c.relation !== "extended", `${c.code}: ${c.relation}, departure "${c.departure}"`);
    // the page says it has no attributable origin only of what computes no published method, and says what it was
    // written from: the notebook, or, where the design says it, a definition read elsewhere, in the design's words
    if (!c.works.length) {
      assert.equal(c.relation, "own", `${c.code} credits no one and computes ${c.method}`);
      const origin = decode(h.slice(h.indexOf('<h2 id="people-h">'), h.indexOf('<section id="code"')).replace(/<[^>]+>/g, "").replace(/\s+/g, " "));
      const laminar = (c.code === "SPAN-NEST" && LLD.text.match(/A family of sets in which any two are disjoint or one inside the other is called laminar;[^.]*\./)) || null;
      assert.ok(origin.includes(`This method has no attributable origin: it was written for fastwsp, by Peter Styk${laminar ? `. Its definition is one the design names: “${laminar[0]}”` : ", from the library's notebook."}`), `${c.code}'s origin is not what the design says it was written from: ${origin.slice(0, 300)}`);
    }
    assert.ok(h.includes(`<h2 id="people-h">${c.works.length ? "The people" : "Its origin"} <span class="sub">${RELATIONS[c.relation]}</span></h2>`), `${c.code}'s page does not head its people with "${RELATIONS[c.relation]}"`);
    const line = [...h.matchAll(/<p class="relation">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    const llm = llms.filter((l) => l.includes(`/algorithms/${slug(c)}/) (${c.code},`));
    assert.equal(llm.length, 1, `llms.txt lists ${c.code} ${llm.length} times`);
    if (c.relation === "own") {
      assert.equal(line.length, c.works.length ? 1 : 0, `${c.code}'s page says what it computes ${line.length} times`);
      if (line.length) assert.match(line[0], /^It computes no <a [^>]*>published method<\/a>: it is fastwsp's own/, `${c.code}: ${line[0]}`);
      assert.doesNotMatch(llm[0], /It computes /, `llms.txt says ${c.code} computes a published method`);
    } else {
      assert.equal(line.length, 1, `${c.code}'s page says what it computes ${line.length} times`);
      assert.ok(line[0].includes(`published method</a>, <b>${esc(c.method)}</b>`), `${c.code}'s page does not name ${c.method}`);
      const how = c.relation === "extended" ? `with a departure: ${esc(c.departure.replace(/\.$/, ""))}.` : "as its source publishes it.";
      assert.ok(line[0].endsWith(how), `${c.code}'s page does not end "${how}": ${line[0]}`);
      assert.ok(llm[0].includes(` It computes ${c.method}${c.relation === "extended" ? `, with a departure: ${c.departure.replace(/\.$/, "")}` : ", as published"}.`), `llms.txt does not say what ${c.code} computes`);
    }
    // what a search result and a link preview say: never a method as computed as published where the library
    // departs from it, and the method as another name for the algorithm only where it is computed as published
    const heads = [meta1(h, "name", "description"), meta1(h, "property", "og:description"), meta1(h, "name", "twitter:description")];
    const article = ldOf(h).flatMap((d) => d["@graph"] || [d]).find((d) => d["@type"] === "TechArticle");
    assert.ok(article && heads.every((d) => d && d.length), `${c.code}'s page has no description or no article in its data`);
    for (const d of [...heads, article.description]) {
      if (c.relation === "own") assert.doesNotMatch(d, /It computes /, `${c.code}'s description says it computes a published method`);
      else if (d.includes(" It computes ")) assert.ok(d.includes(` It computes ${c.method}${c.relation === "extended" ? ", with a departure" : ", as published"}.`), `${c.code}'s description does not say how it computes ${c.method}: ${d}`);
    }
    assert.equal(article.about.alternateName, c.relation === "as published" ? c.method : undefined, `${c.code}'s data gives its method as another name for it`);
    assert.ok(heads.every((d) => d === article.description), `${c.code}'s description, its link preview's and its data's are not the same`);
    if (SAYS_HOW.includes(c.code)) {
      assert.ok(heads[0].includes(` It computes ${c.method}${c.relation === "extended" ? ", with a departure" : ", as published"}.`), `${c.code}'s description no longer says how it computes ${c.method}: ${heads[0]}`);
      told++;
    }
  }
  // the descriptions that had room in 0.9.2 to say how the method is computed, held here apart from the template
  assert.equal(told, SAYS_HOW.length, `of ${SAYS_HOW.length} descriptions held to say how their method is computed, ${told} were found`);
  const n = (r) => caps.filter((c) => c.relation === r).length;
  assert.ok(html["/algorithms/"].includes(`${caps.filter((c) => c.works.length).length} rest on the credit of people named with them, and ${n("as published") + n("extended")} of those compute a published method, ${n("as published")} as published and ${n("extended")} with a departure;`), "the index counts the published methods wrongly");
});

test("a credit note that points to another entry of the attributions, above or below, leads to it on every page that draws it", () => {
  // the attributions' words are kept; a page of one person or one algorithm may not hold the entry they point to, so the
  // words that name it are a link: to the work on the timeline, which this test finds there by its own words, or to the
  // attributions at the pinned tag
  const POINTS = /credited above|\((?:above|below)\)|\bentry for [^.;,<]{1,40} below\b|\blisted under [^.;,<]{1,40} below\b/;
  const timeline = html["/people/"], item = (id) => { const i = timeline.indexOf(`<li class="credit" id="${id}">`); return i < 0 ? "" : timeline.slice(i, timeline.indexOf("</li>", timeline.indexOf("credit-title", i))); };
  const named = { "the entry for RFC 3629": (to) => /^\/people\/#/.test(to) && /RFC 3629/.test(item(to.split("#")[1])) && /<p class="yr">2003<\/p>/.test(item(to.split("#")[1])), "Dunning's (1993)": (to) => /^\/people\/#/.test(to) && /Dunning/.test(item(to.split("#")[1])) && /<p class="yr">1993<\/p>/.test(item(to.split("#")[1])), "its code": (to) => to === `${SITE.repo}/blob/v${pin}/ATTRIBUTIONS.md#code--repositories`, "his paper of 1965": (to) => /^\/people\/#/.test(to) && /Edmonds/.test(item(to.split("#")[1])) && /<p class="yr">1965<\/p>/.test(item(to.split("#")[1])) };
  let seen = 0;
  for (const [u, h] of Object.entries(html)) for (const [, note] of h.matchAll(/<p class="credit-note">([\s\S]*?)<\/p>/g)) {
    if (!POINTS.test(decode(note.replace(/<[^>]+>/g, "")))) continue;
    const links = [...note.matchAll(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, to, words]) => [decode(to), decode(words)]).filter(([, words]) => words in named);
    assert.ok(links.length && links.every(([to, words]) => named[words](to)), `${u}: a credit note points to another entry and does not lead to it: ${decode(note.replace(/<[^>]+>/g, "")).slice(0, 200)}`);
    seen++;
  }
  assert.ok(seen >= 3, `only ${seen} notes point to another entry: this test holds nothing`);
});

// A map of how algorithms stack, read back from the page alone, without the code that drew it (src/site/stack-layout.js):
// its boxes, where each stands and what classes it carries, and its lines, each a group with what it says rests on what
// and the path and dots it draws. `said` is every pair a line joins
const readMap = (svg) => {
  const boxes = [...svg.matchAll(/<a href="\/algorithms\/([a-z0-9-]+)\/(?:#stack)?"(?: id="([a-z0-9-]+)")? class="([^"]*)" data-code="([A-Z0-9-]+)" transform="translate\(([\d.]+) ([\d.]+)\)"><title>([^<]*)<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)]
    .map((m) => ({ slug: m[1], id: m[2], cls: m[3].split(" "), code: m[4], x: +m[5], y: +m[6], title: decode(m[7]), w: +m[8], h: +m[9] }));
  const nets = [...svg.matchAll(/<g class="sx-net ([^"]*)" data-from="([^"]*)" data-to="([^"]*)"><path d="([^"]*)"\/>((?:<circle [^>]*\/>)*)<\/g>/g)]
    .map((m) => ({ cls: m[1].split(" "), from: m[2].split(" "), to: m[3].split(" "), d: m[4], dots: [...m[5].matchAll(/<circle class="sx-(land|join)" cx="([\d.]+)" cy="([\d.]+)"/g)].map((d) => ({ k: d[1], x: +d[2], y: +d[3] })) }));
  return { boxes, nets, said: nets.flatMap((n) => n.from.flatMap((a) => n.to.map((b) => [a, b]))) };
};
// what a map must be, whatever drew it: its lines say each edge `want` holds once and nothing else, and each says only
// what the library declares; each line is one piece, leaving the foot of each box it is from and landing, with a dot,
// on the head of each it is to; no line touches another's or crosses a box; the boxes stand a row a level, the highest
// at the top; a floor, as wide as the drawing, is one three or more land on; and each box and line carries c-X for
// each X on whose chain it lies, which the stylesheet lights
const checkMap = (svg, by, want, where, { wrap = Infinity } = {}) => {
  const { boxes, nets, said } = readMap(svg), at = new Map(boxes.map((b) => [b.code, b])), k = ([a, b]) => `${a} ${b}`;
  assert.ok(boxes.length >= 1 && boxes.length === (svg.match(/class="sx-node/g) || []).length, `${where}: a box is drawn that cannot be read`);
  assert.equal(nets.length, (svg.match(/class="sx-net/g) || []).length, `${where}: a line is drawn that cannot be read`);
  assert.deepEqual(said.map(k).sort(), want.map(k).sort(), `${where}: the lines do not say the tree's edges, each once`);
  for (const [a, b] of said) assert.ok(by[a].rests_on.includes(b), `${where}: a line says ${a} rests on ${b}`);
  const segs = nets.map((n) => [...n.d.matchAll(/M([\d.]+) ([\d.]+)([VH])([\d.]+)/g)].map((m) => (m[3] === "H" ? { x0: Math.min(+m[1], +m[4]), x1: Math.max(+m[1], +m[4]), y0: +m[2], y1: +m[2] } : { x0: +m[1], x1: +m[1], y0: Math.min(+m[2], +m[4]), y1: Math.max(+m[2], +m[4]) })));
  nets.forEach((n, i) => assert.equal(segs[i].length, (n.d.match(/M/g) || []).length, `${where}: a line from ${n.from} has a step that is not a right angle`));
  const on = (p, q) => p.x >= q.x0 - 0.05 && p.x <= q.x1 + 0.05 && p.y >= q.y0 - 0.05 && p.y <= q.y1 + 0.05;
  const ends = (q) => [{ x: q.x0, y: q.y0 }, { x: q.x1, y: q.y1 }];
  nets.forEach((n, i) => {
    // one piece: every step joined to the first through steps that touch
    const joined = new Set([0]);
    for (let grew = true; grew;) { grew = false; segs[i].forEach((q, j) => { if (!joined.has(j) && [...joined].some((t) => ends(q).some((p) => on(p, segs[i][t])) || ends(segs[i][t]).some((p) => on(p, q)))) { joined.add(j); grew = true; } }); }
    assert.equal(joined.size, segs[i].length, `${where}: the line from ${n.from} is in pieces`);
    for (const a of n.from) { const b = at.get(a); assert.ok(segs[i].some((q) => ends(q).some((p) => Math.abs(p.y - (b.y + b.h)) < 0.06 && p.x > b.x && p.x < b.x + b.w)), `${where}: the line from ${a} does not leave its foot`); }
    for (const t of n.to) { const b = at.get(t); assert.ok(n.dots.some((d) => d.k === "land" && Math.abs(d.y - b.y) < 0.06 && d.x > b.x && d.x < b.x + b.w) && segs[i].some((q) => ends(q).some((p) => Math.abs(p.y - b.y) < 0.06 && p.x > b.x && p.x < b.x + b.w)), `${where}: the line from ${n.from} does not land on ${t} with a dot`); }
    assert.equal(n.dots.filter((d) => d.k === "land").length, n.to.length, `${where}: the line from ${n.from} lands where it says nothing`);
    for (let j = 0; j < nets.length; j++) if (j !== i) for (const q of segs[i]) for (const p of ends(q)) for (const o of segs[j]) assert.ok(!on(p, o), `${where}: the line from ${n.from} touches the one from ${nets[j].from}`);
    for (const q of segs[i]) for (const b of boxes) assert.ok(!(q.x1 > b.x + 0.05 && q.x0 < b.x + b.w - 0.05 && q.y1 > b.y + 0.05 && q.y0 < b.y + b.h - 0.05), `${where}: the line from ${n.from} crosses ${b.code}`);
  });
  // rows: one level a row, the higher above; a floor, its own row under its level's boxes, as wide as every row
  const right = Math.max(...boxes.map((b) => b.x + b.w)), left = Math.min(...boxes.map((b) => b.x));
  for (const a of boxes) for (const b of boxes) {
    const la = by[a.code].level, lb = by[b.code].level;
    if (la > lb) assert.ok(a.y + a.h < b.y, `${where}: ${a.code}, level ${la}, is not above ${b.code}, level ${lb}`);
    if (wrap === Infinity && la === lb && !a.cls.includes("floor") && !b.cls.includes("floor")) assert.equal(a.y, b.y, `${where}: ${a.code} and ${b.code} share a level and not a row`);
  }
  // a level set on several rows holds no more than `wrap` a row
  for (const y of new Set(boxes.map((b) => b.y))) assert.ok(boxes.filter((b) => b.y === y && !b.cls.includes("floor")).length <= wrap, `${where}: a row holds more than ${wrap}`);
  for (const b of boxes.filter((x) => x.cls.includes("floor"))) {
    assert.ok(Math.abs(b.x - left) < 0.06 && Math.abs(b.x + b.w - right) < 0.06, `${where}: the floor ${b.code} is not as wide as the drawing`);
    assert.ok(said.filter(([, t]) => t === b.code).length >= 3, `${where}: ${b.code} is a floor that fewer than three rest on`);
  }
  // the chains: X is on Y's where X is Y, or under Y, or over Y, by what the lines say; a line, where it joins a pair on
  // a path through Y
  const under = (c, acc = new Set()) => { for (const [a, b] of said) if (a === c && !acc.has(b)) { acc.add(b); under(b, acc); } return acc; };
  const dn = new Map(boxes.map((b) => [b.code, under(b.code)]));
  for (const b of boxes) {
    assert.ok(b.cls.includes(`n-${b.code}`), `${where}: ${b.code}'s box is not named for the stylesheet`);
    const want = boxes.filter((y) => y.code === b.code || dn.get(y.code).has(b.code) || dn.get(b.code).has(y.code)).map((y) => `c-${y.code}`).sort();
    assert.deepEqual(b.cls.filter((x) => x.startsWith("c-")).sort(), want, `${where}: ${b.code}'s box lies on other chains than it does`);
    assert.ok(b.title.startsWith(`${b.code}: ${by[b.code].name}. `) && b.title.includes(`${by[b.code].band} · ${by[b.code].cds}`) && b.title.includes(by[b.code].rests_on.length ? `Rests on ${by[b.code].rests_on.join(", ")}.` : "Rests on no other algorithm.") && b.title.includes(by[b.code].credit ? `Credit: ${by[b.code].credit}.` : "Written for fastwsp."), `${where}: ${b.code}'s title does not say its name, band, score, what it rests on and its credit`);
    assert.equal(b.slug, b.code.toLowerCase(), `${where}: ${b.code} links elsewhere`);
  }
  for (const n of nets) {
    const want = boxes.filter((y) => n.from.some((a) => a === y.code || dn.get(y.code).has(a)) || n.to.some((t) => t === y.code || dn.get(t).has(y.code))).map((y) => `c-${y.code}`).sort();
    assert.deepEqual(n.cls.filter((x) => x.startsWith("c-")).sort(), want, `${where}: the line from ${n.from} lies on other chains than it does`);
  }
  return { boxes, nets, said };
};

test("how the algorithms stack is the library's: each level is the one its index publishes, and each page draws every edge it declares", () => {
  // since 0.8.2 the registry declares what each capability rests on, carries and is checked by (§5.9 of the design),
  // and the index's CSV gives its level; tools/library.mjs computes the level from the declarations, and this holds
  // that the two agree, that the level is Parnas's, and what each page and the index then show
  const at = W.releases.find((r) => r.version === pin);
  assert.ok(at, `src/data/wspds.json has no release ${pin}`);
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  const levels = 1 + Math.max(...caps.map((c) => c.level));
  for (const c of caps) {
    const published = at.scores.find((s) => s.code === c.code);
    assert.equal(c.level, published?.level, `${c.code} stands at level ${c.level}, and the index at fastwsp ${pin} says ${published?.level}`);
    // and what it rests on, carries and is checked by is what the index publishes, in its order
    for (const k of ["rests_on", "carries", "checked_by"]) assert.deepEqual(c[k], published[k], `${c.code}'s ${k} is not the index's at fastwsp ${pin}`);
    // Parnas (1978, p. 269): level 0 rests on nothing, level i on something of level i - 1 and nothing higher
    assert.equal(c.level, c.rests_on.length ? 1 + Math.max(...c.rests_on.map((r) => byCode[r].level)) : 0, `${c.code}: not Parnas's level`);
    for (const r of [...c.rests_on, ...c.carries, ...c.checked_by]) assert.ok(byCode[r], `${c.code} names ${r}, which the registry does not hold`);
  }
  const reach = (code, seen = new Set()) => { for (const r of byCode[code].rests_on) if (!seen.has(r)) { seen.add(r); reach(r, seen); } return seen; };
  const tree = (c) => c.rests_on.filter((b) => !c.rests_on.some((o) => o !== b && reach(o).has(b)));
  const chips = (h, kind) => [...h.matchAll(new RegExp(`<a class="st ${kind}" href="/algorithms/([a-z0-9-]+)/#stack"`, "g"))].map((m) => m[1].toUpperCase());
  for (const c of caps) {
    const h = html[`/algorithms/${slug(c)}/`], sec = h.match(/<section id="stack"[\s\S]*?<\/section>/)?.[0];
    assert.ok(sec, `${c.code}'s page has no section on how it stacks`);
    assert.ok(h.includes(`<a href="#stack">How it stacks</a>`), `${c.code}'s tabs do not lead to how it stacks`);
    assert.ok(sec.includes(`level ${c.level} of ${levels}, 0 to ${levels - 1}`), `${c.code}'s page does not say its level`);
    const rel = sec.match(/<dl class="stack-rel">[\s\S]*?<\/dl>/)?.[0] || "", row = (dt) => rel.match(new RegExp(`<dt>${dt}</dt><dd>([\\s\\S]*?)</dd>`))?.[1] || "";
    // what it rests on: the tree, then the rest through it; what it carries; what checks it
    assert.deepEqual(chips(row("Rests on"), "under"), tree(c), `${c.code}: the tree it rests on`);
    assert.deepEqual(chips(row("Rests on"), "through"), c.rests_on.filter((x) => !tree(c).includes(x)), `${c.code}: what it rests on through others`);
    assert.deepEqual(chips(row("Carries"), "plain"), c.carries, `${c.code}: what it carries`);
    assert.deepEqual(chips(row("Checked by"), "plain"), c.checked_by, `${c.code}: what checks it`);
    assert.deepEqual(chips(row("Checks"), "plain"), caps.filter((x) => x.checked_by.includes(c.code)).map((x) => x.code), `${c.code}: what it checks`);
    // the stack draws each at its own level, the highest first, with this one marked where it stands
    const drawn = [...sec.matchAll(/<li class="st-row( here)?"><a class="st-l" href="\/algorithms\/\?order=level#level-(\d)"[^>]*>(\d)<\/a><span class="st-chips">([\s\S]*?)<\/span><\/li>/g)];
    const over = caps.filter((x) => tree(x).includes(c.code)).map((x) => x.code);
    if (!c.rests_on.length && !caps.some((x) => x.rests_on.includes(c.code))) { assert.equal(drawn.length, 0, `${c.code} stands alone, and its page draws a stack`); continue; }
    assert.deepEqual(drawn.map((m) => +m[3]), drawn.map((m) => +m[2]), `${c.code}: a level linked to another`);
    for (let i = 1; i < drawn.length; i++) assert.equal(+drawn[i][2], +drawn[i - 1][2] - 1, `${c.code}: the stack skips or repeats a level`);
    for (const m of drawn) {
      const k = +m[2], want = [...tree(c), ...c.rests_on.filter((x) => !tree(c).includes(x)), ...over].filter((x) => byCode[x].level === k);
      assert.equal(!!m[1], k === c.level, `${c.code}: level ${k} marked as its own`);
      assert.deepEqual([...chips(m[4], "under"), ...chips(m[4], "through"), ...chips(m[4], "over")].sort(), want.sort(), `${c.code}: level ${k} of its stack`);
      if (k === c.level) assert.ok(m[4].includes(`<span class="st self" aria-current="page">`), `${c.code}: its own place in the stack is not marked`);
    }
  }
  // the index orders them by level: each card says its level, and each level has its group, with its count
  const idx = html["/algorithms/"];
  for (const c of caps) assert.ok(idx.includes(`data-cds="${c.cds}" data-level="${c.level}" data-play=`) && new RegExp(`data-level="${c.level}"[^>]*>\\s*<a href="/algorithms/${slug(c)}/" class="acard-name">`).test(idx), `the index does not give ${c.code}'s level`);
  for (let k = 0; k < levels; k++) {
    const n = caps.filter((c) => c.level === k).length;
    assert.match(idx, new RegExp(`<section class="group" data-level="${k}" aria-labelledby="level-${k}">\\s*<h2 id="level-${k}">Level ${k} <span class="q">[^<]*\\b(${n}|${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n]})\\b algorithms?, `, "i"), `the index has no group for level ${k} of ${n}`);
  }
  assert.ok(idx.includes(`<option value="level">by level</option>`), "the index cannot be ordered by level");
  // the notebook's live runs name the algorithms they call, each with its level
  const nb = [...html["/notebook/"].matchAll(/<a class="st plain" href="\/algorithms\/([a-z0-9-]+)\/#stack">([^<]*) <small>level (\d)<\/small><\/a>/g)];
  assert.ok(nb.length >= 3, "the notebook's live runs name no algorithm");
  for (const [, s, n, k] of nb) assert.equal(+k, byCode[s.toUpperCase()].level, `the notebook gives ${n} level ${k}`);
  assert.doesNotMatch(html["/notebook/"], /<!--uses:/, "a uses marker is left in the notebook");
  // how each run's algorithms stack, drawn under it (and under the home page's tool): those it calls edged in colour,
  // and all they rest on, each in the row of its level, a line for each edge of the tree and none that a longer path
  // implies (checkMap)
  const maps = (page) => [...page.matchAll(/<figure class="stack-map">[\s\S]*?<\/figure>/g)].map((m) => m[0]);
  const reachOf = (c, s = new Set()) => { for (const r of byCode[c].rests_on) if (!s.has(r)) { s.add(r); reachOf(r, s); } return s; };
  const check = (map, calls, where) => {
    const all = new Set(calls); for (const c of calls) for (const r of reachOf(c)) all.add(r);
    const tree = [...all].flatMap((a) => byCode[a].rests_on.filter((b) => !byCode[a].rests_on.some((o) => o !== b && reachOf(o).has(b))).map((b) => [a, b]));
    const { boxes } = checkMap(map, byCode, tree, where);
    assert.deepEqual(boxes.map((n) => n.code).sort(), [...all].sort(), `${where}: the map's algorithms are not those called and all they rest on`);
    for (const n of boxes) {
      assert.ok(n.cls.includes("sm-node"), `${where}: ${n.code} is not a run's box`);
      assert.equal(n.cls.includes("called"), calls.includes(n.code), `${where}: ${n.code} is ${n.cls.includes("called") ? "" : "not "}edged as called`);
    }
  };
  const runs = [...html["/notebook/"].matchAll(/<p class="live-uses">It calls ([\s\S]*?)<\/p>\s*(<figure class="stack-map">[\s\S]*?<\/figure>)/g)];
  assert.equal(runs.length, (html["/notebook/"].match(/<div class="live-run" id="run-/g) || []).length, "a notebook run has no map of how it stacks under what it calls");
  for (const [, uses, map] of runs) check(map, [...uses.matchAll(/href="\/algorithms\/([a-z0-9-]+)\/#stack"/g)].map((m) => m[1].toUpperCase()), "the notebook");
  // the home page: its text tool's map first, then one under each run it sets, the run's own
  const homeMaps = maps(html["/"]), homeRuns = [...html["/"].matchAll(/<p class="live-uses">It calls ((?:(?!<\/p>)[\s\S])*)<\/p>\s*(<figure class="stack-map">[\s\S]*?<\/figure>)/g)];
  assert.equal(homeMaps.length, 1 + homeRuns.length, "the home page's tool, or a run it sets, has no map of how it stacks");
  assert.equal(homeRuns.length, (html["/"].match(/<div class="live-run" id="run-/g) || []).length, "a run on the home page has no map of how it stacks under what it calls");
  check(homeMaps[0], ["LEX-SPLIT", "LEX-PORTER", "LEX-HASHING", "VEC-INT8", "RANK-BM25"], "the home page");
  for (const [, uses, map] of homeRuns) check(map, [...uses.matchAll(/href="\/algorithms\/([a-z0-9-]+)\/#stack"/g)].map((m) => m[1].toUpperCase()), "the home page's run");
  assert.doesNotMatch(html["/"] + html["/notebook/"], /<!--stack:/, "a stack marker is left");
  // each live run's law is set as maths above it, every part typeset: no marker left, no TeX command left as text
  const laws = [...html["/notebook/"].matchAll(/<div class="tex live-tex">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
  assert.equal(laws.length, (html["/notebook/"].match(/<div class="live-run" id="run-/g) || []).length, "a notebook live run does not set its law");
  assert.doesNotMatch(html["/notebook/"], /<!--tex:/, "a tex marker is left in the notebook");
  for (const law of laws) {
    assert.ok((law.match(/<span class="live-part"><math display="block">/g) || []).length >= 1, "a law with no part set as maths");
    const shown = law.replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]+>/g, "");
    assert.doesNotMatch(shown, /\\[A-Za-z]+/, `a TeX command left as text: ${shown.match(/\\[A-Za-z]+/)?.[0]}`);
  }
});

// a mean the site prints is rounded as the design prints its own, Python's :.1f: each case here was given to Python's
// format by hand, among them the ties a double can hold (.25 and .75 past a whole number) and the numbers just below a
// tie that multiplying by 10 would carry across it
test("a mean the site prints is rounded to one place as the design rounds its own: the nearest tenth to the double, a tie to the even one", () => {
  const PYTHON = [[13209 / 148, 89.2], [0.35, 0.3], [90.75, 90.8], [2.25, 2.2], [0.05, 0.1], [1.45, 1.4], [96.25, 96.2], [12966 / 148, 87.6], [7.5, 7.5], [0.25, 0.2], [100, 100]];
  for (const [x, printed] of PYTHON) assert.equal(tenth(x), printed, `${x} is printed ${printed}`);
});

// Every part of an algorithm's score was scored twice, and the library's index carries both scores, the second
// scorer's reason for each of its own and how each difference was settled (the design's §4.5). The site's copy of
// those columns is held here to the design's own tables at the tag, which count them: how often the two scorings and
// the published score agree, the three means, and the rulings by kind. Then each page: under each part, that reason
// word for word, the value the second scoring gave where it is not the published one, and the ruling wherever the
// three do not all agree, and nowhere else; and the second scoring said to be independent exactly where the
// library's index does not mark it exposed, and where it does, what its scorer could see, as the design tells it
test("each part of an algorithm's score carries the reason the second scoring gave for it and how a difference was settled, counted as the design's §4.5 counts them, and its page says the second scoring was independent only where the library's index does not mark it exposed, and what its scorer could see where it does", () => {
  const S = W.second, KEYS = ["g", "k", "c", "s"];
  assert.deepEqual(Object.keys(S).sort(), caps.map((c) => c.code).sort(), "the second scoring is not of the pinned release's algorithms");
  const points = Object.fromEntries(W.method.parts.find((p) => p.key === "g").rows.map((r) => [r.letter, r.points]));
  const by = (x, who, k) => (k === "g" ? points[x[who].class] : x[who][k]);
  const now = (c, k) => c[k].points;
  // each scoring's parts add up to its score
  for (const c of caps) for (const who of ["first", "second"]) assert.equal(KEYS.reduce((a, k) => a + by(S[c.code], who, k), 0), S[c.code][who].score, `${c.code}: the ${who} scoring's parts do not add up`);
  // the design's table of agreement, as §4.5 prints it at the tag
  const section = LLD.text.slice(LLD.text.indexOf("### 4.5 The second scoring"), LLD.text.indexOf("\n## 5. "));
  assert.ok(section.length > 2000, "§4.5 of the design was not found");
  const printed = (label) => { const m = section.match(new RegExp(`\\| ${label} \\| (\\d+) \\| (\\d+) \\| (\\d+) \\| (\\d+) \\| (\\d+) \\|`)); assert.ok(m, `§4.5 has no row "${label}"`); return m.slice(1).map(Number); };
  const agree = (a, b) => [...KEYS.map((k) => caps.filter((c) => a(c, k) === b(c, k)).length), caps.filter((c) => KEYS.every((k) => a(c, k) === b(c, k))).length];
  const first = (c, k) => by(S[c.code], "first", k), second = (c, k) => by(S[c.code], "second", k);
  assert.deepEqual(agree(second, first), printed("The second agrees with the first"), "how often the second scoring agrees with the first");
  assert.deepEqual(agree(now, first), printed("The final score agrees with the first"), "how often the published score agrees with the first");
  assert.deepEqual(agree(now, second), printed("The final score agrees with the second"), "how often the published score agrees with the second");
  // the design prints a mean as its tools format it, Python's :.1f: the tenth nearest the quotient as a double holds
  // it, a tie to the even one (the first scoring's 13209 over 148 is 89.25, printed 89.2). Worked here in whole
  // numbers, apart from the site's rounding: the double's exact value, a whole number over a power of 2, is set against
  // the tie between the two tenths beside it, so a tie the double cannot hold falls the way the double does (56 over
  // 160 is 0.35, held just below it, printed 0.3)
  const exact = (x) => {
    const v = new DataView(new ArrayBuffer(8));
    v.setFloat64(0, x);
    const e = (v.getUint16(0) >> 4) & 0x7ff, m = (BigInt(v.getUint32(0) & 0xfffff) << 32n) | BigInt(v.getUint32(4));
    return e ? [m | (1n << 52n), BigInt(1075 - e)] : [m, 1074n];
  };
  const mean = (f) => {
    const sum = caps.reduce((a, c) => a + f(c), 0), n = caps.length, q = Math.floor((10 * sum) / n);
    // the double m / 2^k against the tie (2q + 1) / 20: 20 m against (2q + 1) 2^k
    const [m, k] = exact(sum / n), tie = BigInt(2 * q + 1);
    const side = k >= 0n ? 20n * m - tie * 2n ** k : 20n * m * 2n ** -k - tie;
    const t = side > 0n || (side === 0n && q % 2 === 1) ? q + 1 : q;
    return `${Math.floor(t / 10)}.${t % 10}`;
  };
  const means = section.match(/The mean CDS is ([\d.]+) by the first scoring, ([\d.]+) by the second and ([\d.]+) as settled\./);
  assert.deepEqual([mean((c) => S[c.code].first.score), mean((c) => S[c.code].second.score), mean((c) => c.cds)], means && means.slice(1), "the three means");
  // and the site's own mean of the pin, on the score's page and in its record, is the design's as settled
  assert.equal(tenth(caps.reduce((a, c) => a + c.cds, 0) / caps.length).toFixed(1), means[3], "the site rounds the settled mean otherwise than the design");
  assert.equal(W.releases.find((r) => r.version === pin).mean.toFixed(1), means[3], "the record's mean of the pin is not the design's");
  // how many are marked exposed, and how often the second agrees with the first on all four parts with and without them
  const counted = section.match(/Of the (\d+) capabilities marked exposed, the second scoring agrees with the first on all four components for (\d+); of the other (\d+), for (\d+)\./);
  assert.ok(counted, "§4.5 no longer counts the agreement with and without the marked ones");
  const all4 = (c) => KEYS.every((k) => first(c, k) === second(c, k)), marks = caps.filter((c) => S[c.code].exposed), rest = caps.filter((c) => !S[c.code].exposed);
  assert.deepEqual([marks.length, marks.filter(all4).length, rest.length, rest.filter(all4).length], counted.slice(1).map(Number), "how many are marked exposed, and the agreement with and without them");
  // what each second scorer could see besides: the design's paragraph says that the 0.5.0 change re-scored some, by
  // number, and that those are marked, and names in one clause the others marked, whose second scorers had been shown
  // the first scores. The re-scored are read from that release's own record (its published index against the one before
  // it, not the data file's mark); those shown are the marked less the re-scored, read from the data, and the clause
  // must name exactly them, and the paragraph no other algorithm
  const besides = (section.match(/\*\*What it could see besides\.\*\*([^\n]*)/) || [])[1] || "";
  assert.ok(besides.includes("marked `exposed`"), "§4.5 no longer says which second scorings could see something of the first");
  const NUMBER = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
  const rescored = W.releases.find((r) => r.version === "0.5.0").changes.changed.map((x) => x.code).sort();
  assert.equal(rescored.length, NUMBER.indexOf((besides.match(/re-scored (\w+) capabilities/) || [])[1]), "the 0.5.0 change re-scored another number of algorithms than the design says");
  for (const code of rescored) assert.ok(S[code]?.exposed, `${code} was re-scored by the 0.5.0 change, and the data file does not mark it exposed`);
  const shown = new Set(Object.keys(S).filter((k) => S[k].exposed && !rescored.includes(k)));
  const clause = besides.match(/so (?:are|is) ([^;]*?), whose second scorers? had been shown the first scores/);
  assert.ok(clause, "§4.5 no longer names the algorithms whose second scorers had been shown the first scores");
  assert.deepEqual(clause[1].split(/, and |, | and /).sort(), [...shown].sort(), "the design names as shown the first scores others than the algorithms marked exposed that the 0.5.0 change did not re-score");
  assert.deepEqual([...new Set(besides.match(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g) || [])].sort(), [...shown].sort(), "the design's paragraph names an algorithm beside those shown the first scores");
  // a ruling exactly where the three do not all agree, and the rulings by kind as the design counts them
  const kinds = {};
  for (const c of caps) for (const k of KEYS) {
    const x = S[c.code], all = first(c, k) === second(c, k) && second(c, k) === now(c, k);
    assert.ok(x.why[k].length > 20, `${c.code}: the second scoring gave no reason for ${k.toUpperCase()}`);
    assert.equal(!!x.settled[k], !all, `${c.code}, ${k.toUpperCase()}: ${first(c, k)}, ${second(c, k)} and ${now(c, k)}, with the ruling "${x.settled[k]}"`);
    if (x.settled[k]) { const kind = x.settled[k].split(": ")[0]; kinds[kind] = (kinds[kind] || 0) + 1; }
  }
  for (const kind of ["first", "second", "reading", "code"]) assert.equal(kinds[kind], Number((section.match(new RegExp(`\\| \\*\\*${kind}\\*\\* \\| [^|]+ \\| (\\d+) \\|`)) || [])[1]), `the rulings of the kind "${kind}"`);
  assert.deepEqual(Object.keys(kinds).sort(), ["code", "first", "reading", "second"]);
  // a ruling "first" keeps the first score, and "second" takes the second
  for (const c of caps) for (const k of KEYS) { const r = S[c.code].settled[k]; if (r.startsWith("first: ")) assert.equal(now(c, k), first(c, k), `${c.code}, ${k.toUpperCase()}: ruled first`); if (r.startsWith("second: ")) assert.equal(now(c, k), second(c, k), `${c.code}, ${k.toUpperCase()}: ruled second`); }

  // what each page says of its second scoring: independent where the index does not mark it exposed; where it does,
  // what its scorer could see, as the design tells it: the first scores themselves where it names the algorithm,
  // something of how the first read it for the others
  const SAID = {
    blind: "Each part was scored a second time, independently of the first, from the crate's source and tests.",
    read: "Each part was scored a second time from the crate's source and tests, but not blind to the first: the library's index marks this second scoring <em>exposed</em>, for its scorer could see something of how the first read it.",
    shown: "Each part was scored a second time from the crate's source and tests, but not blind to the first: the library's index marks this second scoring <em>exposed</em>, for its scorer had been shown the first scores.",
  };
  // each page: the four parts in order, each with its reason and, where there is one, its ruling
  let told = 0, ruled = 0;
  const shares = new Set();
  for (const c of caps) {
    const h = html[`/algorithms/${slug(c)}/`], sec = h.match(/<section id="score"[\s\S]*?<\/section>/)?.[0] || "";
    const parts = [...sec.matchAll(/<div class="sp"><dt><b>([GKCS])<\/b>[\s\S]*?<span class="sp-n">(\d+)<small> of \d+<\/small><\/span><span class="sp-m">([\s\S]*?)<\/span><\/dd><\/div>/g)];
    assert.deepEqual(parts.map((m) => m[1].toLowerCase()), KEYS, `${c.code}'s page does not show its score's four parts`);
    parts.forEach((m, i) => {
      const k = KEYS[i], x = S[c.code], a = first(c, k), b = second(c, k), n = now(c, k);
      assert.equal(Number(m[2]), n, `${c.code}, ${k.toUpperCase()}: the points shown`);
      const why = [...m[3].matchAll(/<span class="sp-why( sp-set)?"><b>([^<]*)<\/b> ([^<]*)<\/span>/g)];
      assert.equal(why.length, x.settled[k] ? 2 : 1, `${c.code}, ${k.toUpperCase()}: a reason, and a ruling only where one was made`);
      assert.deepEqual([why[0][1], why[0][2], decode(why[0][3])], [undefined, b === n ? "The second scoring's reason." : `The second scoring gave ${b}.`, x.why[k]], `${c.code}, ${k.toUpperCase()}: the second scoring's reason`);
      if (b !== n) told += 1;
      if (!x.settled[k]) return;
      ruled += 1;
      assert.deepEqual([why[1][1], why[1][2], decode(why[1][3])], [" sp-set", `${a === n ? "" : `The first scoring gave ${a}. `}Settled:`, x.settled[k]], `${c.code}, ${k.toUpperCase()}: how it was settled`);
    });
    assert.ok(sec.includes('<a href="/lld/4/#45-the-second-scoring">§4.5 of the design</a>'), `${c.code}'s page does not lead to the design's account of the second scoring`);
    const kind = !S[c.code].exposed ? "blind" : shown.has(c.code) ? "shown" : "read";
    assert.deepEqual(Object.keys(SAID).filter((k) => sec.includes(SAID[k])), [kind], `${c.code}'s page does not say its second scoring was ${{ blind: "independent", read: "exposed", shown: "shown the first scores" }[kind]}`);
    assert.ok(sec.includes(`§4.5 of the design</a> says how it was done${S[c.code].exposed ? ", what its scorer could see" : ""} and how each difference was settled.`), `${c.code}'s page does not say what §4.5 tells of its second scoring`);
    // how many others share its score, counted here, the verb agreeing with them
    const others = caps.filter((x) => x.code !== c.code && x.cds === c.cds).length;
    const share = others === 0 ? `No other algorithm scores ${c.cds}.` : others === 1 ? `1 other algorithm</a> scores ${c.cds}.` : `${others} other algorithms</a> score ${c.cds}.`;
    assert.ok(sec.includes(share), `${c.code}'s page does not say "${share}"`);
    shares.add(others === 0 ? 0 : others === 1 ? 1 : 2);
  }
  assert.deepEqual([...shares].sort(), [0, 1, 2], "no page has each of none, one and several others at its score, so the note's three forms are not all held");
  // as many rulings shown as the design counts, and a second score that is not the published one said on every part it differs
  assert.equal(ruled, Object.values(kinds).reduce((a, n) => a + n, 0));
  assert.equal(told, caps.length * 4 - printed("The final score agrees with the second").slice(0, 4).reduce((a, n) => a + n, 0));
  // and the guide's note on §4 never says each score was given twice, independently, without the exception
  assert.ok(GUIDE["4"].why.includes("the second independently of the first save where the library's index marks it exposed"), "the guide's note on §4 does not say where the second scoring was not blind");
  assert.ok(/id="45-the-second-scoring"/.test(html["/lld/4/"]), "the design's page of §4 has no §4.5 to land on");
});

// When each algorithm arrived is read here from what the site publishes of every release, the CSV of its scores as
// that release's own index gave them, and from nothing the pages are made by: the releases in the order of their
// numbers, and an algorithm's arrival the first whose CSV holds its code. Its page must say that release, and lay out
// all it rests on, down to level 0, by the release each layer arrived in; the record must name each release's row and
// link what arrived in it
test("each algorithm's page says the release it arrived in and lays all it rests on by the release each arrived in, as the published record has them", () => {
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  const files = readdirSync(join(dist, "wspds")).map((f) => f.match(/^wspds-(\d+)\.(\d+)\.(\d+)\.csv$/)).filter(Boolean);
  const order = files.map((m) => m.slice(1).map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map((v) => v.join("."));
  assert.ok(order.length > 70 && order.at(-1) === pin, `the releases' CSVs end at ${order.at(-1)}, and the pin is ${pin}`);
  // a release's codes: the first column of its CSV, under the header every release's CSV has
  const held = {};
  for (const v of order) {
    const [head, ...rows] = readFileSync(join(dist, "wspds", `wspds-${v}.csv`), "utf8").trim().split("\n");
    assert.ok(head.startsWith("code,name,"), `wspds-${v}.csv does not start with the codes`);
    held[v] = new Set(rows.map((r) => r.split(",")[0]));
    assert.equal(held[v].size, rows.length, `wspds-${v}.csv holds a code twice`);
  }
  const arrived = {};
  for (const v of order) for (const code of held[v]) arrived[code] ??= v;
  for (const c of caps) assert.ok(arrived[c.code], `${c.code} is in no release's CSV`);
  assert.deepEqual([arrived["NUM-RATIONAL"], arrived["LP-SIMPLEX"], arrived["LEX-PUNKT"], arrived["LEX-DUNNING"]], ["0.1.0", "0.8.4", "0.8.17", "0.8.18"], "four arrivals as the changelog dates them");
  // no code has left the index and come back: an arrival is the only one
  for (const c of caps) assert.ok(order.slice(order.indexOf(arrived[c.code])).every((v) => held[v].has(c.code)), `${c.code} left the index after it arrived`);
  const at = (v) => order.indexOf(v);
  const reach = (code, seen = new Set()) => { for (const r of byCode[code].rests_on) if (!seen.has(r)) { seen.add(r); reach(r, seen); } return seen; };
  const tree = (c) => c.rests_on.filter((b) => !c.rests_on.some((o) => o !== b && reach(o).has(b)));
  let layered = 0, later = 0;
  for (const c of caps) {
    const sec = html[`/algorithms/${slug(c)}/`].match(/<section id="stack"[\s\S]*?<\/section>/)?.[0] || "";
    const row = sec.match(/<dt>In the library<\/dt><dd>([\s\S]*?)<\/dd>/)?.[1];
    assert.ok(row, `${c.code}'s page does not say when it arrived`);
    const v = arrived[c.code];
    assert.ok(row.startsWith(`<span class="st-in"><a href="/wspds/#fastwsp-${v}">since fastwsp ${v}</a>${v === order[0] ? ", the first release published" : ""}</span>`), `${c.code} arrived in fastwsp ${v}, and its page says otherwise`);
    const below = [...reach(c.code)];
    const laid = [...row.matchAll(/<li><a class="st-v" href="\/wspds\/#fastwsp-([\d.]+)">([\d.]+)<\/a><span class="st-chips">([\s\S]*?)<\/span><\/li>/g)];
    if (!below.length) { assert.ok(!row.includes("st-laid") && laid.length === 0, `${c.code} rests on nothing, and its page lays layers under it`); continue; }
    layered += 1;
    assert.ok(row.includes(`<span class="st-why">all it rests on, down to level 0, by the release each arrived in</span><ol class="st-laid">`), `${c.code}: the list is not said to be what it is`);
    // down to level 0: the lowest it rests on rests on nothing
    assert.equal(Math.min(...below.map((x) => byCode[x].level)), 0, `${c.code} rests on nothing of level 0`);
    // the releases in order, each once, each with the layers that arrived in it and no other
    const want = order.map((r) => [r, [c.code, ...below].filter((x) => arrived[x] === r)]).filter(([, xs]) => xs.length);
    assert.deepEqual(laid.map((m) => [m[1], m[2]]), want.map(([r]) => [r, r]), `${c.code}: the releases its layers arrived in`);
    laid.forEach((m, i) => {
      const got = [...m[3].matchAll(/<a class="st (under|through)" href="\/algorithms\/([a-z0-9-]+)\/#stack"[^>]*>|<span class="st self">this one<\/span>/g)].map((x) => (x[2] ? [x[2].toUpperCase(), x[1]] : [c.code, "self"]));
      assert.deepEqual(got.map((g) => g[0]).sort(), [...want[i][1]].sort(), `${c.code}: what arrived in fastwsp ${m[1]}`);
      // each as the page's other rows mark it: resting on it directly, or through another
      for (const [code, kind] of got) assert.equal(kind, code === c.code ? "self" : tree(c).includes(code) ? "under" : "through", `${c.code}: how it rests on ${code}`);
      assert.equal(m[3].replace(/<a class="st (?:under|through)"[^>]*>[^<]*<\/a>|<span class="st self">this one<\/span>/g, ""), "", `${c.code}: something else stands among the layers of fastwsp ${m[1]}`);
    });
    assert.equal(laid.filter((m) => m[3].includes("this one")).length, 1, `${c.code} is not among its own layers once`);
    if (below.some((x) => at(arrived[x]) > at(v))) later += 1;
  }
  // most rest on something; and a few rest today on what arrived after them, which the list shows as it is
  assert.ok(layered > caps.length / 2, `${layered} algorithms rest on another`);
  const late = caps.filter((c) => [...reach(c.code)].some((x) => at(arrived[x]) > at(arrived[c.code]))).map((c) => c.code);
  assert.equal(later, late.length);
  assert.ok(late.includes("BOUND-BRANCH-AND-BOUND") && arrived["BOUND-BRANCH-AND-BOUND"] === "0.1.0" && reach("BOUND-BRANCH-AND-BOUND").has("LP-SIMPLEX"), "branch and bound no longer rests on the simplex method that arrived after it");

  // the record: a row for every release, the newest first, each under its own id, saying and linking what arrived in it
  const rows = [...html["/wspds/"].matchAll(/<tr id="fastwsp-([\d.]+)"(?: class="now")?><th scope="row"><a [^>]*>([\d.]+)<\/a><\/th>([\s\S]*?)<\/tr>/g)];
  assert.deepEqual(rows.map((m) => m[1]), [...order].reverse(), "the record's rows are not the releases, the newest first");
  for (const m of rows) {
    const v = m[1], cells = [...m[3].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1]), what = cells[cells.length - 3];
    assert.equal(m[2], v);
    const came = caps.filter((c) => arrived[c.code] === v).map((c) => c.code);
    const linked = [...what.matchAll(/<a href="\/algorithms\/([a-z0-9-]+)\/">([A-Z0-9-]+)<\/a>/g)].map((x) => { assert.equal(x[1].toUpperCase(), x[2], `fastwsp ${v}: a link's name is not its address`); return x[2]; });
    if (v === order[0]) { assert.ok(what === `<a href="/algorithms/?order=release#release-${v}">the first published</a>` && came.length === held[v].size, `the first release's row`); continue; }
    assert.deepEqual([...linked].sort(), [...came].sort(), `fastwsp ${v}: the algorithms its row links are not those that arrived in it`);
    assert.equal(/>(\d+) added<\/a> \(/.test(what) ? Number(what.match(/>(\d+) added<\/a> \(/)[1]) : 0, came.length, `fastwsp ${v}: how many its row says it added`);
    // and each of them was in no earlier release, and in this one
    for (const code of came) assert.ok(held[v].has(code) && !order.slice(0, at(v)).some((r) => held[r].has(code)));
  }
});

// the index ordered by release: a group for every release an algorithm arrived in, the newest first, and none for a
// release that brought nothing; each card says its release, and each group its date, its count and the release's line as
// the record on /wspds/ has them. The arrivals are counted again from the CSV files the site serves of every release
test("the index can be ordered by release: a group for every release an algorithm arrived in, the newest first, each with its date, its count, its line of the record and a link to its row", () => {
  const idx = html["/algorithms/"];
  const order = readdirSync(join(dist, "wspds")).map((f) => f.match(/^wspds-(\d+)\.(\d+)\.(\d+)\.csv$/)).filter(Boolean).map((m) => m.slice(1).map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map((v) => v.join("."));
  const arrived = {};
  for (const v of order) for (const row of readFileSync(join(dist, "wspds", `wspds-${v}.csv`), "utf8").trim().split("\n").slice(1)) arrived[row.split(",")[0]] ??= v;
  const came = (v) => caps.filter((c) => arrived[c.code] === v);
  const brought = [...order].reverse().filter((v) => came(v).length);
  // the first release brought most of them, and many a release since has brought none
  assert.ok(brought.at(-1) === order[0] && brought.length > 20 && brought.length < order.length / 2, `${brought.length} of ${order.length} releases brought an algorithm`);
  assert.ok(idx.includes('<option value="level">by level</option><option value="release">by release</option>'), "the index cannot be ordered by release");
  const block = idx.match(/<div id="releases" hidden>\n([\s\S]*?)\n<\/div>\n<ul class="cards" id="flat" hidden><\/ul>/)?.[1];
  assert.ok(block, "the index has no groups by release");
  const G = /<section class="group" data-release="([\d.]+)" aria-labelledby="release-([\d.]+)">\s*<h2 id="release-([\d.]+)"><a href="\/wspds\/#fastwsp-([\d.]+)">Release ([\d.]+)<\/a> <span class="q">([^<]*)<\/span><\/h2>\s*(?:<p class="group-note">([^<]*)<\/p>)?\s*<ul class="cards"><\/ul>\s*<\/section>/g;
  const groups = [...block.matchAll(G)];
  assert.deepEqual(groups.map((m) => m[1]), brought, "the groups are not the releases an algorithm arrived in, the newest first");
  // nothing stands among them but the line that says what they are, which leads to the record
  assert.match(block.replace(G, "").trim(), /^<p class="levels-lede">[^<]*<a href="\/wspds\/#releases">the record<\/a>[^<]*<\/p>$/, "something else stands among the groups");
  assert.ok(html["/wspds/"].includes(' id="releases"'), "the record the groups lead to is not there");
  // the record's rows: the date of each release, and what its row says of it
  const rows = Object.fromEntries([...html["/wspds/"].matchAll(/<tr id="fastwsp-([\d.]+)"(?: class="now")?><th scope="row"><a [^>]*>[\d.]+<\/a><\/th>([\s\S]*?)<\/tr>/g)].map((m) => { const cells = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1]); return [m[1], { date: cells[0], what: cells[cells.length - 3] }]; }));
  assert.deepEqual(Object.keys(rows).sort(), [...order].sort(), "the record's rows are not the releases");
  let total = 0, noted = 0;
  for (const m of groups) {
    const v = m[1], n = came(v).length, row = rows[v], to = `<a href="/algorithms/?order=release#release-${v}">`;
    assert.deepEqual([m[2], m[3], m[4], m[5]], [v, v, v, v], `release ${v}: its group names another`);
    assert.match(row.date, /^\d{4}-\d\d-\d\d$/, `release ${v} has no date in the record`);
    assert.equal(m[6], `${row.date} · ${n === 1 ? "one algorithm" : `${n} algorithms`}${v === order[0] ? ", the first release published" : ""}`, `release ${v}: its date and count`);
    // the record's row leads to the group, by the words that say what arrived
    assert.ok(v === order[0] ? row.what === `${to}the first published</a>` : row.what.startsWith(`${to}${n} added</a> (`), `release ${v}: its row of the record does not lead to its group`);
    // its line: the one the record gives the release after what it added, and none where the record gives none
    if (m[7] !== undefined) { noted += 1; assert.ok(m[7].length > 20 && row.what.endsWith(`</a>); ${m[7]}`), `release ${v}: its line is not the record's`); }
    else assert.ok(v === order[0] || row.what.endsWith("</a>)"), `release ${v}: the record says more of it than its group does`);
    total += n;
  }
  assert.equal(total, caps.length, "the groups do not hold every algorithm once");
  assert.ok(noted >= 8, `${noted} groups carry the record's line`);
  // a release that brought nothing has no group, and its row leads to none
  for (const v of order) if (!came(v).length) assert.ok(!idx.includes(`id="release-${v}"`) && !rows[v].what.includes("order=release"), `release ${v} brought nothing, and has a group or a link to one`);
  // each card says the release it arrived in
  for (const c of caps) assert.ok(new RegExp(`data-release="${arrived[c.code].replace(/\./g, "\\.")}" data-find="[^"]*">\\s*<a href="/algorithms/${slug(c)}/" class="acard-name">`).test(idx), `the index does not say ${c.code} arrived in ${arrived[c.code]}`);
  // and the site's list for machines names the order
  assert.ok(read("dist/llms.txt").includes("https://fastwsp.com/algorithms/?order=release"), "llms.txt does not name the order by release");
});

test("each algorithm's page draws the map of how it stacks to move through: it, all it rests on, those resting on it directly", async () => {
  const { stackAround } = await import("../src/site/stack-layout.js");
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c])), { around, up } = stackAround(byCode);
  let drawn = 0;
  for (const c of caps) {
    const page = html[`/algorithms/${c.code.toLowerCase()}/`];
    const fig = page.match(/<figure class="sx" data-code="([A-Z0-9-]+)">[\s\S]*?<\/figure>/);
    if (!c.rests_on.length && !up.get(c.code).length) { assert.equal(fig, null, `${c.code} stands alone and draws a map`); continue; }
    assert.ok(fig, `${c.code} has no map of how it stacks`);
    assert.equal(fig[1], c.code);
    const v = around(c.code);
    const { boxes } = checkMap(fig[0], byCode, v.edges, c.code);
    assert.deepEqual(boxes.map((b) => b.code).sort(), [...v.all].sort(), `${c.code}: the map's boxes are not it, all it rests on and those on it directly`);
    for (const b of boxes) {
      const kind = b.code === c.code ? "self" : v.over.includes(b.code) ? "over" : "under";
      assert.equal(b.cls.filter((x) => ["self", "over", "under"].includes(x)).join(" "), kind, `${c.code}: ${b.code} is not drawn as ${kind}`);
    }
    for (const x of v.over) assert.ok(byCode[x].rests_on.includes(c.code), `${c.code}: ${x}, drawn over it, does not rest on it`);
    assert.equal(v.over.length + v.more, up.get(c.code).length);
    if (v.more) assert.match(fig[0], new RegExp(`<p class="sx-more">And ${v.more} more rest on it directly: every one is in the list below.</p>`), `${c.code}: the ones left out are not counted`);
    else assert.match(fig[0], /<p class="sx-more" hidden><\/p>/, `${c.code}: a count of those left out where none is`);
    assert.match(page, /<script type="module" crossorigin src="\/assets\/stack-explore-[\w-]+\.js">/, `${c.code}'s page does not load the map's script`);
    drawn++;
  }
  assert.ok(drawn > 100, `only ${drawn} maps`);
});

test("each live run is written once and set in the notebook and on the page of each algorithm it is about, with its script", async () => {
  const { LIVE } = await import("../tools/live.mjs");
  const at = (page, k) => (page.match(new RegExp(`<div class="live-run" id="run-${k}">`, "g")) || []).length;
  for (const [k, r] of Object.entries(LIVE)) {
    assert.equal(at(html["/notebook/"], k), 1, `the notebook does not set the run ${k} once`);
    assert.ok(r.on.length, `the run ${k} is about no algorithm`);
    for (const code of r.on) {
      const page = html[`/algorithms/${code.toLowerCase()}/`];
      assert.ok(page, `${code} has no page`);
      assert.equal(at(page, k), 1, `${code}'s page does not set the run ${k} once`);
      assert.match(page, /<section id="run" class="sec live" aria-labelledby="run-h">/, `${code}'s page has no section to watch it run`);
      assert.match(page, /<nav class="algo-tabs"[^>]*>[\s\S]*?<a href="#run">Watch it run<\/a>/, `${code}'s page has no tab to its run`);
      assert.match(page, /<script type="module" crossorigin src="\/assets\/live-[\w-]+\.js">/, `${code}'s page does not load the runs' script`);
    }
  }
  const about = new Set(Object.values(LIVE).flatMap((r) => r.on)), byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  for (const u of content) {
    assert.doesNotMatch(html[u], /<!--live:/, `a live marker is left on ${u}`);
    const m = u.match(/^\/algorithms\/([a-z0-9-]+)\/$/);
    if (m && byCode[m[1].toUpperCase()] && !about.has(m[1].toUpperCase())) assert.doesNotMatch(html[u], /class="live-run"/, `${u} sets a run that is not about it`);
  }
});

// the repair run, as its Worker runs it, against the npm package the site pins: the rules the page decides are the
// table's, the page's own exact forward pass decides as fastwsp does for every network, and every held-out score and
// recovery the page counts is the host's
test("the repair run's every number is counted again by the page's own code, and each fault is mended by the way that fits it", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { run, POINTS, answer, decideExactly, recovery, frac, FAULTS, WAYS } = await import("../src/notebook/repair.js");
  const got = [];
  run(fw, (m) => got.push(m));
  const [setup, ...rest] = got, steps = rest.map((m) => m.step), own = POINTS.map(answer);
  assert.equal(setup.type, "setup");
  assert.deepEqual(setup.table, own, "the rules the page decides are not table D5's");
  assert.equal(setup.report.length, 130, "the host's report part is not 130 points");
  assert.equal(steps.length, FAULTS.length * (WAYS.length + 1));
  const memo = new Map(), held = (d) => frac(setup.report.filter((k) => d[k] === own[k]).length, setup.report.length);
  for (const s of steps) {
    if (!memo.has(s.text)) memo.set(s.text, POINTS.map((x) => decideExactly(s.layers, x)));
    const d = memo.get(s.text), at = `${s.fault}, ${s.way}`;
    assert.deepEqual(d, s.decisions, `${at}: the page's forward pass decides otherwise than fastwsp`);
    assert.equal(d.filter((v, k) => v === own[k]).length, s.right, `${at}: right at another count`);
    if (s.way === "fault") continue;
    const f = steps.find((x) => x.fault === s.fault && x.way === "fault");
    assert.equal(held(d), s.reported, `${at}: the host's held-out score is not the page's`);
    assert.equal(held(memo.get(f.text)), s.start, `${at}: the start's held-out score is not the page's`);
    assert.equal(recovery(s.start, s.reported, s.ceiling), s.recovery, `${at}: the recovery is not the page's`);
  }
  // each fault mended everywhere by exactly the ways that read the rules and fit it, and the reference always
  const mended = Object.fromEntries(FAULTS.map((f) => [f.id, steps.filter((s) => s.fault === f.id && s.right === 512).map((s) => s.way)]));
  assert.deepEqual(mended, { hot: ["visible", "reference"], bias: ["visible", "reference"], swap: ["invisible", "reading", "reference"], mirror: ["invisible", "reading", "reference"], cycle: ["reading", "reference"] });
  assert.deepEqual(FAULTS.map((f) => steps.find((s) => s.fault === f.id && s.way === "fault").invisible), [false, false, true, true, true], "the faults' visibility");
});

// a credited work whose author is a body, not people (NIST's appendix, 2007, at 0.8.14): it is named by the body's name
// wherever a work's people would be, anchored on /people/ by that name and its year, and makes no page of a person. A
// work whose anchor an earlier work holds, its first author's or its body's and its year, adds its own title, so the
// earlier keeps the anchor it had (Wikipedia's two articles of 2026, at 0.9.4)
test("a credited work whose author is a body, not people, is named and anchored by it, and makes no person's page", () => {
  const orgs = L.works.filter((w) => w.org && w.credited.length);
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const pair = (w) => `${w.people.length ? personId(w.people[0]) : slug(w.org)}-${w.year}`;
  // a work takes its title where a work before it, or a work credited before and kept, holds the plain anchor
  const anchor = (w) => ([...(L.earlier || []), ...L.works.slice(0, L.works.indexOf(w))].some((v) => workId(v) === pair(w)) ? `${pair(w)}-${slug(w.title)}` : pair(w));
  assert.ok(orgs.some((w) => w.org === "NIST" && w.year === 2007 && w.credited.includes("RANK-AVERAGE-PRECISION")), "NIST's appendix is not read as a body's work");
  for (const w of orgs) {
    const id = workId(w);
    assert.equal(id, anchor(w));
    assert.deepEqual(w.people, [], `${w.org} ${w.year} has people`);
    assert.ok(html["/people/"].includes(`<li class="credit" id="${id}">`) && html["/people/"].includes(`<p class="credit-org">${esc(w.org)}</p>`), `/people/ does not hold ${id}`);
    for (const c of w.credited) {
      const h = html[`/algorithms/${c.toLowerCase()}/`];
      assert.ok(h.includes(`href="/people/#${id}">${esc(w.org)}</a>`), `${c}'s page does not name ${w.org} where its people would be`);
      assert.ok(h.includes(`<p class="credit-who">${esc(w.org)} <span class="yr">${w.year}</span></p>`), `${c}'s credit does not name ${w.org}`);
    }
    assert.ok(!pages.some((u) => u === `/people/${slug(w.org)}/`), `${w.org} has a person's page`);
  }
  assert.ok(orgs.some((w) => w.org === "Wikipedia contributors" && workId(w) === "wikipedia-contributors-2026") && orgs.some((w) => workId(w) === "wikipedia-contributors-2026-horn-satisfiability"), "Wikipedia's two articles of 2026 are not told apart, the first with the plain anchor");
  // and every work with people keeps the anchor it had: its first author's and its year, with its title where an
  // earlier work holds that pair
  for (const w of L.works.filter((w) => w.people.length)) assert.equal(workId(w), anchor(w));
  const shown = [...L.works, ...(L.earlier || [])];
  assert.equal(new Set(shown.map(workId)).size, shown.length, "two works share an anchor");
});

// whose the site is (the owner's ruling, 2026-12-22): its content is Peter Styk's, free to use under CC BY 4.0 with credit
// to Peter Styk, fastwsp.com and the FastWSP project; its code, like fastwsp's, under Apache-2.0. Every page says so in its
// footer, the home page in a section of its own with the line to credit it by, /licenses/ first, and the repository and
// llms.txt in the same words
test("every page says whose the site is, and the home page and /licenses/ give the line to credit it by", () => {
  const R = SITE.rights;
  assert.equal(R.credit, `© ${R.year} ${R.holder} · fastwsp.com · the FastWSP project · ${R.licence}`);
  assert.equal(R.licenceUrl, "https://creativecommons.org/licenses/by/4.0/");
  const foot = `<p class="foot-small foot-rights">© ${R.year} ${R.holder}. What this site writes and draws is free to use under <a href="${R.licenceUrl}" rel="noopener">${R.licence}</a>, crediting ${R.holder}, fastwsp.com and the FastWSP project: <a href="/#credit">how</a>. The code is under ${R.code}.</p>`;
  for (const u of pages.filter((u) => u !== "/lab/")) assert.ok(html[u].includes(foot), `${u}: the footer does not say whose the site is`);
  // the lab is a world to the window's edges, with no footer: its link to the licences says it, and its data
  assert.ok(html["/lab/"].includes(`href="/licenses/" title="© ${R.year} ${R.holder}: free to use under ${R.licence}, crediting ${R.holder}, fastwsp.com and the FastWSP project; the code under ${R.code}.`), "the lab does not say whose it is");
  for (const u of ["/", "/lab/"]) { const d = ldOf(html[u]).find((x) => x.copyrightHolder); assert.deepEqual(d && [d.license, d.copyrightYear, d.copyrightHolder.name, d.creditText], [R.licenceUrl, R.year, R.holder, R.credit], `${u}: its data does not say whose it is`); }
  const line = `<figure class="credit-line" id="credit-line"><figcaption>Credit it like this</figcaption><pre><code>${esc(R.credit)}</code></pre></figure>`;
  const home = html["/"], sec = home.slice(home.indexOf('<section class="home-sec credit-sec" id="credit"'), home.indexOf("</section>", home.indexOf('id="credit"')));
  assert.ok(sec.includes('<h2 id="credit-h">Free to use, with credit</h2>') && sec.includes(line), "the home page has no credit section, or not its line");
  assert.ok(sec.includes("Name Peter Styk, fastwsp.com and the FastWSP project") && sec.includes(`<a href="${R.licenceUrl}" rel="license noopener">${R.licence}</a>`) && sec.includes("Apache License 2.0"));
  const lic = html["/licenses/"];
  assert.ok(lic.indexOf('id="this-site"') > 0 && lic.indexOf('id="this-site"') < lic.indexOf('id="fastwsp"'), "/licenses/ does not begin with this site's own licence");
  assert.ok(lic.includes(line) && lic.includes(`under the ${R.licenceName} licence, <a href="${R.licenceUrl}" rel="license noopener">${R.licence}</a>`), "/licenses/ does not give the site's licence and its line");
  const llms = read("public/llms.txt");
  assert.ok(llms.includes(`free to use under ${R.licence} (${R.licenceUrl}) if you credit ${R.holder}, fastwsp.com and the FastWSP project, for example "${R.credit}"`), "llms.txt does not say how to credit the site");
  for (const [file, needs] of [["LICENSE-CONTENT.md", [R.credit, R.licenceName, R.licenceUrl, "Apache License 2.0"]], ["NOTICE", ["Creative Commons Attribution 4.0 International", "LICENSE-CONTENT.md", "Apache License, Version 2.0"]], ["README.md", [R.credit, "LICENSE-CONTENT.md"]]])
    for (const n of needs) assert.ok(read(file).includes(n), `${file} does not say ${n}`);
  assert.match(read("LICENSE"), /Apache License\s+Version 2\.0, January 2004/);
});

// the tiling run scores its cuts against the sample's seams by Pk and WindowDiff, and the page counts every probe again:
// its count, probe by probe, gives what fastwsp gives, from change to change, on every segmentation of short texts and
// on random ones of long texts, at every probe; and the sample's seams are the gaps nearest where its passages begin
test("the page's own count of Pk and WindowDiff, probe by probe, is fastwsp's on every segmentation tried, and the sample's seams are where its passages join", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const T = await import("../src/notebook/tiling.js");
  const { segmentProbes } = fw.measure.stat;
  const KEYS = ["probes", "pkPenalties", "windowDiffPenalties", "pk", "windowDiff"];
  const lib = (u, r, h, k) => { const p = segmentProbes(u, r, h, k), o = Object.fromEntries(KEYS.map((x) => [x, typeof p[x] === "string" ? p[x] : Number(p[x])])); p.free(); return o; };
  const subsets = (n) => Array.from({ length: 2 ** n }, (_, m) => [...Array(n).keys()].filter((g) => m & (1 << g)));
  let tried = 0;
  // every pair of segmentations of 2 to 7 units, at every probe that fits
  for (let u = 2; u <= 7; u++) for (const r of subsets(u - 1)) for (const h of subsets(u - 1)) for (let k = 1; k < u; k++) {
    assert.deepEqual(T.probeCount(u, r, h, k), lib(u, r, h, k), `${u} units, ${JSON.stringify(r)} against ${JSON.stringify(h)}, k ${k}`);
    tried++;
  }
  // and random ones of up to 200 units, seeded so a failure repeats
  let seed = 2002;
  const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const pick = (u, share) => [...Array(u - 1).keys()].filter(() => rnd(100) < share);
  for (let t = 0; t < 400; t++) {
    const u = 2 + rnd(199), r = pick(u, 2 + rnd(30)), h = pick(u, 2 + rnd(30)), k = 1 + rnd(u - 1);
    assert.deepEqual(T.probeCount(u, r, h, k), lib(u, r, h, k), `${u} units, k ${k}`);
    tried++;
  }
  assert.ok(tried > 25000, `only ${tried} tried`);
  // the sample: 32 sequences of 20 words, its passages beginning at words 155, 322 and 482, so joining at gaps 7, 15 and
  // 23, after words 160, 320 and 480; a probe of 32/8 = 4 sequences
  const units = Math.ceil(T.tokenise(T.SAMPLE).words.length / T.W), seams = T.seamGaps(T.STARTS, units);
  assert.deepEqual([units, T.STARTS, seams, T.probeOf(units, seams)], [32, [0, 155, 322, 482], [7, 15, 23], 4]);
  for (const [i, s0] of T.STARTS.slice(1).entries()) assert.ok(Math.abs((seams[i] + 1) * T.W - s0) <= T.W / 2, `seam ${seams[i]} is not the gap nearest word ${s0}`);
  assert.deepEqual(T.seamGaps([0, 10, 30, 70], 4), [0, 1], "a passage beginning half way through a sequence joins at the later gap, a gap past the text at none");
});

// the bounds run, as its Worker runs it, against the npm package the site pins: each box is the square of its radius
// about (8, 4) cut where the inputs' square ends, both certificates' points lie in it and give the exact bounds, the
// three ranges nest, and at no point of a 25 by 25 grid over any box does the network give yes outside the exact range
test("the bounds run's every box is the square of its radius cut at the inputs' edge, and no point in it beats its exact range", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { run, boxAt, CENTRE, TOP, STEP, N } = await import("../src/notebook/bounds.js");
  const got = [];
  const { net, yes } = run(fw, (m) => got.push(m));
  const [map, ...rest] = got, steps = rest.map((m) => m.step);
  assert.equal(map.type, "map");
  assert.equal(map.decisions.length, (N + 1) ** 2);
  assert.equal(steps.length, TOP / STEP + 1);
  // exact fractions: p/q as BigInts, compared crosswise
  const Q = (t) => { const [p, q = "1"] = String(t).split("/"); return [BigInt(p), BigInt(q)]; };
  const le = (a, b) => { const [p, q] = Q(a), [r, s] = Q(b); return p * s <= r * q; };
  const eq = (a, b) => le(a, b) && le(b, a);
  for (const s of steps) {
    const at = `radius ${s.r}`;
    // the box from its radius, worked out here in halves
    CENTRE.forEach((c, i) => {
      assert.ok(eq(s.box[i][0], `${Math.max(0, c - s.r) * 2}/2`) && eq(s.box[i][1], `${Math.min(N, c + s.r) * 2}/2`), `${at}: input ${i + 1}'s range ${s.box[i]}`);
      assert.deepEqual(s.cut[i], [c - s.r < 0, c + s.r > N], `${at}: input ${i + 1}'s cut`);
    });
    assert.deepEqual(boxAt(s.r), { box: s.box, cut: s.cut });
    const inside = (x) => x.every((v, i) => le(s.box[i][0], v) && le(v, s.box[i][1]));
    assert.ok(s.verified, `${at}: a certificate failed verify`);
    assert.ok(inside(s.hiX) && inside(s.loX), `${at}: a certificate's point ${s.hiX} or ${s.loX} is outside the box`);
    assert.ok(eq(s.atHi, s.exact[1]) && eq(s.atLo, s.exact[0]), `${at}: the network does not give the bound at its point`);
    const [iv, lin, ex] = [s.interval, s.linear, s.exact];
    assert.ok(le(iv[0], lin[0]) && le(lin[0], ex[0]) && le(ex[0], ex[1]) && le(ex[1], lin[1]) && le(lin[1], iv[1]), `${at}: the ranges do not nest`);
    // a grid of 25 by 25 points over the box, each end exact in 48ths
    const [[a0, a1], [b0, b1]] = s.box.map((r) => r.map((v) => { const [p, q] = Q(v); return (p * 48n) / q; }));
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
      const x = [`${a0 + ((a1 - a0) * BigInt(i)) / 24n}/48`, `${b0 + ((b1 - b0) * BigInt(j)) / 24n}/48`];
      const y = fw.ground.net.forward(net, x)[yes];
      assert.ok(le(ex[0], y) && le(y, ex[1]), `${at}: yes is ${y} at (${x}), outside the exact range [${ex}]`);
    }
  }
  // the box at the last size, the picture the page ends on: 0 to 15 by 0 to 12, cut on the right and at the bottom
  assert.deepEqual(steps.at(-1).box, [["0", "15"], ["0", "12"]]);
  assert.deepEqual(steps.at(-1).cut, [[false, true], [true, false]]);
});

// tools/library.mjs reads each entry's documentation from the source of its module: a method from inside a block of
// its owner's, where another type's block between two of them has a method of the same name (at 0.9.3 the context
// fold's bytes and read were given the plain fold's, word for word). One entry may stand in two capabilities, and is
// then one doc; two entries never are
test("each entry of the library is drawn with its own documentation: two entries never carry one doc word for word, and an entry named with no owner is the module's own, never a method of that name", () => {
  const first = new Map(), shared = [];
  for (const c of L.capabilities) for (const d of c.docs || []) {
    if (!d.doc) continue;
    const seen = first.get(d.doc);
    if (seen === undefined) first.set(d.doc, d.entry);
    else if (seen !== d.entry) shared.push(`${seen} and ${d.entry} (${c.code})`);
  }
  assert.ok(first.size > 0, "no documentation was read");
  assert.deepEqual(shared, [], `entries that carry another's documentation: ${shared.join("; ")}`);
  // module::name is the module's own item: a method of that name, which takes self, may come first in its file
  const owned = L.capabilities.flatMap((c) => c.docs || []).filter((d) => d.sig && d.entry.split("::").length === 2);
  assert.ok(owned.length > 100, `only ${owned.length} entries named with no owner`);
  assert.deepEqual(owned.filter((d) => /\bself\b/.test(d.sig)).map((d) => d.entry), [], "entries named with no owner drawn with a method's documentation");
});

// the library's own examples, each one its docs give under "# Example", the capability's own and one for each other entry
// that gives one: every Python and JavaScript one written here names an example of the pinned version's and ran clean
// against it (examples/docs/ran.json, written by tools/docs.mjs); each example is drawn on its algorithm's page in its
// own editor of tabs beside the docs' Rust, the Rust the docs' own with rustdoc's hidden lines left out; a language
// whose binding cannot take its steps says why in its tab (examples/docs/rust-only.json); and no algorithm's page draws
// an example in Rust alone, outside an editor
test("each of the library's own examples is drawn in its own editor in every language it ran clean in, the Rust as its docs give it, and a language that cannot take its steps says why", async () => {
  const { examples } = await import("../tools/docs.mjs");
  const ex = examples(L), ran = json("examples/docs/ran.json"), bySlug = new Map(ex.map((e) => [e.slug, e])), only = json("examples/docs/rust-only.json");
  assert.equal(ran.version, pin, "the doc examples ran against another version");
  assert.ok(ex.length >= 100, `only ${ex.length} examples in the docs`);
  assert.equal(new Set(ex.map((e) => e.slug)).size, ex.length, "two examples with one name");
  // the capability's own example is named by it, and comes first; each other is named by it and its entry: by the
  // entry's own name, or where an earlier example has that, by its path past the module, or where that is taken too,
  // with the word its signature puts before its name (fn, struct, ...). So no name given before changes when one comes
  let told = 0;
  for (const c of L.capabilities) {
    const mine = ex.filter((e) => e.code === c.code), taken = new Set();
    mine.forEach((e, i) => {
      const path = e.entry.split("::").slice(1), word = (w) => w.toLowerCase().split("_").join("-");
      let name = i ? `${slug(c)}--${word(path[path.length - 1])}` : slug(c);
      if (i && taken.has(name) && path.length > 1) name = `${slug(c)}--${path.map(word).join("-")}`;
      if (i && taken.has(name)) {
        const sig = c.docs.find((d) => d.entry === e.entry).sig, before = sig.slice(0, sig.indexOf(path[path.length - 1])).trim().split(/\s+/);
        name += `-${before[before.length - 1]}`;
        told += 1;
      }
      taken.add(name);
      assert.equal(e.slug, name, `${c.code}: example ${i + 1} is named ${e.slug}, not ${name}`);
    });
  }
  assert.ok(told >= 1, "no example's name needed its kind to tell it from another's: the rule for that is not held here");
  // a reason is given only for an example of this version, in a language with no copy here
  for (const [k, why] of Object.entries(only)) {
    assert.ok(bySlug.has(k), `rust-only.json names ${k}, no example of fastwsp ${pin}`);
    for (const l of Object.keys(why)) assert.ok(["python", "javascript"].includes(l) && !ran[l === "python" ? "py" : "js"].includes(k), `rust-only.json: ${k} in ${l}`);
  }
  for (const [sub, ext, k] of [["python", ".py", "py"], ["js", ".mjs", "js"]]) {
    for (const f of readdirSync(join(root, "examples", "docs", sub))) {
      const s = f.slice(0, -ext.length);
      assert.ok(bySlug.has(s), `examples/docs/${sub}/${f} names no example of fastwsp ${pin}`);
      assert.ok(ran[k].includes(s), `examples/docs/${sub}/${f} has not run clean`);
    }
  }
  const text = (h) => decode(h.replace(/<[^>]+>/g, ""));
  let drawn = 0;
  for (const e of ex) {
    const u = `/algorithms/${e.cap}/`, h = html[u];
    assert.ok(h, `${u} is not served`);
    // the editors of a page, each by the example it draws
    const blocks = new Map([...h.matchAll(/<div class="editor dx"[\s\S]*?<p class="dx-note">[\s\S]*?<\/p>/g)].map((m) => [/id="dx-([a-z0-9-]+)-python"/.exec(m[0])[1], m[0]]));
    const py = ran.py.includes(e.slug), js = ran.js.includes(e.slug), why = only[e.slug] || {};
    if (!py && !js && !why.python && !why.javascript) { assert.ok(!blocks.has(e.slug), `${u} draws ${e.slug} in three languages, and it has none`); continue; }
    assert.ok(blocks.has(e.slug), `${u}: ${e.slug} is not drawn in its languages`);
    drawn++;
    const b = blocks.get(e.slug), panel = (l) => { const m = new RegExp(`data-lang="${l}"><pre class="ed-code"><code>([\\s\\S]*?)</code></pre>`).exec(b); return m ? text(m[1]) : null; };
    // a language that cannot take the steps says why in its tab, and the note says so
    for (const [l, name] of [["python", "Python"], ["javascript", "JavaScript"]]) {
      const none = new RegExp(`data-lang="${l}"><p class="ed-none">([^<]*)</p>`).exec(b);
      assert.equal(none ? decode(none[1]) : null, ran[l === "python" ? "py" : "js"].includes(e.slug) ? null : why[l] || `Not written in ${name} here yet.`, `${u}: ${e.slug}'s ${name} tab`);
    }
    const file = (sub, x) => read(`examples/docs/${sub}/${e.slug}${x}`).replace(/\s+$/, "");
    assert.equal(panel("python"), py ? file("python", ".py") : null, `${u}: the Python drawn`);
    assert.equal(panel("javascript"), js ? file("js", ".mjs") : null, `${u}: the JavaScript drawn`);
    assert.equal(panel("rust"), e.rust.split("\n").filter((x) => !/^\s*#(?: |$)/.test(x)).join("\n").replace(/\s+$/, ""), `${u}: the Rust drawn is not the docs'`);
    // each says what ran: the languages that ran clean, and the version
    const said = text(/<p class="dx-note">([\s\S]*?)<\/p>/.exec(b)[1]);
    const which = said.split(". ").find((x) => x.includes("ran to the end")) || "";
    for (const [l, ok] of [["Python", py], ["JavaScript", js], ["Rust", ran.rs.includes(e.slug)]]) assert.equal(which.split("ran to the end")[0].includes(l), ok, `${u}: "${said}" about ${l}`);
    assert.ok(said.includes(`fastwsp ${pin}`), `${u}: "${said}"`);
  }
  assert.equal(drawn, new Set([...ran.py, ...ran.js, ...Object.keys(only)]).size);
  // and no algorithm's page draws an example of the library's in Rust alone, outside an editor
  for (const c of L.capabilities) {
    const how = html[`/algorithms/${slug(c)}/`].match(/<section id="how"[\s\S]*?<\/section>/)?.[0] || "";
    assert.equal((how.match(/<div class="snip" data-lang="rust">/g) || []).length, 0, `${c.code}'s page draws an example in Rust alone`);
  }
});

// the assert a browser gives the library's examples (src/site/assert.js) passes and fails where node:assert/strict does,
// on the cases that tell strict from loose: NaN and −0, holes, typed arrays, prototypes, BigInt, and each form of throws
test("the page's own assert holds and fails exactly where node:assert/strict does, and counts each check", async () => {
  const { strict } = await import("../src/site/assert.js");
  const boom = (name) => () => { const e = new Error("no"); e.name = name; throw e; };
  const cases = [
    ["ok", [1]], ["ok", [0]], ["ok", [""]], ["ok", ["0"]], ["ok", [null]], ["ok", [[]]], ["ok", [0n]],
    ["equal", [1, 1]], ["equal", [1, "1"]], ["equal", [NaN, NaN]], ["equal", [0, -0]], ["equal", [1n, 1n]], ["equal", [1n, 1]],
    ["equal", ["a", "a"]], ["equal", [[1], [1]]], ["equal", [null, undefined]],
    ["notEqual", [1, 2]], ["notEqual", [1, 1]], ["notEqual", [NaN, NaN]], ["notEqual", [0, -0]],
    ["deepEqual", [[1, 2], [1, 2]]], ["deepEqual", [[1, 2], [2, 1]]], ["deepEqual", [["1"], [1]]], ["deepEqual", [[1n], [1n]]], ["deepEqual", [[1n], [1]]],
    ["deepEqual", [{ a: 1 }, { a: 1 }]], ["deepEqual", [{ a: 1 }, { a: 1, b: undefined }]], ["deepEqual", [{ a: 1, b: 2 }, { b: 2, a: 1 }]],
    ["deepEqual", [{ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }]], ["deepEqual", [{ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] }]],
    ["deepEqual", [new Uint8Array([1, 2]), new Uint8Array([1, 2])]], ["deepEqual", [new Uint8Array([1, 2]), [1, 2]]],
    ["deepEqual", [new Uint8Array([1]), new Int8Array([1])]], ["deepEqual", [new Uint8Array([1, 2]), new Uint8Array([1, 3])]],
    ["deepEqual", [[0], [-0]]], ["deepEqual", [[NaN], [NaN]]], ["deepEqual", [[1, , 3], [1, undefined, 3]]], // eslint-disable-line no-sparse-arrays
    ["deepEqual", [null, undefined]], ["deepEqual", [[], {}]], ["deepEqual", [Object.create(null), {}]], ["deepEqual", ["2/9", "2/9"]],
    ["deepEqual", [[["2/9", 4]], [["2/9", 4]]]], ["deepEqual", [[[1, 2]], [[1, 2, 3]]]],
    ["notDeepEqual", [[1], [1]]], ["notDeepEqual", [[1], [2]]],
    ["throws", [() => {}]], ["throws", [boom("X")]], ["throws", [boom("X"), { name: "X" }]], ["throws", [boom("X"), { name: "Y" }]],
    ["throws", [boom("X"), { message: "no" }]], ["throws", [boom("X"), { name: "X", code: 1 }]], ["throws", [boom("X"), /no/]], ["throws", [boom("X"), /yes/]],
    ["throws", [boom("X"), Error]], ["throws", [boom("X"), TypeError]],
  ];
  for (const [m, args] of cases) {
    const outcome = (a) => { try { a[m](...args); return "holds"; } catch (e) { return e.name === "AssertionError" ? "fails" : `throws ${e.name}`; } };
    const ours = strict();
    assert.equal(outcome(ours), outcome(assert), `assert.${m}(${args.map((x) => (typeof x === "function" ? "fn" : JSON.stringify(x, (k, v) => (typeof v === "bigint" ? `${v}n` : v)))).join(", ")})`);
    assert.equal(ours.count, 1, `assert.${m} was not counted once`);
  }
  const ours = strict();
  ours(true); ours.ok(1); ours.equal(1, 1);
  assert.equal(ours.count, 3);
});

// every program and every port of the library's examples under examples/ is held to 100 columns a line, which the
// editor shows whole from a window about 1,100 px wide (it draws code at 11.61 px, about 7 px a column; at a laptop's
// width it shows 116, and the browser test measures both). The files written before that was held are listed with the
// widest line each has now (tests/baseline/widths.txt): a listed file may grow no wider, comes off the list once it is
// within 100, and the list is held to its size and the sum of its widths, which only go down
test("every program and port of the library's examples is within 100 columns a line, or is listed with the widest line it has, and the list only shrinks", () => {
  const LIMIT = 100, LISTED = { files: 143, columns: 16380 };
  const held = new Map(read("tests/baseline/widths.txt").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => { const [f, w] = l.split("\t"); return [f, Number(w)]; }));
  assert.deepEqual({ files: held.size, columns: [...held.values()].reduce((a, w) => a + w, 0) }, LISTED, "tests/baseline/widths.txt is not the list it was: lower the two numbers here when a file comes off it or narrows, and never raise them");
  // a line's columns as the editor draws them: a tab to the next stop of 8, a wide character (Hangul, kana, a CJK
  // ideograph, a full-width form or an emoji) two, any other one
  const WIDE = /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA000-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{20000}-\u{3FFFD}]/u;
  const columns = (line) => { let n = 0; for (const ch of line) n = ch === "\t" ? n + 8 - (n % 8) : n + (WIDE.test(ch) ? 2 : 1); return n; };
  assert.deepEqual([columns("ab\tc"), columns("\u4E2D\u6587"), columns("\u{1F370}a"), columns("caf\u00E9")], [9, 4, 3, 4], "the count of columns");
  const seen = new Set();
  for (const [dir, ext] of [["js", ".mjs"], ["python", ".py"], ["rust/examples", ".rs"], ["docs/js", ".mjs"], ["docs/python", ".py"]]) {
    for (const f of readdirSync(join(root, "examples", dir)).filter((x) => x.endsWith(ext) && !x.startsWith("_"))) {
      const rel = `${dir}/${f}`, widest = Math.max(...read(`examples/${rel}`).split("\n").map(columns));
      seen.add(rel);
      if (!held.has(rel)) assert.ok(widest <= LIMIT, `examples/${rel} has a line of ${widest} columns, past ${LIMIT}`);
      else {
        assert.ok(widest > LIMIT, `examples/${rel} is within ${LIMIT} now, at ${widest}: take it off tests/baseline/widths.txt`);
        assert.ok(widest <= held.get(rel), `examples/${rel} grew wider: a line of ${widest} columns, where it had ${held.get(rel)}`);
        assert.equal(widest, held.get(rel), `examples/${rel} narrowed to ${widest}: write that in tests/baseline/widths.txt`);
      }
    }
  }
  for (const rel of held.keys()) assert.ok(seen.has(rel), `tests/baseline/widths.txt holds examples/${rel}, which is not there`);
  assert.ok(seen.size > 500, `only ${seen.size} programs and ports`);
});

// "Run the JavaScript here" under the library's own example: each served as its page's Worker runs it, given the page's
// own assert; run here in Node through that assert and through node:assert/strict, each holds in both, after as many checks
test("each of the library's own examples a browser can run is served for its page to run, and holds there as in Node, check for check", async () => {
  const { strict } = await import("../src/site/assert.js");
  const fw = await import("@fastwsp/fastwsp");
  const { pathToFileURL } = await import("node:url");
  const D = docRuns(root), ran = json("examples/docs/ran.json");
  assert.deepEqual([...D.keys()].sort(), [...ran.js].sort(), "a doc example whose JavaScript ran clean but a browser cannot run, or the reverse");
  const counted = () => {
    let n = 0;
    const a = (...x) => { n++; return assert.ok(...x); };
    for (const k of ["ok", "equal", "notEqual", "deepEqual", "notDeepEqual", "throws"]) a[k] = (...x) => { n++; return assert[k](...x); };
    Object.defineProperty(a, "count", { get: () => n });
    return a;
  };
  let checks = 0;
  for (const [s, src] of D) {
    // an entry's example is named by its algorithm and its entry, and runs on its algorithm's page
    const u = `/algorithms/${s.split("--")[0]}/`, page = html[u];
    assert.ok(page, `${s} is no algorithm's example: ${u} is not served`);
    assert.match(page, new RegExp(`<div class="dx-run" data-doc="${s}"><p class="ed-act"><button type="button" class="btn ghost dx-go">Run the JavaScript here</button>`), `${u} has no button to run ${s}`);
    assert.match(page, /<script type="module" crossorigin src="\/assets\/run-doc-[\w-]+\.js">/, `${u} does not load the script that runs its doc example`);
    const f = join(dist, "run", "docs", `${s}.mjs`);
    assert.ok(existsSync(f), `/run/docs/${s}.mjs is not served`);
    const served = readFileSync(f, "utf8");
    assert.equal(served, wrapDoc(s, src), `/run/docs/${s}.mjs is not its example as a browser runs it`);
    assert.doesNotMatch(served, /^\s*import\b|\bimport\s*\(|\bBuffer\b|\bprocess\./m, `/run/docs/${s}.mjs reaches for something a browser lacks`);
    const program = (await import(pathToFileURL(f).href)).default, ours = strict(), node = counted();
    await program(fw, ours);
    await program(fw, node);
    assert.ok(ours.count > 0, `/run/docs/${s}.mjs checks nothing`);
    assert.equal(ours.count, node.count, `/run/docs/${s}.mjs made ${ours.count} checks through the page's assert and ${node.count} through Node's`);
    checks += ours.count;
  }
  // and no page offers to run one that is not served, or another algorithm's
  for (const [u, h] of Object.entries(html)) for (const [, s] of h.matchAll(/<div class="dx-run" data-doc="([a-z0-9-]+)">/g)) {
    assert.ok(D.has(s), `${u} offers to run ${s}, which is not served`);
    assert.equal(u, `/algorithms/${s.split("--")[0]}/`, `${u} offers to run ${s}, another algorithm's example`);
  }
  assert.ok(checks >= 2 * D.size, `only ${checks} checks in all, for ${D.size} examples`);
});

// "Run it here": each JavaScript example that imports only the package is served as its page's Worker runs it, with
// nothing to import, and its page has the button and the script; one that reads a file has neither
test("each algorithm's JavaScript example a browser can run is served for its page to run, with its button and script", () => {
  const R = runs(root);
  assert.ok(R.size > 100, `only ${R.size} examples a browser can run`);
  for (const c of caps) {
    const page = html[`/algorithms/${slug(c)}/`], src = R.get(slug(c));
    if (!src) { assert.doesNotMatch(page, /class="ed-here"/, `${c.code}'s page offers to run an example a browser cannot`); continue; }
    assert.match(page, new RegExp(`<div class="ed-here" data-slug="${slug(c)}">`), `${c.code}'s page has no button to run its example`);
    assert.match(page, /<script type="module" crossorigin src="\/assets\/run-here-[\w-]+\.js">/, `${c.code}'s page does not load the script that runs it`);
    const f = join(dist, "run", `${slug(c)}.mjs`);
    assert.ok(existsSync(f), `/run/${slug(c)}.mjs is not served`);
    const served = readFileSync(f, "utf8");
    assert.equal(served, wrap(slug(c), src), `/run/${slug(c)}.mjs is not its example as a browser runs it`);
    assert.doesNotMatch(served, /^\s*import\b|\bimport\s*\(/m, `/run/${slug(c)}.mjs imports something`);
  }
});

// what a page's program says beyond what it prints is held too. The Punkt program takes rows of the paper's Table 2 in
// a sample of 351,529 tokens, 20,994 of them ending in a full stop, and says that count fits the ratios the table
// prints: of the counts around it only four give every printed ratio, and the one taken is among them. Its own text
// learns what its comments say it does. And the release's line on the enclosing doubles is measured here, not quoted
test("the Punkt program's own claims hold: its count of full stops fits the paper's printed ratios, its text learns what its comments say, and the release's enclosure holds", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { PunktFold, Splitter, punktTypes } = fw.ground.lex;
  const src = read("examples/js/lex-punkt.mjs");
  // the rules the program hands Splitter.read, a string written in one piece or in pieces joined by +
  const rules = ((src.match(/Splitter\.read\(\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+),?\s*\)/) || [])[1] || "").match(/"(?:[^"\\]|\\.)*"/g)?.map((p) => JSON.parse(p)).join("") ?? null;
  assert.ok(rules && /\nabbreviations\n/.test(rules), "the program's rules list an abbreviation, or were not found");
  const splitter = Splitter.read(rules);
  // the rows as the program takes them, and the two sums its last two counts are made of
  const rows = JSON.parse((src.match(/\nconst rows = (\[\[[^\n]*?\]\]);\n/) || ["", "null"])[1]);
  assert.ok(Array.isArray(rows) && rows.length === 5, "the program's rows were not found");
  assert.ok(src.includes("for (const [word, k, c] of rows) fold.addCounts(word, k, c);"), "the program does not hand each row to addCounts");
  const [, stops, lessWith] = (src.match(/fold\.addCounts\("x"\.repeat\(40\), (\d+) - (\d+), 0\)/) || []).map(Number);
  const [, tokens, stopsAgain, lessWithout] = (src.match(/fold\.addTokens\((\d+) - (\d+) - (\d+)\)/) || []).map(Number);
  assert.deepEqual([tokens, stops, stopsAgain], [351529, 20994, 20994], "the sample's tokens and full stops, as the program takes them");
  assert.equal(lessWith, rows.reduce((a, r) => a + r[1], 0), "the rows' tokens with a full stop are not what the program takes off");
  assert.equal(lessWithout, rows.reduce((a, r) => a + r[2], 0), "the rows' tokens without one are not what the program takes off");
  // the ratios as the paper's Table 2 prints them, to its two places
  const PRINTED = { "n.h": "28.08", "u.s.a": "28.08", alex: "26.75", ore: "18.99", mo: "17.67" };
  assert.deepEqual(rows.map((r) => r[0]).sort(), Object.keys(PRINTED).sort(), "the rows are not the five whose printed ratios this test holds");
  const table = (n) => {
    const fold = new PunktFold(splitter);
    for (const [w, k, c] of rows) fold.addCounts(w, k, c);
    fold.addCounts("x".repeat(40), n - lessWith, 0);
    fold.addTokens(tokens - n - lessWithout);
    const r = fold.result();
    fold.free();
    assert.deepEqual([Number(r.tokens), Number(r.periods)], [tokens, n], "the fold's counts are not the sample's");
    return r;
  };
  const fits = [];
  for (let n = stops - 60; n <= stops + 60; n++) {
    const r = table(n);
    if (rows.every(([w]) => { const x = r.types.find((y) => y.word === w); return x.logLambda[0].toFixed(2) === PRINTED[w] && x.logLambda[1].toFixed(2) === PRINTED[w]; })) fits.push(n);
  }
  assert.deepEqual(fits, [20993, 20994, 20995, 20996], "the counts of full stops that give every printed ratio");
  // what the program prints of the table: each ratio as printed, the score's two ends, and the verdict the ends prove
  const out = read("examples/out/lex-punkt.js.txt").split("\n");
  const r = table(stops);
  for (const [w] of rows) {
    const x = r.types.find((y) => y.word === w);
    assert.ok(out.includes("  " + w + ": log λ about " + PRINTED[w] + ", score in [" + x.score[0] + ", " + x.score[1] + "], " + x.verdict), w + ": the program's line is not what the library gives");
    assert.ok(x.score[0] < x.score[1] && x.score[1] - x.score[0] < 1e-12 * x.score[1], w + ": its score is not a narrow interval");
  }
  // the table prints 0.30 for mo and sets it above its line; by its equations it is under 3/10, and proved so
  const mo = r.types.find((y) => y.word === "mo");
  assert.ok(mo.score[1] < 0.3 && mo.verdict === "ordinary" && mo.score[0].toFixed(4) === "0.2989", "mo is not proved under 3/10");
  assert.deepEqual(r.abbreviations, ["n.h", "ore", "u.s.a"], "the rows the equations call abbreviations");
  assert.equal(r.undecided, 0);
  // the program's own text: what is learnt, what falls short and why, and what the learnt list does to the sentences
  const text = JSON.parse("[" + (src.match(/const text = ("[\s\S]*?");\n/) || ["", '""'])[1].replace(/" \+\n\s*"/g, '", "') + "]").join("");
  assert.ok(text.length > 200, "the program's text was not found");
  const types = punktTypes(splitter, text);
  assert.deepEqual(types.abbreviations, ["a.m", "dr", "p.m"], "what the text's own counts learn");
  const of = (w) => types.types.find((y) => y.word === w);
  // short and always before a full stop
  for (const w of ["a.m", "dr", "p.m"]) assert.ok(of(w).withoutPeriod === 0 && of(w).length === 2 && of(w).verdict === "abbreviation", w);
  // long, seen seldom, or seen without one
  assert.ok(of("capt").withPeriod === 2 && of("capt").withoutPeriod === 0 && of("capt").length === 4 && of("capt").verdict === "ordinary", "capt: seen seldom");
  assert.ok(of("approx").length === 6 && of("approx").verdict === "ordinary", "approx: long");
  assert.ok(of("fell").withoutPeriod === 1 && of("fell").score[1] < 0 && of("fell").verdict === "ordinary", "fell: seen without a full stop");
  assert.ok(of("noon").withoutPeriod === 0 && of("noon").verdict === "ordinary", "noon: a sentence's last word");
  // seen often enough, the same type of four letters is learnt: seldom is the reason, not its length alone
  const often = (k) => { const fold = new PunktFold(splitter); fold.add(text); fold.addCounts("capt", k, 0); fold.addTokens(3 * k); const v = fold.result().types.find((y) => y.word === "capt").verdict; fold.free(); return v; };
  assert.equal(often(2), "ordinary");
  assert.equal(often(8), "abbreviation");
  const learnt = splitter.withAbbreviations(types.abbreviations);
  assert.deepEqual([splitter.split(text).sentences().length, learnt.split(text).sentences().length], [13, 9], "the sentences before and after");
  assert.ok(out.includes("learnt: a.m, dr, p.m; the text is 13 sentences before, 9 after"), "the program's line on what is learnt");
  // 0.8.17: the two doubles that enclose an exact value hold it at every size, and are the nearest pair there is
  const { Interval, Rational } = fw.ground.num;
  const next = (x) => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); b.setBigUint64(0, b.getBigUint64(0) + 1n); return b.getFloat64(0); };
  for (const q of [new Rational(1n, (2n ** 53n + 3n) * 2n ** 22n), new Rational(2n ** 127n - 1n, 1n), new Rational(1n, 3n * 2n ** 100n), new Rational(1, 10)]) {
    const i = Interval.of(q);
    assert.ok(i.contains(q), q + " is not inside the doubles that enclose it");
    assert.ok(i.lo < i.hi && next(i.lo) === i.hi, q + ": the two doubles are not next to each other");
  }
});

// The Dunning program reads a short text of its own by its counts, four rows of Dunning's Table 2 and four words of
// Kiss & Strunk's Table 1. None of it is taken from the library here: the words are counted by a pattern, each ratio
// is computed again from its definition in doubles, the tables' rows are the papers' as printed, and the threshold
// the program names is measured against the distribution it is a point of
test("the Dunning program's own claims hold: its text's counts, each ratio by its definition, the two tables' rows as printed, and which way each word leans", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { logLikelihood, pairLikelihood } = fw.ground.lex;
  const src = read("examples/js/lex-dunning.mjs");
  const out = read("examples/out/lex-dunning.js.txt").split("\n");
  // −2 log λ of two binomials by its definition, in doubles: a term whose count is 0 is left out
  const term = (k, q) => (k === 0 ? 0 : k * Math.log(q));
  const ratioOf = (k1, n1, k2, n2) => {
    const p1 = k1 / n1, p2 = k2 / n2, p = (k1 + k2) / (n1 + n2);
    return 2 * (term(k1, p1 / p) + term(n1 - k1, (1 - p1) / (1 - p)) + term(k2, p2 / p) + term(n2 - k2, (1 - p2) / (1 - p)));
  };
  const way = (s) => (s > 0 ? "more often than after other words" : s < 0 ? "less often than after other words" : "as often as after other words");
  // the library's answer beside the definition's: a narrow interval about it, and the larger proportion by whole numbers
  const held = (found, k1, n1, k2, n2, within, what) => {
    const { lo, hi } = found.ratio, r = ratioOf(k1, n1, k2, n2);
    assert.ok(0 <= lo && lo <= hi && hi - lo < within, `${what}: [${lo}, ${hi}] is not a narrow interval`);
    assert.ok(Math.abs(r - lo) < 10 * within && Math.abs(r - hi) < 10 * within, `${what}: the definition gives ${r}, the library [${lo}, ${hi}]`);
    assert.equal(found.ordering, Math.sign(k1 * n2 - k2 * n1), `${what}: which proportion is the larger`);
    return r;
  };

  // 7.88 is the 99.5% point of chi-squared with one degree of freedom, to the two places the program writes:
  // the chance of a value under x is erf(√(x/2))
  assert.match(src, /7\.88 is the 99\.5% point of chi-squared/, "the program no longer names its threshold");
  const erf = (z) => { let sum = 0, t = z; for (let n = 0; n < 80; n++) { sum += t / (2 * n + 1); t *= (-z * z) / (n + 1); } return (2 / Math.sqrt(Math.PI)) * sum; };
  const under = (x) => erf(Math.sqrt(x / 2));
  assert.ok(under(7.875) < 0.995 && 0.995 < under(7.885), `7.88 is not the 99.5% point: ${under(7.875)}, ${under(7.885)}`);

  // the program's own text, its words counted by a pattern
  const text = JSON.parse("[" + (src.match(/const text = ("[\s\S]*?");\n/) || ["", '""'])[1].replace(/" \+\n\s*"/g, '", "') + "]").join("");
  assert.ok(text.length > 200, "the program's text was not found");
  const words = text.toLowerCase().match(/[a-z]+/g);
  const count = (w) => words.filter((x) => x === w).length;
  const follows = (a, b) => words.filter((x, i) => i > 0 && words[i - 1] === a && x === b).length;
  assert.equal(out[0], `${words.length} words; low ${count("low")} times, water ${count("water")}, the ${count("the")}, keeper ${count("keeper")}`);
  assert.deepEqual([words.length, count("low"), count("water"), count("the"), count("keeper")], [69, 3, 6, 10, 3]);
  // a list the program names, as written: its rows one a line or all on one
  const listed = (name) => JSON.parse((src.match(new RegExp(`\nconst ${name} = (\\[[\\s\\S]*?\\]);\n`)) || ["", "null"])[1].replace(/,\s*\]$/, "]"));
  const pairs = listed("pairs");
  assert.deepEqual(pairs, [["low", "water"], ["the", "keeper"], ["at", "noon"], ["the", "the"]], "the pairs the program asks of");
  const leans = [];
  for (const [first, second] of pairs) {
    const pair = follows(first, second), k = [pair, count(first), count(second) - pair, words.length - count(first)];
    const found = pairLikelihood(pair, count(first), count(second), words.length);
    // the second word after the first, and the second word after any other
    assert.deepEqual([...found.counts].map(Number), k, `${first} ${second}: the two binomials`);
    const r = held(found, ...k, 1e-11, `${first} ${second}`);
    assert.ok(Math.abs(r - 7.88) > 0.01, `${first} ${second}: too near 7.88 for a double to say`);
    assert.equal(found.reaches("788/100"), r > 7.88, `${first} ${second}: over 7.88`);
    assert.ok(out.includes(`  ${first} ${second}: ${k[0]} of ${k[1]} against ${k[2]} of ${k[3]}, ${way(found.ordering)}, ratio about ${r.toFixed(2)}, over 7.88: ${r > 7.88 ? "yes" : "no"}`), `${first} ${second}: the program's line is not what the counts give`);
    leans.push([found.ordering, r > 7.88]);
    found.free();
  }
  // three pairs that go together, and one word that never follows itself: under the threshold, and leaning the other way
  assert.deepEqual(leans, [[1, true], [1, true], [1, true], [-1, false]]);

  // Dunning (1993), Table 2: the printed −2 log λ, then k(AB), k(A¬B), k(¬AB), k(¬A¬B), of 31,777 pairs
  const TABLE2 = [["270.72", 110, 2442, 111, 29114], ["263.90", 29, 13, 123, 31612], ["167.23", 10, 0, 3, 31764], ["61.61", 3, 0, 0, 31774]];
  const rows = listed("table");
  assert.deepEqual(rows, TABLE2, "the rows of Dunning's table the program takes");
  assert.match(src, /of 31,777 pairs each/);
  for (const [printed, ab, aOnly, bOnly, neither] of TABLE2) {
    assert.equal(ab + aOnly + bOnly + neither, 31777, `${printed}: the row's four counts`);
    const byRows = [ab, ab + aOnly, bOnly, bOnly + neither], byColumns = [ab, ab + bOnly, aOnly, aOnly + neither];
    const a = logLikelihood(...byRows), b = logLikelihood(...byColumns);
    for (const [found, k, what] of [[a, byRows, "by rows"], [b, byColumns, "by columns"]]) {
      const r = held(found, ...k, 1e-9, `${printed} ${what}`);
      assert.deepEqual([r.toFixed(2), found.ratio.lo.toFixed(2), found.ratio.hi.toFixed(2)], [printed, printed, printed], `${printed} ${what}: not as printed`);
      assert.equal(found.ordering, 1);
    }
    // one number, read either way: the two intervals meet
    assert.ok(a.ratio.lo <= b.ratio.hi && b.ratio.lo <= a.ratio.hi, `${printed}: by rows and by columns are two numbers`);
    assert.ok(out.includes(`  printed ${printed}: by rows ${printed}, by columns ${printed}, each enclosed within a billionth`), `${printed}: the program's line`);
    a.free(); b.free();
  }

  // Kiss & Strunk (2006), Table 1: the word, how often it occurs, how often after a sentence's end, the printed
  // ratio, and which way it leans; 35,775 ends among the 847,207 tokens of their Table 7
  const TABLE1 = [["ist", 9758, 182, "169.8390", -1], ["zu", 7643, 71, "298.8915", -1], ["dennoch", 231, 80, "221.4709", 1], ["erstens", 38, 21, "82.1377", 1]];
  const ENDS = 35775, TOKENS = 847207;
  const starters = listed("starters");
  assert.deepEqual(starters, TABLE1.map((r) => r.slice(0, 3)), "the rows of Kiss & Strunk's table the program takes");
  assert.ok(src.includes(`pairLikelihood(pair, ${ENDS}, second, ${TOKENS})`), "the corpus the program takes them in");
  for (const [word, second, pair, printed, lean] of TABLE1) {
    const found = pairLikelihood(pair, ENDS, second, TOKENS);
    const r = held(found, pair, ENDS, second - pair, TOKENS - ENDS, 1e-8, word);
    // as printed to one unit of the fourth place: erstens is 82.1378 where the table prints 82.1377
    assert.ok(Math.abs(r - Number(printed)) < 1e-4, `${word}: ${r} where the table prints ${printed}`);
    // their condition (eq. 7), in whole numbers: the word follows an end more often than it follows a token at large
    assert.equal(pair * TOKENS > second * ENDS, lean > 0, `${word}: eq. 7`);
    assert.equal(found.ordering, lean, `${word}: which way it leans`);
    assert.ok(r > 31 && found.reaches(30) === true, `${word}: over 30`);
    assert.ok(out.includes(`  ${word}: ratio about ${r.toFixed(4)}, over 30: yes, ${way(lean)}`), `${word}: the program's line`);
    found.free();
  }
  assert.equal(out.filter((l) => l).length, 1 + pairs.length + TABLE2.length + TABLE1.length, "the program prints a line this test does not hold");
});

// The token-stage program marks every full stop of a short log of its own. Nothing the test holds it to is taken from
// the library: the text's sentences are written here as a reader cuts them, the type stage's scores are computed again
// from their equations, and the token stage is written again from the paper's rules as the design states them (where a
// token stands, the four facts, the two ties by Dunning's ratio in doubles, the marks). Every line the program prints
// is made here from that count, and the library's marks must be the count's, mark for mark, under each list and
// threshold the program uses
test("the token-stage program's own claims hold: its text's sentences, each mark by the paper's rules written again, the four facts, and every pair's ratio by its definition", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { PunktContextFold, PunktFold, Splitter, punktMarks } = fw.ground.lex;
  const src = read("examples/js/lex-punkt-token.mjs");
  const out = read("examples/out/lex-punkt-token.js.txt").split("\n").filter((l) => l);
  // the rules the program hands Splitter.read, a string written in one piece or in pieces joined by +
  const rules = ((src.match(/Splitter\.read\(\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+),?\s*\)/) || [])[1] || "").match(/"(?:[^"\\]|\\.)*"/g)?.map((p) => JSON.parse(p)).join("") ?? null;
  // these rules list no abbreviation, and take no single letter for an initial
  assert.ok(rules && /\nabbreviations\ninitials no\n/.test(rules), "the program's rules list an abbreviation or read initials, or were not found");
  const splitter = Splitter.read(rules);
  const text = JSON.parse("[" + (src.match(/const text = ("[\s\S]*?");\n/) || ["", '""'])[1].replace(/" \+\n\s*"/g, '", "') + "]").join("");
  // the text as a reader cuts it: eight sentences, and nothing else
  const SENTENCES = [
    "The boat left at 6 a.m. with Capt. J. Reed at the helm.",
    "By 9 a.m. the swell stood at two metres.",
    "Dr. Hale read the glass at noon.",
    "It fell a point an hour.",
    "At 2 p.m. Dr. Hale asked Capt. J. Reed to turn for home.",
    "The boat was back by 5 p.m.",
    "The wind fell at dusk.",
    "Dr. Hale wrote it all down at 7 p.m. that night.",
  ];
  assert.equal(text, SENTENCES.join(" "), "the program's text is not the eight sentences this test holds");
  // only what the rules below read: letters, numerals, single spaces, and full stops that end a token or stand inside one
  assert.match(text, /^[A-Za-z0-9.]+( [A-Za-z0-9.]+)*$/);
  assert.doesNotMatch(text, /\.\.|^\.| \./, "an ellipsis or a full stop standing alone, which this count does not read");
  const tokens = text.split(" "), N = tokens.length;
  const core = (t) => t.replace(/\.$/, ""), type = (t) => core(t).toLowerCase();
  const single = (t) => /^[A-Za-z]$/.test(core(t)), number = (t) => /^[0-9]+$/.test(core(t));
  const named = (t) => (number(t) ? "##number##" : type(t));
  const upper = (t) => /^[A-Z]/.test(t), lower = (t) => /^[a-z]/.test(t);
  const stopped = tokens.map((t, i) => (t.endsWith(".") ? i : -1)).filter((i) => i >= 0);
  // where each sentence of the reader's ends, as a token's index
  const TRUE_ENDS = SENTENCES.map((s, i) => SENTENCES.slice(0, i + 1).join(" ").split(" ").length - 1);
  assert.deepEqual(TRUE_ENDS.map((i) => tokens[i]), ["helm.", "metres.", "noon.", "hour.", "home.", "p.m.", "dusk.", "night."]);

  // ---- the type stage, by its equations in doubles: which types the text's own counts make abbreviations
  const C = {}, withStop = {};
  for (const t of tokens) { C[type(t)] = (C[type(t)] || 0) + 1; if (t.endsWith(".")) withStop[type(t)] = (withStop[type(t)] || 0) + 1; }
  const p0 = stopped.length / N, pA = 0.99;
  const score = (w, k = withStop[w] || 0, c = C[w] - (withStop[w] || 0)) => {
    const inner = (w.match(/\./g) || []).length, length = w.length - inner;
    return -2 * (k * Math.log(p0 / pA) + c * Math.log((1 - p0) / (1 - pA))) * Math.exp(-length) * (inner + 1) * length ** -c;
  };
  const LEARNT = Object.keys(withStop).filter((w) => score(w) >= 0.3).sort();
  assert.deepEqual(LEARNT, ["a.m", "dr", "j", "p.m"], "what the type stage's equations learn of the text");
  for (const w of Object.keys(withStop)) assert.ok(Math.abs(score(w) - 0.3) > 0.05, `${w}: its score is too near 3/10 for a double to say`);
  // Capt. stands twice, too seldom to be learnt: the same type seen four times as often would be
  assert.deepEqual([withStop.capt, C.capt], [2, 2], "Capt. no longer stands twice, each time with its full stop");
  assert.ok(score("capt") < 0.3 && score("capt", 8, 0) >= 0.3, "capt: seldom is not the reason it is not learnt");
  const often = (k) => { const fold = new PunktFold(splitter); fold.add(text); fold.addCounts("capt", k, 0); fold.addTokens(3 * k); const v = fold.result().types.find((y) => y.word === "capt").verdict; fold.free(); return v; };
  assert.deepEqual([often(0), often(6)], ["ordinary", "abbreviation"], "capt: what the library's type stage says of it, seen twice and seen eight times");

  // ---- the token stage, written again
  const term = (k, q) => (k === 0 ? 0 : k * Math.log(q));
  const ratioOf = (k1, n1, k2, n2) => {
    const p1 = k1 / n1, p2 = k2 / n2, p = (k1 + k2) / (n1 + n2);
    return 2 * (term(k1, p1 / p) + term(n1 - k1, (1 - p1) / (1 - p)) + term(k2, p2 / p) + term(n2 - k2, (1 - p2) / (1 - p)));
  };
  const count = (abbreviations, collocationAt, starterAt) => {
    const abbr = new Set(abbreviations);
    // a token after a sure sentence boundary, clearly inside a sentence, or in doubt
    const stands = tokens.map((t, i) => {
      if (i === 0) return "doubt";
      const p = tokens[i - 1];
      if (!p.endsWith(".")) return "inside";
      return !abbr.has(type(p)) && !single(p) && !number(p) ? "sure" : "doubt";
    });
    const n = {}, afterEnd = {}, pair = {}, facts = {};
    let sure = 0;
    tokens.forEach((t, i) => {
      const w = named(t);
      n[w] = (n[w] || 0) + 1;
      if (stands[i] === "sure") { sure += 1; afterEnd[w] = (afterEnd[w] || 0) + 1; }
      if (!number(t)) {
        const f = (facts[w] ||= [false, false, false, false]);
        if (upper(t)) { f[0] = true; if (stands[i] === "inside") f[2] = true; }
        if (lower(t)) { f[1] = true; if (stands[i] === "sure") f[3] = true; }
      }
      if (i > 0 && (single(tokens[i - 1]) || number(tokens[i - 1]))) { const k = `${named(tokens[i - 1])} ${w}`; pair[k] = (pair[k] || 0) + 1; }
    });
    // a tie: the ratio reaches its threshold, and the second follows the first more often than a token at large
    const near = [];
    const tie = (k1, n1, k2, n2, at) => {
      if (!(n1 > 0 && n2 > 0 && k1 * n2 > k2 * n1)) return null;
      const r = ratioOf(k1, n1, k2, n2);
      if (Math.abs(r - at) < 0.01) near.push(r);
      return r >= at ? r : null;
    };
    const collocations = Object.keys(pair).sort().map((k) => {
      const [a, b] = k.split(" "), four = [pair[k], n[a], n[b] - pair[k], N - n[a]];
      return { first: a, second: b, four, ratio: tie(...four, collocationAt) };
    }).filter((x) => x.ratio !== null);
    const starters = Object.keys(afterEnd).sort().filter((w) => tie(afterEnd[w], sure, n[w] - afterEnd[w], N - sure, starterAt) !== null);
    const collocated = (a, b) => collocations.some((x) => x.first === a && x.second === b), starts = (w) => starters.includes(w);
    // the orthographic heuristic, for the token after a full stop
    const orthographic = (t) => {
      const f = facts[type(t)];
      if (number(t) || !f) return "undecided";
      if (upper(t)) return f[1] && !f[2] ? "boundary" : "undecided";
      if (lower(t)) return f[0] || !f[3] ? "none" : "undecided";
      return "undecided";
    };
    const marks = stopped.map((i) => {
      const t = tokens[i], next = tokens[i + 1], first = abbr.has(type(t)) ? "A" : "S";
      const mark = (tag, reason) => ({ at: i, first, tag, reason });
      if (next === undefined) return mark(first, "type");
      if (single(t)) {
        if (collocated(named(t), named(next)) && !starts(named(next))) return mark("A", "collocation");
        if (orthographic(next) === "none") return mark("A", "orthographic");
        if (upper(next) && !number(next) && !facts[type(next)][1]) return mark("A", "initial");
        return mark(first, "type");
      }
      if (number(t)) {
        if (collocated(named(t), named(next)) && !starts(named(next))) return mark("A", "collocation");
        if (orthographic(next) === "none") return mark("A", "orthographic");
        return mark(first, "type");
      }
      if (first === "A") {
        if (orthographic(next) === "boundary") return mark("AS", "orthographic");
        if (upper(next) && starts(named(next))) return mark("AS", "starter");
      }
      return mark(first, "type");
    });
    return { marks, facts, collocations, starters, sure, near, n };
  };
  // the library's marks, each by the token its full stop ends
  const at = (m) => text.slice(0, m.end).split(" ").length - 1;
  const same = (theirs, ours, what) => {
    assert.deepEqual(theirs.map((m) => [at(m), m.first, m.tag, m.reason]), ours.map((m) => [m.at, m.first, m.tag, m.reason]), `${what}: the library's marks are not the rules' marks`);
    for (const m of theirs) assert.ok(text[m.stop] === "." && m.end === m.stop + 1 && m.endsSentence === m.tag.endsWith("S"), `${what}: a mark does not stand at its full stop`);
  };
  const before = (m) => tokens[m.at], after = (m) => tokens[m.at + 1];
  const shown = (m) => `${before(m)} before ${after(m)}: ${m.first}, then ${m.tag} (${m.reason})`;
  const yes = (f) => (f ? "yes" : "no");

  // ---- the two stages over the text, with the paper's values
  const one = count(LEARNT, 7.88, 30);
  same(punktMarks(splitter, text), one.marks, "the two stages");
  assert.equal(one.marks.length, stopped.length);
  const tagged = (tag) => one.marks.filter((m) => m.tag === tag).length, ends = one.marks.filter((m) => m.tag.endsWith("S"));
  assert.deepEqual([stopped.length, tagged("A"), tagged("S"), tagged("AS"), ends.length], [19, 9, 9, 1, 10]);
  let line = 0;
  assert.equal(out[line++], `${stopped.length} full stops: ${tagged("A")} tagged A, ${tagged("S")} S, ${tagged("AS")} AS; a sentence ends at ${ends.length} of them`);
  const spoken = one.marks.filter((m) => m.reason !== "type");
  assert.deepEqual(spoken.map(shown), ["J. before Reed: A, then A (collocation)", "J. before Reed: A, then A (collocation)", "p.m. before The: A, then AS (orthographic)"]);
  for (const m of spoken) assert.equal(out[line++], `  ${shown(m)}`);
  // p.m. is an abbreviation, and The after it is written lower-case too and never upper-case inside a sentence
  assert.ok(LEARNT.includes("p.m") && one.facts.the[1] && !one.facts.the[2], "the: the two facts the program's comment gives");
  assert.equal(TRUE_ENDS.includes(spoken[2].at), true, "the end the token stage finds after p.m. is no end of the reader's");
  // the sentences by the splitter's rule, counted here: a full stop ends one before an upper-case letter or a numeral
  // (and at the text's end), unless the word before it is a listed abbreviation
  const cut = (list) => stopped.filter((i) => !list.includes(type(tokens[i])) && (i + 1 === N || /^[A-Z0-9]/.test(tokens[i + 1])));
  const alone = cut([]), listed = cut(LEARNT);
  assert.deepEqual([splitter.split(text).sentences().length, splitter.withAbbreviations(LEARNT).split(text).sentences().length], [alone.length, listed.length], "the splitter's sentences are not the rule's");
  assert.equal(out[line++], `sentences: ${alone.length} by the rules alone, ${listed.length} with the list the type stage learnt (${LEARNT.join(", ")}), ${ends.length} by the marks`);
  assert.deepEqual([alone.length, listed.length, ends.length], [16, 9, 10]);
  // the learnt list and the marks both end a sentence after Capt., and nowhere else where the reader does not
  const false1 = listed.filter((i) => !TRUE_ENDS.includes(i)), false2 = ends.map((m) => m.at).filter((i) => !TRUE_ENDS.includes(i));
  assert.deepEqual([false1.map((i) => tokens[i]), false2.map((i) => tokens[i])], [["Capt.", "Capt."], ["Capt.", "Capt."]]);
  // the list alone loses the end after p.m., which the marks find
  assert.deepEqual([TRUE_ENDS.filter((i) => !listed.includes(i)).map((i) => tokens[i + 1]), TRUE_ENDS.filter((i) => !ends.some((m) => m.at === i))], [["The"], []]);

  // ---- with capt handed in beside the learnt list
  const LIST = [...LEARNT, "capt"];
  assert.ok(src.includes('const abbreviations = [...types.abbreviations, "capt"];') && src.includes("new PunktContextFold(splitter, abbreviations)"), "the list the program hands in");
  const two = count(LIST, 7.88, 30);
  const fold = new PunktContextFold(splitter, LIST);
  fold.add(text);
  const context = fold.result();
  same(context.marks(text), two.marks, "with capt handed in");
  const ends2 = two.marks.filter((m) => m.tag.endsWith("S"));
  // every sentence of the reader's, and no other
  assert.deepEqual(ends2.map((m) => m.at), TRUE_ENDS, "with capt handed in the marks do not cut the text as a reader does");
  assert.equal(out[line++], `with capt handed in: ${ends2.length} sentences, ending ${ends2.map(before).join(" ")}`);
  // the four facts of the two types the program asks of, and of every other type the text holds
  for (const w of Object.keys(two.facts)) assert.deepEqual([...context.written(w)], two.facts[w], `${w}: the four facts`);
  assert.equal(context.written("never"), null);
  assert.deepEqual([two.facts.the, two.facts.reed], [[true, true, false, false], [true, false, false, false]]);
  for (const w of ["the", "reed"]) assert.equal(out[line++], `  ${w}: written upper-case ${yes(two.facts[w][0])}, lower-case ${yes(two.facts[w][1])}, upper-case inside a sentence ${yes(two.facts[w][2])}, lower-case after a sure end ${yes(two.facts[w][3])}`);
  // the two thresholds are the paper's, 7.88 and 30, and no ratio stands near either
  assert.deepEqual([...context.thresholds], ["197/25", "30"]);
  assert.equal(197 / 25, 7.88);
  assert.deepEqual(two.near, [], "a ratio stands too near its threshold for a double to say");
  assert.deepEqual([Number(context.tokens), Number(context.sure), context.undecided], [N, two.sure, 0], "the tokens, those after a sure sentence boundary, the ties left undecided");
  assert.equal(out[line++], `thresholds 197/25 and 30: ${two.collocations.length} collocations, ${two.starters.length} frequent sentence starters, 0 ties left undecided`);
  assert.deepEqual([two.collocations.length, two.starters.length, context.starters.length], [4, 0, 0]);
  assert.equal(context.collocations.length, two.collocations.length);
  two.collocations.forEach((x, i) => {
    const theirs = context.collocations[i];
    assert.deepEqual([theirs.first, theirs.second, [...theirs.counts].map(Number)], [x.first, x.second, x.four], `${x.first} ${x.second}: the pair and its two binomials`);
    const [lo, hi] = theirs.ratio;
    assert.ok(lo <= hi && hi - lo < 1e-11 && Math.abs(x.ratio - lo) < 1e-10 && Math.abs(x.ratio - hi) < 1e-10, `${x.first} ${x.second}: the definition gives ${x.ratio}, the library [${lo}, ${hi}]`);
    assert.equal(out[line++], `  ${x.first} ${x.second}: ${x.four[0]} of ${x.four[1]} against ${x.four[2]} of ${x.four[3]}, ratio about ${x.ratio.toFixed(2)}`);
  });
  // each is a single letter or a number and the type after it
  assert.deepEqual(two.collocations.map((x) => `${x.first} ${x.second}`), ["##number## a.m", "##number## p.m", "a point", "j reed"]);
  fold.free(); context.free();

  // ---- the first threshold at 20: no pair reaches it, and J. is still no end, by the rule for an initial before a name
  assert.ok(src.includes("new PunktContextFold(splitter, abbreviations, 20, 30)"), "the thresholds the program raises");
  assert.ok(two.collocations.every((x) => x.ratio < 19), "a pair's ratio reaches 20, or stands near it");
  const three = count(LIST, 20, 30);
  const strict = new PunktContextFold(splitter, LIST, 20, 30);
  strict.add(text);
  const held = strict.result();
  same(held.marks(text), three.marks, "at 20");
  assert.deepEqual([three.collocations.length, held.collocations.length, held.undecided], [0, 0, 0]);
  const initial = three.marks.find((m) => before(m) === "J.");
  // Reed is upper-case and never written lower-case
  assert.ok(upper(after(initial)) && !three.facts.reed[1] && !text.includes("reed"), "Reed is written lower-case somewhere");
  assert.deepEqual(three.marks.filter((m) => before(m) === "J.").map((m) => [m.tag, m.reason]), [["A", "initial"], ["A", "initial"]]);
  assert.equal(out[line++], `at 20: ${three.collocations.length} collocations; ${shown(initial)}`);
  // and the sentences are the reader's still
  assert.deepEqual(three.marks.filter((m) => m.tag.endsWith("S")).map((m) => m.at), TRUE_ENDS);
  strict.free(); held.free();
  assert.equal(out.length, line, "the program prints a line this test does not hold");
});

// the two alignment programs: every line they print, counted again by a table written here. The table is filled whole,
// each cell the least over the last step of a script; it is walked back in the order the library states; the common
// length has a table of its own; a script is read against two sequences by a reader written here, which finds the step
// a refusal must name; and for the short pairs every script there is is made, so that none is cheaper
test("the two alignment programs' own claims hold: every script, cost, rate and line of the diff by a whole table written here, each refusal of a check where this reader finds it, the short pairs by every script there is", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { Script, commonLength, diffScript, editDistance, editScript, errorRate } = fw.ground.align;
  const table = (x, y, sub) => {
    const D = Array.from({ length: x.length + 1 }, (_, i) => Array.from({ length: y.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : sub ? 1 : Infinity));
    return D;
  };
  // back from the last cell: a kept token before a substitution before a deletion before an insertion
  const walk = (x, y, sub) => {
    const D = table(x, y, sub), steps = [];
    let i = x.length, j = y.length;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && x[i - 1] === y[j - 1]) { steps.push("keep"); i--; j--; }
      else if (sub && i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + 1) { steps.push("substitute"); i--; j--; }
      else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { steps.push("delete"); i--; }
      else { steps.push("insert"); j--; }
    }
    steps.reverse();
    const runs = [];
    for (const step of steps) { if (runs.length && runs.at(-1)[0] === step) runs.at(-1)[1]++; else runs.push([step, 1]); }
    return { runs, steps, cost: D[x.length][y.length], n: (step) => steps.filter((t) => t === step).length };
  };
  const common = (x, y) => {
    const C = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
    for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) C[i][j] = x[i - 1] === y[j - 1] ? C[i - 1][j - 1] + 1 : Math.max(C[i - 1][j], C[i][j - 1]);
    return C[x.length][y.length];
  };
  // a script read against two sequences: null where it holds, or the lengths it has, or the first step that fails
  const reading = (steps, x, y) => {
    const m = steps.filter((t) => t !== "insert").length, n = steps.filter((t) => t !== "delete").length;
    if (m !== x.length || n !== y.length) return { lengths: [m, n] };
    let i = 0, j = 0;
    for (const [k, t] of steps.entries()) {
      if ((t === "keep" && x[i] !== y[j]) || (t === "substitute" && x[i] === y[j])) return { step: k + 1, i, j };
      if (t !== "insert") i++;
      if (t !== "delete") j++;
    }
    return null;
  };
  // every script there is for two lengths, true or not: the least cost among the true ones, by enumeration
  const least = (x, y, sub) => {
    let best = Infinity;
    const go = (i, j, steps) => {
      if (i === x.length && j === y.length) { if (!reading(steps, x, y)) best = Math.min(best, steps.filter((t) => t !== "keep").length); return; }
      if (i < x.length && j < y.length) { go(i + 1, j + 1, [...steps, "keep"]); if (sub) go(i + 1, j + 1, [...steps, "substitute"]); }
      if (i < x.length) go(i + 1, j, [...steps, "delete"]);
      if (j < y.length) go(i, j + 1, [...steps, "insert"]);
    };
    go(0, 0, []);
    return best;
  };
  const gcd = (p, q) => (q ? gcd(q, p % q) : p), fraction = (p, q) => (q / gcd(p, q) === 1 ? String(p / gcd(p, q)) : p / gcd(p, q) + "/" + q / gcd(p, q));
  const written = (r) => r.runs.map(([step, count]) => step + " " + count).join(", ");
  const textOf = (kind, r) => ["alignment", "kind " + kind, ...r.runs.map(([step, count]) => step + " " + count)];
  const same = (lib, r, what) => assert.deepEqual(lib.runs.map(([step, count]) => [step, Number(count)]), r.runs, what + ": the library's script is not this table's");
  // the design states which script is given for two short pairs, three scripts in all: this walk gives them
  // (its code marks taken off, so that the sentence is compared as it reads)
  const design = LLD.text.split(String.fromCharCode(96)).join("");
  assert.ok(design.includes("So ab against ba is substitute 2 under Edit and insert 1, keep 1, delete 1 under Diff, and aa against a is delete 1, keep 1"), "the design no longer states the three short scripts this test holds its walk to");
  assert.deepEqual([written(walk([..."ab"], [..."ba"], true)), written(walk([..."ab"], [..."ba"], false)), written(walk([..."aa"], [..."a"], true)), written(walk([..."aa"], [..."a"], false))], ["substitute 2", "insert 1, keep 1, delete 1", "delete 1, keep 1", "delete 1, keep 1"]);
  // and for every pair of sequences of up to three letters over two, the table's last cell is the least of every script there is
  const short = ["", "a", "b", "aa", "ab", "ba", "bb", "aab", "aba", "abb", "baa", "bab", "bba", "aaa", "bbb"].map((w) => [...w]);
  for (const x of short) for (const y of short) for (const sub of [true, false]) assert.equal(table(x, y, sub)[x.length][y.length], least(x, y, sub), x.join("") + " to " + y.join("") + ": the table's cost is not the least of every script");

  // ---- the fewest edits
  {
    const src = read("examples/js/align-edit.mjs"), out = read("examples/out/align-edit.js.txt").split("\n").filter((l) => l);
    const said = (src.match(/const said = "([^"]+)"\.split\(" "\);/) || ["", ""])[1].split(" "), taken = (src.match(/const taken = "([^"]+)"\.split\(" "\);/) || ["", ""])[1].split(" ");
    assert.deepEqual([said.length, taken.length], [12, 12], "the program's two lines are not the ones this test holds");
    const e = walk(said, taken, true), cells = (said.length + 1) * (taken.length + 1);
    const want = [said.length + " words said, " + taken.length + " taken down: " + e.cost + " edits at the least, in a table of " + cells + " cells"];
    let i = 0, j = 0;
    for (const [step, count] of e.runs) {
      const from = said.slice(i, i + count).join(" "), to = taken.slice(j, j + count).join(" ");
      want.push("  " + step + " " + count + ": " + (step === "substitute" ? from + " -> " + to : step === "insert" ? to : from));
      if (step !== "insert") i += count;
      if (step !== "delete") j += count;
    }
    want.push("kept " + e.n("keep") + ", substituted " + e.n("substitute") + ", deleted " + e.n("delete") + ", inserted " + e.n("insert") + ": cost " + e.cost);
    want.push("word error rate " + fraction(e.cost, said.length));
    want.push("checked against the two lines: accepted");
    assert.deepEqual(out.slice(0, want.length), want);
    assert.equal(reading(e.steps, said, taken), null);
    let line = want.length;
    // each refusal is a refusal, of the step and the places this reader finds
    const round = reading(e.steps, taken, said), forged = reading(Array(said.length).fill("keep"), said, taken);
    assert.ok(round && round.step && forged && forged.step, "the script holds turned round, or every word is the same");
    const names = (r) => new RegExp("OutsideDomain: .*\\bstep " + r.step + "\\b.*\\bkeep\\b.*\\bunequal\\b.*\\b" + r.i + "\\b.*\\b" + r.j + "\\b");
    assert.match(out[line++], new RegExp("^checked with the two lines changed round: " + names(round).source));
    assert.match(out[line++], new RegExp("^a script that keeps all " + said.length + ": " + names(forged).source));
    assert.match(out[line++], new RegExp("^with " + (cells - 1) + " cells stated: OutsideDomain: .*\\b" + cells + "\\b.*\\b" + (cells - 1) + "\\b"));
    const text = textOf("edit", e);
    assert.equal(out[line++], text.join(" | "));
    assert.equal(out[line++], "digest " + createHash("sha256").update(text.join("\n") + "\n").digest("hex").slice(0, 16) + ", read back from its text the same: true");
    const k = walk([..."kitten"], [..."sitting"], true);
    assert.equal(out[line++], "kitten to sitting by letters: " + k.cost + " (" + written(k) + ")");
    assert.equal(out[line++], '"ab c" against "a bc": ' + walk(["ab", "c"], ["a", "bc"], true).cost + " as words, " + walk([..."abc"], [..."abc"], true).cost + " as letters");
    assert.equal(out[line++], "one word said, three taken down: rate " + fraction(walk(["a"], ["b", "c", "d"], true).cost, 1));
    assert.equal(out.length, line, "the program prints a line this test does not hold");
    // the library, asked the same
    const lib = editScript(said, taken, cells);
    same(lib, e, "the two lines");
    assert.deepEqual([Number(editDistance(said, taken, cells)), errorRate(said, taken, cells), lib.text(), Number(lib.cost)], [e.cost, fraction(e.cost, said.length), text.join("\n") + "\n", e.cost]);
    assert.throws(() => editDistance(said, taken, cells - 1), { name: "OutsideDomain" });
    assert.throws(() => lib.check(taken, said), { name: "OutsideDomain" });
    lib.free();
  }

  // ---- the diff
  {
    const src = read("examples/js/align-diff.mjs"), out = read("examples/out/align-diff.js.txt").split("\n").filter((l) => l);
    const list = (name) => JSON.parse((src.match(new RegExp("const " + name + " = (\\[[^\\]]+\\]);")) || ["", "[]"])[1]);
    const before = list("before"), after = list("after");
    assert.deepEqual([before.length, after.length], [6, 8], "the program's two drafts are not the ones this test holds");
    const d = walk(before, after, false), ed = walk(before, after, true), cells = (before.length + 1) * (after.length + 1);
    const want = [before.length + " lines before, " + after.length + " after: " + common(before, after) + " in common, in their order"];
    let i = 0, j = 0;
    for (const step of d.steps) {
      want.push(step === "keep" ? "    " + before[i] : step === "delete" ? "  - " + before[i] : "  + " + after[j]);
      if (step !== "insert") i++;
      if (step !== "delete") j++;
    }
    // what is kept is the common length, and the cost the two lengths less twice that
    assert.equal(d.n("keep"), common(before, after));
    assert.equal(d.cost, before.length + after.length - 2 * common(before, after));
    assert.equal(d.n("substitute"), 0);
    want.push("cost " + d.cost + ": " + d.n("delete") + " taken out, " + d.n("insert") + " put in; " + before.length + " + " + after.length + " - 2 x " + d.n("keep") + " = " + d.cost);
    assert.equal(reading(d.steps, before, after), null);
    want.push("checked against the two drafts: accepted");
    assert.deepEqual(out.slice(0, want.length), want);
    let line = want.length;
    const twice = reading(d.steps, before, before);
    assert.deepEqual(twice, { lengths: [before.length, after.length] });
    assert.match(out[line++], new RegExp("^checked against the first draft twice: OutsideDomain: .*\\b" + before.length + "\\b.*\\b" + after.length + "\\b.*\\b" + before.length + "\\b.*\\b" + before.length + "\\b"));
    assert.match(out[line++], /^a diff with a substitution: OutsideDomain: .*\b2\b.*substitution/);
    assert.equal(out[line++], textOf("diff", d).join(" | "));
    // with substitutions the same change costs no more, and no less than half
    assert.ok(ed.cost <= d.cost && d.cost <= 2 * ed.cost && ed.cost < d.cost);
    assert.equal(out[line++], "as edits: cost " + ed.cost + " (" + written(ed) + "), against " + d.cost + " with none substituted");
    const [x, y] = [[..."ABCABBA"], [..."CBABAC"]], l = walk(x, y, false);
    assert.equal(out[line++], "ABCABBA to CBABAC: " + common(x, y) + " letters in common, cost " + l.cost + " (" + written(l) + ")");
    assert.equal(out[line++], "a b to b a: " + written(walk(["a", "b"], ["b", "a"], false)));
    assert.match(out[line++], new RegExp("^with " + (cells - 1) + " cells stated: OutsideDomain: .*\\b" + cells + "\\b.*\\b" + (cells - 1) + "\\b"));
    assert.equal(out.length, line, "the program prints a line this test does not hold");
    // the library, asked the same
    const lib = diffScript(before, after, cells), libEdit = editScript(before, after, cells);
    same(lib, d, "the two drafts"); same(libEdit, ed, "the two drafts, as edits");
    assert.deepEqual([Number(commonLength(before, after, cells)), Number(lib.kept), Number(lib.cost), lib.kind], [common(before, after), d.n("keep"), d.cost, "diff"]);
    assert.throws(() => new Script("diff", [["keep", 1], ["substitute", 1]]), { name: "OutsideDomain" });
    assert.throws(() => lib.check(before, before), { name: "OutsideDomain" });
    lib.free(); libEdit.free();
  }
});

// the four programs of 0.9.2, offsets in three units, a tiling, a forest and rows with strict ones: every line they
// print, counted again here without the library. A text's boundaries come from Node's own count of UTF-8 bytes and a
// string's of UTF-16 units; a cover is each position's labels, counted one by one and cut where they change; a nesting
// is every pair of intervals compared; the largest gap of the rows is found by eliminating the variables one at a time,
// and every multiplier and reason is reckoned in fractions of whole numbers; each value's bytes are written again from
// the form the design states, and named by Node's own SHA-256. Then the library is asked the same
test("the four programs of ground::span and of strict rows hold their own claims: each boundary by Node's encoders, each run, parent and crossing by brute force, the gap by elimination, every multiplier and reason by whole fractions, and every digest from bytes written here", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const u64 = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
  const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);

  // ---- offsets in three units
  {
    const src = read("examples/js/span-units.mjs"), out = printed("span-units");
    const text = (src.match(/const line = "([^"]+)";/) || [])[1], other = (src.match(/const other = "([^"]+)";/) || [])[1];
    assert.ok(text && other && src.includes("new UnitIndex(line, 4)") && src.includes("new UnitIndex(line, 1)"), "the program's texts and strides are not where this test reads them");
    // every boundary, the start and the end included: the bytes of UTF-8 before it as Node counts them, the scalar
    // values, and the UTF-16 units a string counts
    const bounds = (t) => { const cs = [...t]; return cs.map((_, k) => cs.slice(0, k).join("")).concat(t).map((p) => ({ byte: Buffer.byteLength(p, "utf8"), scalar: [...p].length, utf16: p.length })); };
    const B = bounds(text), end = B[B.length - 1];
    // an index: the three lengths, and mark k the first boundary at or after byte k · stride
    const index = (t, stride) => { const b = bounds(t), n = b[b.length - 1]; return { stride, totals: [n.byte, n.scalar, n.utf16], marks: Array.from({ length: Math.floor(n.byte / stride) }, (_, k) => b.find((x) => x.byte >= (k + 1) * stride)) }; };
    const ix = index(text, 4), fine = index(text, 1), ox = index(other, 4);
    // its bytes as the design states them: the head line, the stride, the three lengths, the number of marks, the marks
    const written = (x) => Buffer.concat([Buffer.from("span-units 1\n"), u64(x.stride), ...x.totals.map(u64), u64(x.marks.length), ...x.marks.flatMap((m) => [u64(m.byte), u64(m.scalar), u64(m.utf16)])]);
    const units = [["byte", "bytes"], ["scalar", "scalar values"], ["utf16", "UTF-16 units"]];
    const want = [`${text}: ${end.byte} bytes, ${end.scalar} scalar values, ${end.utf16} UTF-16 units`];
    for (const [unit, words] of units) want.push(`  ${words.padEnd(13)}${B.map((b) => String(b[unit]).padStart(3)).join("")}`);
    const price = B.find((b) => b.byte === 11);
    assert.ok(price && text.slice(price.utf16).startsWith("4"), "the price does not begin at byte 11 of the program's text");
    want.push(`the price begins at byte 11, scalar value ${price.scalar} and UTF-16 unit ${price.utf16}; unit ${price.utf16} is byte 11`);
    // byte 8 and UTF-16 offset 6 lie inside a character, between the boundaries beside them
    const beside = (unit, o) => [Math.max(...B.map((b) => b[unit]).filter((v) => v <= o)), Math.min(...B.map((b) => b[unit]).filter((v) => v >= o))];
    const [lo, hi] = beside("byte", 8), [ulo, uhi] = beside("utf16", 6);
    assert.ok(lo < 8 && 8 < hi && ulo < 6 && 6 < uhi, "byte 8 or UTF-16 offset 6 is a boundary of the program's text");
    assert.deepEqual(out.slice(0, want.length), want, "span-units: its lengths, boundaries or price are not as counted here");
    let line = want.length;
    assert.match(out[line++], new RegExp(`^byte 8: OutsideDomain: a unit index is not defined here: byte offset 8 is inside a character; the boundaries beside it are ${lo} and ${hi}$`), "span-units: byte 8 is not refused with the boundaries beside it");
    assert.equal(out[line++], `beside byte 8: ${lo} and ${hi}; beside UTF-16 unit 6: ${ulo} and ${uhi}`, "span-units: the boundaries beside byte 8 and UTF-16 offset 6 are not these");
    assert.equal(out[line++], `${ix.marks.length} marks at a stride of 4, ${fine.marks.length} at a stride of 1`, "span-units: the marks at strides 4 and 1 are not counted so");
    assert.equal(out[line++], "both give the same boundaries: true, the same refusal: true", "span-units: the two strides do not give the same answers");
    // the other text has the program's text's three lengths, so that only a mark tells the two apart
    assert.deepEqual(ox.totals, ix.totals, "the other text's lengths are not the program's text's");
    assert.notDeepEqual(ox.marks, ix.marks, "the other text has the program's text's marks");
    assert.equal(out[line++], `the index is the index of ${text}: true, and of ${other}: false`, "span-units: the other text is not told from the program's");
    const data = written(ix);
    assert.equal(data.length, 53 + 24 * ix.marks.length);
    assert.equal(out[line++], `53 + 24 x ${ix.marks.length} = ${data.length} bytes, digest ${sha(data).slice(0, 16)}, read back the same: true`, "span-units: the index's bytes or digest are not these");
    assert.equal(out.length, line, "span-units: the program prints a line this test does not hold");
    // the library, asked the same: every boundary in every unit from every other
    const { UnitIndex, checkIndex } = fw.ground.span;
    const lib = new UnitIndex(text, 4), libFine = new UnitIndex(text, 1), libOther = new UnitIndex(other, 4);
    assert.deepEqual([Buffer.from(lib.bytes()), Buffer.from(libFine.bytes()), Buffer.from(libOther.bytes())], [data, written(fine), written(ox)], "the library's indexes are not these, written as the design states");
    for (const b of B) for (const [from] of units) for (const [to] of units) assert.equal(Number(lib.convert(text, b[from], from, to)), b[to], `${from} ${b[from]} as ${to}`);
    assert.throws(() => lib.convert(text, 8, "byte", "scalar"), { name: "OutsideDomain" });
    assert.deepEqual([checkIndex(text, lib), checkIndex(other, lib), checkIndex(other, libOther)], [true, false, true]);
    for (const v of [lib, libFine, libOther]) v.free();
  }

  // ---- labelled intervals as a tiling
  {
    const src = read("examples/js/span-cover.mjs"), out = printed("span-cover");
    const text = (src.match(/const line = "([^"]+)";/) || [])[1];
    const kinds = JSON.parse((src.match(/const kinds = (\[[^\]]+\]);/) || [, "[]"])[1]);
    assert.ok(text && src.includes("const [name, place, quotation] = [0, 1, 2];") && kinds.join() === "name,place,quotation", "the program's line and labels are not where this test reads them");
    const marksOf = (name) => [...((src.match(new RegExp(`const ${name} = \\[([^\\n]+)\\];`)) || [, ""])[1]).matchAll(/new Span\((\d+), (\d+), (\w+)\)/g)].map((m) => ({ start: +m[1], end: +m[2], label: kinds.indexOf(m[3]) }));
    const first = marksOf("first"), second = marksOf("second"), marks = [...first, ...second];
    assert.deepEqual([first.length, second.length, marks.every((m) => m.label >= 0 && m.start <= m.end && m.end <= text.length)], [3, 3, true], "the program's marks are not the ones this test holds");
    // the labels at each position, counted one by one, and the line cut wherever they change
    const cover = (ms) => {
      const runs = [];
      for (let p = 0; p < text.length; p++) {
        const labels = [...new Set(ms.filter((m) => m.start <= p && p < m.end).map((m) => m.label))].sort((a, b) => a - b);
        if (runs.length && runs.at(-1).labels.join() === labels.join()) runs.at(-1).end = p + 1;
        else runs.push({ start: p, end: p + 1, labels });
      }
      return runs;
    };
    const runs = cover(marks), alone = cover(first);
    // its bytes as the design states them: the head line, the length, the number of runs, then each run
    const written = (rs) => Buffer.concat([Buffer.from("span-cover 1\n"), u64(text.length), u64(rs.length), ...rs.flatMap((r) => [u64(r.start), u64(r.end), u64(r.labels.length), ...r.labels.map(u32)])]);
    const data = written(runs);
    const want = [`${marks.length} marks over ${text.length} positions: ${runs.length} runs`];
    for (const r of runs) want.push(`  [${r.start}, ${r.end}) ${r.labels.length ? r.labels.map((l) => kinds[l]).join(", ") : "gap"}: "${text.slice(r.start, r.end)}"`);
    assert.equal(runs.map((r) => text.slice(r.start, r.end)).join(""), text);
    want.push("the pieces joined are the line: true", `${data.length} bytes, digest ${sha(data).slice(0, 16)}`);
    // the marks the other way round make the same runs, and the first reader's alone make others
    assert.deepEqual(cover([...second, ...first]), runs);
    assert.notDeepEqual(alone, runs, "the first reader's marks alone make the cover of all six");
    want.push("with the second reader's marks first, the same digest: true", `checked against the ${marks.length} marks: true`, `the first reader's cover, ${alone.length} runs, against all the marks: false`);
    assert.deepEqual(out.slice(0, want.length), want, "span-cover: its runs, pieces, bytes or checks are not as counted here");
    let line = want.length;
    assert.ok(src.includes("new Span(32, 11, quotation)"), "the program's span given end first is not this test's");
    assert.match(out[line++], /^given end first: OutsideDomain: a span is not defined here: the start 32 is past the end 11$/, "span-cover: the span given end first is not refused so");
    assert.equal(out.length, line, "span-cover: the program prints a line this test does not hold");
    // the library, asked the same
    const { Span, cover: tile, checkCover } = fw.ground.span;
    const spans = marks.map((m) => new Span(m.start, m.end, m.label)), lib = tile(text.length, spans), libAlone = tile(text.length, spans.slice(0, first.length));
    assert.deepEqual(Buffer.from(lib.bytes()), data, "the library's cover is not this, written as the design states");
    assert.deepEqual([...lib.runs()].map((r) => ({ start: Number(r.start), end: Number(r.end), labels: [...r.labels].map(Number) })), runs);
    assert.deepEqual([checkCover(text.length, spans, lib), checkCover(text.length, spans, libAlone)], [true, false]);
    assert.throws(() => new Span(32, 11, 2), { name: "OutsideDomain" });
    for (const v of [lib, libAlone, ...spans]) v.free();
  }

  // ---- intervals as a forest
  {
    const src = read("examples/js/span-nest.mjs"), out = printed("span-nest");
    const letter = JSON.parse((src.match(/const lines = (\[[\s\S]*?\]);/) || [, "[]"])[1].replace(/,\s*\]$/, "]")), text = letter.join("\n");
    const kinds = JSON.parse((src.match(/const kinds = (\[[^\]]+\]);/) || [, "[]"])[1]);
    const words = JSON.parse((src.match(/for \(const word of (\[[^\]]+\])\)/) || [, "[]"])[1]);
    // each interval as the program makes it, around a piece of the letter where the piece first stands
    const piece = (a) => (a === "text" ? text : /^lines\[\d\]$/.test(a) ? letter[+a[6]] : JSON.parse(a));
    const made = [...src.matchAll(/around\((\d), ("[^"]*"|lines\[\d\]|text)\)/g)].map((m) => { const p = piece(m[2]), s = text.indexOf(p); return { start: s, end: s + p.length, label: +m[1] }; });
    const given = made.slice(0, -1), marked = made;
    assert.deepEqual([letter.length, given.length, made.every((x) => x.start >= 0), src.includes("const marked = [...given, around(4,")], [3, 8, true, true], "the program's letter and intervals are not the ones this test holds");
    // j contains i where i lies inside j; of two equal intervals the one given earlier contains the other
    const contains = (j, i, xs) => j !== i && xs[j].start <= xs[i].start && xs[i].end <= xs[j].end && (xs[j].start !== xs[i].start || xs[j].end !== xs[i].end || j < i);
    const holders = (i, xs) => xs.map((_, j) => j).filter((j) => contains(j, i, xs));
    const parentOf = (i, xs) => holders(i, xs).find((j) => holders(i, xs).every((k) => k === j || contains(k, j, xs)));
    const cross = (a, b, xs) => xs[a].start < xs[b].start && xs[b].start < xs[a].end && xs[a].end < xs[b].end;
    const crossings = (xs) => xs.flatMap((_, a) => xs.map((_, b) => [a, b])).filter(([a, b]) => cross(a, b, xs));
    assert.deepEqual(crossings(given), [], "two of the letter's intervals cross");
    const parents = given.map((_, i) => parentOf(i, given));
    const want = [`a letter of ${text.length} characters, and ${given.length} intervals that nest:`];
    given.forEach((x, i) => want.push(`  ${i} ${kinds[x.label]} [${x.start}, ${x.end}): ${parents[i] === undefined ? "a root" : `parent ${parents[i]}`}, depth ${holders(i, given).length}`));
    // at a word, every interval that contains its first letter, outermost first
    for (const w of words) {
      const at = text.indexOf(w), chain = given.map((_, j) => j).filter((j) => given[j].start <= at && at < given[j].end).sort((a, b) => holders(a, given).length - holders(b, given).length);
      want.push(`${w} at ${at}: ${chain.map((j) => `${j} ${kinds[given[j].label]}`).join(" > ")}; the innermost ${chain[chain.length - 1]}`);
    }
    // the pair the design says is reported: second, the first in canonical order (by start, the longer first, then as
    // given) that another crosses from the left; first, the last in that order of those that cross it
    const order = marked.map((_, k) => k).sort((a, b) => marked[a].start - marked[b].start || marked[b].end - marked[a].end || a - b);
    const all = crossings(marked), second = order.find((b) => all.some(([, y]) => y === b)), first = order.filter((a) => cross(a, second, marked)).pop();
    const [a, b] = [marked[first], marked[second]];
    want.push(`with one more underline, ${first} and ${second} cross: ${a.start} < ${b.start} < ${a.end} < ${b.end}`, "checked: the forest true, the crossing true");
    // the quotation put under its grandparent: a parent then has two children that overlap
    const grand = parents[parents[2]], forged = parents.map((p, i) => (i === 2 ? grand : p));
    const overlap = given.some((_, j) => { const kids = given.filter((_, i) => forged[i] === j).sort((x, y) => x.start - y.start); return kids.some((k, n) => n > 0 && kids[n - 1].end > k.start); });
    assert.ok(kinds[given[2].label] === "quotation" && overlap, "the quotation under its grandparent leaves no two children of one parent overlapping");
    want.push(`the quotation given ${grand} for a parent: false`);
    assert.deepEqual(out, want, "span-nest: its parents, chains, crossing or checks are not as counted here");
    // the bytes as the design states them: the head line, the count, then each interval with its parent's index; the
    // program's byte 22 + 28 · 2 + 20 is the lowest of the quotation's parent's
    const written = (ps) => Buffer.concat([Buffer.from("span-forest 1\n"), u64(given.length), ...given.flatMap((x, i) => [u64(x.start), u64(x.end), u32(x.label), u64(ps[i] === undefined ? 2n ** 64n - 1n : ps[i])])]);
    const changed = written(parents);
    assert.ok(src.includes("data[22 + 28 * 2 + 20] = grandparent;"), "the program's forged byte is not this test's");
    changed[22 + 28 * 2 + 20] = grand;
    assert.deepEqual(changed, written(forged), "the program's byte is not the quotation's parent");
    // the library, asked the same
    const { Span, Nesting, nest, checkNesting } = fw.ground.span;
    const spans = marked.map((x) => new Span(x.start, x.end, x.label)), mine = spans.slice(0, given.length);
    const n = nest(mine), c = nest(spans), f = Nesting.read(changed);
    assert.deepEqual(Buffer.from(n.bytes()), written(parents), "the library's forest is not this, written as the design states");
    assert.deepEqual(c.crossing.map(Number), [first, second]);
    assert.deepEqual([checkNesting(mine, n), checkNesting(spans, c), checkNesting(mine, f)], [true, true, false]);
    for (const v of [n, c, f, ...spans]) v.free();
  }

  // ---- rows with strict ones
  {
    const src = read("examples/js/lp-strict.mjs"), out = printed("lp-strict");
    // fractions of whole numbers, in lowest terms with the denominator above zero
    const gcd = (p, q) => (q ? gcd(q, p % q) : p < 0n ? -p : p);
    const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) [n, d] = [-n, -d]; const k = gcd(n, d) || 1n; return [n / k, d / k]; };
    const add = (x, y) => Q(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), mul = (x, y) => Q(x[0] * y[0], x[1] * y[1]);
    const sign = (x) => (x[0] < 0n ? -1 : x[0] > 0n ? 1 : 0), less = (x, y) => sign(add(x, Q(-y[0], y[1]))) < 0;
    const str = (x) => (x[1] === 1n ? String(x[0]) : `${x[0]}/${x[1]}`), parse = (s) => Q(...String(s).split("/"));
    const shape = (src.match(/const rows = \(ferry\) => (\[.*\]);/) || [])[1], strict = JSON.parse((src.match(/const strict = (\[[^\]]+\]);/) || [, "[]"])[1]);
    const given = (ferry) => JSON.parse(shape.replace("ferry", JSON.stringify(ferry)));
    const rows = (ferry) => given(String(ferry)).map(([r, b]) => [r.map(parse), parse(b)]);
    assert.deepEqual([rows(11).length, strict], [3, [true, false, true]], "the program's rows are not the ones this test holds");
    const dot = (r, x) => r.reduce((s, v, j) => add(s, mul(v, x[j])), Q(0));
    // the largest gap δ every strict row can keep at once, up to 1, by eliminating the variables of x one at a time:
    // each strict row r · x + δ ≤ β, each other r · x ≤ β, and δ ≤ 1. Null where no point meets the rows at any gap
    const gapOf = (rs) => {
      const n = rs[0][0].length;
      let sys = [...rs.map(([r, b], k) => [[...r, Q(strict[k] ? 1 : 0)], b]), [[...rs[0][0].map(() => Q(0)), Q(1)], Q(1)]];
      for (let v = 0; v < n; v++) {
        const up = sys.filter(([r]) => sign(r[v]) > 0), down = sys.filter(([r]) => sign(r[v]) < 0);
        sys = [...sys.filter(([r]) => sign(r[v]) === 0), ...up.flatMap(([ru, bu]) => down.map(([rd, bd]) => { const p = Q(-rd[v][0], rd[v][1]), q = ru[v]; return [ru.map((c, j) => add(mul(c, p), mul(rd[j], q))), add(mul(bu, p), mul(bd, q))]; }))];
      }
      if (sys.some(([r, b]) => sign(r[n]) === 0 && sign(b) < 0)) return null;
      const bound = ([r, b]) => mul(b, Q(r[n][1], r[n][0]));
      const hi = sys.filter(([r]) => sign(r[n]) > 0).map(bound).reduce((x, y) => (less(x, y) ? x : y));
      return sys.filter(([r]) => sign(r[n]) < 0).map(bound).some((lo) => less(hi, lo)) ? null : hi;
    };
    let line = 0;
    // the ferry at 11: the point printed meets every row, every strict one by the gap, and the gap is the largest
    const m = out[line++].match(/^point: leave at (\S+), arrive at (\S+), with a gap of (\S+)$/);
    assert.ok(m, "the program's first line is not a point");
    const x = [parse(m[1]), parse(m[2])], gap = parse(m[3]), top = gapOf(rows(11));
    assert.ok(top && sign(top) > 0 && str(gap) === str(top), "the gap printed is not the largest elimination finds");
    assert.ok(rows(11).every(([r, b], k) => !less(b, add(dot(r, x), strict[k] ? gap : Q(0)))), "the point printed does not meet the rows by its gap");
    // the ferry at 10 and at half past nine: no gap above zero, and the multipliers printed refute the rows
    const refutes = (rs, y) => y.length === rs.length && y.every((v) => sign(v) >= 0) && rs[0][0].every((_, j) => sign(rs.reduce((s, [r], k) => add(s, mul(y[k], r[j])), Q(0))) === 0);
    const sum = (rs, y) => rs.reduce((s, [, b], k) => add(s, mul(y[k], b)), Q(0));
    const ys = [];
    for (const ferry of ["10", "19/2"]) {
      const best = gapOf(rows(ferry)), got = out[line++].match(new RegExp(`^the ferry at ${ferry.replace("/", "\\/")}: none, y = \\(([^)]*)\\), so (.*)$`));
      assert.ok((best === null || sign(best) <= 0) && got, `the ferry at ${ferry}: elimination finds a point, or the program prints no refutation`);
      const y = got[1].split(", ").map(parse), t = sum(rows(ferry), y), used = y.some((v, k) => strict[k] && sign(v) > 0);
      assert.ok(refutes(rows(ferry), y) && (sign(t) < 0 || (sign(t) === 0 && used)), `the ferry at ${ferry}: y refutes nothing`);
      assert.equal(got[2], sign(t) === 0 ? "0 < 0" : `0 <= ${str(t)}`, "lp-strict: the contradiction y shows is not this");
      // the design's scaling: the strict rows' multipliers and the cap's add to 1, and Σ y_r β_r is the gap less the
      // cap's multiplier, so the strict rows' s is at most 1 and t is the gap elimination finds, plus s - 1
      const s = y.reduce((acc, v, k) => (strict[k] ? add(acc, v) : acc), Q(0));
      assert.ok(best !== null && !less(Q(1), s) && str(t) === str(add(best, add(s, Q(-1)))), `the ferry at ${ferry}: y is not the multipliers the gap's program gives`);
      ys.push([ferry, y]);
    }
    // the checker's reasons, worked out here: leave at 9 and arrive at 11, on the edge of both strict rows
    assert.ok(src.includes('const forged = ["point", [9, 11], half];') && src.includes('const half = "1/2";') && src.includes('const halves = ["none", [half, half, half]];'), "the program's forged answers are not this test's");
    const edge = [Q(9), Q(11)], half = Q(1, 2);
    const broken = rows(11).map(([r, b], k) => [k, add(dot(r, edge), strict[k] ? half : Q(0)), b]).filter(([, v, b]) => less(b, v));
    assert.ok(broken.length && broken.every(([k]) => strict[k]), "the point on the edge breaks no row, or one that is not strict");
    assert.equal(out[line++], "leave at 9, arrive at 11, with a gap of 1/2: fails", "lp-strict: the checker's reasons are not these");
    for (const [k, v, b] of broken) assert.equal(out[line++], `  x does not meet strict row ${k} by the gap: a · x + gap = ${str(v)} > ${str(b)}`, "lp-strict: the checker's reasons are not these");
    // a half each refutes the ferry at 10, and with the ferry at 11 sums above zero
    const halves = [half, half, half], t11 = sum(rows(11), halves);
    assert.ok(refutes(rows(11), halves) && refutes(rows(10), halves) && sign(t11) > 0, "a half each is not what this test takes it to be");
    assert.equal(out[line++], "y of a half each, with the ferry at 11: fails", "lp-strict: the checker's reasons are not these");
    assert.equal(out[line++], `  Σ y_r β_r = ${str(t11)} is above zero`, "lp-strict: the checker's reasons are not these");
    assert.equal(out[line++], "the point found: holds", "lp-strict: the checker's reasons are not these");
    // the bytes as the design states them: the line padded with spaces to a multiple of 8 with its line feed, then x
    // and the gap, each a numerator and a denominator of 16 bytes, little-endian
    const i128 = (v) => { let w = BigInt.asUintN(128, v); const b = Buffer.alloc(16); for (let k = 0; k < 16; k++) { b[k] = Number(w & 0xffn); w >>= 8n; } return b; };
    let head = `feasible point ${x.length}`;
    while ((head.length + 1) % 8) head += " ";
    const data = Buffer.concat([Buffer.from(head + "\n"), ...[...x, gap].flatMap(([p, q]) => [i128(p), i128(q)])]);
    assert.equal(out[line++], `${data.length} bytes: "${head}" and its line feed, then ${x.length + 1} numbers of 32 bytes`, "lp-strict: the answer's bytes or digest are not these");
    assert.equal(out[line++], `digest ${sha(data).slice(0, 16)}, read back from its bytes the same: true`, "lp-strict: the answer's bytes or digest are not these");
    assert.equal(out.length, line, "lp-strict: the program prints a line this test does not hold");
    // the library, asked the same
    const { feasible, feasibleBytes, feasibleDigest, verifyFeasible } = fw.ground.lp;
    const answer = feasible(given(11), strict);
    assert.deepEqual([answer[0], ...answer[1], answer[2]].map(String), ["point", ...x.map(str), str(gap)]);
    assert.deepEqual(Buffer.from(feasibleBytes(answer)), data, "the library's answer is not this, written as the design states");
    assert.equal(feasibleDigest(answer), sha(data));
    assert.deepEqual(verifyFeasible(given(11), strict, answer), []);
    assert.equal(verifyFeasible(given(11), strict, ["point", ["9", "11"], "1/2"]).length, broken.length);
    for (const [ferry, y] of ys) assert.deepEqual(feasible(given(ferry), strict), ["none", y.map(str)], `the library's multipliers with the ferry at ${ferry} are not these`);
  }
});

// the five programs of 0.9.3, three values written as ledger fields and read back, a table of names and every place
// its names stand in a text: every line they print, counted again here without the library. A Punkt fold is counted by
// the rules its docs state and decided by its score in doubles, where no score lies near the threshold; each record is
// written again from the form the design's §6.44 states, a field a name, a space, its value's length in bytes, a line
// feed, the value and a line feed, and named by Node's own SHA-256; a table is its names sorted by their bytes and
// their shared beginnings, and its bytes, a list of hits' and a scan's are written from §6.45 and the library's plain
// reference; every hit is found by trying every name at every offset, and every push by the byte that settles each
// hit. Then the library is asked the same
test("the five programs of 0.9.3 hold their own claims: each record written again from the design's form, each fold counted by its rules, each hit found by a plain search and each push by the byte that settles it", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const u64 = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
  // a ledger field, and a record's fields as the programs print them, a line each, a line feed written \n
  const field = (name, value) => `${name} ${Buffer.byteLength(value)}\n${value}\n`;
  const shown = (record) => { const l = record.split("\n"), out = []; for (let i = 0; i + 1 < l.length; i += 2) out.push(`  ${l[i]}\\n${l[i + 1]}\\n`); return out; };
  const once = (text, part, what) => assert.equal(text.split(part).length, 2, `${what}: "${part}" is not in the record once`);
  // a head line, padded with spaces so that it and its line feed fill a multiple of 8 bytes
  const head = (words) => Buffer.from(words + " ".repeat((8 - ((words.length + 1) % 8)) % 8) + "\n");
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;

  // ---- the two Punkt folds as ledger fields: a surgery's notes, the plain fold
  {
    const src = read("examples/js/lex-fold-bytes.mjs"), out = printed("lex-fold-bytes");
    const notes = [...((src.match(/const notes = \[\n([\s\S]*?)\n\];/) || [, ""])[1]).matchAll(/^ {2}"([^"]+)",$/gm)].map((m) => m[1]);
    assert.ok(notes.length === 5 && src.includes("[notes.slice(0, 3), notes.slice(3)]"), "the program's notes are not where this test reads them");
    // the counts, by the rules PunktFold's docs state: a token is a run of characters that are not spaces; its core runs
    // from its first letter or numeral to its last, with the full stops that follow that last directly; one full stop
    // makes it a token of its type, the rest lower-cased, with a full stop, none a token without, and two or more an
    // ellipsis, counted among the tokens alone; a token with no letter or numeral is not counted
    const fold = (texts) => {
      const f = { tokens: 0, periods: 0, types: new Map() };
      for (const t of texts) for (const token of t.split(/\s+/).filter(Boolean)) {
        const core = token.match(/[\p{L}\p{N}](?:.*[\p{L}\p{N}])?/u);
        if (!core) continue;
        const stops = token.slice(core.index + core[0].length).match(/^\.*/)[0].length;
        f.tokens++;
        if (stops > 1) continue;
        const word = core[0].toLowerCase(), c = f.types.get(word) || [0, 0];
        c[stops === 1 ? 0 : 1]++;
        f.periods += stops;
        f.types.set(word, c);
      }
      return f;
    };
    // the record: the paper's values, 99/100 and 3/10, beside the counts; a type as its tokens with a full stop, those
    // without and the word, the types ascending by their bytes
    const record = (f) => field("record", "punkt-fold") + field("stop", ".") + field("alternative", "99/100") + field("threshold", "3/10")
      + field("tokens", String(f.tokens)) + field("periods", String(f.periods))
      + [...f.types].sort(([a], [b]) => byBytes(a, b)).map(([w, [k, c]]) => field("type", `${k} ${c} ${w}`)).join("");
    const morning = fold(notes.slice(0, 3)), day = fold(notes), text = record(morning);
    const fields = shown(text);
    let line = 0;
    assert.equal(out[line++], `the morning's record: ${Buffer.byteLength(text)} bytes in ${fields.length} fields, the first ten`, "lex-fold-bytes: the morning's record is not this size");
    assert.deepEqual(out.slice(line, line + 10), fields.slice(0, 10), "lex-fold-bytes: the record's first ten fields are not these");
    line += 10;
    const digest = sha(record(day));
    assert.equal(out[line++], `the day folded in one piece: digest ${digest.slice(0, 16)}`, "lex-fold-bytes: the day's digest is not this");
    assert.equal(out[line++], "read in the office and gone on with, the same: true");
    // the score of each type, as LEX-PUNKT's docs give it: log λ over p0 = C(•)/N and pA = 99/100, scaled by e^−length,
    // the internal full stops plus 1 and length^−c, an abbreviation where it reaches 3/10
    const p0 = day.periods / day.tokens, pA = 99 / 100;
    const scores = [...day.types].map(([w, [k, c]]) => {
      const inner = (w.match(/\./g) || []).length, length = [...w].length - inner;
      const ll = -2 * (k * Math.log(p0 / pA) + c * Math.log((1 - p0) / (1 - pA)));
      return [w, ll * Math.exp(-length) * (inner + 1) * length ** -c];
    });
    assert.ok(scores.every(([, s]) => Math.abs(s - 0.3) > 0.01), "a type's score lies too near 3/10 for doubles to decide it");
    const learnt = scores.filter(([, s]) => s >= 0.3).map(([w]) => w).sort(byBytes);
    assert.equal(out[line++], `learnt in the office: ${learnt.join(", ")}`, "lex-fold-bytes: the abbreviations learnt are not these");
    assert.equal(out[line++], "the two parts' records read and merged, the same digest: true");
    // each forged value replaces one of the same length, so the fields still read
    once(text, "3/10", "lex-fold-bytes");
    once(text, "3 0 dr", "lex-fold-bytes");
    assert.deepEqual(morning.types.get("dr"), [3, 0], "the morning's dr is not 3 with a full stop and none without");
    assert.equal(out[line++], `the threshold written 6/20: ${refused("a Punkt fold read from bytes", "it does not write back to the same bytes")}`, "lex-fold-bytes: 6/20 is not refused for its spelling");
    assert.equal(out[line++], `dr counted 2 times with a full stop and once without: ${refused("a Punkt fold read from bytes", `\`periods\` is ${morning.periods}; the types hold ${morning.periods - 1} tokens with a full stop`)}`, "lex-fold-bytes: the moved token is not refused for periods");
    assert.equal(out.length, line, "lex-fold-bytes: the program prints a line this test does not hold");
    // the library, asked the same
    const { PunktFold, Splitter, punktFoldBytes, punktFoldDigest, punktFoldRead } = fw.ground.lex;
    const splitter = Splitter.read("splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,");
    const lib = new PunktFold(splitter), whole = new PunktFold(splitter);
    for (const n of notes.slice(0, 3)) lib.add(n);
    for (const n of notes) whole.add(n);
    assert.equal(Buffer.from(punktFoldBytes(lib)).toString(), text, "the library's fold of the morning is not this record");
    assert.equal(punktFoldDigest(whole), digest);
    assert.deepEqual(whole.result().abbreviations, learnt);
    assert.throws(() => punktFoldRead(Buffer.from(text.replace("3/10", "6/20"))), { name: "OutsideDomain" });
    for (const v of [splitter, lib, whole]) v.free();
  }

  // ---- weighted rows as ledger fields: who passed the ball to whom
  {
    const src = read("examples/js/graph-rows-bytes.mjs"), out = printed("graph-rows-bytes");
    const players = JSON.parse((src.match(/const players = (\[[^\]\n]+\]);/) || [, "[]"])[1]);
    const passes = JSON.parse((src.match(/const passes = (\[\[[^\n]+\]\]);/) || [, "[]"])[1]);
    const short = JSON.parse(`"${(src.match(/const short = utf8\.encode\("([^"]+)"\);/) || [, ""])[1]}"`);
    assert.ok(players.length === 4 && passes.length === 7 && short, "the program's players, passes and short record are not where this test reads them");
    assert.equal(new Set(passes.map(([a, b]) => `${a} ${b}`)).size, passes.length, "a pair of players is given twice");
    const n = players.length;
    // each node's row: its targets and their weights, ascending by target; Dee's is empty
    const rows = players.map((_, u) => passes.filter(([a]) => a === u).map(([, b, w]) => [b, w]).sort((x, y) => x[0] - y[0]));
    const text = field("record", "rows") + field("nodes", String(n)) + rows.map((r) => field("row", r.flat().join(" "))).join("");
    let line = 0;
    assert.equal(out[line++], `${n} nodes, ${players.map((p, i) => `${i} ${p}`).join(", ")}; ${passes.length} edges, each a player's passes to another`);
    assert.equal(out[line++], `the record, ${Buffer.byteLength(text)} bytes, a field a line, a line feed written \\n:`, "graph-rows-bytes: the record is not this size");
    const fields = shown(text);
    assert.deepEqual(out.slice(line, line + fields.length), fields, "graph-rows-bytes: the record's fields are not these");
    line += fields.length;
    assert.equal(out[line++], `digest ${sha(text).slice(0, 16)}, read back the same rows: true`, "graph-rows-bytes: the digest is not this");
    // the totals and the shares, from the weights alone: Ann's row
    const total = rows[0].reduce((a, [, w]) => a + w, 0), toCy = rows[0].find(([t]) => t === players.indexOf("Cy"))[1];
    const g = (a, b) => (b ? g(b, a % b) : a);
    assert.equal(out[line++], `read back, Ann passed to ${rows[0].map(([t, w]) => `${players[t]} ${w}`).join(", ")}: ${total} in all, ${toCy / g(toCy, total)}/${total / g(toCy, total)} to Cy`, "graph-rows-bytes: Ann's row, total or share is not this");
    // the short record is the form's own two fields, naming 2^32 − 1 nodes and holding no row
    assert.equal(short, field("record", "rows") + field("nodes", String(2 ** 32 - 1)), "the short record is not a record of rows that names 2^32 - 1 nodes");
    assert.equal(out[line++], `${Buffer.byteLength(short)} bytes: ${refused("rows read from bytes", `\`nodes\` is ${2 ** 32 - 1}; the record holds 0 \`row\` fields`)}`, "graph-rows-bytes: the short record is not refused so");
    once(text, "0 2 3 4", "graph-rows-bytes");
    assert.equal(rows[1].flat().join(" "), "0 2 3 4", "Ben's row is not his 2 passes to Ann and 4 to Dee");
    assert.equal(out[line++], `Ben to node 4: ${refused("rows read from bytes", `row 1 names the node 4, not below the ${n} nodes`)}`, "graph-rows-bytes: the target past the nodes is not refused so");
    once(text, "nodes 1\n4\n", "graph-rows-bytes");
    assert.equal(out[line++], `nodes spelt 04: ${refused("rows read from bytes", "it does not write back to the same bytes")}`, "graph-rows-bytes: 04 is not refused for its spelling");
    assert.equal(out.length, line, "graph-rows-bytes: the program prints a line this test does not hold");
    // the library, asked the same
    const { Rows, rowsDigest, rowsRead, rowsRecord } = fw.ground.graph;
    const lib = new Rows(n, ...[0, 1, 2].map((k) => passes.map((p) => p[k])));
    assert.equal(Buffer.from(rowsRecord(lib)).toString(), text, "the library's rows are not this record");
    assert.equal(rowsDigest(lib), sha(text));
    assert.throws(() => rowsRead(Buffer.from(short)), { name: "OutsideDomain" });
    lib.free();
  }

  // ---- a collection's counts as ledger fields: a bookshop's two shelves
  {
    const src = read("examples/js/rank-collection-bytes.mjs"), out = printed("rank-collection-bytes");
    const list = (name) => JSON.parse((src.match(new RegExp(`const ${name} = (\\[[^\\n]+\\]);`)) || [, "[]"])[1]);
    const terms = list("terms"), upper = list("upper"), lower = list("lower");
    assert.ok(terms.length === 6 && upper.length === 3 && lower.length === 3, "the program's terms and shelves are not where this test reads them");
    // a collection's counts: its documents, their summed length, and for each term the documents that hold it
    const counts = (docs) => { const per = new Map(); for (const d of docs) for (const t of new Set(d)) per.set(t, (per.get(t) || 0) + 1); return { documents: docs.length, length: docs.reduce((a, d) => a + d.length, 0), per }; };
    const record = (c) => field("record", "collection") + field("documents", String(c.documents)) + field("length", String(c.length))
      + [...c.per].sort((a, b) => a[0] - b[0]).map(([t, k]) => field("term", `${t} ${k}`)).join("");
    const all = counts([...upper, ...lower]), text = record(all);
    let line = 0;
    assert.equal(out[line++], `terms ${terms.map((t, i) => `${i} ${t}`).join(", ")}`);
    assert.equal(out[line++], `the two shelves' counts, written in ${Buffer.byteLength(record(counts(upper)))} and ${Buffer.byteLength(record(counts(lower)))} bytes, read and merged where they meet`, "rank-collection-bytes: the shelves' records are not these sizes");
    assert.equal(out[line++], `digest ${sha(text).slice(0, 16)}, the six counted in one piece the same: true`, "rank-collection-bytes: the digest is not this");
    assert.equal(out[line++], `the record, ${Buffer.byteLength(text)} bytes, a field a line, a line feed written \\n:`);
    const fields = shown(text);
    assert.deepEqual(out.slice(line, line + fields.length), fields, "rank-collection-bytes: the record's fields are not these");
    line += fields.length;
    assert.ok(terms[1] === "ship" && all.per.get(1) === 2 && all.documents === 6, "ship is not term 1 in 2 of 6 books");
    once(text, field("term", "1 2"), "rank-collection-bytes");
    assert.equal(out[line++], `ship in 7 of the 6 books: ${refused("a collection read from bytes", `the term 1 is in 7 of ${all.documents} documents`)}`, "rank-collection-bytes: the forged count is not refused so");
    assert.equal(out[line++], `${2n ** 64n - 1n} documents and one more: Overflow: BM25 would overflow; unchanged: true`, "rank-collection-bytes: one document past 2^64 - 1 is not refused so");
    assert.equal(out.length, line, "rank-collection-bytes: the program prints a line this test does not hold");
    // the library, asked the same
    const { Collection, collectionBytes, collectionDigest, collectionRead } = fw.measure.rank;
    const lib = new Collection();
    for (const d of [...upper, ...lower]) lib.add(d);
    assert.equal(Buffer.from(collectionBytes(lib)).toString(), text, "the library's collection is not this record");
    assert.equal(collectionDigest(lib), sha(text));
    assert.throws(() => collectionRead(Buffer.from(text.replace(field("term", "1 2"), field("term", "1 7")))), { name: "OutsideDomain" });
    lib.free();
  }

  // ---- a table of names: a village bus's stops
  {
    const src = read("examples/js/scan-trie.mjs"), out = printed("scan-trie");
    const stops = JSON.parse((src.match(/const stops = (\[[^\]\n]+\]);/) || [, "[]"])[1]);
    const texts = JSON.parse((src.match(/for \(const text of (\[[^\]\n]+\])\)/) || [, "[]"])[1]);
    assert.ok(stops.length === 6 && texts.length === 3 && stops.every((s) => /^[ -~]+$/.test(s)) && src.includes("new Names(encoded, 32)"), "the program's stops, texts and limit are not where this test reads them");
    // the names numbered in increasing byte order, and a node for the root and each distinct prefix that is not empty
    const names = [...stops].sort(byBytes);
    const prefixes = new Set(stops.flatMap((s) => [...s].map((_, i) => s.slice(0, i + 1))));
    const nodes = 1 + prefixes.size;
    assert.ok(nodes <= 32 && src.includes(`new Names(encoded, ${nodes - 1})`), "the table does not fit 32 nodes, or the limit refused is not one fewer than it needs");
    // its bytes: the head, then each name's two u64, the bytes it shares with the name before and the rest, then the rests
    let before = "", tail = "";
    const pairs = names.map((s) => { let k = 0; while (k < before.length && k < s.length && before[k] === s[k]) k++; tail += s.slice(k); before = s; return [k, s.length - k]; });
    const top = head(`names ${names.length} ${tail.length}`);
    const data = Buffer.concat([top, ...pairs.flatMap(([a, b]) => [u64(a), u64(b)]), Buffer.from(tail)]);
    assert.equal(tail.length, nodes - 1, "the tail is not a byte for each node but the root");
    const longest = (t) => names.reduce((best, s, i) => (t.startsWith(s) && (best < 0 || s.length > names[best].length) ? i : best), -1);
    const want = [
      `${stops.length} stops in ${nodes} nodes: the root and ${prefixes.size} other prefixes`,
      `by number: ${names.map((s, i) => `${i} ${s}`).join(", ")}`,
      `as given: ${stops.map((s) => `${s} ${names.indexOf(s)}`).join(", ")}`,
      `the stop numbered ${names.length}: none; the number of Mil: none`,
      "the longest stop that begins each text:",
      ...texts.map((t) => `  ${t}: ${longest(t) < 0 ? "none" : `${longest(t)} ${names[longest(t)]}`}`),
      `${top.length} + 16 x ${names.length} + ${tail.length} = ${data.length} bytes: the head "${top.toString().slice(0, -1)}" and its line feed,`,
      `  the pairs ${pairs.map(([a, b]) => `(${a}, ${b})`).join(", ")},`,
      `  and the tail "${tail}"`,
      "on the way back, the same bytes: true, the same digest: true",
      `digest ${sha(data).slice(0, 16)}, read back the same: true`,
      `a stop of no bytes, Station twice, and room for ${nodes - 1} nodes:`,
      `  ${refused("a table of names", "a name of no bytes")}`,
      `  ${refused("a table of names", 'the name "Station" is given twice')}`,
      `  ${refused("a table of names", `the names need ${nodes} nodes and the limit is ${nodes - 1}`)}`,
    ];
    // Mil begins three of the stops and is none of them; a space sorts below every letter
    assert.ok(!stops.includes("Mil") && stops.filter((s) => s.startsWith("Mil")).length === 3 && names.indexOf("Mill Lane") < names.indexOf("Millbrook"), "Mil, Mill Lane and Millbrook are not as the comments say");
    assert.deepEqual(out, want, "scan-trie: what the program prints is not as counted here");
    // the library, asked the same
    const { Names } = fw.ground.scan;
    const lib = new Names(stops.map((s) => Buffer.from(s)), 32), back = new Names([...stops].reverse().map((s) => Buffer.from(s)), 32);
    assert.deepEqual([Buffer.from(lib.bytes()), Buffer.from(back.bytes())], [data, data], "the library's table is not these bytes");
    assert.deepEqual([lib.len(), lib.nodes(), lib.digest()], [names.length, nodes, sha(data)]);
    for (const [i, s] of names.entries()) assert.deepEqual([lib.number(Buffer.from(s)), Buffer.from(lib.name(i)).toString()], [i, s]);
    assert.throws(() => new Names(stops.map((s) => Buffer.from(s)), nodes - 1), { name: "OutsideDomain" });
    for (const v of [lib, back]) v.free();
  }

  // ---- every place a name stands: a line of a recipe
  {
    const src = read("examples/js/scan-aho-corasick.mjs"), out = printed("scan-aho-corasick");
    const line = (src.match(/const line = "([^"]+)";/) || [])[1];
    const given = JSON.parse((src.match(/const given = (\[[^\]\n]+\]);/) || [, "[]"])[1]);
    const letters = (src.match(/const letters = encode\("([^"]+)"\);/) || [])[1];
    assert.ok(line && /^[ -~]+$/.test(line) && given.length === 5 && letters === "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", "the program's line, names and class are not where this test reads them");
    assert.ok(src.includes("matcher.find(text, 10)") && src.includes("text.subarray(at, at + 32), 10)") && src.includes("new Names(given.map((name) => encode(name)), 100)"), "the program's budgets, pieces and limit are not these");
    const names = [...given].sort(byBytes);
    // an occurrence stands where the byte before it and the byte after it, where there is one, are outside the class
    const stands = (cls, s, e) => (s === 0 || !cls.includes(line[s - 1])) && (e === line.length || !cls.includes(line[e]));
    const found = (cls) => names.flatMap((x, j) => [...Array(line.length - x.length + 1).keys()].filter((s) => line.startsWith(x, s) && stands(cls, s, s + x.length)).map((s) => [s, s + x.length, j])).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    // the hits a byte settles as it is read: under a class, those that end just before it, the byte itself outside it
    const settled = (i) => (letters.includes(line[i]) ? [] : names.flatMap((x, j) => (i >= x.length && line.startsWith(x, i - x.length) && stands(letters, i - x.length, i) ? [[i - x.length, i, j]] : [])).sort((a, b) => a[0] - b[0]));
    // a push from a byte under a budget: the bytes it reads before one whose hits would pass the budget
    const push = (from, to, budget) => { const hits = []; let i = from; for (; i < to; i++) { const s = settled(i); if (hits.length + s.length > budget) break; hits.push(...s); } return [hits, i - from]; };
    const hits = found(letters), anywhere = found("");
    const show = ([s, e, j]) => `[${s}, ${e}) ${names[j]}`, which = (hs) => hs.map((h) => names[h[2]]).join(", ") || "none";
    const listBytes = (hs) => Buffer.concat([head(`hits ${hs.length}`), ...hs.flatMap((h) => h.map(u64))]);
    // a scan's bytes: its head, the raw SHA-256 of the matcher's, the position, the suffix's length and the window's,
    // the suffix and the window; the matcher's: its head, the class as 256 bits, least first, and the table's
    const bits = Buffer.alloc(32);
    for (const c of Buffer.from(letters)) bits[c >> 3] |= 1 << (c & 7);
    let before = "", tail = "";
    const pairs = names.map((s) => { let k = 0; while (k < before.length && k < s.length && before[k] === s[k]) k++; tail += s.slice(k); before = s; return [k, s.length - k]; });
    const table = Buffer.concat([head(`names ${names.length} ${tail.length}`), ...pairs.flatMap(([a, b]) => [u64(a), u64(b)]), Buffer.from(tail)]);
    const matcherBytes = Buffer.concat([Buffer.from("matcher\n"), bits, table]);
    const width = Math.max(...names.map((x) => x.length)) + 1;
    const suffix = (t) => { for (let d = Math.min(t.length, width - 1); d > 0; d--) if (names.some((x) => x.startsWith(t.slice(t.length - d)))) return t.slice(t.length - d); return ""; };
    const stateBytes = (n) => { const t = line.slice(0, n), s = suffix(t); return Buffer.concat([head("scan"), createHash("sha256").update(matcherBytes).digest(), u64(n), u64(s.length), u64(width), Buffer.from(s), Buffer.from(Array.from({ length: width }, (_, j) => (n - width + j >= 0 && letters.includes(line[n - width + j]) ? 1 : 0)))]); };
    assert.ok(width === 12 && names.find((x) => x.length === width - 1) === "brown sugar", "the window is not one more than brown sugar, the longest name");
    const want = [`${hits.length} hits in the line, by their end and then their start:`, ...hits.map((h) => `  ${show(h)}: "${line.slice(h[0], h[1])}"`)];
    want.push(`8 + 24 x ${hits.length} = ${listBytes(hits).length} bytes, digest ${sha(listBytes(hits)).slice(0, 16)}`);
    const first = anywhere[0];
    assert.ok(anywhere.length === hits.length + 1 && line.slice(first[0], first[1]) === "salt" && line.slice(first[0] - 2, first[1] + 2) === "unsalted", "with no class the one more is not salt inside unsalted");
    want.push(`with no class, ${anywhere.length} hits: the first, ${show(first)}, between "${line[first[0] - 1]}" and "${line[first[1]]}"`);
    want.push("in pieces of 32 bytes, the state handed over as bytes after each:");
    const joined = [], states = [];
    for (let at = 0; at < line.length; at += 32) {
      const end = Math.min(at + 32, line.length), [got, taken] = push(at, end, 10);
      assert.equal(taken, end - at, "a piece is not read whole under a budget of 10");
      joined.push(...got);
      states.push([end, got]);
      want.push(`  "${line.slice(at, end)}": ${which(got)}; the state carries "${suffix(line.slice(0, end))}"`);
    }
    // the close gives what stands where the text ends
    const closed = hits.filter((h) => h[1] === line.length);
    assert.deepEqual([...joined, ...closed], hits, "the pieces and the close do not give the line's hits");
    want.push(`the close gives ${which(closed)}; the hits joined, the same digest: true`);
    const [one, taken] = push(0, line.length, 1);
    assert.equal(settled(taken).length, 2, "the push under a budget of 1 does not stop before a byte that settles two");
    want.push(`under a budget of 1: ${which(one)}, ${taken} bytes read, before "${line[taken]}"`);
    // the most hits one byte can settle: the largest set of names in which each is a suffix of the next
    const most = Math.max(...names.map((x) => names.filter((y) => x.endsWith(y)).length));
    const [two, more] = push(taken, line.length, most);
    want.push(`under ${most}, the most one byte can settle: ${which(two)}, ${more} bytes more`);
    // the checker's verdicts: the hits found hold; without sugar only the count fails; sugar, number 4 in byte order,
    // where the text says flour fails on its own
    assert.ok(names[hits[2][2]] === "sugar" && names[hits[3][2]] === "flour" && names.indexOf("sugar") === 4, "hit 2 is not sugar, hit 3 not flour, or sugar not number 4");
    want.push("the hits found: holds", "without sugar: fails", `  the text holds ${hits.length} standing occurrences and ${hits.length - 1} hits are given`);
    want.push("sugar for flour: fails", `  hit 3 (${hits[3][0]}, ${hits[3][1]}, ${names.indexOf("sugar")}) is not its name in the text`);
    assert.deepEqual(out, want, "scan-aho-corasick: what the program prints is not as counted here");
    // the library, asked the same
    const { Matcher, Names, hitsBytes, hitsDigest, verify } = fw.ground.scan;
    const enc = (s) => Buffer.from(s), text = enc(line), plain = (hs) => hs.map((h) => [Number(h.start), Number(h.end), h.pattern]);
    const lib = new Names(given.map(enc), 100), matcher = new Matcher(lib, enc(letters));
    assert.deepEqual(plain(matcher.find(text, 10)), hits, "the library's hits are not these");
    assert.throws(() => matcher.find(text, hits.length - 1), { name: "BudgetSpent" }, "find does not refuse a line that holds more hits than its budget");
    assert.deepEqual(Buffer.from(hitsBytes(matcher.find(text, 10))), listBytes(hits));
    assert.equal(hitsDigest(matcher.find(text, 10)), sha(listBytes(hits)));
    let state = matcher.start();
    for (let at = 0, k = 0; at < line.length; at += 32, k++) {
      const { hits: got } = matcher.push(state, text.subarray(at, at + 32), 10);
      assert.deepEqual(plain(got), states[k][1]);
      assert.deepEqual(Buffer.from(matcher.stateBytes(state)), stateBytes(states[k][0]), `the state after ${states[k][0]} bytes is not these bytes`);
    }
    assert.equal(matcher.mostAtOnce(), most);
    assert.deepEqual(verify(lib, enc(letters), text, matcher.find(text, 10)), []);
    for (const v of [lib, matcher, state]) v.free();
  }
});

// the eleven programs of 0.9.4, each held to its own claims apart from the library: a decision and an apportionment by
// §6.46's definitions over exact fractions; each tally counted plainly and written again as its ledger fields; whole
// numbers and fractions by BigInt, and a long division in base 16 by hand; words, sentences and a name's words found by
// their rules over the text's bytes; claims brought to rows and clauses by §6.50's steps; what follows from rules by
// rounds; and a confusion table counted and written again. Then the library is asked the same
test("the eleven programs of 0.9.4 hold their own claims: each decision, seat, count, number, piece, row, round and cell found again apart from the library, and every digest from bytes written here", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const field = (name, value) => `${name} ${Buffer.byteLength(value)}\n${value}\n`;
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const spent = (budget) => `BudgetSpent: the budget of ${budget} evaluations is spent`;
  const list = (src, name) => JSON.parse((src.match(new RegExp(`const ${name} = (\\[[^\\n]+\\]);`)) || [, "null"])[1]);
  const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
  // exact fractions as pairs of BigInt in lowest terms, the denominator above 0
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) [n, d] = [-n, -d]; const g = gcd(n, d) || 1n; return [n / g, d / g]; };
  const add = ([a, b], [c, d]) => Q(a * d + c * b, b * d), sub = ([a, b], [c, d]) => Q(a * d - c * b, b * d);
  const mul = ([a, b], [c, d]) => Q(a * c, b * d), div = ([a, b], [c, d]) => Q(a * d, b * c);
  const cmp = ([a, b], [c, d]) => (a * d < c * b ? -1 : a * d > c * b ? 1 : 0);
  const most = (xs) => xs.reduce((x, y) => (cmp(y, x) > 0 ? y : x));
  const str = ([n, d]) => (d === 1n ? `${n}` : `${n}/${d}`);
  const none = (x) => (x === undefined ? "none" : str(x));

  // ---- a decision that can say nothing, or these tie: four cakes at a village show
  {
    const src = read("examples/js/pick-decide.mjs"), out = printed("pick-decide");
    const cakes = list(src, "cakes"), marks = list(src, "marks");
    assert.ok(cakes?.length === 4 && marks?.length === 4, "the program's cakes and marks are not where this test reads them");
    const scores = marks.map((m) => Q(m.reduce((a, b) => a + b, 0), 3));
    // §6.46: b the best; the floor passes when b is more than above and at least atLeast, each where given; the tied are
    // the options within the margin of b, in order; the gap is b less the best outside them, absent when all are tied
    const decide = (s, margin = Q(0), above, atLeast) => {
      const best = most(s);
      const passes = (above === undefined || cmp(best, above) > 0) && (atLeast === undefined || cmp(best, atLeast) >= 0);
      const tied = passes ? s.flatMap((x, i) => (cmp(sub(best, x), margin) <= 0 ? [i] : [])) : [];
      const rest = s.filter((_, i) => !tied.includes(i));
      const gap = passes && rest.length ? sub(best, most(rest)) : undefined;
      const verdict = ["nothing", "chosen"][tied.length] || "tied";
      return { best, tied, gap, margin, above, atLeast, options: s.length, verdict };
    };
    // its text: a line a name and its value, the rule's three lines first; a list joined by spaces, none where empty
    const text = (d) => ["pick-decision", `above ${none(d.above)}`, `at-least ${none(d.atLeast)}`, `margin ${str(d.margin)}`, `options ${d.options}`,
      `best ${str(d.best)}`, `verdict ${d.verdict}`, `tied ${d.tied.length ? d.tied.join(" ") : "none"}`, `gap ${none(d.gap)}`].join("\n") + "\n";
    const named = (options) => options.map((i) => cakes[i]).join(", ");
    const told = (d) => `${d.verdict} ${named(d.tied)}; best ${str(d.best)}, the rest ${str(d.gap)} behind`;
    const level = decide(scores), near = decide(scores, Q(1, 3)), three = decide(scores.slice(0, 3)), floor = decide(scores, Q(0), undefined, Q(9));
    const raised = decide(marks.map((m) => Q(m.reduce((a, b) => a + b, 0) + 3, 3)));
    let line = 0;
    assert.equal(out[line++], `the scores: ${cakes.map((c, i) => `${c} ${str(scores[i])}`).join(", ")}`, "pick-decide: the scores are not the mean marks");
    assert.equal(out[line++], `at a margin of 0: ${told(level)}`, "pick-decide: the decision at a margin of 0 is not this");
    assert.equal(out[line++], `at a margin of 1/3: ${told(near)}`, "pick-decide: the decision at a margin of 1/3 is not this");
    assert.equal(three.verdict, "chosen");
    assert.equal(out[line++], `walnut withdrawn: ${cakes[three.tied[0]]} chosen, ahead by ${str(three.gap)}`, "pick-decide: the choice without walnut is not this");
    assert.ok(floor.verdict === "nothing" && floor.tied.length === 0);
    assert.equal(out[line++], `a prize at 9 or more: nothing, best ${str(floor.best)}, none tied`, "pick-decide: the floor of 9 is not refused so");
    assert.equal(out[line++], `its text: ${text(level).trimEnd().split("\n").join("; ")}`, "pick-decide: the decision's text is not this");
    assert.equal(out[line++], `digest ${sha(text(level)).slice(0, 16)}; at 1/3, ${sha(text(near)).slice(0, 16)}`, "pick-decide: the digests are not of these texts");
    // a mark more from each judge adds 1 to every score: the best alone moves, by 1
    assert.ok(cmp(raised.best, add(level.best, Q(1))) === 0 && String(raised.tied) === String(level.tied) && cmp(raised.gap, level.gap) === 0);
    assert.equal(out[line++], `a mark more each: ${told(raised)}`, "pick-decide: the raised decision is not this");
    // the checker's two subtractions, the tied against best less the margin and the gap against the rest's best
    const reasons = (s, d) => {
      const r = [];
      for (const [i, x] of s.entries()) if (!d.tied.includes(i) && cmp(sub(d.best, x), d.margin) <= 0) r.push(`option ${i}, ${str(x)}, is not tied and is within ${str(d.margin)} of ${str(d.best)}`);
      const lead = sub(d.best, most(s.filter((_, i) => !d.tied.includes(i))));
      if (cmp(lead, d.gap) !== 0) r.push(`its gap is ${str(d.gap)}, and the best leads the rest by ${str(lead)}`);
      return r;
    };
    const verdict = (r) => (r.length ? ["fails", ...r.map((x) => `  ${x}`)] : ["holds"]);
    const shown = (label, r) => { const v = verdict(r); assert.deepEqual(out.slice(line, line + v.length), [`${label}: ${v[0]}`, ...v.slice(1)], `pick-decide: the checker's reasons for ${label} are not these`); line += v.length; };
    shown("the decision made", reasons(scores, level));
    const alone = { ...level, tied: [0] }, wide = { ...level, gap: Q(1) };
    shown("lemon alone", reasons(scores, alone));
    shown("a gap of 1", reasons(scores, wide));
    assert.equal(out.length, line, "pick-decide: the program prints a line this test does not hold");
    // the library, asked the same
    const { Decision, Rule, decide: libDecide, verifyDecision } = fw.ground.pick;
    const rule = new Rule(0), lib = libDecide(scores.map(str), rule);
    assert.equal(lib.text(), text(level), "the library's decision is not this text");
    assert.equal(lib.digest(), sha(text(level)));
    const forged = new Decision(rule, 4, str(level.best), [0], str(level.gap));
    assert.deepEqual(verifyDecision(scores.map(str), forged), reasons(scores, alone));
    for (const v of [rule, lib, forged]) v.free();
  }

  // ---- whole seats from claims, a tie as the set of fair answers: four villages share a committee
  {
    const src = read("examples/js/pick-apportion.mjs"), out = printed("pick-apportion");
    const villages = list(src, "villages"), people = list(src, "people"), grown = list(src, "grown");
    assert.ok(villages?.length === 4 && people?.length === 4 && grown?.length === 4, "the program's villages and claims are not where this test reads them");
    // §6.46 by largest remainders: the floors of the quotas, then a seat for each of the largest remainders; claims at
    // the last remainder that does not fit whole are tied, and the seats left are open among them
    const hamilton = (c, seats) => {
      const C = c.reduce((a, b) => a + b, 0);
      const sure = c.map((x) => Math.floor((x * seats) / C)), r = c.map((x) => (x * seats) % C);
      let left = seats - sure.reduce((a, b) => a + b, 0), tied = [];
      for (const rho of [...new Set(r)].sort((a, b) => b - a)) {
        if (!left) break;
        const at = r.flatMap((x, i) => (x === rho ? [i] : []));
        if (at.length <= left) { for (const i of at) sure[i]++; left -= at.length; } else { tied = at; break; }
      }
      return { sure, tied, open: tied.length ? left : 0 };
    };
    // a divisor method: a seat at a time to the largest c / D(a), every claim at that level together where they fit
    const divisor = (c, seats, D) => {
      const sure = c.map(() => 0);
      let left = seats, tied = [];
      while (left) {
        const level = c.map((x, i) => div(Q(x), D(sure[i]))), top = most(level);
        const at = level.flatMap((x, i) => (cmp(x, top) === 0 ? [i] : []));
        if (at.length <= left) { for (const i of at) sure[i]++; left -= at.length; } else { tied = at; break; }
      }
      return { sure, tied, open: tied.length ? left : 0 };
    };
    const method = { hamilton: (c, s) => hamilton(c, s), jefferson: (c, s) => divisor(c, s, (k) => Q(k + 1)), webster: (c, s) => divisor(c, s, (k) => Q(2 * k + 1, 2)) };
    const seated = (seats) => seats.map((n, i) => `${villages[i]} ${n}`).join(", ");
    let line = 0;
    assert.equal(out[line++], `11 seats among ${villages.map((v, i) => `${v} ${people[i]}`).join(", ")}`);
    for (const m of ["hamilton", "jefferson", "webster"]) {
      const s = method[m](people, 11);
      assert.equal(s.tied.length, 0, `${m} ties on the eleven seats`);
      assert.equal(out[line++], `  ${m}: ${seated(s.sure)}`, `pick-apportion: the ${m} seats are not these`);
    }
    // a twelfth seat by largest remainders takes one of Coldwell's
    const eleven = hamilton(people, 11), twelve = hamilton(people, 12);
    assert.ok(twelve.sure[2] < eleven.sure[2], "a twelfth seat does not take one of Coldwell's");
    assert.equal(out[line++], `12 seats, hamilton: ${seated(twelve.sure)}`, "pick-apportion: the twelve seats are not these");
    const tie = hamilton(grown, 11);
    assert.ok(tie.tied.length === 2 && tie.open === 1, "Coldwell and Dunmore at 800 do not tie for one seat");
    assert.equal(out[line++], `Dunmore at 800: ${seated(tie.sure)} sure, ${tie.open} open between ${tie.tied.map((i) => villages[i]).join(" and ")}`, "pick-apportion: the tie is not this");
    for (const chosen of tie.tied) assert.equal(out[line++], `  to ${villages[chosen]}: ${seated(tie.sure.map((n, i) => n + (i === chosen)))}`, "pick-apportion: a choice's answer is not this");
    // a fair answer is the sure seats and one more for each of any open of the tied
    const contains = (s, a) => { const d = a.map((n, i) => n - s.sure[i]); return d.every((x, i) => x === 0 || (x === 1 && s.tied.includes(i))) && d.reduce((x, y) => x + y, 0) === s.open; };
    const asked = [[5, 3, 2, 1], [5, 4, 1, 1]];
    assert.equal(out[line++], `fair by largest remainders: ${asked.map((a) => `${a.join(" ")} ${contains(tie, a)}`).join("; ")}`, "pick-apportion: which answers are fair is not this");
    const text = ["pick-shares", "method hamilton", "seats 11", `sure ${tie.sure.join(" ")}`, `tied ${tie.tied.join(" ")}`, `open ${tie.open}`].join("\n") + "\n";
    assert.equal(out[line++], `its text: ${text.trimEnd().split("\n").join("; ")}, digest ${sha(text).slice(0, 16)}`, "pick-apportion: the shares' text or digest is not this");
    assert.equal(out[line++], "the shares made: holds");
    // the seat given outright where Coldwell's remainder is Dunmore's: an equal remainder rounded down
    const r = grown.map((x) => (x * 11) % grown.reduce((a, b) => a + b, 0));
    assert.equal(r[2], r[3], "Coldwell's and Dunmore's remainders are not equal");
    assert.deepEqual(out.slice(line, line + 2), ["Coldwell outright: fails", "  a seat it gives or leaves open is as fairly another claim's"], "pick-apportion: the outright seat is not refused so");
    line += 2;
    assert.equal(out.length, line, "pick-apportion: the program prints a line this test does not hold");
    // the library, asked the same
    const { Shares, apportion, verifyShares } = fw.ground.pick;
    const lib = apportion(grown, 11, "hamilton"), outright = new Shares("hamilton", 11, [5, 3, 2, 1], [], 0);
    assert.equal(lib.text(), text, "the library's shares are not this text");
    assert.equal(lib.digest(), sha(text));
    assert.deepEqual(verifyShares(grown, lib), []);
    assert.equal(verifyShares(grown, outright).length, 1);
    for (const m of ["jefferson", "webster"]) { const s = apportion(people, 11, m); assert.deepEqual(s.only, method[m](people, 11).sure); s.free(); }
    for (const v of [lib, outright]) v.free();
  }

  // ---- ordered pairs within a reach, as a fold that merges: a bakery's till roll
  {
    const src = read("examples/js/tally-pairs.mjs"), out = printed("tally-pairs");
    const baskets = [...((src.match(/const baskets = \[\n([\s\S]*?)\n\];/) || [, ""])[1]).matchAll(/^ {2}(\[[^\n]+\]),$/gm)].map((m) => JSON.parse(m[1]));
    assert.ok(baskets.length === 4 && src.includes("new PairFold(2, budget)"), "the program's baskets and reach are not where this test reads them");
    // the fold of a list of runs, a cut between each two: every token, and every ordered pair at most r places apart in
    // one run; its head, the first r tokens before any cut, and its tail, the last r after the last one
    const plain = (runs, r = 2) => {
      const ones = new Map(), pairs = new Map();
      for (const run of runs) run.forEach((t, j) => {
        ones.set(t, (ones.get(t) || 0) + 1);
        for (let i = Math.max(0, j - r); i < j; i++) { const k = `${run[i]}\n${t}`; pairs.set(k, (pairs.get(k) || 0) + 1); }
      });
      return { r, ones, pairs, tokens: runs.flat().length, cuts: runs.length - 1, head: runs[0].slice(0, r), tail: runs.at(-1).slice(-r) };
    };
    const pair = (f, a, b) => f.pairs.get(`${a}\n${b}`) || 0;
    const sorted = (f) => [...f.pairs].map(([k, n]) => [...k.split("\n"), n]).sort((x, y) => byBytes(x[0], y[0]) || byBytes(x[1], y[1]));
    const ones = (f) => [...f.ones].sort(([a], [b]) => byBytes(a, b));
    // §6.47's ledger fields: the reach, the counts, the head and the tail, each token with its count, each pair with its
    // count, the tokens and the pairs ascending by their bytes
    const record = (f) => field("record", "tally-pairs") + field("reach", `${f.r}`) + field("tokens", `${f.tokens}`) + field("cuts", `${f.cuts}`)
      + [["head", f.head], ["tail", f.tail]].map(([name, l]) => field(name, `${l.length}`) + l.map((t) => field("token", t)).join("")).join("")
      + field("ones", `${f.ones.size}`) + ones(f).map(([t, n]) => field("token", t) + field("count", `${n}`)).join("")
      + field("pairs", `${f.pairs.size}`) + sorted(f).map(([a, b, n]) => field("first", a) + field("second", b) + field("count", `${n}`)).join("");
    const entries = (f) => f.ones.size + f.pairs.size, total = (f) => [...f.pairs.values()].reduce((a, b) => a + b, 0);
    const day = plain(baskets), roll = plain([baskets.flat()]), text = record(day);
    let line = 0;
    assert.equal(out[line++], `the roll: ${baskets.map((b) => b.join(" ")).join(" | ")}`);
    assert.equal(out[line++], `${day.tokens} items, ${day.cuts} cuts: ${ones(day).map(([t, n]) => `${t} ${n}`).join(", ")}`, "tally-pairs: the items are not counted so");
    assert.equal(out[line++], `paired more than once: ${sorted(day).filter(([, , n]) => n > 1).map(([a, b, n]) => `${a} then ${b} ${n}`).join(", ")}`, "tally-pairs: the pairs are not counted so");
    assert.equal(out[line++], `butter then bread: ${pair(day, "butter", "bread")}`, "tally-pairs: a pair is not in the order rung up");
    // uncut, the token at j pairs with the min(j, 2) before it
    assert.equal(total(roll), baskets.flat().reduce((a, _, j) => a + Math.min(j, 2), 0));
    assert.equal(out[line++], `pairs in all: ${total(day)} in the baskets, ${total(roll)} on the roll uncut`, "tally-pairs: the pairs in all are not these");
    assert.equal(out[line++], `  butter then bread uncut: ${pair(roll, "butter", "bread")}`);
    // the two tills merged with a cut between are the four baskets cut where each ends; with no cut, the second and third
    // baskets are one run
    assert.equal(record(plain([...baskets.slice(0, 2), ...baskets.slice(2)])), text);
    assert.equal(out[line++], "two tills merged, a cut between, the same fold: true");
    const joined = plain([baskets[0], [...baskets[1], ...baskets[2]], baskets[3]]);
    assert.equal(out[line++], `merged with no cut: milk then milk ${pair(joined, "milk", "milk")}`, "tally-pairs: the merge with no cut is not this");
    // the budget counts distinct tokens and pairs: the first three baskets hold 10, and the fourth would make 13
    const three = plain(baskets.slice(0, 3)), four = plain(baskets);
    assert.ok(entries(three) <= 12 && entries(four) > 12, "the fourth basket does not pass a budget of 12");
    assert.equal(out[line++], `a budget of 12: ${spent(12)}`, "tally-pairs: the fourth basket is not refused so");
    assert.equal(out[line++], `  the fold as it was: ${three.tokens} items, ${entries(three)} entries`, "tally-pairs: the fold is not as it was");
    assert.equal(out[line++], `${Buffer.byteLength(text)} bytes, digest ${sha(text).slice(0, 16)}`, "tally-pairs: the fold's bytes or digest are not these");
    assert.equal(out[line++], "  read back the same: true");
    assert.ok(entries(day) > 12);
    assert.equal(out[line++], `  read with a budget of 12: ${spent(12)}`);
    // the checker counts again: at a reach of 3, or with the last two baskets as one, the fold is another
    assert.notEqual(record(plain(baskets, 3)), text);
    assert.notEqual(record(plain([...baskets.slice(0, 2), baskets.slice(2).flat()])), text);
    assert.deepEqual(out.slice(line, line + 3), ["checked against the roll: true", "  at a reach of 3: false", "  the last two baskets as one: false"], "tally-pairs: the checker does not say this");
    line += 3;
    assert.equal(out.length, line, "tally-pairs: the program prints a line this test does not hold");
    // the library, asked the same
    const { PairFold, checkPairs } = fw.ground.tally;
    const lib = new PairFold(2, 100);
    baskets.forEach((b, i) => { if (i) lib.cut(); lib.push(b); });
    assert.equal(Buffer.from(lib.bytes()).toString(), text, "the library's fold is not these fields");
    assert.equal(lib.digest(), sha(text));
    assert.ok(checkPairs(baskets.flatMap((b, i) => (i ? [null, ...b] : b)), 2, lib));
    lib.free();
  }

  // ---- the frequent tokens under a fixed number of counters: a bird table watched through a day
  {
    const src = read("examples/js/tally-heavy.mjs"), out = printed("tally-heavy");
    const morning = list(src, "morning"), afternoon = list(src, "afternoon"), visits = [...morning, ...afternoon];
    assert.ok(morning?.length === 8 && afternoon?.length === 7 && src.includes("new HeavyFold(3)"), "the program's visits are not where this test reads them");
    const count = (kind) => visits.filter((v) => v === kind).length, kinds = [...new Set(visits)];
    // §6.47: a token held adds 1; one not held takes a free counter; with none free, every counter loses 1 and those at 0
    // are freed. A merge adds the counters and, past k held, takes the (k + 1)-th largest from every one
    const fold = (k, tokens) => {
      const held = new Map();
      for (const t of tokens) {
        if (held.has(t)) held.set(t, held.get(t) + 1);
        else if (held.size < k) held.set(t, 1);
        else for (const [u, n] of [...held]) { if (n > 1) held.set(u, n - 1); else held.delete(u); }
      }
      return { k, seen: tokens.length, held };
    };
    const merge = (a, b) => {
      const held = new Map(a.held);
      for (const [t, n] of b.held) held.set(t, (held.get(t) || 0) + n);
      if (held.size > a.k) {
        const cut = [...held.values()].sort((x, y) => y - x)[a.k];
        for (const [t, n] of [...held]) { if (n > cut) held.set(t, n - cut); else held.delete(t); }
      }
      return { k: a.k, seen: a.seen + b.seen, held };
    };
    const kept = (f) => [...f.held.values()].reduce((a, b) => a + b, 0), slack = (f) => Math.floor((f.seen - kept(f)) / (f.k + 1));
    const floor = (f, t) => f.held.get(t) || 0;
    const shown = (f) => [...f.held].sort(([a, n], [b, m]) => m - n || byBytes(a, b)).map(([t, n]) => `${t} ${n}`).join(", ");
    const bounds = (f, some) => some.map((t) => `${t} ${count(t)}: ${floor(f, t)} to ${floor(f, t) + slack(f)}`).join(", ");
    const holds = (f) => kinds.every((t) => floor(f, t) <= count(t) && count(t) <= floor(f, t) + slack(f));
    const record = (f) => field("record", "tally-heavy") + field("counters", `${f.k}`) + field("seen", `${f.seen}`) + field("held", `${f.held.size}`)
      + [...f.held].sort(([a], [b]) => byBytes(a, b)).map(([t, n]) => field("token", t) + field("count", `${n}`)).join("");
    const day = fold(3, visits), am = merge(fold(3, morning), fold(3, afternoon)), text = record(day);
    let line = 0;
    assert.equal(out[line++], `${visits.length} visits: ${kinds.map((t) => `${t} ${count(t)}`).join(", ")}`);
    assert.equal(out[line++], `held: ${shown(day)}; seen ${day.seen}, kept ${kept(day)}, slack ${slack(day)}`, "tally-heavy: the day's counters are not these");
    assert.equal(out[line++], `  ${bounds(day, kinds)}`, "tally-heavy: the bounds are not these");
    assert.ok(holds(day), "a true count is outside its bound");
    const many = kinds.filter((t) => count(t) * 4 > visits.length);
    assert.ok(many.every((t) => floor(day, t) > 0), "a kind seen more than 15/4 times holds no counter");
    assert.equal(out[line++], `  seen more than 15/4 times: ${many.map((t) => `${t} true`).join(", ")}`, "tally-heavy: the frequent kinds are not these");
    assert.equal(out[line++], "  checked against the visits: true");
    assert.equal(out[line++], `two notebooks merged: ${shown(am)}; slack ${slack(am)}`, "tally-heavy: the merged counters are not these");
    assert.equal(out[line++], `  ${bounds(am, ["tit", "finch"])}`, "tally-heavy: the merged bounds are not these");
    assert.ok(holds(am) && record(am) !== text, "the merge is outside the bound, or is the day's notebook");
    assert.equal(out[line++], "  the whole day's notebook: false; checked: true");
    assert.deepEqual(out.slice(line, line + 2), ["  merged with a notebook of 1 counter:", `    ${refused("the heavy tally", "folds of 3 and 1 counters do not merge")}`], "tally-heavy: the fold of 1 counter is not refused so");
    line += 2;
    // three watches of one counter merged in two groupings hold different kinds
    const one = (t) => fold(1, [t]);
    const first = merge(merge(one("robin"), one("wren")), one("finch")), last = merge(one("robin"), merge(one("wren"), one("finch")));
    assert.notEqual(shown(first), shown(last));
    assert.deepEqual(out.slice(line, line + 2), ["robin, wren and finch merged:", `  the first two first, ${shown(first)}; the last two first, ${shown(last)}`], "tally-heavy: the two groupings are not these");
    line += 2;
    assert.equal(out[line++], `${Buffer.byteLength(text)} bytes, digest ${sha(text).slice(0, 16)}`, "tally-heavy: the fold's bytes or digest are not these");
    assert.equal(out[line++], "  read back the same: true");
    // the sparrow's counter raised from 4 to 7, past its 6 visits
    assert.ok(floor(day, "sparrow") === 4 && count("sparrow") === 6 && text.split("sparrow\ncount 1\n4\n").length === 2);
    assert.equal(out[line++], "  sparrow at 7: checked false", "tally-heavy: the raised counter is not caught");
    assert.equal(out.length, line, "tally-heavy: the program prints a line this test does not hold");
    // the library, asked the same
    const { HeavyFold, checkHeavy } = fw.ground.tally;
    const lib = new HeavyFold(3);
    lib.push(visits);
    assert.equal(Buffer.from(lib.bytes()).toString(), text, "the library's fold is not these fields");
    assert.equal(lib.digest(), sha(text));
    const forged = HeavyFold.read(Buffer.from(text.replace("sparrow\ncount 1\n4\n", "sparrow\ncount 1\n7\n")));
    assert.ok(checkHeavy(visits, lib) && !checkHeavy(visits, forged));
    for (const v of [lib, forged]) v.free();
  }

  // ---- whole numbers of any size under a budget of limbs: the orders in which runners cross a line
  const bitsOf = (x) => (x < 0n ? -x : x).toString(2).length - (x === 0n ? 1 : 0);
  const limbsOf = (x) => Math.max(1, Math.ceil(bitsOf(x) / 64));
  const limbBytes = (x) => { const m = x < 0n ? -x : x, b = Buffer.alloc(8 * limbsOf(x)); for (let i = 0; i < limbsOf(x); i++) b.writeBigUInt64LE((m >> BigInt(64 * i)) & ((1n << 64n) - 1n), 8 * i); return b; };
  // a head line padded with spaces so that it and its line feed fill a multiple of 8 bytes
  const head = (words) => Buffer.from(words + " ".repeat((8 - ((words.length + 1) % 8)) % 8) + "\n");
  const sign = (x) => (x < 0n ? "-" : x === 0n ? "0" : "+");
  {
    const src = read("examples/js/wide-integer.mjs"), out = printed("wide-integer");
    assert.ok(src.includes("for (let n = 1; n <= 40; n++)") && src.includes("divideDigits([5n, 6n, 0n, 3n], [3n, 0n, 1n], 4)"), "the program's runners and long division are not where this test reads them");
    const fact = [1n];
    for (let n = 1n; n <= 40n; n++) fact.push(fact.at(-1) * n);
    const whole = fact[40];
    let line = 0;
    assert.equal(out[line++], `40 runners: ${whole} orders`, "wide-integer: 40! is not this");
    assert.equal(out[line++], `  ${`${whole}`.length} digits in ${limbsOf(whole)} limbs of 64 bits, ${bitsOf(whole)} bits`, "wide-integer: 40!'s size is not this");
    // an i128 holds 127 bits and a sign
    assert.ok(bitsOf(fact[33]) <= 127 && bitsOf(fact[34]) > 127);
    assert.equal(out[line++], `33 runners: ${bitsOf(fact[33])} bits; 34 runners: ${bitsOf(fact[34])} bits`, "wide-integer: 33! and 34! are not these sizes");
    assert.ok(limbsOf(fact[34]) === 2 && limbsOf(fact[35]) > 2, "34! does not fit two limbs, or 35! does");
    assert.equal(out[line++], `under 2 limbs: 34 runners, ${limbsOf(fact[34])} limbs`);
    assert.equal(out[line++], `  a 35th runner: ${spent(2)}`, "wide-integer: the 35th runner is not refused so");
    assert.equal(out[line++], `the orders of 40 over 38's: ${whole / fact[38]}, remainder ${whole % fact[38]}`, "wide-integer: 40!/38! is not this");
    const shared = gcd(whole, 1n << 160n);
    assert.equal(out[line++], `shared with 2^160: ${shared}, which is 2^${bitsOf(shared) - 1}`, "wide-integer: the power of two shared is not this");
    // Euclidean: the remainder never negative
    const [q, r] = [-1n, 15n];
    assert.ok(q * 60n + r === -45n && r >= 0n && r < 60n);
    assert.equal(out[line++], `-45 minutes by 60: hour ${q}, minute ${r}`, "wide-integer: the division is not Euclidean");
    // the checker's multiplication and add, and the remainder's range: 0 · 60 − 45 is −45, its remainder below 0
    assert.ok(0n * 60n - 45n === -45n);
    assert.equal(out[line++], "  checked: hour -1, minute 15 true; hour 0, minute -45 false");
    // long division by hand in base 16, digits least significant first: scale by f = ⌊b / (v_top + 1)⌋, estimate each
    // digit from the window's top two digits over the divisor's top one, lower it while it is not a digit or passes
    // the window's top three against the divisor's top two, and add the divisor back where the window goes below zero
    const digits = (d) => d.reduce((a, x, i) => a + (x << BigInt(4 * i)), 0n);
    const byHand = (u, v) => {
      const b = 16n, n = v.length, m = u.length - n, f = b / (v[n - 1] + 1n);
      const of = (x, k) => Array.from({ length: k }, (_, i) => (x >> BigInt(4 * i)) & 15n);
      const un = of(digits(u) * f, u.length + 1), vn = of(digits(v) * f, n), V = digits(vn);
      const quotient = [];
      let corrections = 0, addBacks = 0;
      for (let j = m; j >= 0; j--) {
        const t = un[j + n] * b + un[j + n - 1];
        let qh = t / vn[n - 1], rh = t % vn[n - 1];
        while (qh >= b || qh * vn[n - 2] > rh * b + un[j + n - 2]) { qh--; rh += vn[n - 1]; corrections++; if (rh >= b) break; }
        let w = digits(un.slice(j, j + n + 1)) - qh * V;
        if (w < 0n) { qh--; w += V; addBacks++; }
        of(w, n + 1).forEach((x, i) => { un[j + i] = x; });
        quotient[j] = qh;
      }
      const top = (d) => { const l = [...d]; while (l.length && l.at(-1) === 0n) l.pop(); return l; };
      return { quotient: top(quotient), remainder: top(of(digits(un.slice(0, n)) / f, n)), corrections, addBacks };
    };
    const hand = byHand([5n, 6n, 0n, 3n], [3n, 0n, 1n]);
    assert.ok(digits(hand.quotient) === 12389n / 259n && digits(hand.remainder) === 12389n % 259n, "the hand division is not 12389 by 259");
    assert.equal(out[line++], `12389 by 259 in base 16: ${hand.quotient.join(" ")}, remainder ${hand.remainder.join(" ")}`, "wide-integer: the hand division's digits are not these");
    assert.equal(out[line++], `  ${hand.corrections} correction, ${hand.addBacks} add-back`, "wide-integer: the hand division's steps are not these");
    assert.equal(out[line++], `  in limbs of 64 bits: ${12389n / 259n}, remainder ${12389n % 259n}`);
    // §6.48's bytes: the line, its sign and its limbs, then each limb little-endian
    const data = Buffer.concat([head(`wide integer ${sign(whole)} ${limbsOf(whole)}`), limbBytes(whole)]);
    assert.equal(out[line++], `${data.length} bytes, digest ${sha(data).slice(0, 16)}`, "wide-integer: 40!'s bytes or digest are not these");
    assert.equal(out[line++], "  read back the same: true");
    assert.equal(out[line++], `  read under 2 limbs: ${spent(2)}`, "wide-integer: 40! is not refused under two limbs");
    // the three lines after these, the root of 0.9.19, are held by its own test
    assert.equal(out.length, line + 3, "wide-integer: the program prints a line this test, or the test of 0.9.19, does not hold");
    // the library, asked the same
    const { WideInteger, divideDigits } = fw.ground.wide;
    const lib = new WideInteger(whole, 64), d = divideDigits([5n, 6n, 0n, 3n], [3n, 0n, 1n], 4);
    assert.deepEqual(Buffer.from(lib.bytes()), data, "the library's bytes are not these");
    assert.equal(lib.digest(), sha(data));
    assert.deepEqual([[...d.quotient], [...d.remainder], d.corrections, d.addBacks], [hand.quotient, hand.remainder, hand.corrections, hand.addBacks]);
    for (const v of [lib, d]) v.free();
  }

  // ---- fractions of two wide whole numbers under the same budget: a string of lamps in series
  {
    const src = read("examples/js/wide-rational.mjs"), out = printed("wide-rational");
    assert.ok(src.includes('WideRational.parse("0.98", 64)') && src.includes('WideRational.parse("0.96", 64)'), "the program's chances are not where this test reads them");
    const lamp = Q(98, 100), pow = (x, n) => Array.from({ length: n }).reduce((a) => mul(a, x), Q(1));
    const lit = pow(lamp, 40), [top, bottom] = lit;
    let line = 0;
    assert.equal(out[line++], `a lamp lights with a chance of ${str(lamp)}`);
    assert.equal(out[line++], `all 40 lit: a chance of ${`${top}`.length} digits over ${`${bottom}`.length}, ${bitsOf(top)} and ${bitsOf(bottom)} bits`, "wide-rational: the chance's size is not this");
    const places = (top * 10n ** 6n) / bottom;
    assert.ok(places >= 100000n);
    assert.equal(out[line++], `  its first six places: 0.${places}`, "wide-rational: the first six places are not these");
    assert.ok(top > (1n << 127n) - 1n, "the chance fits a Rational");
    assert.equal(out[line++], "  as a Rational: Overflow: narrowing a wide rational would overflow");
    // 22 lamps fit two limbs a part, and the 23rd does not
    const at22 = pow(lamp, 22), at23 = pow(lamp, 23);
    assert.ok(Math.max(...at22.map(limbsOf)) === 2 && Math.max(...at23.map(limbsOf)) > 2, "22 lamps do not fit two limbs, or 23 do");
    assert.equal(out[line++], `under 2 limbs: 22 lamps, ${limbsOf(at22[1])} limbs`);
    assert.equal(out[line++], `  a 23rd lamp: ${spent(2)}`, "wide-rational: the 23rd lamp is not refused so");
    assert.equal(out[line++], `40 at 0.98 likelier lit than 20 at 0.96: ${cmp(lit, pow(Q(96, 100), 20)) > 0}`, "wide-rational: the comparison is not this");
    assert.equal(out[line++], `the 40th lamp's share: ${str(div(lit, pow(lamp, 39)))}`);
    // the checker multiplies: p/q is n/d exactly when p·d = n·q
    const checks = (p, q) => p * bottom === top * q;
    assert.equal(out[line++], `checked as 98^40 over 100^40: ${checks(98n ** 40n, 100n ** 40n)}; over 100^39: ${checks(98n ** 40n, 100n ** 39n)}`, "wide-rational: the checker does not say this");
    const data = Buffer.concat([head(`wide rational ${sign(top)} ${limbsOf(top)} ${limbsOf(bottom)}`), limbBytes(top), limbBytes(bottom)]);
    assert.equal(out[line++], `${data.length} bytes, digest ${sha(data).slice(0, 16)}`, "wide-rational: the chance's bytes or digest are not these");
    assert.equal(out[line++], "  read back the same: true");
    assert.ok(limbsOf(top) > 3);
    assert.equal(out[line++], `  read under 3 limbs: ${spent(3)}`, "wide-rational: the chance is not refused under three limbs");
    // the three lines after these, the nearest float of 0.9.19, are held by its own test
    assert.equal(out.length, line + 3, "wide-rational: the program prints a line this test, or the test of 0.9.19, does not hold");
    // the library, asked the same
    const { WideRational } = fw.ground.wide;
    const lib = new WideRational(top, bottom, 64);
    assert.deepEqual(Buffer.from(lib.bytes()), data, "the library's bytes are not these");
    assert.equal(lib.digest(), sha(data));
    lib.free();
  }

  // ---- words and sentences as offsets that tile the text: a page of a garden diary
  const u64 = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
  const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
  // §6.49's bytes: the line token-spans 1, the unit, the length and the count, then each piece's end and label
  const spanBytes = (length, pieces, unit = 0) => Buffer.concat([Buffer.from("token-spans 1\n"), Buffer.from([unit]), u64(length), u64(pieces.length), ...pieces.flatMap(([, e, l]) => [u64(e), u32(l)])]);
  // pieces that tile a text: the tokens found, and a gap between each two that do not meet
  const tile = (length, tokens) => { const p = []; let at = 0; for (const [s, e, l] of tokens) { if (s > at) p.push([at, s, 0]); p.push([s, e, l]); at = e; } if (at < length) p.push([at, length, 0]); return p; };
  {
    const src = read("examples/js/token-span.mjs"), out = printed("token-span");
    const page = [...((src.match(/const page =\n([\s\S]*?);\n/) || [, ""])[1]).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`)).join("");
    assert.ok(page.startsWith("Frost came early") && src.includes("abbreviations mr") && src.includes("joiners . ,"), "the program's page and splitter are not where this test reads them");
    const bytes = Buffer.from(page), at = (i) => Buffer.byteLength(page.slice(0, i));
    // a word starts with a letter and runs on through letters, with an apostrophe between two; a number starts with a
    // digit, with a full stop or a comma between two digits; everything else lies in a gap
    const tokens = [...page.matchAll(/\p{Alphabetic}+(?:'\p{Alphabetic}+)*|\p{N}+(?:[.,]\p{N}+)*/gu)].map((m) => [at(m.index), at(m.index + m[0].length), /\p{N}/u.test(m[0][0]) ? 2 : 1]);
    const pieces = tile(bytes.length, tokens), count = (l) => pieces.filter((p) => p[2] === l).length;
    // the sentences: a paragraph ends at a blank line, and a sentence after a full stop that does not end the
    // abbreviation mr, each from its first character that is not white space
    const sentences = [];
    page.split("\n\n").forEach((para, k, all) => {
      const base = all.slice(0, k).reduce((a, p) => a + p.length + 2, 0);
      for (const m of para.matchAll(/\S(?:[^]*?)(?<!\bMr)\.(?=\s|$)/g)) sentences.push([at(base + m.index), at(base + m.index + m[0].length), k + 1]);
    });
    const said = tile(bytes.length, sentences), text = ([s, e]) => bytes.subarray(s, e).toString();
    let line = 0;
    assert.equal(out[line++], `${pieces.length} pieces: ${count(1)} words, ${count(2)} number, ${count(0)} gaps`, "token-span: the words are not these pieces");
    assert.equal(out[line++], `${sentences.length} sentences, in paragraphs ${sentences.map((s) => s[2]).join(" ")}`, "token-span: the sentences are not these");
    const frosts = pieces.flatMap((p, i) => (text(p).toLowerCase() === "frost" ? [i] : []));
    for (const i of frosts) {
      const [s, e] = pieces[i], k = sentences.findIndex(([a, b]) => a <= s && s < b);
      assert.equal(out[line++], `frost at bytes ${s} to ${e}: sentence ${k + 1}, paragraph ${sentences[k][2]}`, "token-span: a frost is not where this says");
    }
    const sixty = sentences.find(([a, b]) => a <= 60 && 60 < b);
    assert.equal(out[line++], `the sentence of byte 60: ${text(sixty).replace("\n", " ")}`, "token-span: the sentence of byte 60 is not this");
    // an offset in bytes, in scalar values and in UTF-16 units: the characters and the code units before it
    const before = (b) => bytes.subarray(0, b).toString();
    const last = pieces[frosts.at(-1)], scalar = (b) => [...before(b)].length, utf16 = (b) => before(b).length;
    assert.equal(out[line++], `the last frost: bytes ${last[0]} to ${last[1]}, scalar values ${scalar(last[0])} to ${scalar(last[1])}`, "token-span: the last frost's scalar values are not these");
    assert.equal(out[line++], `  UTF-16 units ${utf16(last[0])} to ${utf16(last[1])}`, "token-span: the last frost's UTF-16 units are not these");
    const marked = pieces.map((p, i) => (frosts.includes(i) ? `[${text(p)}]` : text(p))).join("");
    const lines = ["marked:", ...marked.split("\n").filter((l) => l)];
    assert.deepEqual(out.slice(line, line + lines.length), lines, "token-span: the page is not marked so");
    line += lines.length;
    const data = spanBytes(bytes.length, pieces);
    assert.equal(out[line++], `${data.length} bytes, digest ${sha(data).slice(0, 16)}`, "token-span: the words' bytes or digest are not these");
    assert.equal(out[line++], "  read back the same: true");
    // a token is a word exactly when it starts with a letter: the number 3, labelled a word, is not one
    assert.ok(pieces.some(([s, , l]) => l === 2 && /\p{N}/u.test(String.fromCodePoint(bytes[s]))));
    assert.equal(out[line++], "checked: true; the number 3 labelled a word: false", "token-span: the checker does not say this");
    assert.equal(out.length, line, "token-span: the program prints a line this test does not hold");
    // the library, asked the same
    const { Splitter } = fw.ground.lex, { words, sentences: libSentences } = fw.ground.token;
    const spl = (src.match(/Splitter\.read\(\n\s*("(?:[^"\\]|\\.)*") \+\n\s*("(?:[^"\\]|\\.)*"),\n\s*\)/) || []).slice(1).map((t) => JSON.parse(t)).join("");
    assert.ok(spl.startsWith("splitter\n"), "the program's splitter is not where this test reads it");
    const splitter = Splitter.read(spl), w = words(splitter, page), z = libSentences(splitter, page);
    assert.deepEqual(Buffer.from(w.bytes()), data, "the library's words are not these bytes");
    assert.deepEqual(Buffer.from(z.bytes()), spanBytes(bytes.length, said), "the library's sentences are not these bytes");
    for (const v of [splitter, w, z]) v.free();
  }

  // ---- an identifier cut into words by a delivered rule table: one name written five ways
  {
    const src = read("examples/js/token-names.mjs"), out = printed("token-names");
    const table = (src.match(/const rules = NameRules\.read\(("[^"\n]+")\);/) || [, '""'])[1], other = (src.match(/const plain = NameRules\.read\(("[^"\n]+")\);/) || [, '""'])[1];
    const ways = list(src, "ways"), header = (src.match(/const header = "([^"]+)";/) || [])[1];
    assert.ok(ways?.length === 5 && header && JSON.parse(table).startsWith("names\n"), "the program's tables and names are not where this test reads them");
    // a table: its separators, and its cuts in rank order, each LEFT|RIGHT of class letters
    const parse = (t) => { const [, s, c] = JSON.parse(t).split("\n").map((l) => l.trim().split(/\s+/).slice(1)); return { text: JSON.parse(t), seps: s, cuts: c.map((x) => x.split("|")) }; };
    const rules = parse(table), plain = parse(other);
    // the classes as the standard library decides them: a letter, upper-case, lower-case, a digit, any character
    const cls = { a: (c) => /\p{Alphabetic}/u.test(c) && !/\p{N}/u.test(c), U: (c) => /\p{Uppercase}/u.test(c), l: (c) => /\p{Lowercase}/u.test(c), 9: (c) => /\p{N}/u.test(c), x: () => true };
    // a stretch of separators is a gap; in a run, a rule holds between two characters when the ones before and after,
    // as many as it names, lie in the run and are of its classes; a word begins at the first rule that holds
    const holds = (r, ch, i, j, b) => r.cuts.findIndex(([L, R]) => b - L.length >= i && b + R.length <= j && [...L].every((c, t) => cls[c](ch[b - L.length + t])) && [...R].every((c, t) => cls[c](ch[b + t])));
    const cut = (r, text) => {
      const ch = [...text], off = [0], out = [];
      for (const c of ch) off.push(off.at(-1) + Buffer.byteLength(c));
      for (let i = 0; i < ch.length;) {
        const sep = r.seps.includes(ch[i]);
        let j = i;
        while (j < ch.length && r.seps.includes(ch[j]) === sep) j++;
        if (sep) out.push([off[i], off[j], 0]);
        else {
          let s = i, label = 1;
          for (let b = i + 1; b < j; b++) { const k = holds(r, ch, i, j, b); if (k >= 0) { out.push([off[s], off[b], label]); [s, label] = [b, 2 + k]; } }
          out.push([off[s], off[j], label]);
        }
        i = j;
      }
      return out;
    };
    const wordsOf = (text, pieces) => pieces.filter((p) => p[2]).map(([s, e]) => Buffer.from(text).subarray(s, e).toString().toLowerCase());
    let line = 0;
    assert.equal(out[line++], `separators ${rules.seps.join(" ")}; cuts in rank order ${rules.cuts.map((c) => c.join("|")).join(" ")}`);
    assert.equal(out[line++], "one name written five ways:");
    for (const w of ways) assert.equal(out[line++], `  ${w}: ${wordsOf(w, cut(rules, w)).join(" ")}`, `token-names: ${w} is not cut so`);
    assert.equal(new Set(ways.map((w) => wordsOf(w, cut(rules, w)).join(" "))).size, 1, "the five ways do not give one list of words");
    const found = cut(rules, header);
    const began = ([, , l]) => (l === 1 ? "at the start" : `by ${rules.cuts[l - 2].join("|")}`);
    assert.equal(out[line++], `${header}: ${found.map((p) => `${header.slice(p[0], p[1])} ${began(p)}`).join(", ")}`, "token-names: the identifier is not cut so");
    assert.equal(out[line++], `  without the digit rules: ${wordsOf(header, cut(plain, header)).join(" ")}`, "token-names: the other table does not cut it so");
    // the table's one form: three lines, one space between words, no final line feed; its digest is that text's
    const canonical = ["names", `separators ${rules.seps.join(" ")}`, `cuts ${rules.cuts.map((c) => c.join("|")).join(" ")}`].join("\n");
    assert.equal(canonical, rules.text, "the program's table is not written in its one form");
    assert.equal(out[line++], `the table written loosely: the same text true, digest ${sha(canonical).slice(0, 16)}`, "token-names: the table's digest is not this");
    // the first cut a byte on: a rule then holds inside the first token
    const first = found[0][1], ch = [...header];
    assert.ok(holds(rules, ch, 0, ch.length, first) === 0 && first + 1 < found[1][1], "the first cut is not one of l|U");
    assert.equal(out[line++], "checked: true; the first cut a byte on: false", "token-names: the checker does not say this");
    const shorter = "parseHTTP";
    assert.deepEqual(out.slice(line, line + 2), [`the pieces of ${header} given for ${shorter}:`, `  ${refused("an identifier's words", `the tokens cover ${Buffer.byteLength(header)} bytes and the text has ${Buffer.byteLength(shorter)}`)}`], "token-names: another name's pieces are not refused so");
    line += 2;
    assert.equal(out.length, line, "token-names: the program prints a line this test does not hold");
    // the library, asked the same
    const { NameRules, name } = fw.ground.token;
    const lib = NameRules.read(rules.text), got = name(lib, header);
    assert.deepEqual(got.pieces().map((p) => [p.start, p.end, p.label]), found, "the library's pieces are not these");
    assert.equal(lib.digest(), sha(canonical));
    assert.deepEqual(Buffer.from(got.bytes()), spanBytes(Buffer.byteLength(header), found));
    for (const v of [lib, got]) v.free();
  }

  // ---- claims over statements and linear comparisons, one text and one normal form: a school trip's rules
  {
    const src = read("examples/js/logic-formula.mjs"), out = printed("logic-formula");
    const lines = [...((src.match(/const loose = \[\n([\s\S]*?)\n\]\.join\("\\n"\) \+ "\\n";/) || [, ""])[1]).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
    const [names, numbers] = JSON.parse((src.match(/const \[names, numbers\] = (\[\[[^\n]+\]\]);/) || [, "[[],[]]"])[1]);
    assert.ok(lines.length === 8 && names.length === 4 && numbers.length === 2, "the program's rules are not where this test reads them");
    // the tokens of a line: names, numbers, the relations, signs and the colon; written again one space apart, the
    // colon against the claim's name
    const tokensOf = (l) => l.match(/<=|>=|!=|[<>=+\-:()]|[0-9]+(?:\/[0-9]+|\.[0-9]+)?|[^\s<>=!+\-:().,*/]+/g) || [];
    const canonical = lines.filter((l) => l.trim()).map((l) => { const t = tokensOf(l); return t[1] === ":" ? `${t[0]}: ${t.slice(2).join(" ")}` : t.join(" "); }).join("\n") + "\n";
    assert.ok(!/[()]/.test(canonical), "a parenthesis this test does not read");
    const claims = canonical.trimEnd().split("\n").filter((l) => l.includes(":")).map((l) => tokensOf(l));
    // a linear side as its terms: a coefficient and a number's place, or a constant; a comparison is two sides and a
    // relation; a claim is a comparison, or a statement that implies one
    const side = (t) => { const terms = []; let s = 1n; for (let i = 0; i < t.length; i++) { if (t[i] === "+" || t[i] === "-") { s = t[i] === "-" ? -1n : 1n; continue; } const c = /^[0-9]/.test(t[i]) ? BigInt(t[i]) : 1n; const name = /^[0-9]/.test(t[i]) ? (numbers.includes(t[i + 1]) ? t[++i] : null) : t[i]; terms.push([s * c, name]); s = 1n; } return terms; };
    const RELS = ["<=", "<", ">=", ">", "=", "!="];
    const compare = (t) => { const k = t.findIndex((x) => RELS.includes(x)); return { left: side(t.slice(0, k)), rel: t[k], right: side(t.slice(k + 1)) }; };
    const parsed = claims.map((t) => { const body = t.slice(2), k = body.indexOf("implies"); return k < 0 ? { name: t[0], cmp: compare(body) } : { name: t[0], stmt: body[0], cmp: compare(body.slice(k + 1)) }; });
    assert.ok(parsed.every((c) => !c.stmt || (c.stmt === "coach" && claims.find((t) => t[0] === c.name).indexOf("implies") === 3)), "a claim this test does not read");
    const sum = (terms, x) => terms.reduce((a, [c, n]) => a + c * (n ? x[numbers.indexOf(n)] : 1n), 0n);
    const holds = { "<=": (a, b) => a <= b, "<": (a, b) => a < b, ">=": (a, b) => a >= b, ">": (a, b) => a > b, "=": (a, b) => a === b, "!=": (a, b) => a !== b };
    const answer = (c, coach, x) => (c.stmt && !coach) || holds[c.cmp.rel](sum(c.cmp.left, x), sum(c.cmp.right, x));
    let line = 0;
    const shown = ["the rules in their one form:", ...canonical.trimEnd().split("\n").map((l) => `  ${l}`)];
    assert.deepEqual(out.slice(line, line + shown.length), shown, "logic-formula: the rules' one form is not this");
    line += shown.length;
    assert.equal(out[line++], `digest ${sha(canonical).slice(0, 16)}, the loose text's the same: true`, "logic-formula: the digest is not of the one form");
    for (const coach of [true, false]) assert.equal(out[line++], `coach ${coach}, 30 pupils at 350: ${parsed.map((c) => `${c.name} ${answer(c, coach, [30n, 350n])}`).join(", ")}`, "logic-formula: the answers at 30 pupils are not these");
    // §6.50: a the coefficients on the left less those on the right, β the constants on the right less those on the
    // left, made whole with no common divisor, and turned so that the first coefficient that is not 0 is above 0
    const rowOf = (c) => {
      let a = numbers.map((n) => [...c.left, ...c.right.map(([k, m]) => [-k, m])].filter(([, m]) => m === n).reduce((s, [k]) => s + k, 0n));
      let beta = [...c.right, ...c.left.map(([k, m]) => [-k, m])].filter(([, m]) => !m).reduce((s, [k]) => s + k, 0n);
      const g = a.reduce((x, y) => gcd(x, y), 0n) || 1n;
      [a, beta] = [a.map((x) => x / g), beta];
      assert.equal(beta % g, 0n, "a row this test does not scale");
      beta /= g;
      let rel = c.rel;
      if (a.find((x) => x !== 0n) < 0n) { a = a.map((x) => -x); beta = -beta; rel = { "<=": ">=", "<": ">", ">=": "<=", ">": "<", "=": "=", "!=": "!=" }[rel]; }
      return { a, beta, rel };
    };
    // the base rows in order of first meeting, le before lt; then a literal for each comparison
    const base = [], key = (a, beta, strict) => `${a.join(",")}|${beta}|${strict}`;
    const place = (a, beta, strict) => { let i = base.findIndex((r) => key(r.a, r.beta, r.strict) === key(a, beta, strict)); if (i < 0) i = base.push({ a, beta, strict }) - 1; return 1 + 1 + i; };
    const statements = 1, defs = [], clauses = [];
    const literalOf = (c) => {
      const { a, beta, rel } = rowOf(c);
      const rows = { "<=": [false], "<": [true], ">": [false], ">=": [true], "=": [false, true], "!=": [true, false] }[rel].map((s) => place(a, beta, s));
      return { rel, rows };
    };
    const metered = parsed.map((c) => literalOf(c.cmp));
    const tops = parsed.map((c, i) => {
      const { rel, rows } = metered[i];
      let lit = { "<=": rows[0], "<": rows[0], ">": -rows[0], ">=": -rows[0] }[rel];
      if (rel === "=") { const d = statements + base.length + defs.push("=") ; clauses.push([-d, rows[0]], [-d, -rows[1]], [d, -rows[0], rows[1]]); lit = d; }
      if (c.stmt) { const p = 1, d = statements + base.length + defs.push("implies"); clauses.push([-d, -p, lit], [d, p], [d, -lit]); lit = d; }
      return lit;
    });
    const written = ({ a, beta, strict }) => { let t = ""; a.forEach((c, i) => { if (!c) return; const m = c < 0n ? -c : c, term = m === 1n ? numbers[i] : `${m} ${numbers[i]}`; t += c < 0n ? (t ? ` - ${term}` : `-${term}`) : t ? ` + ${term}` : term; }); return `${t} ${strict ? "<" : "<="} ${beta}`; };
    const last = statements + base.length;
    assert.equal(out[line++], `${base.length} base rows, variables ${statements + 1} to ${last}:`, "logic-formula: the base rows are not these");
    for (const [i, r] of base.entries()) assert.equal(out[line++], `  ${statements + 1 + i}: ${written(r)}`, "logic-formula: a base row is not this");
    assert.equal(out[line++], `${defs.length} definitions, ${clauses.length} clauses; the claims' literals ${tops.join(" ")}`, "logic-formula: the definitions or the literals are not these");
    for (const [i, top] of tops.entries()) if (Math.abs(top) > last) assert.equal(out[line++], `  ${names[i]}, ${top}: ${clauses.filter((c) => c.includes(top) || c.includes(-top)).map((c) => `[${c.join(" ")}]`).join(" ")}`, "logic-formula: a definition's clauses are not these");
    // the rows that literals say: +v the row, −v the row that holds where it does not; then the answer, each checked:
    // multipliers none below 0 whose rows cancel and leave 0 <= t with t below 0, or a point that meets every row
    const rowsOf = (lits) => lits.map((l) => { const r = base[Math.abs(l) - 1 - statements]; return l > 0 ? [r.a.map((x) => Q(x)), Q(r.beta), r.strict] : [r.a.map((x) => Q(-x)), Q(-r.beta), !r.strict]; });
    for (const [coach, chosen] of [[true, [2, -3, 4, 5, -6]], [false, [2, -3, 5, -6]]]) {
      // the literals: size's and floor's, budget's row where the coach is hired, and price's two
      assert.deepEqual(chosen, [tops[0], tops[1], ...(coach ? [clauses[0][2]] : []), clauses[3][1], clauses[4][1]], "the literals asked are not read off the clauses so");
      const rows = rowsOf(chosen), got = out[line++];
      const point = got.match(new RegExp(`^coach ${coach}: a point, (\\S+) pupils at (\\S+)$`)), none = got.match(new RegExp(`^coach ${coach}: none, y = \\(([^)]*)\\), so 0 <= (\\S+)$`));
      if (point) {
        const x = point.slice(1, 3).map((v) => Q(...v.split("/")));
        for (const [a, b, strict] of rows) { const v = a.reduce((s, c, i) => add(s, mul(c, x[i])), Q(0)); assert.ok(strict ? cmp(v, b) < 0 : cmp(v, b) <= 0, `logic-formula: the point does not meet a row with the coach ${coach}`); }
        assert.ok(!coach, "logic-formula: a point is found with the coach");
      } else {
        assert.ok(none, `logic-formula: the answer with the coach ${coach} is neither a point nor multipliers`);
        const y = none[1].split(", ").map((v) => Q(...v.split("/"))), t = rows.reduce((s, [, b], r) => add(s, mul(y[r], b)), Q(0));
        assert.ok(y.every((v) => cmp(v, Q(0)) >= 0) && numbers.every((_, j) => cmp(rows.reduce((s, [a], r) => add(s, mul(y[r], a[j])), Q(0)), Q(0)) === 0), "logic-formula: the multipliers do not cancel the rows");
        assert.ok(cmp(t, Q(0)) < 0 && none[2] === str(t), "logic-formula: the multipliers do not leave a number below 0");
        assert.ok(coach, "logic-formula: the rows without the coach are refuted");
      }
    }
    // one unreadable line refuses the whole text: a word where a number stands, a declaration after a claim, and so a
    // name that line would have declared
    const bad = JSON.parse((src.match(/const bad = ("[^"\n]+");/) || [, '""'])[1]).split("\n");
    assert.ok(bad[1] === "size: pupils <= forty" && bad[2] === "real cost" && bad[3].startsWith("price: cost"), "the program's unreadable text is not where this test reads it");
    assert.deepEqual(out.slice(line, line + 4), ["a text with a word for a number:", "  line 2: forty is not declared", "  line 3: a declaration after a claim", "  line 4: cost is not declared"], "logic-formula: the unreadable lines are not named so");
    line += 4;
    assert.equal(out.length, line, "logic-formula: the program prints a line this test does not hold");
    // the library, asked the same
    const { canonical: libCanonical, clauses: libClauses, digest, value } = fw.ground.logic;
    const loose = lines.join("\n") + "\n";
    assert.equal(libCanonical(loose), canonical, "the library's one form is not this");
    assert.equal(digest(loose), sha(canonical));
    const [s, rows, d, found, t] = libClauses(loose);
    assert.deepEqual([s, rows.map(([a, b, strict]) => [a, b, strict]), d, found, t], [statements, base.map((r) => [r.a.map(String), String(r.beta), r.strict]), defs.length, clauses, tops]);
    assert.deepEqual(value(loose, [true], [30, 350]), parsed.map((c) => answer(c, true, [30n, 350n])));
  }

  // ---- what follows from if-then rules over atoms: what a kitchen can make tonight
  {
    const src = read("examples/js/infer-horn.mjs"), out = printed("infer-horn");
    const names = [...list(src, "names"), ...JSON.parse(`[${(src.match(/names\.push\(([^)\n]+)\);/) || [, ""])[1]}]`)];
    const given = [...((src.match(/const given = \[\n([\s\S]*?)\n\];/) || [, ""])[1]).matchAll(/rule\(([^)]*)\)/g)].map((m) => JSON.parse(`[${m[1]}]`)).map(([h, ...b]) => [b.map((x) => names.indexOf(x)), names.indexOf(h)]);
    assert.ok(names.length === 10 && given.length === 11 && given.at(-1)[1] === names.indexOf("toast"), "the program's atoms and rules are not where this test reads them");
    const at = (n) => names.indexOf(n), A = names.length;
    // §6.51's one form: each body ascending without repeats, the rules ascending by head and then body, without repeats
    const order = (x, y) => x[1] - y[1] || x[0].reduce((d, v, i) => d || (i < y[0].length ? v - y[0][i] : 1), 0) || x[0].length - y[0].length;
    const form = (rules) => { const seen = new Set(); return rules.map(([b, h]) => [[...new Set(b)].sort((p, q) => p - q), h]).sort(order).filter((r) => { const k = JSON.stringify(r); return !seen.has(k) && seen.add(k); }); };
    // the rounds: round n holds each head whose body is in the rounds before; an atom's stage is its first round, its
    // reason the least rule giving it there, every body atom of a smaller stage
    const close = (rules) => {
      const stage = Array(A).fill(0), reason = Array(A).fill(-1);
      for (let n = 1; ; n++) {
        const fired = rules.flatMap(([b, h], r) => (!stage[h] && b.every((x) => stage[x] && stage[x] < n) ? [[h, r]] : []));
        if (!fired.length) break;
        for (const [h, r] of fired) if (!stage[h] || reason[h] > r) [stage[h], reason[h]] = [n, reason[h] >= 0 && stage[h] === n ? Math.min(reason[h], r) : r];
      }
      return { stage, reason };
    };
    const rules = form(given), c = close(rules);
    const written = ([b, h]) => names[h] + (b.length ? ` from ${b.map((x) => names[x]).join(", ")}` : "");
    let line = 0;
    assert.deepEqual(form([...given].reverse()), rules, "the rules in reverse are another form");
    assert.equal(out[line++], `${given.length} rules handed in, ${rules.length} in one form; in reverse the same: true`, "infer-horn: the rules' one form is not this size");
    for (const [i, r] of rules.entries()) assert.equal(out[line++], `  ${i}: ${written(r)}`, "infer-horn: a rule of the one form is not this");
    const follows = names.map((_, a) => a).filter((a) => c.stage[a]);
    assert.deepEqual(out.slice(line, line + 2), ["what follows, each at its stage by its reason:", `  ${follows.map((a) => `${names[a]} ${c.stage[a]} by ${c.reason[a]}`).join(", ")}`], "infer-horn: what follows is not this");
    line += 2;
    // what follows is closed under the rules, which is why nothing else follows
    assert.ok(rules.every(([b, h]) => !b.every((x) => c.stage[x]) || c.stage[h]), "what follows is not closed");
    assert.equal(out[line++], `what does not: ${names.filter((_, a) => !c.stage[a]).join(", ")}`);
    // a derivation: the reasons of the atom and of every atom reached through their bodies, by stage and then head
    const reached = new Set(), walk = (a) => { if (reached.has(a)) return; reached.add(a); for (const b of rules[c.reason[a]][0]) walk(b); };
    walk(at("toast"));
    const steps = [...reached].sort((x, y) => c.stage[x] - c.stage[y] || x - y).map((a) => c.reason[a]);
    assert.equal(out[line++], `toast is derived by the rules ${steps.join(" ")}`, "infer-horn: toast's derivation is not this");
    // the check's four tests, in order, the first failure named: the same universe, membership, well founded, and
    // closed and least
    const check = (rs, k) => {
      for (let a = 0; a < A; a++) {
        if (!k.stage[a]) continue;
        const r = rs[k.reason[a]];
        if (!r) return `membership: atom ${a}: its reason, rule ${k.reason[a]}, is not a rule`;
        if (r[1] !== a) return `membership: atom ${a}: its reason, rule ${k.reason[a]}, has the head ${r[1]}`;
        if (!r[0].every((x) => k.stage[x]) || 1 + Math.max(0, ...r[0].map((x) => k.stage[x])) !== k.stage[a]) return `well founded: atom ${a}: its stage ${k.stage[a]} is not one more than the largest stage in the body of its reason, rule ${k.reason[a]}`;
      }
      for (const [r, [b, h]] of rs.entries()) {
        if (!b.every((x) => k.stage[x])) continue;
        const n = 1 + Math.max(0, ...b.map((x) => k.stage[x]));
        if (!k.stage[h]) return `closed and least: rule ${r}, with the head ${h}: its body follows and its head does not`;
        if (k.stage[h] > n) return `closed and least: rule ${r}, with the head ${h}: it gives its head in round ${n}, before the head's stage ${k.stage[h]}`;
        if (k.stage[h] === n && k.reason[h] > r) return `closed and least: rule ${r}, with the head ${h}: it gives its head at its stage ${n} and is below the head's reason, rule ${k.reason[h]}`;
      }
      return "accepted";
    };
    const said = (why) => (why === "accepted" ? why : refused("infer::horn_check", why));
    assert.equal(out[line++], `checked: ${said(check(rules, c))}`, "infer-horn: the closure made is not accepted");
    const short = close(form(given.slice(0, -1)));
    assert.deepEqual(out.slice(line, line + 2), ["without the toast rule:", `  ${said(check(rules, short))}`], "infer-horn: the closure without the toast rule is not refused so");
    line += 2;
    // more rules lose no atom and raise no stage
    const more = close(form([...given, [[], at("eggs")]]));
    assert.ok(follows.every((a) => more.stage[a] && more.stage[a] <= c.stage[a]));
    assert.equal(out[line++], `with eggs bought: cake at stage ${more.stage[at("cake")]}; no atom lost, no stage raised: true`, "infer-horn: the eggs bought do not give this");
    // §6.51's bytes: a head line padded to a multiple of 8, then 4-byte numbers, little-endian
    const ruleBytes = Buffer.concat([head(`horn-rules ${A} ${rules.length} ${rules.reduce((s, [b]) => s + b.length, 0)}`), ...rules.flatMap(([b, h]) => [u32(h), u32(b.length), ...b.map(u32)])]);
    const closureBytes = Buffer.concat([head(`horn-closure ${A} ${follows.length}`), ...names.flatMap((_, a) => [u32(c.stage[a]), u32(c.stage[a] ? c.reason[a] : 0xffffffff)])]);
    assert.equal(out[line++], `rules ${ruleBytes.length} bytes, closure ${closureBytes.length}, read back the same: true`, "infer-horn: the bytes are not these sizes");
    assert.equal(out[line++], `  digests ${sha(ruleBytes).slice(0, 16)} and ${sha(closureBytes).slice(0, 16)}`, "infer-horn: the digests are not of these bytes");
    assert.equal(out[line++], `a body atom 10: ${refused("infer::HornRules::new", `rule 0: the body atom ${A} is not below the ${A} atoms`)}`, "infer-horn: an atom past the last is not refused so");
    assert.equal(out.length, line, "infer-horn: the program prints a line this test does not hold");
    // the library, asked the same
    const { HornRules, hornCheck, hornClosure } = fw.know.infer;
    const lib = new HornRules(A, given), k = hornClosure(lib), fewer = new HornRules(A, given.slice(0, -1)), s = hornClosure(fewer);
    assert.deepEqual(Buffer.from(lib.bytes()), ruleBytes, "the library's rules are not these bytes");
    assert.deepEqual(Buffer.from(k.bytes()), closureBytes, "the library's closure is not these bytes");
    assert.deepEqual([...k.derivation(lib, at("toast"))], steps);
    assert.throws(() => hornCheck(lib, s), { name: "OutsideDomain" });
    for (const v of [lib, k, fewer, s]) v.free();
  }

  // ---- the table of true against given classes: a recycling yard's sorter
  {
    const src = read("examples/js/score-confusion.mjs"), out = printed("score-confusion");
    const names = list(src, "names"), lab = (n) => (src.match(new RegExp(`const ${n} = labels\\("([^"]+)"\\);`)) || [, ""])[1].split(" ").map((w) => names.indexOf(w));
    const truth = lab("truth"), given = lab("given"), k = names.length;
    assert.ok(k === 5 && truth.length === 12 && given.length === 12 && !truth.includes(-1) && !given.includes(-1), "the program's classes and lists are not where this test reads them");
    const table = (t, g) => { const n = names.map(() => names.map(() => 0)); t.forEach((x, i) => n[x][g[i]]++); return n; };
    const day = table(truth, given), half = [table(truth.slice(0, 6), given.slice(0, 6)), table(truth.slice(6), given.slice(6))];
    // a table of a stream cut anywhere is the sum of its parts', cell by cell
    assert.ok(day.every((row, t) => row.every((n, g) => n === half[0][t][g] + half[1][t][g])));
    let line = 0;
    assert.equal(out[line++], "the morning merged with the afternoon is the day: true");
    const grid = ["true class, by the class given:", " ".repeat(9) + names.map((n) => n.padStart(8)).join(""), ...day.map((row, t) => `  ${names[t].padEnd(7)}${row.map((n) => String(n).padStart(8)).join("")}`)];
    assert.deepEqual(out.slice(line, line + grid.length), grid, "score-confusion: the table is not this");
    line += grid.length;
    const items = truth.length, agreed = day.reduce((s, row, c) => s + row[c], 0);
    const share = (n, d) => (d ? str(Q(n, d)) : "none");
    assert.equal(out[line++], `${items} items, ${agreed} agreed: pooled ${share(agreed, items)}`, "score-confusion: the agreement is not this");
    // §6.52: b the cell (c, c), g the rest of column c, t the rest of row c; precision b / (b + g), recall b / (b + t),
    // F1 2b / (2b + g + t), each none where its denominator is 0
    const counts = (c) => { const b = day[c][c]; return { b, g: day.reduce((s, row) => s + row[c], 0) - b, t: day[c].reduce((s, n) => s + n, 0) - b }; };
    const shares = (c) => { const { b, g, t } = counts(c); return { precision: [b, b + g], recall: [b, b + t], f1: [2 * b, 2 * b + g + t] }; };
    for (const [c, n] of names.entries()) { const s = shares(c); assert.equal(out[line++], `  ${n}: precision ${share(...s.precision)}, recall ${share(...s.recall)}, F1 ${share(...s.f1)}`, `score-confusion: ${n}'s shares are not these`); }
    // a mean both ways: over the classes where the share is defined, and over all with none as 0
    for (const label of ["precision", "F1"]) {
      const of = names.map((_, c) => shares(c)[label === "F1" ? "f1" : "precision"]).filter(([, d]) => d);
      const sum = of.reduce((s, [n, d]) => add(s, Q(n, d)), Q(0));
      const those = of.length ? str(div(sum, Q(of.length))) : "none", all = str(div(sum, Q(k)));
      assert.equal(out[line++], `mean ${label}, defined for ${of.length} of ${k}: over those ${those}, over all ${all}`, `score-confusion: the mean ${label} is not this`);
    }
    // §6.52's ledger fields: the classes, the items, and a cell for each count above 0, row by row
    const record = (n) => field("record", "score-confusion") + field("classes", `${k}`) + field("items", `${n.flat().reduce((a, b) => a + b, 0)}`)
      + n.flatMap((row, t) => row.flatMap((x, g) => (x ? [field("cell", `${t} ${g} ${x}`)] : []))).join("");
    const text = record(day);
    assert.equal(out[line++], `${Buffer.byteLength(text)} bytes, digest ${sha(text).slice(0, 16)}, read back the same: true`, "score-confusion: the table's bytes or digest are not these");
    // the lists swapped give the table turned about its diagonal, another table
    assert.notEqual(record(table(given, truth)), text);
    assert.equal(out[line++], "checked: true; with the two lists swapped: false", "score-confusion: the checker does not say this");
    assert.deepEqual(out.slice(line, line + 2), [`a sixth class: ${refused("a confusion table", `the class ${k} is not below the number of classes, ${k}`)}`, `  still ${items} items`], "score-confusion: the sixth class is not refused so");
    line += 2;
    assert.equal(out.length, line, "score-confusion: the program prints a line this test does not hold");
    // the library, asked the same
    const { checkConfusion, confusion } = fw.measure.score;
    const lib = confusion(truth, given, k);
    assert.equal(Buffer.from(lib.bytes()).toString(), text, "the library's table is not these fields");
    assert.equal(lib.digest(), sha(text));
    assert.ok(checkConfusion(truth, given, lib) && !checkConfusion(given, truth, lib));
    lib.free();
  }
});

// the three programs of 0.9.5, each held to its own claims apart from the library: a hamlet's parts found by closure,
// the edges a fold keeps in row order and the witness rooted at each part's least node, checked by §6.53's five tests;
// a run's quantiles by §6.54's table of the nine rules and an order statistic found by counting; and a share's limits as
// the grid points where a binomial tail, summed in BigInt, passes half of alpha. Then the library is asked the same
test("the three programs of 0.9.5 hold their own claims: each part, parent, quantile, place, weight and limit found again apart from the library, and every digest from bytes written here", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const spent = (budget) => `BudgetSpent: the budget of ${budget} evaluations is spent`;
  const list = (src, name) => JSON.parse((src.match(new RegExp(`const ${name} = (\\[[^\\n]+\\]);`)) || [, "null"])[1]);
  // a list written over several lines, a comma after its last item
  const lines = (src, name) => JSON.parse(((src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n\\]);`)) || [, "null"])[1]).replace(/,\s*\]$/, "]"));
  // exact fractions as pairs of BigInt in lowest terms, the denominator above 0
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const Q = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) [n, d] = [-n, -d]; const g = gcd(n, d) || 1n; return [n / g, d / g]; };
  const add = ([a, b], [c, d]) => Q(a * d + c * b, b * d), sub = ([a, b], [c, d]) => Q(a * d - c * b, b * d);
  const mul = ([a, b], [c, d]) => Q(a * c, b * d), div = ([a, b], [c, d]) => Q(a * d, b * c);
  const cmp = ([a, b], [c, d]) => (a * d < c * b ? -1 : a * d > c * b ? 1 : 0);
  const str = ([n, d]) => (d === 1n ? `${n}` : `${n}/${d}`);
  const floor = ([n, d]) => (n >= 0n ? n / d : -((-n + d - 1n) / d));
  // the bytes §6.53 and §6.54 write: a line filled with spaces to a length, then a line feed; whole numbers little-endian
  const line = (text, fill) => { let t = text; while ((t.length + 1) % fill) t += " "; return Buffer.from(`${t}\n`); };
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
  const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
  const i128 = (n) => { let u = BigInt.asUintN(128, n); const b = Buffer.alloc(16); for (let i = 0; i < 16; i++) { b[i] = Number(u & 0xffn); u >>= 8n; } return b; };
  const frac = ([n, d]) => Buffer.concat([i128(n), i128(d)]);

  // ---- connected parts, each with a witness the check reads: a hamlet after a night of snow
  {
    const src = read("examples/js/graph-components.mjs"), out = printed("graph-components");
    const places = list(src, "places"), cleared = lines(src, "cleared"), n = places.length, at = (p) => places.indexOf(p);
    assert.ok(n === 8 && cleared?.length === 7 && cleared.every(([u, v]) => at(u) >= 0 && at(v) >= 0), "the program's places and paths are not where this test reads them");
    const edges = cleared.map(([u, v]) => [at(u), at(v)]);
    // the parts by closure: each node's label falls to the least it meets, until nothing moves
    const closure = (es) => { const l = places.map((_, i) => i); for (let moved = true; moved;) { moved = false; for (const [u, v] of es) { const m = Math.min(l[u], l[v]); if (l[u] !== m || l[v] !== m) { l[u] = l[v] = m; moved = true; } } } return l; };
    // a fold keeps an edge exactly when its ends are not joined by the edges before it, whatever the rule that hangs one
    // tree under another; the witness roots each part's tree of kept edges at its least node
    const fold = (es) => { const kept = [], said = []; for (const [u, v] of es) { const joined = closure(kept)[u] === closure(kept)[v]; said.push(!joined); if (!joined) kept.push([u, v]); } return { kept, said }; };
    const witness = (kept) => {
      const labels = closure(kept), parents = places.map((_, i) => i), depths = places.map(() => 0);
      for (const root of new Set(labels)) {
        const seen = new Set([root]);
        for (let ring = [root], d = 1; ring.length; d++) ring = ring.flatMap((w) => kept.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([a, b]) => a === w && !seen.has(b)).map(([, b]) => { seen.add(b); parents[b] = w; depths[b] = d; return b; }));
      }
      return { labels, parents, depths };
    };
    // §6.53's check, its tests in order: sizes, membership, trees, closed, named by the least; the first that fails
    const check = (es, w) => {
      const has = (u, v) => es.some(([a, b]) => (a === u && b === v) || (a === v && b === u));
      if ([w.labels, w.parents, w.depths].some((l) => l.length !== n) || [...w.labels, ...w.parents].some((x) => x >= n)) return "the sizes";
      for (const v of places.keys()) if (w.parents[v] !== v && !has(v, w.parents[v])) return `node ${v}: no edge joins it to its parent ${w.parents[v]}`;
      for (const v of places.keys()) { const p = w.parents[v]; if (p === v ? w.depths[v] !== 0 || w.labels[v] !== v : w.depths[v] !== w.depths[p] + 1 || w.labels[v] !== w.labels[p]) return `node ${v}: not a tree`; }
      for (const [u, v] of es) if (w.labels[u] !== w.labels[v]) return `an edge joins two labels`;
      for (const v of places.keys()) if (w.labels[v] > v) return `node ${v}: its label ${w.labels[v]} is above it`;
      return null;
    };
    // the rows hold the edges in row order, the source rising and then the target
    const rowOrder = [...edges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const parts = witness(fold(rowOrder).kept), labels = closure(edges), count = new Set(labels).size;
    assert.deepEqual(parts.labels, labels.map((l, v) => Math.min(...[...places.keys()].filter((u) => labels[u] === labels[v]))));
    assert.equal(check(edges, parts), null, "graph-components: the witness rooted at each least place fails the check");
    let k = 0;
    assert.equal(out[k++], `${count} parts among ${n} places:`, "graph-components: the count of parts is not this");
    for (const [v, name] of places.entries()) {
      const how = parts.parents[v] === v ? "its root" : `by ${places[parts.parents[v]]}, depth ${parts.depths[v]}`;
      assert.equal(out[k++], `  ${name}: the part of ${places[parts.labels[v]]}, ${how}`, `graph-components: ${name}'s part, parent or depth is not this`);
    }
    // the morning's four paths and the afternoon's three, each fold knowing only its own
    const morning = fold(edges.slice(0, 4)), afternoon = fold(edges.slice(4));
    const heard = (es, f) => es.map(([u, v], i) => `${places[u]}-${places[v]} ${f.said[i]}`).join(", ");
    assert.equal(out[k++], `the morning: ${heard(edges.slice(0, 4), morning)}`, "graph-components: what the morning's pushes say is not this");
    assert.equal(out[k++], `the afternoon: ${heard(edges.slice(4), afternoon)}`, "graph-components: what the afternoon's pushes say is not this");
    // a merge pushes the edges the other fold kept: either order, the labels of the whole day
    const merged = [fold([...morning.kept, ...afternoon.kept]), fold([...afternoon.kept, ...morning.kept])];
    assert.ok(merged.every((f) => String(closure(f.kept)) === String(labels) && check(edges, witness(f.kept)) === null));
    assert.equal(out[k++], `merged, ${n - merged[0].kept.length} parts; either order the day's labels: true, checked: accepted`, "graph-components: the merged day is not this");
    // the bytes: the line filled to a multiple of 8, then the labels, the parents and the depths as u32
    const bytes = Buffer.concat([line(`graph-components ${n} ${count}`, 8), ...[parts.labels, parts.parents, parts.depths].flatMap((l) => l.map(u32))]);
    assert.equal(bytes.length, 24 + 12 * n);
    assert.equal(out[k++], `${bytes.length} bytes, "graph-components ${n} ${count}", digest ${sha(bytes).slice(0, 16)}`, "graph-components: the bytes or digest are not these");
    // another true witness: the school hung under the forge, at depth 2; two forged ones, each refused by its first test
    const change = (w, l, p, d) => { const c = { labels: [...w.labels], parents: [...w.parents], depths: [...w.depths] }; for (const [key, ch] of [["labels", l], ["parents", p], ["depths", d]]) for (const [name, x] of ch) c[key][at(name)] = x; return c; };
    assert.ok(src.includes(`forged([], [["school", at.get("forge")]], [["school", 2]])`) && src.includes(`forged(named, named, [["bakery", 1], ["dairy", 0]])`) && src.includes(`forged([], [["well", at.get("chapel")]], [["well", 1]])`), "the program's forged witnesses are not the ones this test holds");
    const byForge = change(parts, [], [["school", at("forge")]], [["school", 2]]);
    const named = [["bakery", at("dairy")], ["dairy", at("dairy")]], byDairy = change(parts, named, named, [["bakery", 1], ["dairy", 0]]);
    const noPath = change(parts, [], [["well", at("chapel")]], [["well", 1]]);
    assert.equal(check(edges, byForge), null);
    assert.equal(out[k++], "checked: accepted; school by forge: accepted", "graph-components: the two true witnesses are not accepted");
    assert.equal(out[k++], `named by the dairy: ${refused("graph components check", check(edges, byDairy))}`, "graph-components: the part named by the dairy is not refused so");
    assert.equal(out[k++], `the well by the chapel: ${refused("graph components check", check(edges, noPath))}`, "graph-components: the well under the chapel is not refused so");
    assert.equal(out[k++], `a path to a ninth place: ${refused("graph components", `the edge (0, ${n}) names a node not below the ${n} nodes`)}`, "graph-components: a ninth place is not refused so");
    assert.equal(out[k++], `  the morning still ${n - morning.kept.length} parts, as before: true`, "graph-components: the morning's fold is not as it was");
    assert.equal(out.length, k, "graph-components: the program prints a line this test does not hold");
    // the library, asked the same
    const { Rows, components, componentsCheck } = fw.ground.graph;
    const rows = new Rows(n, edges.map(([u]) => u), edges.map(([, v]) => v), cleared.map((c) => c[2])), lib = components(rows);
    assert.deepEqual([[...lib.labels()], [...lib.parents()], [...lib.depths()]], [parts.labels, parts.parents, parts.depths], "the library's witness is not this");
    assert.deepEqual(Buffer.from(lib.bytes()), bytes, "the library's parts are not these bytes");
    assert.equal(lib.digest(), sha(bytes));
    componentsCheck(rows, lib);
    for (const v of [rows, lib]) v.free();
  }

  // ---- a sample quantile by a numbered rule: a village run's nine finishing times
  {
    const src = read("examples/js/sample-quantile.mjs"), out = printed("sample-quantile");
    const times = list(src, "times"), board = list(src, "board");
    assert.ok(times?.length === 9 && board?.length === 9 && String([...board].sort((a, b) => a - b)) === String(times), "the program's times and board are not where this test reads them");
    const asked = src.match(/const q = quantile\(times, "(\d+)\/(\d+)", (\d)\);/), slow = src.match(/q\.lower, q\.upper, "(\d+)"\);/);
    assert.ok(asked && slow, "the program's claim is not where this test reads it");
    // §6.54's table: h = n·p + m, j = ⌊h⌋, g = h − j; the places clamped to 1..n; γ the rule's
    const rule = (n, p, r) => {
      const m = [null, Q(0), Q(0), Q(-1, 2), Q(0), Q(1, 2), p, sub(Q(1), p), div(add(p, Q(1)), Q(3)), add(div(p, Q(4)), Q(3, 8))][r];
      const h = add(mul(Q(n), p), m), j = floor(h), g = sub(h, Q(j)), whole = g[0] === 0n;
      const gamma = r === 1 ? Q(whole ? 0 : 1) : r === 2 ? Q(whole ? 1 : 2, 2) : r === 3 ? Q(whole && j % 2n === 0n ? 0 : 1) : g;
      const place = (x) => (x < 1n ? 1n : x > BigInt(n) ? BigInt(n) : x);
      return { lo: place(j), hi: place(j + 1n), gamma };
    };
    const xs = times.map((t) => Q(t));
    const quantile = (p, r) => { const { lo, hi, gamma } = rule(xs.length, p, r), lower = xs[Number(lo) - 1], upper = xs[Number(hi) - 1]; return { r, p, lo, hi, gamma, lower, upper, value: add(mul(sub(Q(1), gamma), lower), mul(gamma, upper)) }; };
    // a value is the order statistic at place i where fewer than i values lie below it and at least i at or below it
    const placed = (sample, v, i) => { const below = sample.filter((x) => cmp(x, v) < 0).length, upTo = sample.filter((x) => cmp(x, v) <= 0).length; return below < i && i <= upTo; };
    const check = (sample, c) => { const want = rule(sample.length, c.p, c.r); return want.lo === c.lo && want.hi === c.hi && cmp(want.gamma, c.gamma) === 0 && placed(sample, c.lower, Number(c.lo)) && placed(sample, c.upper, Number(c.hi)) && cmp(c.value, add(mul(sub(Q(1), c.gamma), c.lower), mul(c.gamma, c.upper))) === 0; };
    let k = 0;
    assert.equal(out[k++], `the quarter mark of ${xs.length} times:`);
    for (let r = 1; r <= 9; r++) {
      const q = quantile(Q(1, 4), r);
      assert.ok(cmp(xs[0], q.value) <= 0 && cmp(q.value, xs.at(-1)) <= 0);
      assert.equal(out[k++], `  rule ${r}: ${str(q.value)} s, from places ${q.lo} and ${q.hi}, weight ${str(q.gamma)}`, `sample-quantile: rule ${r} at a quarter is not this`);
    }
    // the middle time: seven rules give the fifth runner's, rules 3 and 4 another
    const middle = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((r) => quantile(Q(1, 2), r).value);
    assert.deepEqual(middle.flatMap((v, i) => (cmp(v, xs[4]) ? [i + 1] : [])), [3, 4], "the rules that miss the fifth runner's time are not 3 and 4");
    assert.equal(out[k++], `the middle time by rules 1 to 9: ${middle.map(str).join(", ")}`, "sample-quantile: the middle times are not these");
    const claim = quantile(Q(asked[1], asked[2]), Number(asked[3])), slower = { ...claim, value: Q(slow[1]) };
    assert.ok(check(board.map((t) => Q(t)), claim) && !check(board.map((t) => Q(t)), slower));
    assert.equal(out[k++], `rule ${claim.r} at a quarter, checked against the board: true`, "sample-quantile: the claim is not checked so against the board");
    assert.equal(out[k++], `the same claim at ${slow[1]} s: false`, "sample-quantile: the slower claim is not answered false");
    // the bytes: the line filled to 24, the count and the two places as u64, then p, the weight, the two values and the
    // quantile, each a numerator and a denominator as i128
    const bytes = Buffer.concat([line(`sample quantile ${claim.r}`, 24), u64(xs.length), u64(claim.lo), u64(claim.hi), ...[claim.p, claim.gamma, claim.lower, claim.upper, claim.value].map(frac)]);
    assert.equal(bytes.length, 208);
    assert.equal(out[k++], `${bytes.length} bytes, "sample quantile ${claim.r}", digest ${sha(bytes).slice(0, 16)}`, "sample-quantile: the bytes or digest are not these");
    assert.equal(out[k++], "read back: true");
    // refused, the first that holds: the rule, then p, then a sample that falls, named by its first fall
    const fall = board.findIndex((t, i) => i + 1 < board.length && t > board[i + 1]);
    assert.deepEqual(out.slice(k, k + 3), [`rule 0: ${refused("sample quantile", "a rule is a number from 1 to 9, and 0 was given")}`,
      `the board as it stands: ${refused("sample quantile", `the sample is not in order: value ${fall + 1} is above value ${fall + 2}`)}`,
      `five quarters: ${refused("sample quantile", "p lies from 0 to 1, and 5/4 was given")}`], "sample-quantile: the refusals are not these");
    k += 3;
    assert.equal(out.length, k, "sample-quantile: the program prints a line this test does not hold");
    // the library, asked the same
    const { checkQuantile, quantile: libQuantile } = fw.measure.sample;
    for (let r = 1; r <= 9; r++) {
      const lib = libQuantile(times, "1/4", r), q = quantile(Q(1, 4), r);
      assert.deepEqual([lib.value, lib.weight, lib.lowerIndex, lib.upperIndex], [str(q.value), str(q.gamma), q.lo, q.hi], `the library's rule ${r} is not this`);
      lib.free();
    }
    const lib = libQuantile(times, `${asked[1]}/${asked[2]}`, Number(asked[3]));
    assert.deepEqual(Buffer.from(lib.bytes()), bytes, "the library's quantile is not these bytes");
    assert.equal(lib.digest(), sha(bytes));
    assert.ok(checkQuantile(board, lib));
    lib.free();
  }

  // ---- exact limits for a share: a gardener's beans
  {
    const src = read("examples/js/sample-proportion.mjs"), out = printed("sample-proportion");
    const given = src.match(/const \[came, sown, alpha\] = \[(\d+), (\d+), "(\d+)\/(\d+)"\];/), steps = src.match(/moved\("(\d+)\/(\d+)"\), moved\("(\d+)\/(\d+)"\)/);
    const budgets = src.match(/for \(const limbs of \[(\d+), (\d+)\]\)/);
    assert.ok(given && steps && budgets, "the program's counts, moved ends and budgets are not where this test reads them");
    const x = BigInt(given[1]), n = BigInt(given[2]), alpha = Q(given[3], given[4]), [an, ad] = alpha;
    const binom = (m, i) => { let r = 1n; for (let t = 0n; t < i; t++) r = (r * (m - t)) / (t + 1n); return r; };
    // the chance of at least y successes, or of at most y, at the share a/q, as a whole number over q^n; at most alpha/2
    // exactly when 2·ad·sum ≤ an·q^n
    const tail = (a, q, least, y) => { let s = 0n; for (let i = 0n; i <= n; i++) if (least ? i >= y : i <= y) s += binom(n, i) * a ** i * (q - a) ** (n - i); return s; };
    const within = (a, q, least, y = x) => 2n * ad * tail(a, q, least, y) <= an * q ** n;
    // the lower end the largest grid point where the chance of at least x is within, the upper the smallest where the
    // chance of at most x is: one tail rises with the share and the other falls, so each is found by halving
    const ends = (bits, y = x) => {
      const q = 2n ** BigInt(bits);
      let lo = 0n, hi = q;
      if (y > 0n) { let [a, b] = [0n, q]; while (a < b) { const m = (a + b + 1n) / 2n; if (within(m, q, true, y)) a = m; else b = m - 1n; } lo = a; }
      if (y < n) { let [a, b] = [0n, q]; while (a < b) { const m = (a + b) / 2n; if (within(m, q, false, y)) b = m; else a = m + 1n; } hi = a; }
      return { bits, q, lo, hi, lower: Q(lo, q), upper: Q(hi, q) };
    };
    // the grid the budget reaches: level j is done exactly when ⌈j·n/64⌉ + 3 ≤ budget
    const reached = (asked, budget) => { let j = 0; while (j < asked && (BigInt(j + 1) * n + 63n) / 64n + 3n <= BigInt(budget)) j++; return j; };
    const coarse = ends(8), fine = ends(16);
    // a finer pair lies inside the coarser, each end within the coarser step
    const step = Q(1, 256);
    assert.ok(cmp(coarse.lower, fine.lower) <= 0 && cmp(fine.lower, add(coarse.lower, step)) < 0 && cmp(sub(coarse.upper, step), fine.upper) < 0 && cmp(fine.upper, coarse.upper) <= 0);
    let k = 0;
    assert.equal(out[k++], `${x} of ${n} came up; the limits for the share, alpha ${str(alpha)}:`);
    assert.equal(out[k++], `  on a grid of 256ths, from ${str(coarse.lower)} to ${str(coarse.upper)}`, "sample-proportion: the limits on 256ths are not these");
    assert.equal(out[k++], `  on a grid of 65536ths, from ${str(fine.lower)} to ${str(fine.upper)}`, "sample-proportion: the limits on 65536ths are not these");
    const atLeast = ([a, q]) => a === 0n || (x > 0n && within(a, q, true));
    assert.equal(out[k++], [Q(1, 2), Q(3, 5), Q(5, 8)].map((s) => `at least ${str(s)} ${atLeast(s)}`).join(", "), "sample-proportion: the shares decided are not these");
    // the claim on 256ths, and its lower end a step either way: the check holds an end on its grid, within at the end,
    // and not within one step further out
    const holds = (c) => {
      const on = ([a, d]) => ((a * c.q) % d === 0n ? (a * c.q) / d : null), lo = on(c.lower), hi = on(c.upper);
      if (lo === null || hi === null || lo < 0n || hi > c.q) return false;
      const low = x === 0n ? lo === 0n : within(lo, c.q, true) && (lo === c.q || !within(lo + 1n, c.q, true));
      const high = x === n ? hi === c.q : within(hi, c.q, false) && (hi === 0n || !within(hi - 1n, c.q, false));
      return low && high;
    };
    const higher = Q(steps[1], steps[2]), lower = Q(steps[3], steps[4]);
    assert.ok(cmp(higher, add(coarse.lower, step)) === 0 && cmp(lower, sub(coarse.lower, step)) === 0, "the program's ends are not a step either side of the lower end");
    assert.deepEqual([coarse, { ...coarse, lower: higher }, { ...coarse, lower }].map(holds), [true, false, false]);
    assert.equal(out[k++], "checked: true; a step higher: false; a step lower: false", "sample-proportion: the checker does not say this");
    for (const limbs of [budgets[1], budgets[2]]) {
      const short = ends(reached(16, limbs));
      assert.ok(holds(short) && cmp(short.lower, fine.lower) <= 0 && cmp(fine.upper, short.upper) <= 0, `${limbs} limbs: the coarser pair does not hold the finer one`);
      assert.equal(out[k++], `${limbs} limbs: ${short.bits} bits, ${str(short.lower)} to ${str(short.upper)}, checked: true`, `sample-proportion: the grid ${limbs} limbs reach is not this`);
    }
    assert.equal(reached(16, 3), 0);
    assert.equal(out[k++], `3 limbs: ${spent(3)}`, "sample-proportion: three limbs are not refused so");
    // none of 30, and all 30: the limits of n − x are those of x taken from 1, one end found by each tail
    const [none, all] = [ends(8, 0n), ends(8, n)];
    assert.ok(cmp(none.upper, sub(Q(1), all.lower)) === 0 && cmp(none.lower, sub(Q(1), all.upper)) === 0, "the limits of none and of all are not each other's taken from 1");
    for (const [seen, e] of [[0n, none], [n, all]]) assert.equal(out[k++], `${seen} of ${n}: from ${str(e.lower)} to ${str(e.upper)}`, `sample-proportion: the limits for ${seen} of ${n} are not these`);
    // the bytes: the line filled to 24, the successes and the trials as u64, then alpha and the two ends as fractions
    const bytes = Buffer.concat([line("sample proportion 8", 24), u64(x), u64(n), ...[alpha, coarse.lower, coarse.upper].map(frac)]);
    assert.equal(bytes.length, 136);
    assert.equal(out[k++], `${bytes.length} bytes, "sample proportion 8", digest ${sha(bytes).slice(0, 16)}`, "sample-proportion: the bytes or digest are not these");
    assert.deepEqual(out.slice(k, k + 3), [`31 of 30: ${refused("sample proportion", "31 successes are more than the 30 trials")}`,
      `alpha 0: ${refused("sample proportion", "alpha lies strictly between 0 and 1, and 0 was given")}`,
      `65 bits: ${refused("sample proportion", "a grid has 1 to 64 bits, and 65 were asked")}`], "sample-proportion: the refusals are not these");
    k += 3;
    assert.equal(out.length, k, "sample-proportion: the program prints a line this test does not hold");
    // the library, asked the same
    const { checkProportion, proportion, proportionAtLeast } = fw.measure.sample;
    for (const [bits, want] of [[8, coarse], [16, fine]]) {
      const lib = proportion(Number(x), Number(n), str(alpha), bits, 64);
      assert.deepEqual([lib.bits, lib.lower, lib.upper], [bits, str(want.lower), str(want.upper)], `the library's limits on ${bits} bits are not these`);
      if (bits === 8) assert.deepEqual(Buffer.from(lib.bytes()), bytes, "the library's limits are not these bytes");
      assert.ok(checkProportion(lib, 64));
      lib.free();
    }
    assert.ok(proportionAtLeast(Number(x), Number(n), str(alpha), "3/5", 64) && !proportionAtLeast(Number(x), Number(n), str(alpha), "5/8", 64));
  }
});

// the three programs of 0.9.7, each held to its own claims apart from the library: a store's statements sorted by §6.55's
// order and written as its bytes, over a table of names written as §6.45 writes one; a join as the union of two sets and
// every finding by its definition over every pair; and a match's sums against the real logarithm in doubles, within
// the slack §6.56 proves (BM25's own within the 3 units a place RANK-BM25 states), its tie group decided from the sums
// printed and its text written again. Then the library is asked the same
test("the three programs of 0.9.7 hold their own claims: each store's order, bytes and findings and each join found again apart from the library, each match's sums held to the bounds §6.56 proves and its slack, tie and text found again, and every digest from bytes written here", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
  // a head line, padded with spaces so that it and its line feed fill a multiple of 8 bytes; whole numbers little-endian
  const head = (words) => Buffer.from(words + " ".repeat((8 - ((words.length + 1) % 8)) % 8) + "\n");
  const u64 = (v) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(v)); return b; };
  const i128 = (v) => { let u = BigInt.asUintN(128, BigInt(v)); const b = Buffer.alloc(16); for (let i = 0; i < 16; i++) { b[i] = Number(u & 0xffn); u >>= 8n; } return b; };
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  // a table of names as §6.45 writes it: its head, each name's two u64, the bytes it shares with the name before and the
  // rest, then the rests; the names numbered from 0 in increasing byte order
  const tableOf = (words) => {
    const names = [...words].sort(byBytes);
    let before = "", tail = "";
    const pairs = names.map((s) => { let k = 0; while (k < before.length && k < s.length && before[k] === s[k]) k++; tail += s.slice(k); before = s; return [k, s.length - k]; });
    return { names, bytes: Buffer.concat([head(`names ${names.length} ${tail.length}`), ...pairs.flatMap(([a, b]) => [u64(a), u64(b)]), Buffer.from(tail)]) };
  };
  // a note as the two fact programs write one: tree, what is said, a year or a name, who, the sureness, and a denial
  const notesIn = (src, name) => [...((src.match(new RegExp(`const ${name} = \\[\\n([\\s\\S]*?)\\n\\];`)) || [, ""])[1]).matchAll(/^ {2}note\("(\w+)", "(\w+)", (\d+|"\w+"), "(\w+)", "(\d+(?:\/\d+)?)"(, true)?\),$/gm)]
    .map(([, tree, said, value, by, sure, denied]) => ({ tree, said, value: value.startsWith('"') ? value.slice(1, -1) : BigInt(value), by, sure, denied: !!denied }));
  // §6.55: a statement is its numbers, compared part by part from the left, the sureness by its pair in lowest terms
  const statement = (no, n) => {
    const [p, q] = n.sure.includes("/") ? n.sure.split("/").map(BigInt) : [BigInt(n.sure), 1n], g = gcd(p, q) || 1n;
    return { s: no(n.tree), r: no(n.said), k: typeof n.value === "bigint" ? 1 : 0, v: typeof n.value === "bigint" ? n.value : BigInt(no(n.value)), d: n.denied ? 1 : 0, o: no(n.by), p: p / g, q: q / g, n };
  };
  const KEY = ["s", "r", "k", "v", "d", "o", "p", "q"];
  const order = (f, g) => { for (const x of KEY) { const a = BigInt(f[x]), b = BigInt(g[x]); if (a !== b) return a < b ? -1 : 1; } return 0; };
  const set = (fs) => [...fs].sort(order).filter((f, i, all) => i === 0 || order(all[i - 1], f) !== 0);
  const told = (words, f) => `${words[f.s]} ${f.d ? "no " : ""}${words[f.r]} ${f.k ? f.v : words[Number(f.v)]}, ${words[f.o]} ${f.q === 1n ? f.p : `${f.p}/${f.q}`}`;
  const factBytes = (f) => Buffer.concat([u64(f.s), u64(f.r), u64(f.k), i128(f.v), u64(f.d), u64(f.o), i128(f.p), i128(f.q)]);
  const storeBytes = (table, count, singles, fs) => Buffer.concat([head(`facts ${fs.length} ${singles.length}`), createHash("sha256").update(table).digest(), u64(count), ...[...singles].sort((a, b) => a - b).map(u64), ...fs.map(factBytes)]);
  // the three kinds of finding, by their definitions, over every pair of a set, the first before the second
  const KINDS = { agrees: 0, denied: 1, two_values: 2 };
  const is = {
    agrees: (f, g) => f.s === g.s && f.r === g.r && f.k === g.k && f.v === g.v && f.d === g.d && f.o !== g.o,
    denied: (f, g) => f.s === g.s && f.r === g.r && f.k === g.k && f.v === g.v && f.d !== g.d,
    two_values: (f, g, singles) => singles.includes(f.r) && f.s === g.s && f.r === g.r && (f.k !== g.k || f.v !== g.v) && !f.d && !g.d,
  };
  const findings = (fs, kind, singles) => fs.flatMap((f, i) => fs.slice(i + 1).filter((g) => is[kind](f, g, singles)).map((g) => [f, g]));
  const findingsBytes = (kind, pairs) => Buffer.concat([head(`findings ${pairs.length}`), ...pairs.flatMap(([f, g]) => [u64(KINDS[kind]), factBytes(f), factBytes(g)])]);
  const notesOf = (fs) => fs.map((f) => ({ subject: f.s, relation: f.r, kind: f.k ? "whole" : "name", value: f.k ? f.v : Number(f.v), denied: !!f.d, source: f.o, sureness: f.q === 1n ? `${f.p}` : `${f.p}/${f.q}` }));

  // ---- statements held as a set: one walker's notes on the trees of a village green
  {
    const src = read("examples/js/fact-store.mjs"), out = printed("fact-store");
    const words = JSON.parse((src.match(/const words = (\[[^\]\n]+\]);/) || [, "[]"])[1]), notes = notesIn(src, "notes");
    assert.ok(words.length === 9 && notes.length === 5 && src.includes("new Store(names, [no(\"planted\")], 5)") && src.includes("ann.insert(notes[2])") && src.includes('{ ...notes[2], sureness: "1" }'), "the program's words, notes and limit are not where this test reads them");
    const { names, bytes: table } = tableOf(words), no = (w) => names.indexOf(w), fs = set(notes.map((n) => statement(no, n)));
    assert.equal(fs.length, notes.length, "fact-store: two of the notes are one statement");
    let k = 0;
    assert.equal(out[k++], `${fs.length} notes, each new: ${notes.map(() => "true").join(" ")}; again: false`, "fact-store: what the inserts say is not this");
    assert.equal(out[k++], "in the store's order:");
    for (const [i, f] of fs.entries()) assert.equal(out[k++], `  ${i} ${told(names, f)}`, `fact-store: place ${i} of the store's order is not this`);
    const oak = fs.map((f, i) => [f, i]).filter(([f]) => f.s === no("oak")).map(([, i]) => i), planting = fs.findIndex((f) => f.s === no("oak") && f.r === no("planted"));
    assert.equal(out[k++], `the oak: places ${oak[0]} to ${oak.at(-1)}; its planting: place ${planting}`, "fact-store: where the oak's notes stand is not this");
    assert.equal(out[k++], "held: true; sure of it: false", "fact-store: a note with another sureness is not another note");
    // the writers held to the docs' own worked bytes: the store of nothing over he, hers, his and she
    const four = tableOf(["he", "hers", "his", "she"]), empty = storeBytes(four.bytes, 4, [], []);
    assert.deepEqual([empty.length, sha(empty)], [56, "87838414c1823c68219d8c9486fe4f3479288ac5464fa12fe54c653b7a29200b"], "the store of nothing is not the 56 bytes and digest its docs give");
    const singles = [no("planted")], data = storeBytes(table, names.length, singles, fs);
    assert.equal(out[k++], `${data.length} bytes, "${data.subarray(0, 9)}", digest ${sha(data).slice(0, 16)}`, "fact-store: the bytes or digest are not these");
    assert.deepEqual(out.slice(k, k + 2), ["walked the other way: true", "read back: true"], "fact-store: the store walked back or read back is not the same");
    k += 2;
    assert.ok(src.includes("{ ...notes[0], subject: names.len() }") && src.includes('{ ...notes[1], source: no("Ben"), sureness: "3/2" }') && src.includes('note("elm", "planted", 1875, "Ann", "1/4")') && src.includes('new Names(["oak", "ash"].map(encode), 16)'), "the program's refused notes are not the ones this test holds");
    assert.deepEqual(out.slice(k), [
      `a tree with no name: ${refused("a store of statements", `the subject ${names.length} is not the number of one of the ${names.length} names`)}`,
      `sure beyond certain: ${refused("a statement", "a sureness is from 0 to 1, and this one is 3/2")}`,
      `a sixth note: ${refused("a store of statements", `the store is at its limit of ${fs.length} statements`)}; still ${fs.length}`,
      `another table: ${refused("a store of statements read from bytes", "the bytes are over another table of names")}`,
    ], "fact-store: the four refusals are not these");
    // the library, asked the same
    const { Names } = fw.ground.scan, { Store } = fw.ground.fact;
    const lib = new Names(words.map((w) => Buffer.from(w)), 64), store = new Store(lib, singles, 5);
    for (const f of notesOf([...fs].reverse())) store.insert(f);
    assert.deepEqual([Buffer.from(lib.bytes()), Buffer.from(store.bytes())], [table, data], "the library's table or store is not these bytes");
    for (const v of [store, lib]) v.free();
  }

  // ---- two sets joined: Ann's notebook and Ben's
  {
    const src = read("examples/js/fact-merge.mjs"), out = printed("fact-merge");
    const words = JSON.parse((src.match(/const words = (\[[^\]\n]+\]);/) || [, "[]"])[1]), annNotes = notesIn(src, "annNotes"), benNotes = notesIn(src, "benNotes");
    assert.ok(words.length === 9 && annNotes.length === 4 && benNotes.length === 4 && src.includes("[store(annNotes, 4), store(benNotes, 8)]") && src.includes('new Store(names, [no("planted")], limit)'), "the program's words, notebooks and limits are not where this test reads them");
    const { names, bytes: table } = tableOf(words), no = (w) => names.indexOf(w), singles = [no("planted")];
    const ann = set(annNotes.map((n) => statement(no, n))), ben = set(benNotes.map((n) => statement(no, n))), both = set([...ann, ...ben]);
    const data = storeBytes(table, names.length, singles, both);
    let k = 0;
    assert.equal(out[k++], `${ann.length} and ${ben.length} notes joined: ${both.length}, at most ${Math.max(4, 8)}`, "fact-merge: the join's count or limit is not this");
    assert.equal(out[k++], `either way round true, with itself true, digest ${sha(data).slice(0, 16)}`, "fact-merge: the join's digest is not this");
    for (const f of both.filter((f) => f.s === no("oak") && f.r === no("planted"))) assert.equal(out[k++], `  ${told(names, f)}`, "fact-merge: the oak's two years are not both kept");
    const found = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, findings(both, kind, singles)]));
    for (const [kind, pairs] of Object.entries(found)) {
      assert.equal(out[k++], `${kind}: ${pairs.length}`, `fact-merge: the count of ${kind} is not this`);
      for (const [f, g] of pairs) assert.equal(out[k++], `  ${told(names, f)} / ${told(names, g)}`, `fact-merge: a finding of ${kind} is not this pair`);
    }
    // the writer held to the docs' own: no finding is its head line alone, and one is 16 + 184 bytes
    const said = { s: 0, r: 1, k: 0, v: 2n, d: 0, o: 3, p: 1n, q: 1n }, denial = { ...said, d: 1, o: 2, p: 3n, q: 4n };
    assert.deepEqual([findingsBytes("agrees", []).toString(), findingsBytes("denied", [[said, denial]]).length], ["findings 0     \n", 16 + 184], "a list of findings is not the bytes its docs give");
    const listed = findingsBytes("agrees", found.agrees);
    assert.equal(out[k++], `the agreements as a list: ${listed.length} bytes, digest ${sha(listed).slice(0, 16)}`, "fact-merge: the list's bytes or digest are not these");
    // a join without Ben's elm: the first statement of Ben's, in his own order, that it lacks; the recount's pairs, each
    // stretch of one subject and relation n(n − 1)/2 of them, above a budget of 2 and within 100
    assert.ok(src.includes("benNotes.filter((_, i) => i !== 2)") && benNotes[2].tree === "elm" && src.includes("verify(both, \"agrees\", agrees.slice(1), 100)") && src.includes("verify(both, \"agrees\", agrees, 2)"), "the program's lost note, short list and budgets are not the ones this test holds");
    const lost = ben.findIndex((f) => order(f, statement(no, benNotes[2])) === 0);
    const stretches = Object.values(Object.groupBy(both, (f) => `${f.s} ${f.r}`)).map((g) => (g.length * (g.length - 1)) / 2).reduce((a, b) => a + b, 0);
    assert.ok(stretches > 2 && stretches <= 100, `the recount's ${stretches} pairs are not above 2 and within 100`);
    assert.deepEqual(out.slice(k), [
      "the join: holds",
      `a join without Ben's elm: fails: statement ${lost} of store 2 is not in the merged store`,
      "the agreements: holds",
      `one agreement missing: fails: the store holds ${found.agrees.length} findings of this kind, and ${found.agrees.length - 1} were given`,
      "a budget of 2: BudgetSpent: the budget of 2 evaluations is spent",
      `another table: ${refused("a merge of statements", "the two stores are over different tables of names")}`,
      `five notes in four: ${refused("a merge of statements", `the union holds ${annNotes.length + 1} statements, above the larger limit of 4`)}`,
    ], "fact-merge: what the checkers and the refusals say is not this");
    // the library, asked the same
    const { Names } = fw.ground.scan, { Store, merge, findingsBytes: libBytes } = fw.ground.fact;
    const lib = new Names(words.map((w) => Buffer.from(w)), 64), a = new Store(lib, singles, 4), b = new Store(lib, singles, 8);
    for (const f of notesOf(ann)) a.insert(f);
    for (const f of notesOf(ben)) b.insert(f);
    const joined = merge(b, a);
    assert.deepEqual([Buffer.from(joined.bytes()), Buffer.from(libBytes(joined.findings("agrees", 0, 10)))], [data, listed], "the library's join or list is not these bytes");
    for (const v of [joined, a, b, lib]) v.free();
  }

  // ---- a match that can say nothing, or these tie: a village library's shelf
  {
    const src = read("examples/js/rank-match.mjs"), out = printed("rank-match");
    const words = JSON.parse((src.match(/const words = (\[[^\]\n]+\]);/) || [, "[]"])[1]), books = JSON.parse((src.match(/const books = (\[[^\n]+\]);/) || [, "[]"])[1]);
    assert.ok(words.length === 8 && books.length === 6 && src.includes('const [k1, b, places, rule] = ["6/5", "3/4", 16, new Rule(0, 0)];'), "the program's shelf and parameters are not where this test reads them");
    // §6.56, in doubles: the real weight of each term, floored at 0 for the match, and the parts each place adds
    const [k1, b, F] = [6 / 5, 3 / 4, 16], N = books.length, L = books.flat().length;
    const n = (t) => books.filter((d) => d.includes(t)).length, adds = (t) => 2 * n(t) < N;
    const part = (t, d) => { const tf = d.filter((x) => x === t).length, B = 1 - b + (b * d.length * N) / L; return tf ? Math.log2((2 * N - 2 * n(t) + 1) / (2 * n(t) + 1)) * 2 ** F * (tf / (k1 * B + tf)) : 0; };
    const real = (q, d) => q.reduce((s, t) => s + part(t, d), 0), realMatch = (q, d) => q.reduce((s, t) => s + Math.max(part(t, d), 0), 0);
    const slack = (q) => 3 * q.filter(adds).length;
    // a computed score lies in (R − slack, R], and is R where the slack is 0; BM25's within 3 units a place below the real
    // one, as RANK-BM25 states it
    const near = (s, r, room) => (room ? Number(s) <= r + 1e-6 && Number(s) > r - room - 1e-6 : Number(s) === r);
    // the decision under a rule of a best above 0 and a margin 0, widened by the slack
    const decide = (scores, sl) => { const best = Math.max(...scores); if (!(best > 0)) return { tied: [], best }; return { tied: scores.map((s, i) => [s, i]).filter(([s]) => best - s <= sl).map(([, i]) => i), best }; };
    const told = (d, sl) => `${d.tied.length === 0 ? "nothing" : d.tied.length === 1 ? `chosen ${d.tied[0]}` : `tied ${d.tied.join(" and ")}`}, slack ${sl}, best ${d.best}`;
    const ask = (q) => q.map((t) => words[t]).join(" "), at = (w) => words.indexOf(w);
    assert.ok(src.includes("bestMatch(shelf, [1, 2], books") && src.includes("const both = [1, 0];") && src.includes("bestMatch(shelf, [5], books") && src.includes("bestMatch(shelf, [0], books") && src.includes("matchSlack(shelf, [1, 2, 0])"), "the program's queries are not the ones this test holds");
    let k = 0;
    // roses and pruning: book 0 carries both; its sums read from the next line, each within its place's 3 units
    const carried = (out[k + 1].match(/^ {2}book (\d+) carried (\w+) (\d+), (\w+) (\d+)$/) || []).slice(1);
    const [book, t1, s1, t2, s2] = [Number(carried[0]), at(carried[1]), Number(carried[2]), at(carried[3]), Number(carried[4])];
    assert.deepEqual([t1, t2], [1, 2], "rank-match: the terms carried are not roses and pruning");
    assert.ok(near(s1, part(1, books[book]), 3) && near(s2, part(2, books[book]), 3), "rank-match: a sum carried is not within 3 units below its real part");
    // the other books' scores for roses and pruning: book 2 holds roses alone, the rest hold neither
    const roses2 = Number((out[k + 3].match(/^ {2}the match: ([\d, ]+);/) || [, ""])[1].split(", ")[2]);
    assert.deepEqual(books.map((d, i) => [i, d.includes(1), d.includes(2)]).filter(([, r, p]) => r || p), [[book, true, true], [2, true, false]], "rank-match: roses and pruning are not in book 0, and roses alone in book 2");
    const scores = books.map((_, i) => (i === book ? s1 + s2 : i === 2 ? roses2 : 0));
    const roses = decide(scores, slack([1, 2]));
    assert.equal(out[k++], `${ask([1, 2])}: ${told(roses, slack([1, 2]))}`, "rank-match: the match for roses and pruning is not this");
    assert.equal(out[k++], `  book ${book} carried ${words[t1]} ${s1}, ${words[t2]} ${s2}`);
    // roses and garden: garden is in four books of six, below 0 under BM25, and adds nothing to the match
    const both = [1, 0], bm = (out[k].match(/^roses garden, BM25: (.*)$/) || [, ""])[1].split(", ").map(Number);
    assert.ok(n(0) === 4 && !adds(0) && bm.length === N && bm.every((s, i) => near(s, real(both, books[i]), 3 * both.length) && (books[i].includes(0) ? s < 0 || books[i].includes(1) : s === 0)), "rank-match: a BM25 score is not within its 3 units a place, or garden does not take score away");
    assert.equal(out[k++], `${ask(both)}, BM25: ${bm.join(", ")}`);
    const matched = (out[k].match(/^ {2}the match: ([\d, ]+);/) || [, ""])[1].split(", ").map(Number);
    assert.ok(matched.length === N && matched.every((s, i) => near(s, realMatch(both, books[i]), slack(both)) && s >= 0), "rank-match: a match score is not within the slack below its real one");
    assert.equal(out[k++], `  the match: ${matched.join(", ")}; ${told(decide(matched, slack(both)), slack(both))}`, "rank-match: the tie for roses and garden is not this");
    // jam, in two books of length 3; garden alone, which can add nothing
    assert.ok(n(5) === 2 && books.filter((d) => d.includes(5)).every((d) => d.length === 3), "rank-match: jam is not in two books alike in length");
    const jam = books.map((d) => (d.includes(5) ? matched[0] : 0));
    assert.ok([2, 5].every((i) => Math.abs(realMatch([5], books[i]) - realMatch([1], books[0])) < 1e-9), "rank-match: jam's part is not roses' in a book alike");
    assert.equal(out[k++], `${ask([5])}: ${told(decide(jam, slack([5])), slack([5]))}`, "rank-match: the tie for jam is not this");
    assert.equal(out[k++], `${ask([0])}: ${told(decide(books.map(() => 0), slack([0])), slack([0]))}`, "rank-match: garden alone is not matched to nothing");
    assert.equal(out[k++], `the slack of ${ask([1, 2, 0])}: ${slack([1, 2, 0])}`, "rank-match: the slack is not 3 for every word that can add");
    // the text: the match's two lines, the decision's nine (§6.46), and the carried line of each tied book
    const gap = roses.best - Math.max(...scores.filter((_, i) => !roses.tied.includes(i)));
    const text = ["rank-match", `slack ${slack([1, 2])}`, "pick-decision", "above 0", "at-least none", `margin ${slack([1, 2])}`, `options ${N}`, `best ${roses.best}`, "verdict chosen", `tied ${book}`, `gap ${gap}`, `carried ${book} ${t1}:${s1} ${t2}:${s2}`].join("\n") + "\n";
    const lines = text.trimEnd().split("\n");
    assert.equal(out[k++], `its text: ${lines.slice(0, 2).join("; ")}; ... ${lines.at(-1)}`, "rank-match: the match's text is not this");
    assert.equal(out[k++], `${Buffer.byteLength(text)} bytes, digest ${sha(text).slice(0, 16)}`, "rank-match: the match's bytes or digest are not these");
    assert.ok(src.includes('[[first, [second[0], (BigInt(second[1]) + 1n).toString()]]]') && src.includes("bestMatch(shelf, [1], books, -1, b, places, rule)") && src.includes("bestMatch(shelf, [1], books, k1, b, 49, rule)"), "the program's forged match and refusals are not the ones this test holds");
    assert.deepEqual(out.slice(k), [
      "the match: holds",
      `a sum a unit high: fails: document ${book} is carried by [(${t1}, ${s1}), (${t2}, ${s2 + 1})]; its terms carry [(${t1}, ${s1}), (${t2}, ${s2})]`,
      `k1 below 0: ${refused("BM25", "k1 = -1; it is at least 0")}`,
      `49 places: ${refused("BM25", "49 binary places; at most 48")}`,
    ], "rank-match: what the checker and the refusals say is not this");
    // the library, asked the same
    const { Rule } = fw.ground.pick, { Collection, bestMatch } = fw.measure.rank;
    const shelf = new Collection(), rule = new Rule(0, 0);
    for (const d of books) shelf.add(d);
    const m = bestMatch(shelf, [1, 2], books, "6/5", "3/4", 16, rule);
    assert.equal(m.text(), text, "the library's match is not this text");
    for (const v of [m, rule, shelf]) v.free();
  }
});

// the two programs of 0.9.9, each held to its own claims apart from the library: each answer found again from §6.57's
// scores, formed with log2_fixed, the number type the design's checker and its reference take, and nothing of the
// method; proved in exact fractions where it is given, its scores against the real posterior in doubles within the
// width, and its text written again; a rule over a log, each log kept or broken by reading it, its automaton's letters
// cut from the rule's classes, its table read by its own lines, numbered breadth first and walked on every log of up to
// six symbols over a symbol of each letter, its derivative written by §6.58's rules and its runs found by a scan, and
// every pattern's text written from §6.58's lines. Each writer is first held to the digest the design prints for its
// own worked example. Then the library is asked the same
test("the two programs of 0.9.9 hold their own claims: each prefix found again from §6.57's scores and proved in exact fractions, its scores within the width, each log kept or broken and each run found by reading it, the automaton walked on every log over its five letters and numbered breadth first, and every text and digest written here", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  // §6.57: a prefix's text, a line a field in this order, and the design's worked one to its bytes and digest
  const prefixText = (f) => `${["bayes-prefix", `odds ${f.odds}`, `places ${f.places}`, `bar ${f.bar}`, `total ${f.total}`, `words ${f.words ?? "none"}`, `known ${f.known}`, `leader ${f.leader}`, `runner-up ${f.runnerUp}`, `leader-score ${f.leaderScore}`, `runner-up-score ${f.runnerUpScore}`].join("\n")}\n`;
  const worked = prefixText({ odds: 8, places: 16, bar: 196608, total: 4, words: 2, known: 2, leader: 0, runnerUp: 1, leaderScore: -196608, runnerUpScore: -458752 });
  assert.equal(`${Buffer.byteLength(worked)} ${sha(worked)}`, "131 8e656b67a401f2394106c874eb21ff29ed8460051254df493442bc79bcddf2ed", "§6.57's worked prefix is not written as the design writes it");
  // §6.58: a pattern's text, its nodes in order, the parts before the node that joins them; the alt and both of the
  // normal form hold their parts in the order of their bodies, compared line by line as bytes
  const linesOf = (t) => (t[0] === "none" || t[0] === "empty" ? [t[0]] : t[0] === "class" ? [`class ${t[1].map(([lo, hi]) => `${lo}-${hi}`).join(" ")}`] : t[0] === "not" || t[0] === "star" ? [...linesOf(t[1]), t[0]] : [...t[1].flatMap(linesOf), `${t[0]} ${t[1].length}`]);
  const patternText = (t) => `${["pattern", ...linesOf(t)].join("\n")}\n`;
  const nodesOf = (t) => (t[0] === "not" || t[0] === "star" ? 1 + nodesOf(t[1]) : t[0] === "seq" || t[0] === "alt" || t[0] === "both" ? 1 + t[1].reduce((s, p) => s + nodesOf(p), 0) : 1);
  const byBody = (p, q) => { const a = linesOf(p), b = linesOf(q); for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = Buffer.compare(Buffer.from(a[i]), Buffer.from(b[i])); if (c) return c; } return a.length - b.length; };
  const cls = (s) => ["class", [[s, s]]];
  const ab = patternText(["star", ["seq", [cls(97), cls(98)]]]);
  assert.equal(`${Buffer.byteLength(ab)} ${sha(ab)}`, "43 f6aa237de023bb6f013250fe2ff5123db1ca6ac3e57a6570ac721549225f3bd3", "§6.58's worked pattern is not written as the design writes it");
  {
    const src = read("examples/js/data-bayes-prefix.mjs"), out = printed("data-bayes-prefix");
    // the program's fold and letter, written here and found in its source; a word from 6 on is outside the vocabulary
    const words = ["seed", "soil", "rose", "flour", "oven", "jam", "dear"], V = 6, docs = [[[0, 1, 2], [0, 0, 1], [2, 1, 2], [0, 2]], [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]], letter = [0, 2, 5, 1, 2, 0];
    assert.ok([`const words = ${JSON.stringify(words).replace(/,/g, ", ")};`, "const garden = [[0, 1, 2], [0, 0, 1], [2, 1, 2], [0, 2]];", "const kitchen = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]];", "const letter = [0, 2, 5, 1, 2, 0];", "new NaiveBayesFold(6, classes.length)"].every((s) => src.includes(s)), "data-bayes-prefix: the fold or the letter is not the one written here");
    // each class's P after j words as an exact fraction: its share of the documents, times (1 + N_ct)/(V + N_c) for
    // each word of the vocabulary; the odds of garden over kitchen; and the real score 2^f log2 P, in doubles
    const D = docs.map((d) => d.length), N = docs.map((d) => d.flat().length), n = (c, t) => docs[c].flat().filter((x) => x === t).length;
    const P = (c, doc, j) => doc.slice(0, j).filter((t) => t < V).reduce(([a, b], t) => [a * BigInt(1 + n(c, t)), b * BigInt(V + N[c])], [BigInt(D[c]), BigInt(D[0] + D[1])]);
    const odds = (doc, j) => { const [a, b] = P(0, doc, j), [c, d] = P(1, doc, j); return [a * d, b * c]; };
    const real = (c, doc, j, f) => { const [a, b] = P(c, doc, j); return 2 ** f * (Math.log2(Number(a)) - Math.log2(Number(b))); };
    const known = (doc, j) => doc.slice(0, j).filter((t) => t < V).length;
    const above = ([a, b], o) => a > BigInt(o) * b;
    // a prefix given at odds o is proved: the odds there pass o, and the leader's share passes o/(o + 1); returned, the
    // least position whose exact odds pass o, which a prefix is never before, a lead less the width lying below the real
    const proved = (doc, j, o, what) => {
      assert.ok(above(odds(doc, j), o), `data-bayes-prefix: ${what}: the odds after ${j} words do not pass ${o}`);
      const [a, b] = P(0, doc, j), [c, d] = P(1, doc, j), whole = a * d + c * b;
      assert.ok(a * d * BigInt(o + 1) > BigInt(o) * whole, `data-bayes-prefix: ${what}: garden's share does not pass ${o}/${o + 1}`);
      const least = [...Array(doc.length + 1).keys()].find((i) => above(odds(doc, i), o));
      assert.ok(least <= j, `data-bayes-prefix: ${what}: the prefix ends before the exact odds pass ${o}`);
      return least;
    };
    // §6.57's scores: the prior and one weight for each word of the vocabulary, each log2_fixed at f places; the bar,
    // exact at a power of two and 2 units more elsewhere; and the least position where the leader, the lowest class of
    // the largest score, less the other, less the width 2 (1 + the words of the vocabulary), reaches the bar
    const lf = (x, f) => BigInt(fw.ground.num.log2Fixed(x, f));
    const S = (c, doc, j, f) => doc.slice(0, j).filter((t) => t < V).reduce((sum, t) => sum + lf(`${1 + n(c, t)}/${V + N[c]}`, f), lf(`${D[c]}/${D[0] + D[1]}`, f));
    const bar = (o, f) => lf(`${o}`, f) + ((o & (o - 1)) === 0 ? 0n : 2n);
    const width = (doc, j) => 2n * BigInt(1 + known(doc, j));
    const clears = (doc, o, f) => { for (let j = 0; j <= doc.length; j++) { const sc = [S(0, doc, j, f), S(1, doc, j, f)], a = sc[1] > sc[0] ? 1 : 0; if (sc[a] - sc[1 - a] - width(doc, j) >= bar(o, f)) return [j, a]; } return undefined; };
    assert.equal(bar(8, 16), 196608n, "data-bayes-prefix: odds of 8 at 16 places do not set §6.57's bar of 196,608");
    const said = (doc, j) => doc.slice(0, j).map((t) => words[t]).join(" ");
    const after = (doc, j) => `after ${j} of ${doc.length}, "${said(doc, j)}": garden ahead`;
    let k = 0;
    assert.equal(out[k++], `the letter: ${said(letter, 6)}`, "data-bayes-prefix: the letter is not this");
    // each answer printed is where §6.57's scores first clear, with garden leading, and is proved there exactly
    const answer = (doc, o, f, label) => {
      const c = clears(doc, o, f);
      assert.equal(out[k++], `${label}: ${c ? after(doc, c[0]) : `no prefix of the ${doc.length} words`}`, `data-bayes-prefix: ${label} does not end where §6.57's scores clear`);
      if (!c) return {};
      assert.equal(c[1], 0, `data-bayes-prefix: ${label}: kitchen leads where the scores clear`);
      return { j: c[0], least: proved(doc, c[0], o, label) };
    };
    const a8 = answer(letter, 8, 16, "odds 8 at 16 places");
    // at 16 places every width here is far below the lead, and the prefix ends where the exact odds first pass
    assert.equal(a8.least, a8.j, "data-bayes-prefix: odds of 8 could be proved sooner");
    // the scores printed, each the lower end of an enclosure of the real one
    const [lead0, run0, w0] = [S(0, letter, a8.j, 16), S(1, letter, a8.j, 16), width(letter, a8.j)];
    for (const [c, sc] of [[0, lead0], [1, run0]]) assert.ok(Number(sc) <= real(c, letter, a8.j, 16) && real(c, letter, a8.j, 16) < Number(sc + w0), `data-bayes-prefix: ${sc} does not hold class ${c}'s real score after ${a8.j} words`);
    assert.equal(out[k++], `  scores ${lead0} and ${run0}, width ${w0}; lead ${lead0 - run0 - w0}, bar ${bar(8, 16)}`, "data-bayes-prefix: the scores, the width, the lead or the bar are not these");
    // the real odds after each word, to a tenth, rounded from the exact fraction
    const tenth = ([a, b]) => { const t = (20n * a + b) / (2n * b); return `${t / 10n}.${t % 10n}`; };
    assert.equal(out[k++], `  the real odds word by word: ${letter.map((_, j) => tenth(odds(letter, j + 1))).join(", ")}`, "data-bayes-prefix: the real odds are not these");
    for (const o of [32, 128]) { const a = answer(letter, o, 16, `odds ${o}`); assert.equal(a.least, a.j, `data-bayes-prefix: odds of ${o} could be proved sooner`); }
    // past what the whole letter holds there is none: no position's exact odds pass 512, so none can clear
    assert.ok([...Array(letter.length + 1).keys()].every((j) => !above(odds(letter, j), 512)), "data-bayes-prefix: some position's odds pass 512");
    answer(letter, 512, 16, "odds 512");
    // on this letter fewer places prove later: at 16 the word the exact odds first pass 64, at 4 a word after it, at 0
    // none; the design gives no law of it
    const [a16, a4, a0] = [16, 4, 0].map((f) => answer(letter, 64, f, `odds 64 at ${f} places`));
    assert.ok(a16.least === a16.j && a4.least === a16.j && a4.j === a16.j + 1 && a0.j === undefined, "data-bayes-prefix: fewer places do not prove odds of 64 later on this letter");
    // a word outside the vocabulary: with dear first the prefix is a word longer; the library is asked its scores below
    const dear = [6, ...letter], d8 = clears(dear, 8, 16);
    assert.equal(out[k++], `with "dear" first: ${after(dear, d8[0])}; the same scores: true`, "data-bayes-prefix: dear does not move the prefix by one word alone");
    // the answer's text, written from §6.57's scores
    const text = prefixText({ odds: 8, places: 16, bar: bar(8, 16), total: letter.length, words: a8.j, known: known(letter, a8.j), leader: 0, runnerUp: 1, leaderScore: lead0, runnerUpScore: run0 }), lines = text.trimEnd().split("\n");
    assert.equal(out[k++], `its text: ${lines.slice(0, 3).join("; ")}; ... ${lines.at(-1)}`, "data-bayes-prefix: the text is not this");
    assert.equal(out[k++], `${Buffer.byteLength(text)} bytes, digest ${sha(text).slice(0, 16)}`, "data-bayes-prefix: the bytes or the digest are not these");
    // a word sooner, the checker finds garden's §6.57 score after one word, which holds the real one
    const sooner = S(0, letter, a8.j - 1, 16);
    assert.ok(Number(sooner) <= real(0, letter, a8.j - 1, 16) && real(0, letter, a8.j - 1, 16) < Number(sooner + width(letter, a8.j - 1)), `data-bayes-prefix: ${sooner} does not hold garden's real score a word sooner`);
    assert.deepEqual(out.slice(k), [
      "the answer: holds",
      `a word sooner: fails: leader-score is ${sooner} at ${a8.j - 1} words, not ${lead0}`,
      `odds 1/2: ${refused("a naive Bayes prefix", "odds of 1/2; at least 1")}`,
      `49 places: ${refused("a naive Bayes prefix", "49 binary places; at most 48")}`,
      `one class: ${refused("a naive Bayes prefix", "a fold of one class: nothing to lead")}`,
    ], "data-bayes-prefix: what the checker and the refusals say is not this");
    // the library, asked the same, and with dear first the same scores and words of the vocabulary
    const { NaiveBayesFold, bayesPrefix } = fw.make.data, fold = new NaiveBayesFold(V, 2);
    docs.forEach((ds, c) => ds.forEach((d) => fold.add(d, c)));
    const p = bayesPrefix(fold, letter, 8, 16), q = bayesPrefix(fold, dear, 8, 16);
    assert.deepEqual([q.leaderScore, q.runnerUpScore, q.known, q.words], [`${lead0}`, `${run0}`, p.known, p.words + 1], "the library's scores move with dear first");
    q.free();
    assert.equal(p.text(), text, "the library's prefix is not this text");
    for (const v of [p, fold]) v.free();
  }
  {
    const src = read("examples/js/pattern-derivative.mjs"), out = printed("pattern-derivative");
    const [B, X] = [98, 120], any = ["not", ["none"]];
    // the rule, not (anything, x, anything, b, anything), and the run of b, as the program builds them
    const rule = ["not", ["seq", [any, cls(X), any, cls(B), any]]], run = ["seq", [cls(B), ["star", cls(B)]]];
    assert.ok(['Pattern.seq([any, one("x"), any, one("b"), any]).complement()', 'Pattern.seq([one("b"), one("b").star()])', 'const week = bytes("lbbx lbx lbbbx");'].every((s) => src.includes(s)), "pattern-derivative: the rule, the run or the week is not the one written here");
    // a log is kept where no b comes after an x; once one has, no longer log is kept, one past that b
    const kept = (log) => !/x.*b/.test(log);
    const dead = (log) => { const b = log.indexOf("b", log.indexOf("x") + 1); return log.includes("x") && b > 0 ? b + 1 : undefined; };
    // the letters: cut at 0 and at each lo and hi + 1 of the rule's classes
    const cuts = [...new Set([0, X, X + 1, B, B + 1])].sort((a, b) => a - b);
    let k = 2;
    const rows = [];
    while ((out[k] || "").startsWith("  state ")) rows.push(out[k++].trim());
    const table = rows.map((l) => { const [, q, acc, alive, ...next] = l.split(" "); return { q: +q, acc: acc === "accept", alive: alive === "alive", next: next.map(Number) }; });
    assert.equal(out[0], `the rule: ${nodesOf(rule)} nodes, ${table.length} states, ${cuts.length} letters`, "pattern-derivative: the rule's nodes, states or letters are not these");
    assert.equal(out[1], `  cuts ${cuts.join(" ")}`, "pattern-derivative: the letters are not cut at the rule's classes");
    // the states numbered as found: breadth first from 0, letters increasing, every state reached
    const order = [0];
    for (let i = 0; i < order.length; i++) for (const q of table[order[i]].next) if (!order.includes(q)) order.push(q);
    assert.deepEqual(order, table.map((r) => r.q), "pattern-derivative: the states are not numbered as found breadth first, or one is never reached");
    // the table walked on every log of up to six symbols over a, b, l, x and z, a symbol of each letter: a state accepts
    // where the log is kept, and is alive where some longer log is kept, which for this rule is where it is kept
    const letter = (sym) => cuts.filter((c) => c <= sym).length - 1;
    assert.deepEqual([..."ablxz"].map((ch) => letter(ch.charCodeAt(0))), cuts.map((_, l) => l), "pattern-derivative: a, b, l, x and z are not one symbol of each letter");
    const walk = (log) => [...log].reduce((q, ch) => table[q].next[letter(ch.charCodeAt(0))], 0);
    const logs = [""];
    for (let i = 0; i < logs.length && logs[i].length < 6; i++) for (const e of "ablxz") logs.push(logs[i] + e);
    for (const log of logs) { const q = walk(log); assert.ok(table[q].acc === kept(log) && table[q].alive === kept(log), `pattern-derivative: the table walked on ${log || "the empty log"} does not say whether it is kept`); }
    assert.deepEqual(out.slice(k, k += 3), ["lbbbx", "lbbxlb", "lbxx"].map((log) => `  ${log}: ${kept(log) ? "kept" : "broken"}, ${dead(log) === undefined ? "never dead" : `dead after ${dead(log)}`}`), "pattern-derivative: the logs are not kept or broken as read");
    // the derivative by x, by §6.58's rules: of a not, the not of the derivative; of the seq, its first part's
    // derivative before the rest, then, the first part matching the empty sequence, x's derivative, empty and dropped,
    // before the rest; the two in the order of their bodies
    const afterX = ["not", ["alt", [["seq", [any, cls(X), any, cls(B), any]], ["seq", [any, cls(B), any]]].sort(byBody)]];
    assert.equal(out[k++], `after x: not, ${nodesOf(afterX)} nodes; then b: ${kept("xb")}, then l: ${kept("xl")}`, "pattern-derivative: what follows an x is not this");
    assert.deepEqual(out.slice(k, k += 2), ["lb", "ll"].map((r) => `  x${r}: ${kept(`x${r}`)}, ${r} after x: ${kept(`x${r}`)}`), "pattern-derivative: the second matcher does not agree with the derivative");
    // the rule with itself is kept once, and not of not is its operand: the rule
    assert.equal(out[k++], "it and its double negation: the rule itself: true", "pattern-derivative: the normal form does not give the rule");
    const week = "lbbx lbx lbbbx", runs = [...week.matchAll(/b+/g)].map((m) => [m.index, m.index + m[0].length]);
    assert.equal(out[k++], `runs of b: ${runs.map(([a, e]) => `${a}..${e}`).join(", ")}`, "pattern-derivative: the runs are not the longest, from the left");
    assert.deepEqual(out.slice(k, k += 2), ["  the runs: holds", `  a run cut short: fails: span 0 (${runs[0][0]}, 2) is not the longest: (${runs[0][0]}, ${runs[0][1]}) is a match`], "pattern-derivative: the checker does not say this");
    const runText = patternText(run);
    assert.equal(out[k++], `b b*: ${runText.trimEnd().split("\n").join("; ")}`, "pattern-derivative: the text of b b* is not this");
    assert.equal(out[k++], `  ${Buffer.byteLength(runText)} bytes, read back the same: true`, "pattern-derivative: b b* is not read back");
    // an alt with its parts out of the order of their bodies is not a pattern's own text
    assert.ok(byBody(cls(98), cls(120)) > 0, "class 98-98 does not come after class 120-120");
    assert.equal(out[k++], "  unsorted: GrammarError: line 2 does not read: the text is not a pattern's canonical text", "pattern-derivative: the unsorted text is not refused");
    // the automaton's text, written from the table walked above and the rule's own digest
    const automaton = `${["pattern-automaton", `pattern ${sha(patternText(rule))}`, `states ${table.length}`, `cuts ${cuts.join(" ")}`, ...rows].join("\n")}\n`;
    assert.equal(out[k++], `the rule's automaton: ${Buffer.byteLength(automaton)} bytes, digest ${sha(automaton).slice(0, 16)}`, "pattern-derivative: the automaton's bytes or digest are not these");
    assert.deepEqual(out.slice(k), [`${table.length - 1} states: BudgetSpent: the budget of ${table.length - 1} evaluations is spent`, `z to a: ${refused("a pattern", "the range 122-97 begins above its end")}`], "pattern-derivative: the refusals are not these");
    // the library, asked the same
    const { Pattern, Automaton } = fw.ground.pattern;
    const one = (s) => Pattern.symbols([[s, s]]), anyP = Pattern.nothing().complement();
    const ruleP = Pattern.seq([anyP, one(X), anyP, one(B), anyP]).complement(), day = Automaton.compile(ruleP, 16), d = ruleP.derivative(X);
    assert.equal(ruleP.text(), patternText(rule), "the library's rule is not this text");
    assert.equal(d.text(), patternText(afterX), "the library's derivative by x is not this text");
    assert.equal(day.text(), automaton, "the library's automaton is not this text");
    assert.ok(day.matches(new TextEncoder().encode("lbbbx")) && !day.matches(new TextEncoder().encode("lbbxlb")), "the library's automaton does not keep lbbbx and break lbbxlb");
    for (const v of [anyP, ruleP, day, d]) v.free();
  }
});

// the five programs of 0.9.10, each held to its own claims apart from the library: every record and value written
// again from the fields §6.59 and §6.60 list, the ruling in force found by a walk of §6.59's four cases, the calls
// counted against each differing argument, multi-pi in exact fractions from the table's own counts and Scott's pi
// from the pair's, and every arrangement of the beds judged, the 20 drawn ones dealt by a port of the seeded stream
// held to SplitMix64's published outputs and FNV-1a's. Each writer is first held to the digest the design prints for
// its own worked example. Then the library is asked the same
test("the five programs of 0.9.10 hold their own claims: each record written again from the design's fields to its bytes and digest, the ruling in force walked from §6.59's cases, the calls counted, multi-pi in exact fractions, and every arrangement of the beds judged or dealt again", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const B = (x) => (x instanceof Uint8Array ? Buffer.from(x) : Buffer.from(String(x)));
  const bytesOf = (...xs) => xs.map((x) => Buffer.from(x));
  // a field is `<name> SP <length> LF <value> LF`; a ledger record its kind, prev and streams, then its own fields
  const field = (name, value) => { const v = B(value); return Buffer.concat([Buffer.from(`${name} ${v.length}\n`), v, Buffer.from("\n")]); };
  const fieldsOf = (pairs) => Buffer.concat(pairs.map(([n, v]) => field(n, v)));
  const ZERO = "0".repeat(64);
  const record = (kind, prev, pairs) => fieldsOf([["kind", kind], ["prev", prev], ["streams", "-"], ...pairs]);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const frac = (p, q) => { p = BigInt(p); q = BigInt(q); const g = gcd(p < 0n ? -p : p, q); return q / g === 1n ? `${p / g}` : `${p / g}/${q / g}`; };
  // §6.59: the record of a check holds the claim and the certificate by their digests and lengths
  const claimPairs = (claim, cert, checker, verdict, reasons) => [["in.claim", sha(B(claim))], ["in.claim.bytes", B(claim).length], ["in.certificate", sha(B(cert))], ["in.certificate.bytes", B(cert).length], ["in.checker", checker], ["out.verdict", verdict], ["out.reasons", reasons.length], ...reasons.map((r, i) => [`out.reason.${i}`, r])];
  const claimRecord = (claim, cert, checker, verdict, reasons, prev = ZERO) => record("claim", prev, claimPairs(claim, cert, checker, verdict, reasons));
  const two = claimRecord("2 + 2 = 4", "", "sum", "holds", []);
  assert.equal(`${sha("2 + 2 = 4")} ${two.length} ${sha(two)}`, "e93dff0d1076b537cd1bd659d14bb77d5fd47db13204a227cb3cd66e81dd454c 355 712b834b28c3c1f3eadfc220fef14df9c74a878524874b5d98723793364beec9", "§6.59's worked claim is not written as the design writes it");
  // a ruling is chained after the one it replaces, and its id is the hash of its bytes
  const ruling = (key, replaces, body) => { const bytes = record("ruling", replaces, [["in.key", key], ["in.body", body]]); return { key, replaces, body, bytes, id: sha(bytes) }; };
  // how a key stands: the first of absent, a fork (the smallest id two replace, and those that replace it), a missing
  // link (the smallest ruling whose predecessor is not there) and a chain walked from the 64 zeros; ids as hex texts
  const stand = (list, key) => {
    const R = [...new Map(list.filter((r) => r.key === key).map((r) => [r.id, r])).values()];
    if (!R.length) return ["absent", undefined, []];
    const by = new Map();
    for (const r of R) by.set(r.replaces, [...(by.get(r.replaces) ?? []), r.id].sort());
    const forks = [...by.keys()].filter((x) => by.get(x).length > 1).sort();
    if (forks.length) return ["fork", forks[0], by.get(forks[0])];
    const ids = new Set(R.map((r) => r.id)), torn = R.filter((r) => r.replaces !== ZERO && !ids.has(r.replaces)).sort((p, q) => (p.id < q.id ? -1 : 1));
    if (torn.length) return ["missing", torn[0].replaces, [torn[0].id]];
    const chain = [];
    for (let at = ZERO; by.has(at); at = chain.at(-1)) chain.push(by.get(at)[0]);
    assert.equal(chain.length, R.length, `${key}: the walk from the 64 zeros does not take every ruling`);
    return ["chain", undefined, chain];
  };
  const successionRecord = (key, [standing, replaces, ids]) => record("succession", ZERO, [["in.key", key], ["out.standing", standing], ["out.replaces", replaces ?? "-"], ["out.ids", ids.length ? ids.join(",") : "-"]]);
  const ra = ruling("rate", ZERO, "1/4"), rb = ruling("rate", ra.id, "1/5"), rc = ruling("rate", ra.id, "1/6");
  const sab = successionRecord("rate", stand([rb, ra, ra], "rate")), fab = successionRecord("rate", stand([rb, ra, ra, rc], "rate"));
  assert.equal(`${ra.bytes.length} ${ra.id} ${sab.length} ${sha(sab)} ${sha(fab)}`, "127 270787297be224f1d06403db1c5bd33c79995fdb7ed414ba58f3660b3acd82f1 298 1467da4582620a8bed5c562c6a898e3a80f8d29e38e824b8452001c144427149 893ff7714930bd2f2b9d6d1fa16158fcab994ce3b7cba8869446a37d7ebb6bc0", "§6.59's worked ruling and successions are not written as the design writes them");
  // an exposure: each differing argument's count of calls, their sum and share, and the sight; a list's digest is the
  // SHA-256 of each item's `<length> LF <bytes> LF`
  const listDigest = (xs) => sha(Buffer.concat(xs.flatMap((x) => [Buffer.from(`${x.length}\n`), x, Buffer.from("\n")])));
  const expose = (calls, differ) => { const counts = differ.map((d) => calls.filter((x) => x.equals(d)).length), exposed = counts.reduce((s, n) => s + n, 0); return { counts, exposed, met: counts.filter((n) => n > 0).length, sight: !differ.length ? "nothing" : exposed ? "exposed" : "blind", share: calls.length ? frac(exposed, calls.length) : undefined }; };
  const exposureRecord = (calls, differ) => { const e = expose(calls, differ); return record("exposure", ZERO, [["in.calls", calls.length], ["in.calls.digest", listDigest(calls)], ["in.differ", differ.length], ["in.differ.digest", listDigest(differ)], ["out.sight", e.sight], ["out.exposed", e.exposed], ["out.share", e.share ?? "-"], ["out.met", e.met], ["out.counts", e.counts.length ? e.counts.join(",") : "-"]]); };
  const ex = exposureRecord(bytesOf("a", "b", "a", "c"), bytesOf("a", "z"));
  assert.equal(`${ex.length} ${sha(ex)}`, "378 69b13d2705eb7ee42ebe10affa95738d14f22edc12225f07cbcdd2876f6afd30", "§6.59's worked exposure is not written as the design writes it");
  // §6.60: multi-pi over whole numbers, T the judgements, S the agreeing ordered pairs of an item's, Q the counts squared
  const multiPi = (table, c) => {
    const T = BigInt(table.length * c), C = BigInt(c - 1), counts = table[0].map((_, k) => table.reduce((s, row) => s + row[k], 0));
    const S = BigInt(table.flat().reduce((s, n) => s + n * (n - 1), 0)), Q = BigInt(counts.reduce((s, n) => s + n * n, 0));
    return { counts, S, observed: frac(S, T * C), expected: frac(Q, T * T), pi: frac(S * T - C * Q, C * (T * T - Q)) };
  };
  const manyRecord = (table, c) => { const v = multiPi(table, c); return fieldsOf([["record", "many-coders"], ["coders", c], ["items", table.length], ["counts", v.counts.join(" ")], ["agreeing", v.S], ["observed", v.observed], ["expected", v.expected], ["pi", v.pi]]); };
  const one = manyRecord([[2, 1]], 3), oneV = multiPi([[2, 1]], 3);
  assert.equal(`${oneV.counts.join(" ")} ${oneV.S} ${oneV.observed} ${oneV.expected} ${oneV.pi} ${one.length} ${sha(one)}`, "2 1 2 1/3 5/9 -1/2 109 aa222e17fb7a5c131ea4cc5d87c68cd2b74a9de8b4e7ed2a8c2fbf8b433c1593", "§6.60's worked table is not written as the design writes it");
  // the block test: every arrangement within the blocks, the identity first, or `draws` of them dealt from the seed
  const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
  const within = (blocks) => blocks.reduce((acc, n, j) => { const start = blocks.slice(0, j).reduce((s, m) => s + m, 0), ps = perms(Array.from({ length: n }, (_, i) => start + i)); return acc.flatMap((a) => ps.map((p) => [...a, ...p])); }, [[]]);
  const statOf = (values, weights, order) => order.reduce((s, u, i) => s + weights[i] * values[u], 0);
  const inTail = (tail, T, t) => (tail === "upper" ? T >= t : tail === "lower" ? T <= t : Math.abs(T) >= Math.abs(t));
  // the seeded stream, ported: SplitMix64 keyed by the seed and the stream's name hashed by FNV-1a, a draw a counter
  const M64 = (1n << 64n) - 1n, GAMMA = 0x9e3779b97f4a7c15n;
  const mix = (z) => { z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & M64; z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & M64; return z ^ (z >> 31n); };
  const fnv = (s) => [...Buffer.from(s)].reduce((h, x) => ((h ^ BigInt(x)) * 0x100000001b3n) & M64, 0xcbf29ce484222325n);
  assert.deepEqual([...[1n, 2n, 3n].map((k) => mix((GAMMA * k) & M64)), fnv(""), fnv("a"), fnv("foobar")].map((x) => x.toString(16).padStart(16, "0")), ["e220a8397b1dcdaf", "6e789e6aa1b965f4", "06c45d188009454f", "cbf29ce484222325", "af63dc4c8601ec8c", "85944171f73967e8"], "the port's mix is not SplitMix64's or its hash not FNV-1a, whose published outputs these are");
  const stream = (seed, name) => { const key = mix(BigInt(seed) ^ fnv(name)), at = (k) => mix((key + GAMMA * (k + 1n)) & M64); let next = 0n; return { at, draw: () => at(next++) }; };
  // a uniform draw below n passes over a draw past the last whole multiple of n; each block shuffled from the top
  const below = (s, n) => { const N = BigInt(n), limit = ((1n << 64n) / N) * N; for (;;) { const x = s.draw(); if (x < limit) return Number(x % N); } };
  const dealt = (blocks, seed, name, k) => {
    const s = stream(stream(seed, name).at(BigInt(k)), name), order = Array.from({ length: blocks.reduce((a, n) => a + n, 0) }, (_, i) => i);
    let start = 0;
    for (const n of blocks) { for (let top = n - 1; top >= 1; top--) { const j = start + below(s, top + 1); [order[start + top], order[j]] = [order[j], order[start + top]]; } start += n; }
    return order;
  };
  const blockData = (blocks, values, weights) => fieldsOf([["record", "block-data"], ["blocks", blocks.join(" ")], ["values", values.join(" ")], ["weights", weights.join(" ")]]);
  const blockTestPlain = (values, weights, blocks, tail, draws, seed, name) => {
    const all = within(blocks), t = statOf(values, weights, all[0]), exact = all.length - 1 <= draws;
    const judged = exact ? all.slice(1) : Array.from({ length: draws }, (_, k) => dealt(blocks, seed, name, k)), extreme = judged.filter((o) => inTail(tail, statOf(values, weights, o), t)).length;
    return { blocks, tail, draws, seed, name, data: sha(blockData(blocks, values, weights)), t, extreme, m: judged.length, exact, p: frac(extreme + 1, judged.length + 1) };
  };
  const blockRecord = (o) => fieldsOf([["record", "block-test"], ["blocks", o.blocks.join(" ")], ["tail", o.tail], ["draws", o.draws], ["seed", o.seed], ["stream", o.name], ["data", o.data], ["observed", o.t], ["extreme", o.extreme], ["arrangements", o.m], ["exact", o.exact ? "yes" : "no"], ["p", o.p]]);
  const W6 = [1, -1, 1, -1, 1, -1], worked = (tail) => blockTestPlain([5, 3, 4, 1, 6, 2], W6, [2, 2, 2], tail, 100, 1, "example"), wu = blockRecord(worked("upper"));
  assert.deepEqual([worked("upper").t, ...["upper", "lower", "both"].map((tail) => `${worked(tail).extreme} ${worked(tail).p}`), `${wu.length} ${sha(wu)}`], [9, "0 1/8", "7 1", "1 1/4", "222 25eda16d29af240f277ebf6687ca5e332024f12b78b3fbc8f651e25dad1ae60c"], "§6.60's worked block test is not judged and written as the design gives it");
  {
    const src = read("examples/js/ledger-claim.mjs"), out = printed("ledger-claim"), scale = "the steward's scale";
    // the program's four entries and the swapped ticket, written here and found in its source
    const [claim, ticket] = ["marrow, entry 7: 4.2 kg", "scale 2 at 10:40: 4.21 kg"], swapped = "scale 2 at 10:40: 4.12 kg";
    const entries = [[claim, ticket, "holds", []], ["onion, entry 3: the heaviest of its class", "entries 1 to 5 weighed", "refused", ["entry 5 is heavier: 1.31 kg, not 1.27 kg"]], ["pumpkin, entry 9: 31 kg", "", "unevaluated", ["OutsideDomain: a weight is not defined here: above 30 kg"]], ["leeks: the longest of the class", "", "nothing", []]];
    assert.ok(has(src, [...entries.flat(2), scale, swapped].map((s) => JSON.stringify(s))), "ledger-claim: the entries are not the ones written here");
    const marrow = claimRecord(claim, ticket, scale, "holds", []), kept = (x) => `${sha(x).slice(0, 16)}, ${Buffer.byteLength(x)} bytes`;
    // the ledger chains each record after the one before; the first's prev is the 64 zeros its bytes write
    let head = ZERO;
    for (const [c, t, v, r] of entries) head = sha(claimRecord(c, t, scale, v, r, head));
    // the first field that differs from the marrow's record names what the checker finds
    const firstOff = (pairs) => pairs.find(([n, v], i) => String(claimPairs(claim, ticket, scale, "holds", [])[i]?.[1]) !== String(v))[0];
    const offTicket = firstOff(claimPairs(claim, swapped, scale, "holds", [])), offVerdict = firstOff(claimPairs(claim, ticket, scale, "refused", ["too light"]));
    assert.deepEqual([offTicket, offVerdict], ["in.certificate", "out.verdict"], "ledger-claim: the swapped ticket and the verdict read as refused do not first differ where the checker says");
    assert.deepEqual(out, [
      "the marrow: holds, 0 reasons",
      `  claim ${kept(claim)}`,
      `  ticket ${kept(ticket)}`,
      `  record: claim, ${claimPairs(claim, ticket, scale, "holds", []).length} fields, ${marrow.length} bytes, digest ${sha(marrow).slice(0, 16)}`,
      `  with a ticket of 1000000 bytes: ${claimRecord(claim, Buffer.alloc(1000000), scale, "holds", []).length} bytes`,
      ...entries.slice(1).map(([c, , v, r]) => `the ${c.split(/[,:]/)[0]}: ${v}${r.length ? `: ${r[0]}` : ""}`),
      `the show's ledger: ${entries.length} records, head ${head.slice(0, 16)}`,
      // the first record's prev is the 64 zeros its own bytes write, so alone its hash is the head
      "  the marrow's alone: head is its digest: true",
      "the marrow's record: holds",
      `  against a ticket with two digits swapped: fails: ${offTicket} is not the certificate's digest and length`,
      `  read as refused: fails: ${offVerdict} is "holds", not refused`,
      `holds with a reason: ${refused("a claim record", "holds with 1 reason; holds and nothing carry none, refused and unevaluated one or more")}`,
      `no checker: ${refused("a claim record", "a checker's name is empty")}`,
      `"maybe": ${refused("a claim record", '"maybe" is no verdict; the verdicts are holds, refused, nothing and unevaluated')}`,
    ], "ledger-claim: what the program prints is not what its entries give");
    // the library, asked the same
    const { Claim, Ledger } = fw.measure.ledger, enc = (s) => new TextEncoder().encode(s), lib = new Claim(enc(claim), enc(ticket), scale, "holds", []), L = new Ledger();
    assert.ok(Buffer.from(lib.bytes()).equals(marrow), "the library's record of the marrow is not this one");
    for (const [c, t, v, r] of entries) { const x = new Claim(enc(c), enc(t), scale, v, r); L.append(x.kind, x.fields()); x.free(); }
    assert.equal(L.head, head, "the library's ledger of the four entries has another head");
    for (const v of [lib, L]) v.free();
  }
  {
    const src = read("examples/js/ledger-supersede.mjs"), out = printed("ledger-supersede"), K = "market day";
    const first = ruling(K, ZERO, "saturday"), second = ruling(K, first.id, "friday"), third = ruling(K, first.id, "thursday"), minutes = [second, first, first];
    assert.ok(has(src, ['new Ruling("market day", ZERO, "saturday")', 'new Ruling("market day", first.id, "friday")', 'new Ruling("market day", first.id, "thursday")', "const minutes = [second, first, first];", "inForce([first, second, second, first]", "inForce([second]", '"fair day"']), "ledger-supersede: the rulings are not the ones written here");
    const short = (id) => id.slice(0, 8), body = new Map([first, second, third].map((r) => [r.id, r.body]));
    const now = stand(minutes, K), nowB = successionRecord(K, now), fork = stand([first, second, third], K), torn = stand([second], K);
    assert.deepEqual(out, [
      `the first ruling: ${first.body}, ${first.bytes.length} bytes, id ${short(first.id)}`,
      `  the second replaces ${short(second.replaces)}: ${second.body}, ${second.bytes.length} bytes, id ${short(second.id)}`,
      `${K}: ${now[0]}, ${now[2].map(short).join(" then ")}; in force: ${body.get(now[2].at(-1))}`,
      `  a succession record of ${nowB.length} bytes, digest ${sha(nowB).slice(0, 16)}`,
      `  in another order and joined with itself: the same: ${successionRecord(K, stand([first, second, second, first], K)).equals(nowB)}`,
      `with thursday also replacing saturday: ${fork[0]} at ${short(fork[1])}`,
      `  ${fork[2].map(short).join(" and ")} replace it; in force: none`,
      `friday alone: ${torn[0]}, ${short(torn[2][0])} replaces ${short(torn[1])}`,
      `fair day: ${stand(minutes, "fair day")[0]}`,
      "friday read back: friday, the same id: true",
      "the chain: holds",
      `saturday alone in force: fails: the chain lists 1 id for ${new Set(minutes.map((r) => r.id)).size} rulings of the key`,
      `no key: ${refused("a ruling", "a ruling's key is empty")}`,
      `replacing "saturday": ${refused("a ruling", 'replaces "saturday": an id is 64 lowercase hex digits')}`,
      `the first 40 bytes of friday: ${refused("a ruling", "the bytes do not read as fields written in their one form")}`,
    ], "ledger-supersede: what the program prints is not what its rulings give");
    // the library, asked the same
    const { Ruling, inForce } = fw.measure.ledger, lib = [first, second, third].map((r) => new Ruling(r.key, r.replaces, r.body));
    assert.deepEqual(lib.map((r) => r.id), [first.id, second.id, third.id], "the library's rulings have other ids");
    const s = inForce([lib[1], lib[0], lib[0]], K), f = inForce(lib, K);
    assert.ok(Buffer.from(s.bytes()).equals(nowB) && Buffer.from(f.bytes()).equals(successionRecord(K, fork)), "the library's chain or fork is not this record");
    for (const v of [...lib, s, f]) v.free();
  }
  {
    const src = read("examples/js/ledger-exposure.mjs"), out = printed("ledger-exposure");
    const sold = ["bread", "jam", "bread", "honey", "milk", "honey", "eggs"], morning = ["bread", "jam", "bread"], differs = ["honey", "eggs"];
    const listed = (xs) => `items(${JSON.stringify(xs).replace(/,/g, ", ")})`;
    assert.ok(has(src, [listed(sold), listed(morning), listed(differs), "day.slice(0, 4)", "met.differDigest, [2, 0])", "new Exposure(2, met.callsDigest"]), "ledger-exposure: the sales are not the ones written here");
    const day = bytesOf(...sold), differ = bytesOf(...differs), e = expose(day, differ), rec = exposureRecord(day, differ), back = [...day].reverse();
    const told = (calls, d) => { const x = expose(calls, d); return `${x.sight}, ${x.exposed} of ${calls.length} calls, share ${x.share ?? "none"}`; };
    const [am, pm] = [expose(day.slice(0, 4), differ), expose(day.slice(4), differ)];
    assert.deepEqual(out, [
      `the day: ${told(day, differ)}`,
      `  counts ${e.counts.join(",")}: ${e.met} of the ${differ.length} items met`,
      `  an exposure record of ${rec.length} bytes, digest ${sha(rec).slice(0, 16)}`,
      `the morning: ${told(bytesOf(...morning), differ)}`,
      `with nothing differing: ${told(day, [])}`,
      `no sales: ${told([], differ)}`,
      `cut after four sales: ${am.counts.join(",")} and ${pm.counts.join(",")}`,
      `  together ${am.counts.map((n, i) => n + pm.counts[i]).join(",")}, the day's ${e.counts.join(",")}`,
      `the day backwards: the same counts: ${expose(back, differ).counts.join(",") === e.counts.join(",")}`,
      `  the same digest of the sales: ${listDigest(back) === listDigest(day)}`,
      "the day's record: holds",
      `eggs said unmet: fails: argument 1 is met ${e.counts[1]} time${e.counts[1] === 1 ? "" : "s"}, not 0`,
      `honey twice: ${refused("an exposure", "a differing argument is given twice")}`,
      `3 counted of 2 sales: ${refused("an exposure", "the counts sum to 3, above 2 calls")}`,
    ], "ledger-exposure: what the program prints is not what its sales give");
    // the library, asked the same
    const lib = fw.measure.ledger.exposure(day, differ);
    assert.ok(Buffer.from(lib.bytes()).equals(rec), "the library's exposure of the day is not this record");
    lib.free();
  }
  {
    const src = read("examples/js/stat-fleiss.mjs"), out = printed("stat-fleiss");
    const judged = [[0, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 2], [2, 2, 2], [1, 0, 1], [2, 2, 1], [0, 0, 0]], rowOf = (labels) => [0, 1, 2].map((g) => labels.filter((x) => x === g).length);
    assert.ok(has(src, [judged.map((j) => JSON.stringify(j).replace(/,/g, ", ")).join(", "), "manyCoders([[2, 1, 0], [2, 1, 0]], 3)", "manyCoders([[3, 0, 0], [0, 0, 3]], 3)", "table.slice(1)", "fold.addLabels([...labels].reverse())", "(i < 4 ? front : back).add(row)"]), "stat-fleiss: the judgements, the fold or the halves are not the ones written here");
    const table = judged.map(rowOf), v = multiPi(table, 3), rec = manyRecord(table, 3);
    // two judges: Scott's pi as §6.31 forms it, from the pair's agreements D and pooled counts, apart from multi-pi
    const pair = judged.map(([a, b]) => [a, b]), N = BigInt(pair.length), D = BigInt(pair.filter(([a, b]) => a === b).length);
    const pooled = [0, 1, 2].map((g) => BigInt(pair.flat().filter((x) => x === g).length)), Qp = pooled.reduce((s, n) => s + n * n, 0n), scott = frac(4n * N * D - Qp, 4n * N * N - Qp);
    assert.equal(multiPi(pair.map(rowOf), 2).pi, scott, "stat-fleiss: with two judges multi-pi is not Scott's pi");
    const least = multiPi([[2, 1, 0], [2, 1, 0]], 3).pi, most = multiPi([[3, 0, 0], [0, 0, 3]], 3).pi;
    assert.deepEqual([least, most], [frac(-1, 3 - 1), "1"], "stat-fleiss: pi is not at its bounds where every jar has the same row and where every jar is unanimous");
    assert.deepEqual(out, [
      `the rows: ${table.map((r) => r.join("")).join(" ")}`,
      `${table.length} jars, 3 judges: counts ${v.counts.join(" ")}, ${v.S} agreeing pairs of judgements`,
      `  observed ${v.observed}, by chance ${v.expected}, pi ${v.pi}`,
      `  ${rec.length} bytes, digest ${sha(rec).slice(0, 16)}`,
      "folded from the labels: the same: true",
      "  two halves merged: the same: true",
      `the first two judges: pi ${scott}, Scott's pi ${scott}`,
      `every jar 2 gold, 1 silver: pi ${least}`,
      `every jar unanimous: pi ${most}`,
      "the value: holds",
      "the value of the last seven jars: fails: the coders, the items or the counts are not the table's",
      `a jar with a gap: ${refused("the agreement of many coders", "an item judged 2 times by 3 coders: a gap, or a judgement too many")}`,
      `all gold: ${refused("the agreement of many coders", "every judgement is in category 0, so chance agrees on everything and pi is 0/0")}`,
    ], "stat-fleiss: what the program prints is not what its table gives");
    // the library, asked the same
    const lib = fw.measure.stat.manyCoders(table, 3);
    assert.ok(Buffer.from(lib.bytes()).equals(rec), "the library's value of the jars is not this one");
    lib.free();
  }
  {
    const src = read("examples/js/stat-permutation-block.mjs"), out = printed("stat-permutation-block");
    const crops = [14, 11, 9, 8, 12, 12, 15, 10, 7, 8, 13, 9], pairs = [2, 2, 2, 2, 2, 2], weights = crops.map((_, i) => (i % 2 ? -1 : 1));
    assert.ok(has(src, [`const crops = ${JSON.stringify(crops).replace(/,/g, ", ")};`, `const pairs = ${JSON.stringify(pairs).replace(/,/g, ", ")};`, "(i % 2 ? -1 : 1)", 'seed, "beds")', 'test(crops, "upper", 100, 1n)', 'test(crops, "upper", 100, 9n)', 'test(crops, "upper", 20, 7n)', "(i < 2 ? c + 5 : c)", '"13"']), "stat-permutation-block: the beds are not the ones written here");
    const run = (values, tail, draws, seed) => blockTestPlain(values, weights, pairs, tail, draws, seed, "beds"), told = (x) => `t ${x.t}, ${x.extreme} of ${x.m} others, p ${x.p}`;
    const upper = run(crops, "upper", 100, 1), richer = crops.map((c, i) => (i < 2 ? c + 5 : c)), drawn = run(crops, "upper", 20, 7), rec = blockRecord(drawn);
    assert.notEqual(sha(blockData(pairs, richer, weights)), drawn.data, "stat-permutation-block: the richer crops have the data's digest");
    assert.deepEqual(out, [
      `the new feed heavier: ${told(upper)}, exact: ${upper.exact}`,
      ...["lower", "both"].map((tail) => `${tail}: ${told(run(crops, tail, 100, 1))}`),
      `the first pair 5 kg richer: ${told(run(richer, "upper", 100, 1))}`,
      `seed 9: the same p: ${run(crops, "upper", 100, 9).p === upper.p}`,
      `20 drawn from seed 7: ${told(drawn)}, exact: ${drawn.exact}`,
      `  key: ${drawn.tail}, ${drawn.draws} draws, seed ${drawn.seed}, stream ${drawn.name}, data ${drawn.data.slice(0, 16)}`,
      `  ${rec.length} bytes, digest ${sha(rec).slice(0, 16)}`,
      "replayed: holds",
      "against the richer crops: fails: the data's digest is another's",
      `t said to be 13: fails: t is ${drawn.t}, not 13`,
      `five pairs: ${refused("the block test", `the blocks hold 10 units for ${crops.length} values`)}`,
      `"higher": ${refused("the block test", '"higher" is no tail; the tails are upper, lower and both')}`,
    ], "stat-permutation-block: what the program prints is not what its beds give");
    // the library, asked the same: the exact test and the drawn one, to the byte
    const { blockTest } = fw.measure.stat, ex = blockTest(crops, weights, pairs, "upper", 100, 1n, "beds"), dr = blockTest(crops, weights, pairs, "upper", 20, 7n, "beds");
    assert.ok(Buffer.from(ex.bytes()).equals(blockRecord(upper)) && Buffer.from(dr.bytes()).equals(rec), "the library's block tests of the beds are not these records");
    for (const x of [ex, dr]) x.free();
  }
});

// the program of 0.9.11, held to its own claims apart from the library: the notices counted again by a pass of the
// test's own, the ratio, the order and a threshold in whole bits by whole numbers alone, the bytes written from the
// fields §6.61 lists, and each logarithm held between the ends of a ladder of squarings written here. The counting is
// first held to Church and Hanks's sentence at two reaches, the bytes to §6.61's shortest and longest, the ratio to
// the library's worked "set off", the order to §6.61's two ratios one enclosure cannot tell apart (asked of the
// library too), and the ladder to
// log₂ 3 and log₂ 10 as published. Then the library is asked the same
test("the program of 0.9.11 holds its own claims: the notices counted again, the ratio, the order and the threshold by whole numbers, the bytes from §6.61's fields, and each logarithm held by a ladder of the test's own", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const out = read("examples/out/tally-association.js.txt").split("\n").filter((l) => l);
  const refused = (reason) => `OutsideDomain: the association is not defined here: ${reason}`;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const frac = ([p, q]) => { const g = gcd(p, q); return q / g === 1n ? `${p / g}` : `${p / g}/${q / g}`; };
  // x then y counted in marks, each a word or a cut (null), at reach r: each y adds the x's at most r places before it
  // with no cut between
  const counted = (marks, x, y, r) => {
    let pair = 0, first = 0, second = 0, tokens = 0;
    marks.forEach((m, j) => {
      if (m === null) return;
      tokens++;
      if (m === x) first++;
      if (m !== y) return;
      second++;
      for (let i = j - 1; i >= 0 && j - i <= r && marks[i] !== null; i--) if (marks[i] === x) pair++;
    });
    return { pair, first, second, tokens, reach: r };
  };
  // the ratio c·n / (a·b), or over the reach r, as two whole numbers
  const ratioOf = (v, adjusted = false) => { const [c, n, a, b, r] = [v.pair, v.tokens, v.first, v.second, v.reach].map(BigInt); return [c * n, a * b * (adjusted ? r : 1n)]; };
  // the order by the ratio over the reach: c₁n₁ · r₂a₂b₂ against c₂n₂ · r₁a₁b₁
  const cmp = (l, m) => { const [p, q] = ratioOf(l, true), [s, t] = ratioOf(m, true); return p * t < s * q ? -1 : p * t > s * q ? 1 : 0; };
  const above = (v, k) => { const [p, q] = ratioOf(v); return k >= 0 ? p > q << BigInt(k) : p << BigInt(-k) > q; };
  const power = ([p, q]) => { const g = gcd(p, q); return [p / g, q / g].every((x) => (x & (x - 1n)) === 0n); };
  // log₂ of p/q in units of 2^-K, between lo and hi with hi above it: p/q is 2^e · y, y in [1, 2) held to P binary
  // places and squared K times, a square at 2 or past it a bit of 1, halved; once rounding every step down, which
  // keeps the bits read, as a number, at or below the true value's, and once up, which keeps them and one more unit
  // above it
  const K = 64n, P = 320n, ONE = 1n << P;
  const ladder = ([p, q]) => {
    const scaled = (e) => (e >= 0n ? [p, q << e] : [p << -e, q]);
    let e = BigInt(p.toString(2).length - q.toString(2).length);
    while (((u, v) => u < v)(...scaled(e))) e--;
    while (((u, v) => u >= 2n * v)(...scaled(e))) e++;
    const [u, v] = scaled(e);
    const run = (up) => {
      let y = (u * ONE + (up ? v - 1n : 0n)) / v, bits = 0n;
      for (let i = 0n; i < K; i++) {
        y = (y * y + (up ? ONE - 1n : 0n)) >> P;
        bits <<= 1n;
        if (y >= 2n * ONE) { bits |= 1n; y = (y + (up ? 1n : 0n)) >> 1n; }
      }
      return bits;
    };
    return [(e << K) + run(false), (e << K) + run(true) + 1n];
  };
  const decimals = (units, d) => (units * 10n ** BigInt(d)) >> K;
  for (const [x, digits] of [[3n, 15849625007211561n], [10n, 33219280948873623n]]) {
    const [lo, hi] = ladder([x, 1n]);
    assert.deepEqual([decimals(lo, 16), decimals(hi, 16)], [digits, digits], `the ladder does not hold log₂ ${x} as published`);
  }
  // a field is `<name> SP <length> LF <value> LF`, and an association its record and five numbers
  const field = (name, value) => { const v = Buffer.from(String(value)); return Buffer.concat([Buffer.from(`${name} ${v.length}\n`), v, Buffer.from("\n")]); };
  const bytesOf = (v) => Buffer.concat([["record", "tally-association"], ["reach", v.reach], ["pair", v.pair], ["first", v.first], ["second", v.second], ["tokens", v.tokens]].map(([n, x]) => field(n, x)));
  const most = 2n ** 64n - 1n;
  assert.deepEqual([bytesOf({ reach: 1, pair: 0, first: 1, second: 1, tokens: 1 }).length, bytesOf({ reach: 1024, pair: most, first: most, second: most, tokens: most }).length], [79, 162], "the bytes are not 79 to 162 long, as §6.61 says");
  const sentence = "Library workers were prohibited from saving books from this heap of ruins".split(" ");
  assert.deepEqual([4, 3].map((r) => counted(sentence, "prohibited", "from", r)), [{ pair: 2, first: 1, second: 2, tokens: 12, reach: 4 }, { pair: 1, first: 1, second: 2, tokens: 12, reach: 3 }], "Church and Hanks's sentence is not counted as §6.61 counts it");
  assert.equal(frac(ratioOf({ pair: 463, first: 13046, second: 20693, tokens: 44344077, reach: 1 })), "20531307651/269960878", "set off's ratio is not the library's worked one");
  const huge = (c) => ({ pair: 2 ** 50 - c, first: 2 ** 50, second: 2 ** 50, tokens: 2n ** 62n, reach: 1 });
  assert.equal(cmp(huge(1), huge(2)), 1, "§6.61's two ratios at 2^62 tokens are not ordered");
  assert.ok(power(ratioOf({ pair: 1, first: 2, second: 2, tokens: 8, reach: 1 })) && !power(ratioOf({ pair: 2, first: 1, second: 2, tokens: 12, reach: 4 })), "§6.61's point 1 is not a power of two, or log₂ 12 is");

  // the program: the parish magazine's three notices with a cut between each, at a reach of 4
  const src = read("examples/js/tally-association.mjs");
  const notices = ["the jumble sale opens at ten in the village hall", "home made jam and home made cakes at the jumble sale", "bring your jumble to the hall before the sale on saturday"];
  assert.ok([...notices, "new PairFold(4, 1000)", "new Association(3, 3, 3, 32, 4)", "new Association(1, 1, 1, 32, 0)", "new Association(5, 1, 3, 32, 4)"].every((s) => src.includes(s)), "tally-association: the notices or the counts are not the ones written here");
  const marks = notices.flatMap((n, i) => [...(i ? [null] : []), ...n.split(" ")]);
  const of = (x, y) => counted(marks, x, y, 4);
  const sale = of("jumble", "sale"), home = of("home", "made"), jam = of("made", "jam"), back = of("sale", "jumble");
  // two ends as decimals that hold them, from the ladder widened by 2^-43, past what the library's ends may stand
  // from the value: the decimals are the same for any ends that close
  const W = 1n << (K - 43n);
  const ends = (r) => {
    if (power(r)) { const [lo] = ladder(r), whole = (lo + W) >> K; return `exactly ${whole}.0000`; }
    const [lo, hi] = ladder(r), down = decimals(lo - W, 4), up = -decimals(-(hi + W), 4);
    assert.deepEqual([down, up], [decimals(hi, 4), -decimals(-lo, 4)], `the four places of log₂ ${frac(r)} are too near a step to be read`);
    const four = (n) => `${n / 10000n}.${String(n % 10000n).padStart(4, "0")}`;
    return `${four(down)} to ${four(up)}`;
  };
  const word = (o) => (o < 0 ? "below" : o > 0 ? "above" : "equal");
  const rec = bytesOf(sale), ofSale = ladder(ratioOf(sale)), forged = { pair: 3, first: 3, second: 3, tokens: 32, reach: 4 };
  // home then made's ratio is a power of two, so its ends are one point, its exponent; the ladder puts jumble then
  // sale's value away from it
  const point = ((r) => { const g = gcd(...r); return BigInt((r[0] / g).toString(2).length - (r[1] / g).toString(2).length) << K; })(ratioOf(home));
  assert.ok(power(ratioOf(home)) && (point < ofSale[0] || ofSale[1] <= point), "home then made's point is not apart from jumble then sale's value");
  assert.deepEqual(out, [
    `jumble then sale: pair ${sale.pair}, jumble ${sale.first}, sale ${sale.second}, ${sale.tokens} words, reach 4`,
    `  ratio ${frac(ratioOf(sale))}, ${ends(ratioOf(sale))} bits`,
    `  over the reach: ${ends(ratioOf(sale, true))} bits`,
    `  above 3 bits: ${above(sale, 3)}, above 2 bits: ${above(sale, 2)}`,
    `home then made: ratio ${frac(ratioOf(home))}, ${ends(ratioOf(home))} bits`,
    `made then jam: pair ${jam.pair}, made ${jam.first}, jam ${jam.second}`,
    `  ratio ${frac(ratioOf(jam))}, ${word(cmp(jam, home))} to home then made`,
    `jumble then sale is ${word(cmp(sale, home))} home then made`,
    `sale then jumble: pair ${back.pair}; ${back.pair ? "a logarithm" : refused("the pair was never seen, so it has no logarithm")}`,
    `  ${word(cmp(back, sale))} jumble then sale`,
    `jumble then sale: ${rec.length} bytes, digest ${sha(rec).slice(0, 16)}; read back the same: true`,
    // the association is the fold's, whose counts the library's are held to below, so the checker counting again finds
    // them; counts with a pair said to be 3 are not the notices'
    "counted again: true",
    `  with a pair of 3: ${JSON.stringify(forged) === JSON.stringify(sale)}`,
    // the method's own ends are always confirmed (§6.61), and below they are held to hold the value by the ladder;
    // home then made's, a point at 4, do not hold it
    "the ends: true",
    `  home then made's: ${!(point < ofSale[0] || ofSale[1] <= point)}`,
    `fete: ${marks.includes("fete") ? "accepted" : refused("the first token never occurs in the fold")}`,
    `reach 0: ${refused("a reach of 0; it is 1 to 1024")}`,
    `a pair of 5: ${5 > 4 * Math.min(1, 3) ? refused("the pair is counted more often than a reach of 4 allows: pair 5, first 1, second 3, tokens 32") : "accepted"}`,
  ], "tally-association: what the program prints is not what its notices give");

  // the library, asked the same
  const { PairFold, Association, order, checkAssociation, checkEnclosure } = fw.ground.tally;
  const fold = new PairFold(4, 1000);
  notices.forEach((n, i) => { if (i) fold.cut(); fold.push(n.split(" ")); });
  const [libSale, libHome] = [["jumble", "sale"], ["home", "made"]].map(([x, y]) => Association.of(fold, x, y));
  assert.deepEqual([libSale.pair(), libSale.first(), libSale.second(), libSale.tokens(), libSale.reach()].map(Number), [sale.pair, sale.first, sale.second, sale.tokens, 4], "the library counts jumble then sale otherwise");
  assert.equal(libSale.ratio(), frac(ratioOf(sale)), "the library's ratio is not this");
  assert.ok(Buffer.from(libSale.bytes()).equals(rec), "the library's bytes are not these");
  const units = (end) => { const [p, q = "1"] = end.split("/"); return (BigInt(p) << K) / BigInt(q); };
  const [L, U] = libSale.information().map(units);
  assert.ok(L <= ofSale[0] && ofSale[1] <= U && U - L <= 1n << (K - 44n), "the library's ends do not hold log₂ 64/9 within 2^-44");
  assert.equal(Association.read(libSale.bytes()).digest(), sha(rec), "the library does not read its bytes back to their digest");
  // §6.61's two ratios at 2^62 tokens: one enclosure, and the order still tells them apart
  const [l, m] = [1, 2].map((c) => huge(c)).map((v) => new Association(BigInt(v.pair), BigInt(v.first), BigInt(v.second), v.tokens, v.reach));
  assert.deepEqual(l.information(), m.information(), "the library's enclosures tell §6.61's two ratios apart");
  assert.equal(order(l, m), cmp(huge(1), huge(2)), "the library does not order §6.61's two ratios as they are");
  assert.equal(order(libSale, libHome), cmp(sale, home), "the library orders the two otherwise");
  for (let k = -8; k <= 8; k++) assert.equal(libSale.exceeds(k), above(sale, k), `the library says otherwise whether 64/9 is above ${k} bits`);
  assert.ok(checkAssociation(marks, "jumble", "sale", libSale) && checkEnclosure(libSale, false, ...libSale.information()), "the library's checkers do not confirm its own association");
  for (const v of [libSale, libHome, fold, l, m]) v.free();
});
// the two programs of 0.9.12, held to their own claims apart from the library: each scale found as the least m·2^e,
// 2^23 ≤ m < 2^24, whose top code holds the peak, each code the value over the scale rounded to the nearest with ties
// to even, the cosines as cos_fixed defines them, the similarity and its bound in exact fractions, and the codes' bytes
// written from §6.62's layout; each space's six lines and each meeting's written again, the rows counted by FNV-1a 64
// modulo the width, and every meeting found by a merge of the test's own. Each writer is first held to what §6.62
// works: the codes and scales of (3, 4) and (6, 8) and their 40 bytes' digest, the two spaces' digests, the counts of
// "to be or not to be" and its disjoint meeting's 129 bytes and digest. Then the library is asked the same, its
// checker's two verdicts and every refusal among them
test("the two programs of 0.9.12 hold their own claims: each scale, code, cosine, similarity and bound worked again, the codes' bytes from §6.62's layout, each space and meeting written again, and every meeting found by a merge of the test's own", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const abs = (x) => (x < 0n ? -x : x);
  const frac = ([p, q]) => { const g = gcd(abs(p), q); return q / g === 1n ? `${p / g}` : `${p / g}/${q / g}`; };
  // p/q to four places, rounded down, or up where asked
  const four = ([p, q], up = false) => { const n = (p * 10000n + (up ? q - 1n : 0n)) / q; return `${n / 10000n}.${String(n % 10000n).padStart(4, "0")}`; };
  // the scale: the least m·2^e, 2^23 ≤ m < 2^24, with top·m·2^e at least the peak, m(e) = ⌈peak / (top·2^e)⌉ falling as
  // e rises; the least e whose m is below 2^24 gives the least scale; a vector of zeros has the scale (0, 0)
  const scaleOf = (xs, top) => {
    const peak = xs.reduce((a, x) => (abs(x) > a ? abs(x) : a), 0n);
    if (peak === 0n) return [0n, 0n];
    const m = (e) => (e >= 0n ? (peak + (top << e) - 1n) / (top << e) : ((peak << -e) + top - 1n) / top);
    let e = 0n;
    while (m(e) >= 1n << 24n) e++;
    while (m(e - 1n) < 1n << 24n) e--;
    return [m(e), e];
  };
  // p/q to the nearest whole number, ties to even
  const nearest = (p, q) => {
    const fl = p >= 0n ? p / q : -((-p + q - 1n) / q), twice = 2n * (p - fl * q);
    return twice < q ? fl : twice > q ? fl + 1n : fl % 2n === 0n ? fl : fl + 1n;
  };
  const code = (xs, top) => { const [m, e] = scaleOf(xs, top); return { m, e, q: xs.map((x) => (m === 0n ? 0n : e >= 0n ? nearest(x, m << e) : nearest(x << -e, m))) }; };
  const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0n);
  const isqrt = (n) => { if (n < 2n) return n; let x = n, y = (x + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; };
  // cos_fixed: the integer square root of ⌊dot² · 2^(2f) / (na · nb)⌋, with the dot's sign
  const cosine = (a, b, f) => { const d = dot(a, b), r = isqrt((d * d << (2n * f)) / (dot(a, a) * dot(b, b))); return d < 0n ? -r : r; };
  // s_x·s_y as a fraction, and the similarity and the bound over it
  const scales = (x, y) => { const E = x.e + y.e; return E >= 0n ? [(x.m * y.m) << E, 1n] : [x.m * y.m, 1n << -E]; };
  const similarity = (x, y) => { const [p, q] = scales(x, y); return [p * dot(x.q, y.q), q]; };
  const l1 = (q) => q.reduce((s, c) => s + abs(c), 0n);
  const bound = (x, y) => { const [p, q] = scales(x, y); return [p * (2n * l1(x.q) + 2n * l1(y.q) + BigInt(x.q.length)), 4n * q]; };
  // §6.62's bytes: a line `int16 <len> <dim>` padded with spaces to a multiple of 8 with its line feed, each scale's m
  // as a u32 and e as an i32, then the codes as i16, all little-endian
  const bytesOf = (vs, dim) => {
    const line = `int16 ${vs.length} ${dim}`, head = Buffer.from(line.padEnd(Math.ceil((line.length + 1) / 8) * 8 - 1, " ") + "\n");
    const body = Buffer.alloc(8 * vs.length + 2 * vs.length * dim);
    vs.forEach((v, i) => { body.writeUInt32LE(Number(v.m), 8 * i); body.writeInt32LE(Number(v.e), 8 * i + 4); v.q.forEach((c, k) => body.writeInt16LE(Number(c), 8 * vs.length + 2 * (i * dim + k))); });
    return Buffer.concat([head, body]);
  };
  const T16 = 32767n, T8 = 127n;
  const worked = [[3n, 4n], [6n, 8n]].map((v) => code(v, T16));
  assert.deepEqual(worked.map((v) => [v.q.map(Number), Number(v.m), Number(v.e)]), [[[24575, 32767], 8388865, -36], [[24575, 32767], 8388865, -35]], "(3, 4) and (6, 8) are not coded as §6.62 codes them");
  const workedBytes = bytesOf(worked, 2);
  assert.equal(`${workedBytes.length} ${sha(workedBytes)}`, "40 452806e6a126d105104a10c4b20c4e5338b799691ccabbf961d797b4bdbcc920", "the bytes of (3, 4) and (6, 8) are not §6.62's");
  assert.equal(cosine([3n, 4n], [6n, 8n], 8n), 256n, "(3, 4) and (6, 8) do not point the same way at 8 places");
  // FNV-1a's 64 bits of a token's UTF-8 bytes, its slot that modulo the width; a space's text and a meeting's
  const fnv = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
  const counted = (tokens, width) => { const m = new Map(); for (const t of tokens) { const k = Number(fnv(t) % BigInt(width)); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => a[0] - b[0]); };
  const spaceText = (family, width, coding = "counts") => `vec-space\nsplitter none\nrules none\nfamily ${family}\nwidth ${width}\ncoding ${coding}\n`;
  const meetingText = (space, m) => `vec-meeting\nspace ${space}\nverdict ${m.shared ? "scored" : "disjoint"}\nshared ${m.shared}\nfirst ${m.first ?? "none"}\ndot ${m.dot ?? "none"}\n`;
  // two rows meet on the slots where neither is 0: their number, the least of them and the products' sum
  const meetOf = (a, b) => { const B = new Map(b.filter(([, v]) => v)); const K = a.filter(([k, v]) => v && B.has(k)); return K.length ? { shared: K.length, first: K[0][0], dot: K.reduce((s, [k, v]) => s + BigInt(v) * BigInt(B.get(k)), 0n) } : { shared: 0 }; };
  assert.equal(`${spaceText("none", 1).length} ${sha(spaceText("none", 1))}`, "69 d2b2f9c8fa15a44f2b1d7bbbad333cf14b1cdf2d318a4c6f3d78be58b9b8b0bd", "the space of one unhashed slot is not §6.62's");
  const D1024 = sha(spaceText("fnv1a64", 1024));
  assert.equal(D1024, "4bb1a545fe93de2c03409f2340a03a74f3224bfaa336b41648a7647e11f7431c", "the space of 1,024 hashed slots is not §6.62's");
  const toBe = counted("to be or not to be".split(" "), 1024), question = counted("that is the question".split(" "), 1024);
  assert.deepEqual([toBe, question], [[[164, 3], [320, 2], [842, 1]], [[380, 1], [469, 1], [709, 1], [780, 1]]], "the two sentences are not counted as §6.62 counts them");
  const apart = meetingText(D1024, meetOf(toBe, question));
  assert.equal(`${apart.length} ${sha(apart)}`, "129 39138856352fddb8bd7c4ca84ded865fabd491a89edaa3c3366239e7f9194f6e", "the disjoint meeting is not §6.62's");
  assert.deepEqual(meetOf(toBe, counted(["to", "be"], 1024)), { shared: 2, first: 164, dot: 5n }, "to be or not to be and to be do not meet as §6.62 says");

  {
    const src = read("examples/js/vec-int16.mjs"), out = printed("vec-int16");
    assert.ok(has(src, ["const loaves = [1000, 4, 1000, 5, 1000, 2];", "[4, 5, 2].map((salt) => [[0, 1000], [1, salt]])", "Int16Vectors.fromI64(3, [1000, 4, 2])", "Int16Vectors.fromI64(2, [0, 0, 1000, 4])", "const five = [1000, 4, 1000, 5, 1000];", "fromF64(2, [1000, Infinity])"]), "vec-int16: the loaves are not the ones written here");
    const loaves = [[1000n, 4n], [1000n, 5n], [1000n, 2n]], names = ["the baker's", "the school's", "the tea room's"];
    const wide = loaves.map((v) => code(v, T16)), narrow = loaves.map((v) => code(v, T8));
    // truly the school's is the nearer: its cosine squared with the baker's is the larger, by exact cross-products
    const cos2 = (a, b) => [dot(a, b) ** 2n, dot(a, a) * dot(b, b)], [s2, t2] = [cos2(loaves[0], loaves[1]), cos2(loaves[0], loaves[2])];
    assert.ok(s2[0] * t2[1] > t2[0] * s2[1], "the school's loaf is not truly the nearer");
    const told = (vs) => names.map((n, i) => `${n} ${cosine(vs[0].q, vs[i].q, 30n)}`).join(", ");
    assert.ok(cosine(wide[0].q, wide[1].q, 30n) > cosine(wide[0].q, wide[2].q, 30n) && cosine(narrow[0].q, narrow[1].q, 30n) === 1n << 30n, "vec-int16: 16 bits do not find the school's nearer, or 8 bits do not make it the baker's");
    const truth = 1000n * 1000n + 4n * 5n, within = (sim, b) => { const [p, q] = sim, [u, v] = b; return abs(truth * q - p) * v <= u * q; };
    const [sim16, b16, sim8, b8] = [similarity(wide[0], wide[1]), bound(wide[0], wide[1]), similarity(narrow[0], narrow[1]), bound(narrow[0], narrow[1])];
    assert.ok(within(sim16, b16) && within(sim8, b8) && b16[0] * b8[1] <= b8[0] * b16[1], "vec-int16: the true 1000020 is not within the bounds, or the 16-bit bound is above the 8-bit one");
    // the pairs, each written out by its places, coded as the loaves are; and the four refusals, a loaf of nothing
    // coded 0 0 beside the baker's
    const rec = bytesOf(wide, 2), zero = code([0n, 0n], T16), held = code([1000n, 4n], T16);
    const pairRows = [4n, 5n, 2n].map((salt) => [[0, 1000n], [1, salt]]);
    const fromPairs = pairRows.map((r) => { const v = [0n, 0n]; for (const [k, x] of r) v[k] = x; return code(v, T16); });
    const refusals = [refused("int16 vectors", "5 values cannot be cut into vectors of dimension 2"), refused("int16 vectors", "value 1 is inf, not finite"), refused("int16 vectors", "a vector of dimension 2 and one of dimension 3"), refused("the fixed-point cosine", `the squared norms are ${dot(zero.q, zero.q)} and ${dot(held.q, held.q)}; each is positive`)];
    assert.deepEqual(out, [
      ...names.map((n, i) => `${n}: int16 codes ${wide[i].q.join(" ")}, scale ${wide[i].m}·2^${wide[i].e}; int8 codes ${narrow[i].q.join(" ")}`),
      "cosines with the baker's at 30 places",
      `  in 16 bits: ${told(wide)}`,
      `  in 8 bits: ${told(narrow)}`,
      `similarity ${four(sim16)}, within ${four(b16, true)}`,
      `  in 8 bits: ${four(sim8)}, within ${four(b8, true)}`,
      // canonical bytes read back give the same bytes, which the library is asked below
      `the loaves: ${rec.length} bytes, digest ${sha(rec).slice(0, 16)}; read back the same: true`,
      `  given as pairs, the same digest: ${sha(bytesOf(fromPairs, 2)) === sha(rec)}`,
      `five numbers: ${refusals[0]}`,
      `endless salt: ${refusals[1]}`,
      `three numbers: ${refusals[2]}`,
      `nothing: ${refusals[3]}`,
    ], "vec-int16: what the program prints is not what its loaves give");
    // the library, asked the same
    const { Int16Vectors, Int8Vectors } = fw.ground.vec, flat = loaves.flat().map(Number);
    const lw = Int16Vectors.fromI64(2, flat), ln = Int8Vectors.fromI64(2, flat);
    assert.deepEqual([...lw.codes()], wide.flatMap((v) => v.q.map(Number)), "the library's int16 codes are not these");
    assert.deepEqual([...ln.codes()], narrow.flatMap((v) => v.q.map(Number)), "the library's int8 codes are not these");
    assert.ok(Buffer.from(lw.bytes()).equals(rec) && Int16Vectors.read(lw.bytes()).digest() === sha(rec), "the library's bytes are not these, or are not read back");
    assert.deepEqual([lw.similarity(0, lw, 1), lw.bound(0, lw, 1)], [frac(sim16), frac(b16)], "the library's similarity or bound is not this");
    assert.deepEqual(lw.cosines(0, lw, 30), wide.map((v) => String(cosine(wide[0].q, v.q, 30n))), "the library's cosines are not these");
    assert.deepEqual([ln.similarity(0, ln, 1), ln.bound(0, ln, 1)], [frac(sim8), frac(b8)], "the library's int8 similarity or bound is not this");
    assert.deepEqual(ln.cosines(0, ln, 30), narrow.map((v) => String(cosine(narrow[0].q, v.q, 30n))), "the library's int8 cosines are not these");
    const pairs = Int16Vectors.fromSparse(2, pairRows.map((r) => r.map(([k, x]) => [k, Number(x)])));
    assert.equal(pairs.digest(), sha(rec), "the library's loaves given as pairs are not these");
    const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
    const three = Int16Vectors.fromI64(3, [1000, 4, 2]), empty = Int16Vectors.fromI64(2, [0, 0, 1000, 4]);
    assert.deepEqual([refusal(() => Int16Vectors.fromI64(2, [1000, 4, 1000, 5, 1000])), refusal(() => Int16Vectors.fromF64(2, [1000, Infinity])), refusal(() => lw.codeDot(0, three, 0)), refusal(() => empty.cosine(0, empty, 1, 30))], refusals, "the library refuses the four otherwise");
    for (const v of [lw, ln, pairs, three, empty]) v.free();
  }
  {
    const src = read("examples/js/vec-space.mjs"), out = printed("vec-space");
    const notices = ["the jumble sale opens at ten in the village hall", "bring your jumble to the hall before the sale on saturday", "choir practice tonight"];
    assert.ok(has(src, [...notices.map((n) => `\n  "${n}",\n`), 'half.counts("choir practice tonight".split(" "))', 'new Space(1024, "counts", "fnv1a64")', 'new Space(7, "counts", "none")', "[[[2, 1], [4, 1]], [[2, 1], [4, -1]], [[0, 3]]]", 'new Space(512, "counts", "fnv1a64")', "new Meeting(space.digest(), 4, met.first, 8)", "meet(week, [[4, 1], [2, 1]], week, shop)"]), "vec-space: the notices, the spaces or the rows are not the ones written here");
    const [sale, hall, choir] = notices.map((n) => counted(n.split(" "), 1024));
    const told = (m) => (m.shared ? `scored, ${m.shared} slots shared, the first ${m.first}, dot ${m.dot}` : "disjoint, nothing scored");
    const met = meetOf(sale, hall), text = spaceText("fnv1a64", 1024), mtext = meetingText(D1024, met);
    const [baker, shop, inn] = [[[2, 1], [4, 1]], [[2, 1], [4, -1]], [[0, 3]]];
    assert.ok(met.dot !== 8n && meetOf(baker, shop).shared === 2 && meetOf(baker, shop).dot === 0n && meetOf(baker, inn).shared === 0, "vec-space: the dot is 8, or the week's rows do not cancel and stand apart");
    assert.deepEqual(out, [
      `the space: ${text.trimEnd().split("\n").slice(1).join(", ")}`,
      `  ${text.length} bytes, digest ${D1024.slice(0, 16)}`,
      `the sale and the hall: ${told(met)}`,
      `the sale and the choir: ${told(meetOf(sale, choir))}`,
      // the true meeting holds; the library's is the merge's and its checker is asked both, below
      "  the sale and the hall checked: holds",
      `  a dot of 8: fails: the dot product is ${met.dot}, not 8`,
      `  the meeting: ${mtext.length} bytes, digest ${sha(mtext).slice(0, 16)}`,
      `the baker and the shop: ${told(meetOf(baker, shop))}`,
      `the baker and the inn: ${told(meetOf(baker, inn))}`,
      `512 slots: ${refused("a meeting of two vectors", `two spaces: ${D1024} and ${sha(spaceText("fnv1a64", 512))}; vectors of different spaces do not meet`)}`,
      `counted by the week: ${refused("a vector space", "the family none: the space does not say how a token finds its slot")}`,
      `days out of order: ${refused("a meeting of two vectors", "row a, entry 1: slot 2 does not come after 4")}`,
    ], "vec-space: what the program prints is not what its notices and rows give");
    // the library, asked the same
    const { Space, Meeting, meet, verifyMeeting } = fw.ground.vec, space = new Space(1024, "counts", "fnv1a64");
    assert.equal(space.text(), text, "the library's space is not these six lines");
    assert.deepEqual(notices.map((n) => space.counts(n.split(" "))), [sale, hall, choir], "the library counts the notices otherwise");
    const lm = meet(space, sale, space, hall);
    assert.equal(lm.text(), mtext, "the library's meeting is not these six lines");
    const forged = new Meeting(D1024, 4, met.first, 8);
    assert.deepEqual([[...verifyMeeting(space, sale, space, hall, lm)], [...verifyMeeting(space, sale, space, hall, forged)]], [[], [`the dot product is ${met.dot}, not 8`]], "the library's checker does not hold the meeting and find the dot of 8");
    const week = new Space(7, "counts", "none"), half = new Space(512, "counts", "fnv1a64"), Dweek = sha(spaceText("none", 7));
    const others = [meet(space, sale, space, choir), meet(week, baker, week, shop), meet(week, baker, week, inn)];
    assert.deepEqual(others.map((m) => m.text()), [meetingText(D1024, meetOf(sale, choir)), meetingText(Dweek, meetOf(baker, shop)), meetingText(Dweek, meetOf(baker, inn))], "the library's other meetings are not these");
    const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
    const choir512 = half.counts(notices[2].split(" "));
    assert.deepEqual([refusal(() => meet(space, sale, half, choir512)), refusal(() => week.counts(["bread"])), refusal(() => meet(week, [[4, 1], [2, 1]], week, shop))], out.slice(-3).map((l) => l.slice(l.indexOf(": ") + 2)), "the library refuses the three otherwise");
    for (const v of [space, lm, forged, week, half, ...others]) v.free();
  }
});
// the three programs of 0.9.13, held to their own claims apart from the library: each decimal read by a scan of the
// test's own, its value m/10^k, its ends (10m ∓ 5)/10^(k+1), its side by the two ends and its one decimal written
// again; the seeded stream ported, each rounding's draw made by the rule of below from its own position, and each
// weighted draw replayed round by round, the coin of exp(−g) made of flips of bias (a/b)/K, two draws each; each text
// written from §6.63's fields. Each writer is first held to what §6.63 works: the bytes of 0.50, 0.5 and 0.50 against
// 27/50, the ends of 0.2, -0.0 and 007.10 written back, 7/3 onto halves on seed 7 in 73 bytes and the plain draw of 1,
// 2 and 3 in two draws and 72 bytes. Then the library is asked the same, its checkers' verdicts and every refusal
test("the three programs of 0.9.13 hold their own claims: each decimal read again with its ends and its side, each rounding and weighted draw replayed from a port of the seeded stream, and each text written from §6.63's fields", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // exact fractions as [p, q] in lowest terms, q > 0, and their text as the library writes it
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), abs = (x) => (x < 0n ? -x : x);
  const F = (p, q = 1n) => { if (q < 0n) [p, q] = [-p, -q]; const g = gcd(abs(p), q) || 1n; return [p / g, q / g]; };
  const ft = ([p, q]) => (q === 1n ? `${p}` : `${p}/${q}`);
  const parse = (s) => { const [p, q = "1"] = s.split("/"); return F(BigInt(p), BigInt(q)); };
  const lt = ([a, b], [c, d]) => a * d < c * b;
  const floorDiv = (p, q) => (p >= 0n ? p / q : -((-p + q - 1n) / q));
  // a decimal scanned by its grammar: m the whole number of its digits, the sign applied, k the digits after the point
  const shown = (d) => {
    assert.ok(/^-?[0-9]+(\.[0-9]+)?$/.test(d), `${d} is not a decimal`);
    const [w, f = ""] = d.replace(/^-/, "").split("."), k = BigInt(f.length), m = BigInt(w + f) * (d.startsWith("-") ? -1n : 1n);
    return { value: F(m, 10n ** k), k, lo: F(10n * m - 5n, 10n ** (k + 1n)), hi: F(10n * m + 5n, 10n ** (k + 1n)) };
  };
  const side = (s, q) => (lt(s.hi, q) ? "below" : !lt(s.lo, q) ? "at-or-above" : "cannot-tell");
  const shownText = (s) => `num-shown\nvalue ${ft(s.value)}\ndigits ${s.k}\nlo ${ft(s.lo)}\nhi ${ft(s.hi)}\n`;
  // a value at k places written as its one decimal: k digits after the point, no other leading zero, a sign below 0
  const decimalOf = ([p, q], k) => {
    const m = (p * 10n ** k) / q, digits = String(abs(m)).padStart(Number(k) + 1, "0"), cut = digits.length - Number(k);
    return (m < 0n ? "-" : "") + digits.slice(0, cut) + (k ? "." + digits.slice(cut) : "");
  };
  // the seeded stream, ported: SplitMix64 keyed by the seed and the stream's name hashed by FNV-1a, the word at a position
  const M64 = (1n << 64n) - 1n, GAMMA = 0x9e3779b97f4a7c15n;
  const mix = (z) => { z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & M64; z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & M64; return z ^ (z >> 31n); };
  const fnv = (s) => [...Buffer.from(s)].reduce((h, x) => ((h ^ BigInt(x)) * 0x100000001b3n) & M64, 0xcbf29ce484222325n);
  const wordsOf = (seed, name) => { const key = mix(BigInt(seed) ^ fnv(name)); return (k) => mix((key + GAMMA * ((k + 1n) & M64)) & M64); };
  // uniform draws below n from a position, each passing over a word at or past ⌊2^64/n⌋·n, the words and draws counted
  const reader = (word, at, budget = Infinity) => {
    let used = 0n, draws = 0;
    const below = (n) => { const N = BigInt(n), lim = ((1n << 64n) / N) * N; if (draws >= budget) throw new Error("spent"); draws++; for (;;) { const w = word((at + used) & M64); used++; if (w < lim) return w % N; } };
    return { below, used: () => used, draws: () => draws };
  };
  // a rounding onto the grid g: t = x/g, its floor and remainder a/b; off the grid, up exactly when a draw below b is below a
  const rounded = (x, g, seed, name, at) => {
    const [p, q] = F(x[0] * g[1], x[1] * g[0]), fl = floorDiv(p, q), [a, b] = F(p - fl * q, q);
    if (a === 0n) return { x, g, low: x, high: x, chance: [0n, 1n], at, used: 0n, up: false, result: x };
    const r = reader(wordsOf(seed, name), at), up = r.below(b) < a, low = F(fl * g[0], g[1]), high = F((fl + 1n) * g[0], g[1]);
    return { x, g, low, high, chance: [a, b], at, used: r.used(), up, result: up ? high : low };
  };
  const roundText = (r) => `seed-rounded\nx ${ft(r.x)}\ngrid ${ft(r.g)}\nlow ${ft(r.low)}\nhigh ${ft(r.high)}\nchance ${ft(r.chance)}\nat ${r.at}\nused ${r.used}\nup ${r.up ? "yes" : "no"}\n`;
  // a weighted draw, round by round: a pick below n, then the share of the largest, or the coin of exp(−gap); a flip of
  // bias (a/b)/K is a draw below b, 0 at a or more, where a < b, then a draw below K, 1 only at 0, where K > 1
  const drawn = (ws, scale, seed, name, at, budget) => {
    const n = ws.length, top = ws.reduce((m, w) => (lt(m, w) ? w : m)), r = reader(wordsOf(seed, name), at, budget);
    const flip = ([a, b], K) => !(a < b && r.below(b) >= a) && !(K > 1n && r.below(K) !== 0n);
    const unit = (g) => { if (g[0] === 0n) return true; let K = 1n; while (flip(g, K)) K++; return K % 2n === 1n; };
    const coin = (g) => { const whole = g[0] / g[1]; for (let i = 0n; i < whole; i++) if (!unit([1n, 1n])) return false; return unit(F(g[0] - whole * g[1], g[1])); };
    for (let refused = 0; ; refused++) {
      const i = Number(r.below(n)), [a, b] = scale === "plain" ? F(ws[i][0] * top[1], ws[i][1] * top[0]) : [0n, 1n];
      const ok = scale === "plain" ? a !== 0n && (a === b || r.below(b) < a) : coin(F(top[0] * ws[i][1] - ws[i][0] * top[1], top[1] * ws[i][1]));
      if (ok) return { scale, options: n, at, used: r.used(), draws: r.draws(), refused, index: i };
    }
  };
  const choiceText = (c) => `seed-choice\nscale ${c.scale}\noptions ${c.options}\nat ${c.at}\nused ${c.used}\ndraws ${c.draws}\nrefused ${c.refused}\nindex ${c.index}\n`;
  // each writer held to §6.63's worked numbers first
  const half = shown("0.50"), fifty = shownText(half), least = parse("27/50");
  assert.equal(fifty, "num-shown\nvalue 1/2\ndigits 2\nlo 99/200\nhi 101/200\n", "0.50 is not written as §6.63 writes it");
  assert.equal(fifty.length, 50, "0.50 is not 50 bytes");
  assert.deepEqual([side(shown("0.5"), least), side(half, least), [shown("0.2").lo, shown("0.2").hi].map(ft)], ["cannot-tell", "below", ["3/20", "1/4"]], "0.5, 0.50 and 0.2 do not read as §6.63 reads them");
  assert.deepEqual([shown("-0.0"), shown("007.10")].map((s) => decimalOf(s.value, s.k)), ["0.0", "7.10"], "-0.0 and 007.10 are not written back as §6.63 writes them");
  const day = rounded(parse("7/3"), parse("1/2"), 7, "round", 0n);
  assert.deepEqual([ft(day.low), ft(day.high), ft(day.chance), day.used, day.up, roundText(day).length], ["2", "5/2", "2/3", 1n, true, 73], "7/3 onto halves is not §6.63's");
  const won = drawn(["1", "2", "3"].map(parse), "plain", 7, "choice", 0n, 100);
  assert.deepEqual([won.index, won.draws, won.used, choiceText(won).length], [0, 2, 2n, 72], "the plain draw of 1, 2 and 3 is not §6.63's");
  assert.deepEqual([drawn(["0", "-1", "-1/2"].map(parse), "exp", 7, "choice", 0n, 64)].map((c) => [c.index, c.draws, c.refused]), [[0, 1, 0]], "the exp draw of the documentation is not its");
  const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");
  {
    const src = read("examples/js/num-shown.mjs"), out = printed("num-shown");
    const readings = ["0.5", "0.50", "0.54", "0.56"];
    assert.ok(has(src, ['const least = "27/50";', `for (const reading of ${JSON.stringify(readings).replace(/,/g, ", ")})`, 'Shown.read("0.2")', '["007.10", "-0.0"]', "new Shown(least, 2)", 'Shown.read("0.50")', 'check("1/2")', 'Shown.read("0,5")', '"1".repeat(37)', 'new Shown("1/3", 2)']), "num-shown: the readings are not the ones written here");
    const q = shown("0.2"), back = ["007.10", "-0.0"].map((d) => `${d} as ${decimalOf(shown(d).value, shown(d).k)}`);
    // a quarter at one place is 10/4 tenths, a tie between 2 and 3 tenths, and ties to even give 2: it shows 0.2
    const [tp, tq] = F(10n, 4n);
    assert.ok(2n * (tp % tq) === tq && (tp / tq) % 2n === 0n && decimalOf(F(tp / tq, 10n), 1n) === "0.2", "a quarter at one place, ties to even, is not 0.2");
    // a third has no decimal of 2 places: 100 is no multiple of 3
    assert.notEqual(10n ** 2n % 3n, 0n, "a third has a decimal of 2 places");
    const refusals = [`GrammarError: line 1 does not read: "0,5" is not a decimal of the form -?[0-9]+(.[0-9]+)?`, refused("a shown number", "37 digits; a shown number has at most 36"), refused("a shown number", "1/3 has no decimal of 2 places")];
    assert.deepEqual(out, [
      ...readings.map((d) => `${d} kg: ${ft(shown(d).lo)} to ${ft(shown(d).hi)}, against 0.54: ${side(shown(d), least)}`),
      `0.2 kg: ${ft(q.lo)} to ${ft(q.hi)}, against 1/4: ${side(q, parse("1/4"))}`,
      `written back: ${back.join(", ")}; 27/50 at 2 places: ${decimalOf(least, 2n)}`,
      `0.50: ${fifty.length} bytes, digest ${sha(fifty).slice(0, 16)}`,
      // the true ends and side hold; an upper end of 1/2 is not 0.50's
      "  its reading checked: holds",
      `  an upper end of 1/2: fails: the upper end is 1/2, and 0.50 gives ${ft(half.hi)}`,
      `0,5: ${refusals[0]}`, `37 digits: ${refusals[1]}`, `a third: ${refusals[2]}`,
    ], "num-shown: what the program prints is not what its readings give");
    // the library, asked the same
    const { Shown, verifyReading } = fw.ground.num;
    const ls = [...readings, "0.2", "007.10", "-0.0"].map((d) => Shown.read(d));
    assert.deepEqual(ls.map((s) => s.text()), [...readings, "0.2", "007.10", "-0.0"].map((d) => shownText(shown(d))), "the library reads the decimals otherwise");
    assert.deepEqual([...ls.slice(0, 4).map((s) => s.against("27/50")), ls[4].against("1/4"), ls[5].decimal(), ls[6].decimal()], [...readings.map((d) => side(shown(d), least)), "cannot-tell", "7.10", "0.0"], "the library's sides or decimals are not these");
    const placed = new Shown("27/50", 2);
    assert.deepEqual([placed.decimal(), Buffer.from(ls[1].bytes()).toString(), ls[1].digest()], [decimalOf(least, 2n), fifty, sha(fifty)], "the library's 0.54 or 0.50 is not this");
    assert.deepEqual([[...verifyReading("0.50", "27/50", "99/200", "101/200", "below")], [...verifyReading("0.50", "27/50", "99/200", "1/2", "below")]], [[], [`the upper end is 1/2, and 0.50 gives ${ft(half.hi)}`]], "the library's checker does not hold 0.50 and find the end of 1/2");
    assert.deepEqual([refusal(() => Shown.read("0,5")), refusal(() => Shown.read("1".repeat(37))), refusal(() => new Shown("1/3", 2))], refusals, "the library refuses the three otherwise");
    for (const v of [...ls, placed]) v.free();
  }
  {
    const src = read("examples/js/seed-round.mjs"), out = printed("seed-round");
    assert.ok(has(src, ['const flour = "7/3";', 'roundOnto(flour, "1/2", 7, "round", 0)', "for (let d = 0, at = 0n; d < 7; d++)", '["11/10", "5/4"]', 'roundOnto("5/2", "1/2", 7, "round", 0)', 'roundOnto("23/6", "1/2", 7, "round", 0)', 'roundOnto("14/3", "1", 7, "round", 0)', 'new Rounded(flour, "1/2", "2", "5/2", "2/3", 0n, 1n, false)', 'const part = "1/18446744073709551616";', 'new Rounded("5/2", "1/2", "5/2", "5/2", "0", 0n, 1n, false)']), "seed-round: the flour, the grids or the positions are not the ones written here");
    const told = (r) => `${ft(r.low)} or ${ft(r.high)}, up with chance ${ft(r.chance)}: ${ft(r.result)}`;
    const R = (x, g, at = 0n) => rounded(parse(x), parse(g), 7, "round", at);
    const week = []; for (let d = 0, at = 0n; d < 7; d++) { const r = R("7/3", "1/2", at); week.push(r); at = r.at + r.used; }
    const [moved, twice, on] = [R("23/6", "1/2"), R("14/3", "1"), R("5/2", "1/2")];
    // the same draw moved and scaled: the same chance, the same words, the same way
    assert.ok(moved.up === day.up && twice.up === day.up && ft(moved.chance) === "2/3" && ft(twice.chance) === "2/3" && moved.used === day.used && twice.used === day.used && on.used === 0n, "seed-round: moved or scaled, the draw is not the same, or a word is read on the grid");
    const refusals = [refused("a rounding onto a grid", "the grid is 0; it is above 0"), "Overflow: a rounding onto a grid would overflow", refused("a rounding onto a grid", "a value on the grid reads no word and does not go up")];
    // a part in 2^64 has a chance whose denominator, 2^64, is past 2^64 − 1
    assert.equal(F(1n, 1n << 64n)[1], M64 + 1n, "a part in 2^64 does not have the denominator 2^64");
    assert.deepEqual(out, [
      `7/3 sacks: ${told(day)}`,
      `  words read ${day.used}; ${roundText(day).length} bytes, digest ${sha(roundText(day)).slice(0, 16)}`,
      `a week: ${week.map((r) => ft(r.result)).join(" ")}`,
      ...["11/10", "5/4"].map((x) => `${x}: ${told(R(x, "1"))}`),
      `5/2 onto halves: ${told(on)}, words read ${on.used}`,
      `23/6 onto halves: ${told(moved)}; 14/3 onto wholes: ${told(twice)}`,
      // the true day holds; said to go down it is not the draw's, which goes up
      "  the day checked: holds",
      `  said to go down: fails: up is false, and the draw gives ${day.up}`,
      `a grid of 0: ${refusals[0]}`, `a part in 2^64: ${refusals[1]}`, `a word read on the grid: ${refusals[2]}`,
    ], "seed-round: what the program prints is not what its flour and grids give");
    // the library, asked the same
    const { Rounded, roundOnto, verifyRounded } = fw.ground.seed;
    const cases = [["7/3", "1/2", 0n], ...week.slice(1).map((r) => ["7/3", "1/2", r.at]), ["11/10", "1", 0n], ["5/4", "1", 0n], ["5/2", "1/2", 0n], ["23/6", "1/2", 0n], ["14/3", "1", 0n]];
    const lr = cases.map(([x, g, at]) => roundOnto(x, g, 7, "round", at));
    assert.deepEqual(lr.map((r) => r.text()), cases.map(([x, g, at]) => roundText(R(x, g, at))), "the library rounds otherwise");
    const down = new Rounded("7/3", "1/2", "2", "5/2", "2/3", 0n, 1n, false);
    assert.deepEqual([[...verifyRounded(7, "round", lr[0])], [...verifyRounded(7, "round", down)]], [[], [`up is false, and the draw gives ${day.up}`]], "the library's checker does not hold the day and find it said to go down");
    assert.deepEqual([refusal(() => roundOnto("7/3", "0", 7, "round", 0)), refusal(() => roundOnto("1/18446744073709551616", "1", 7, "round", 0)), refusal(() => new Rounded("5/2", "1/2", "5/2", "5/2", "0", 0n, 1n, false))], refusals, "the library refuses the three otherwise");
    for (const v of [...lr, down]) v.free();
  }
  {
    const src = read("examples/js/seed-choice.mjs"), out = printed("seed-choice");
    assert.ok(has(src, ['const tickets = ["1", "2", "3"];', 'choose(tickets, "plain", 7, "choice", 0, 100)', "for (let k = 0, at = won.at + won.used; k < 5; k++)", 'choose(["2", "4", "6"], "plain", 7, "choice", 0, 100)', 'choose(["0", "2", "3"], "plain", 7, "choice", 0, 100)', 'choose(["2", "1", "0"], "exp", 7, "word", at, 100)', 'choose(["3", "2", "1"], "exp", 7, "word", at, 100)', 'new Choice("plain", 3, 2, 0n, 2n, 2, 0)', 'const nobody = ["0", "0", "0"];', 'choose(tickets, "plain", 7, "choice", 0, 1)']), "seed-choice: the tickets, the scores or the positions are not the ones written here");
    const names = ["the baker", "the school", "the tea room"], words = ["sale", "hall", "cakes"];
    const D = (ws, scale, name, at, budget = 100) => drawn(ws.map(parse), scale, 7, name, at, budget);
    const prizes = []; for (let k = 0, at = won.at + won.used; k < 5; k++) { const c = D(["1", "2", "3"], "plain", "choice", at); prizes.push(c); at = c.at + c.used; }
    const [doubled, none] = [D(["2", "4", "6"], "plain", "choice", 0n), D(["0", "2", "3"], "plain", "choice", 0n)];
    const next = [0n, 1n, 2n, 3n].map((at) => D(["2", "1", "0"], "exp", "word", at)), shifted = [0n, 1n, 2n, 3n].map((at) => D(["3", "2", "1"], "exp", "word", at));
    // twice the tickets draw the same, and the baker with none is not drawn; the shifted scores draw the same
    assert.ok(choiceText(doubled) === choiceText(won) && none.index !== 0 && next.every((c, k) => choiceText(c) === choiceText(shifted[k])), "seed-choice: twice the tickets or shifted scores draw otherwise, or a stall with none is drawn");
    const refusals = [refused("a weighted draw", "there is no weight to draw from"), refused("a weighted draw", "every weight is zero"), "BudgetSpent: the budget of 1 evaluations is spent"];
    assert.deepEqual(out, [
      `the first prize: ${names[won.index]}, in ${won.draws} draws, ${won.refused} refused`,
      `  words read ${won.used}; ${choiceText(won).length} bytes, digest ${sha(choiceText(won)).slice(0, 16)}`,
      `  then: ${prizes.map((c) => `${names[c.index]} (${c.draws})`).join(", ")}`,
      `twice the tickets: ${names[doubled.index]}; the baker with none: ${names[none.index]}`,
      `the next word: ${next.map((c) => words[c.index]).join(" ")}; shifted, the same: true`,
      // the true draw holds; said to be the tea room's, the replay gives the baker
      "  the first prize checked: holds",
      `  said to be the tea room: fails: index is 2, and the replay gives ${won.index}`,
      `no tickets: ${refusals[0]}`, `none bought: ${refusals[1]}`, `one draw: ${refusals[2]}`,
    ], "seed-choice: what the program prints is not what its tickets and scores give");
    // the library, asked the same
    const { Choice, choose, verifyChoice } = fw.ground.seed;
    const asked = [[["1", "2", "3"], "plain", "choice", 0n], ...prizes.map((c) => [["1", "2", "3"], "plain", "choice", c.at]), [["2", "4", "6"], "plain", "choice", 0n], [["0", "2", "3"], "plain", "choice", 0n], ...[0n, 1n, 2n, 3n].flatMap((at) => [[["2", "1", "0"], "exp", "word", at], [["3", "2", "1"], "exp", "word", at]]), ...[0n, 1n, 2n, 3n, 4n, 5n, 6n, 7n].map((at) => [["0", "-1", "-1/2"], "exp", "choice", at])];
    const lc = asked.map(([ws, scale, name, at]) => choose(ws, scale, 7, name, at, 100));
    assert.deepEqual(lc.map((c) => c.text()), asked.map(([ws, scale, name, at]) => choiceText(D(ws, scale, name, at))), "the library draws otherwise");
    const forged = new Choice("plain", 3, 2, 0n, 2n, 2, 0);
    assert.deepEqual([[...verifyChoice(["1", "2", "3"], 7, "choice", lc[0])], [...verifyChoice(["1", "2", "3"], 7, "choice", forged)]], [[], [`index is 2, and the replay gives ${won.index}`]], "the library's checker does not hold the first prize and find it said to be the tea room's");
    assert.deepEqual([refusal(() => choose([], "plain", 7, "choice", 0, 100)), refusal(() => choose(["0", "0", "0"], "plain", 7, "choice", 0, 100)), refusal(() => choose(["1", "2", "3"], "plain", 7, "choice", 0, 1))], refusals, "the library refuses the three otherwise");
    assert.throws(() => drawn(["1", "2", "3"].map(parse), "plain", 7, "choice", 0n, 1), /spent/, "one draw is enough for the port");
    for (const v of [...lc, forged]) v.free();
  }
});

test("the two programs of 0.9.14 hold their own claims: each pairing and cover found again by trying every pairing and every set of nodes, each assignment, its prices and its order by trying every permutation and every price, and each text written from §6.64's fields", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // the byte form of §6.64: every count and node 8 bytes and every cost, price and total 16, little-endian, two's
  // complement, after a head line
  const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
  const i128 = (n) => { let v = BigInt(n); if (v < 0n) v += 1n << 128n; const b = Buffer.alloc(16); b.writeBigUInt64LE(v & ((1n << 64n) - 1n)); b.writeBigUInt64LE(v >> 64n, 8); return b; };
  const pairingBytes = (l, r, pairs, cl, cr) => Buffer.concat([Buffer.from("assign-matching 1\n"), u64(l), u64(r), u64(pairs.length), ...pairs.flatMap(([a, b]) => [u64(a), u64(b)]), u64(cl.length), ...cl.map(u64), u64(cr.length), ...cr.map(u64)]);
  const shortBytes = (m) => Buffer.concat([Buffer.from("assign-short 1\n"), pairingBytes(m.l, m.r, m.pairs, m.cl, m.cr)]);
  const assignmentBytes = (a) => Buffer.concat([Buffer.from("assign-cheapest 1\n"), u64(a.cols.length), ...a.cols.map(u64), i128(a.total), ...a.u.map(i128), ...a.v.map(i128), Buffer.from([a.order ? 1 : 0]), ...(a.order || a.second).map(u64)]);
  // a largest pairing and the fixed cover by trying everything: every set of the relation's pairs that shares no node,
  // and every set of nodes that holds an end of every pair; the cover is the left nodes some smallest cover holds and
  // the right nodes all of them hold
  const subsets = (xs) => xs.reduce((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]);
  const pairing = (l, r, given) => {
    const rel = [...new Set(given.map(([a, b]) => `${a},${b}`))].map((k) => k.split(",").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const ok = (s) => new Set(s.map(([a]) => a)).size === s.length && new Set(s.map(([, b]) => b)).size === s.length;
    const all = subsets(rel).filter(ok), size = Math.max(...all.map((s) => s.length));
    const nodes = [...Array(l).keys()].map((a) => ["L", a]).concat([...Array(r).keys()].map((b) => ["R", b]));
    const covers = subsets(nodes).filter((c) => rel.every(([a, b]) => c.some(([s, n]) => (s === "L" ? n === a : n === b))));
    const least = Math.min(...covers.map((c) => c.length)), smallest = covers.filter((c) => c.length === least);
    const cl = [...Array(l).keys()].filter((a) => smallest.some((c) => c.some(([s, n]) => s === "L" && n === a)));
    const cr = [...Array(r).keys()].filter((b) => smallest.every((c) => c.some(([s, n]) => s === "R" && n === b)));
    return { l, r, rel, size, least, largest: all.filter((s) => s.length === size).map((s) => JSON.stringify(s)), cl, cr };
  };
  // a cheapest assignment by trying every permutation in order; the greatest prices by trying every row price from
  // −(side − 1)(hi − lo) to 0, a column's price fixed by its chosen cell; and the least order of the rows in which every
  // tight allowed cell off the assignment has the row of its column first
  const perms = (n) => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => [...Array(n).keys()].map((i) => [...p.slice(0, i), n - 1, ...p.slice(i)]))).sort((a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; });
  const cheapestOf = (n, cells) => {
    const c = (i, j) => cells[i * n + j];
    const totals = perms(n).map((p) => [p, p.every((j, i) => c(i, j) !== null) ? p.reduce((s, j, i) => s + c(i, j), 0) : null]).filter(([, t]) => t !== null);
    if (!totals.length) return null;
    const total = Math.min(...totals.map(([, t]) => t)), best = totals.filter(([, t]) => t === total).map(([p]) => p);
    const cols = best[0], rowOf = []; cols.forEach((j, i) => (rowOf[j] = i));
    const allowed = cells.filter((x) => x !== null), span = (n - 1) * (Math.max(...allowed) - Math.min(...allowed));
    const vOf = (u) => [...Array(n).keys()].map((j) => c(rowOf[j], j) - u[rowOf[j]]);
    const fits = (u) => { const v = vOf(u); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (c(i, j) !== null && u[i] + v[j] > c(i, j)) return false; return true; };
    const feasible = [];
    const walk = (u) => { if (u.length === n) { if (fits(u)) feasible.push(u); return; } for (let x = -span; x <= 0; x++) walk([...u, x]); };
    walk([]);
    const u = [...Array(n).keys()].map((i) => Math.max(...feasible.map((f) => f[i]))), v = vOf(u);
    const arcs = []; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (i !== k && c(i, cols[k]) !== null && u[i] + v[cols[k]] === c(i, cols[k])) arcs.push([k, i]);
    let order = [];
    for (const left = new Set(cols.keys()); left.size;) { const free = [...left].filter((i) => !arcs.some(([k, j]) => j === i && left.has(k))); if (!free.length) { order = null; break; } order.push(free[0]); left.delete(free[0]); }
    return { cols, total, u, v, fits: fits(u), order, second: best.length > 1 ? best[1] : null, best: best.length };
  };
  const B = (a) => assignmentBytes({ ...a, order: a.order && a.best === 1 ? a.order : null, second: a.second });
  // each writer and search held to §6.64's worked numbers first
  const none = pairingBytes(0, 0, [], [], []), one = pairing(1, 1, [[0, 0], [0, 0]]);
  assert.deepEqual([none.length, sha(none)], [58, "0e7c8693d6127af5975a7aeaea21b573686fcab8bc797c6808aa5524ecf47210"], "the relation of 0 by 0 is not §6.64's");
  const oneBytes = pairingBytes(1, 1, [[0, 0]], one.cl, one.cr);
  assert.deepEqual([one.size, one.cl, one.cr, oneBytes.length, sha(oneBytes)], [1, [0], [], 82, "9a28d9077b592ca83b0df749b5f9bb0830ad52f75c076e67695bbe4f986fc4a4"], "the one pair (0, 0) is not §6.64's");
  const can = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 0]], fete = pairing(4, 4, can);
  assert.deepEqual(fete.largest, [JSON.stringify([[0, 1], [1, 2], [2, 3], [3, 0]])], "the relation of 4 by 4 has not the one largest pairing of §6.64");
  const feteBytes = pairingBytes(4, 4, [[0, 1], [1, 2], [2, 3], [3, 0]], fete.cl, fete.cr);
  assert.deepEqual([feteBytes.length, sha(feteBytes)], [154, "bc3f9f97bcdea1ea96453474bb50057ff3b89509c7c1e23640eb786ec7c151e4"], "the relation of 4 by 4 is not 154 bytes of §6.64's digest");
  const few = [[0, 0], [0, 1], [1, 0], [2, 0]], later = pairing(3, 3, few);
  assert.deepEqual([later.size, later.least, later.cl, later.cr], [2, 2, [0], [0]], "the relation of 3 by 3 has not the size 2 and the cover 0 | 0");
  const minutes = [4, 1, 3, 2, 0, 5, 3, 2, 2], best = cheapestOf(3, minutes);
  assert.deepEqual([best.cols, best.total, best.u, best.v, best.fits, best.best, best.order], [[1, 0, 2], 5, [0, -1, 0], [3, 1, 2], true, 1, [0, 1, 2]], "the table 4 1 3 / 2 0 5 / 3 2 2 is not §6.64's");
  assert.deepEqual([B(best).length, sha(B(best))], [187, "508a4b61e93ce68a597638aea26eb69abef946be10c407d4c6c44ff2e153a3ce"], "the table 4 1 3 / 2 0 5 / 3 2 2 is not 187 bytes of §6.64's digest");
  const sunday = cheapestOf(2, [1, 2, 2, 3]);
  assert.deepEqual([sunday.cols, sunday.total, sunday.u, sunday.v, sunday.second, B(sunday).length, sha(B(sunday))], [[0, 1], 4, [-1, 0], [2, 3], [1, 0], 139, "65acf6eb83e3d4e751bd736d36c51e6ffcde23ea267b6b1e6a36791af4ef5db8"], "the table 1 2 / 2 3 is not §6.64's");
  const seven = cheapestOf(1, [7]), four = cheapestOf(4, [9, 2, 7, 8, 6, 4, 3, 7, 5, 8, 1, 8, 7, 6, 9, 4]), zeros = cheapestOf(3, Array(9).fill(0));
  assert.deepEqual([B(seven).length, sha(B(seven))], [91, "e2f35541fa04650a92c11ab3f5269d402745dee04efe75558a65ba61823eafc0"], "the one cost 7 is not §6.64's");
  assert.deepEqual([four.cols, four.total, sha(B(four))], [[1, 0, 2, 3], 13, "144fb3e5b1c024a15a280d154091e366165e641e88f02dab44f5f99b638dc4be"], "the table of side 4 is not §6.64's");
  assert.deepEqual([zeros.cols, zeros.second, sha(B(zeros))], [[0, 1, 2], [0, 2, 1], "7879f5d2bee8398e109d4b720284f05f104e372cf856474611433303b2466373"], "the table of zeros is not §6.64's");
  const empty = assignmentBytes({ cols: [], total: 0, u: [], v: [], order: [] }), shut = shortBytes({ l: 1, r: 1, pairs: [], cl: [], cr: [] });
  assert.deepEqual([empty.length, sha(empty), cheapestOf(1, [null]), shut.length, sha(shut)], [43, "43f4ffca10de06b6ab2aac77d6e7f43b8bc463ce8c11a3f70970becc0c909a20", null, 73, "d1ee18e78bf44f98e4d97637bf02767d6e943ddac3784adced958167cb0eeaa3"], "side 0 or the one forbidden cell is not §6.64's");
  const verdict = (reasons) => (reasons.length ? `fails: ${reasons[0]}` : "holds");
  {
    const src = read("examples/js/assign-matching.mjs"), out = printed("assign-matching");
    assert.ok(has(src, ["const can = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 0]];", "const fete = matching(4, 4, can);", "const few = [[0, 0], [0, 1], [1, 0], [2, 0]];", "const later = matching(3, 3, few);", "matching(3, 3, [[2, 0], [1, 0], [0, 1], [0, 0], [0, 1]])", "new Matching(3, 3, later.pairs, [0], [])", "new Matching(3, 3, [[0, 1], [1, 2]], [0], [0])", "matching(4, 4, [...can, [0, 4]])", "matching(2 ** 20 + 1, 4, [])", "const back = [[1, 0], [0, 1]];"]), "assign-matching: the relations, the forged pairings or the refused are not the ones written here");
    const helpers = ["the baker", "the teacher", "the nurse", "the vicar"], stalls = ["the cakes", "the books", "the teas", "the raffle"];
    const told = (pairs) => pairs.map(([a, b]) => `${helpers[a]} at ${stalls[b]}`).join(", ");
    // which largest pairing of the next fête is given is the method's: it is read from the output and must be one
    const shown = out[2].replace(/^the next fête, \d+ pairs: /, "");
    const chosen = later.largest.map((s) => JSON.parse(s)).find((p) => told(p) === shown);
    assert.ok(chosen, "assign-matching: the next fête's pairs are not a largest pairing");
    const again = pairing(3, 3, [[2, 0], [1, 0], [0, 1], [0, 0], [0, 1]]);
    // a cover that misses a pair: the first pair of the relation with neither end in it; a pair outside the relation:
    // the first pair of the answer the relation does not hold, tested before anything is counted
    const missed = few.find(([a]) => a !== 0), outside = [[0, 1], [1, 2]].find(([a, b]) => !few.some(([x, y]) => x === a && y === b));
    const refusals = [refused("a pairing", "the pair (0, 4) has a node outside the sides 4 and 4"), refused("a pairing", `the sides are ${2 ** 20 + 1} and 4, where a side holds at most MAX_NODES, ${2 ** 20}, nodes`), refused("a pairing", "the pairs are not strictly increasing by left node: (1, 0) comes before (0, 1)")];
    assert.deepEqual(out, [
      `the fête, ${fete.size} pairs: ${told(JSON.parse(fete.largest[0]))}`,
      `  the cover: ${[...fete.cl.map((a) => helpers[a]), ...fete.cr.map((b) => stalls[b])].join(", ")}; ${feteBytes.length} bytes, digest ${sha(feteBytes).slice(0, 16)}`,
      `the next fête, ${later.size} pairs: ${told(chosen)}`,
      `  the cover: ${helpers[later.cl[0]]} and ${stalls[later.cr[0]]}, so no third pair can be made`,
      `  given otherwise, the same digest: ${JSON.stringify(again.rel) === JSON.stringify(later.rel)}`,
      // the true pairing holds; the baker alone misses a pair, and the teacher at the teas is not in the relation
      "  the next fête checked: holds",
      `  the baker alone as cover: fails: the cover holds neither end of (${missed.join(", ")})`,
      `  the teacher said to run teas: fails: the pair (${outside.join(", ")}) is not in the relation`,
      `a fifth stall: ${refusals[0]}`, `2^20 + 1 helpers: ${refusals[1]}`, `out of order: ${refusals[2]}`,
    ], "assign-matching: what the program prints is not what its helpers and stalls give");
    // the library, asked the same
    const { Matching, matching, verifyMatching } = fw.ground.assign;
    const [lf, ll, la] = [matching(4, 4, can), matching(3, 3, few), matching(3, 3, [[2, 0], [1, 0], [0, 1], [0, 0], [0, 1]])];
    assert.deepEqual(Buffer.from(lf.bytes()), feteBytes, "the library pairs the fête otherwise");
    assert.ok(later.largest.includes(JSON.stringify(ll.pairs.map((p) => [...p]))) && JSON.stringify([ll.coverLeft, ll.coverRight]) === JSON.stringify([later.cl, later.cr]), "the library's pairing of the next fête is not largest, or its cover not the fixed one");
    assert.deepEqual(Buffer.from(ll.bytes()), pairingBytes(3, 3, ll.pairs, later.cl, later.cr), "the library writes the next fête otherwise");
    assert.equal(la.digest(), ll.digest(), "the library reads the same relation given otherwise as another");
    const [alone, teas] = [new Matching(3, 3, ll.pairs, [0], []), new Matching(3, 3, [[0, 1], [1, 2]], [0], [0])];
    assert.deepEqual([verifyMatching(3, 3, few, ll), verifyMatching(3, 3, few, alone)[0], verifyMatching(3, 3, few, teas)[0]], [[], `the cover holds neither end of (${missed.join(", ")})`, `the pair (${outside.join(", ")}) is not in the relation`], "the library's checker does not hold the pairing and find the cover and the pair");
    assert.deepEqual([refusal(() => matching(4, 4, [...can, [0, 4]])), refusal(() => matching(2 ** 20 + 1, 4, [])), refusal(() => new Matching(2, 2, [[1, 0], [0, 1]], [0, 1], []))], refusals, "the library refuses the three otherwise");
    for (const v of [lf, ll, la, alone, teas]) v.free();
  }
  {
    const src = read("examples/js/assign-cost.mjs"), out = printed("assign-cost");
    assert.ok(has(src, ["const minutes = [4, 1, 3, 2, 0, 5, 3, 2, 2];", "cheapest(3, minutes);", "cheapest(3, [4, 1, 3, 2, 0, 5, 3, null, 2])", "cheapest(2, [1, 2, 2, 3])", "cheapest(3, [4, 1, null, 2, 0, null, 3, 2, null])", "new Assignment(columns, 6n, rowPrices, columnPrices, order, undefined)", "const flat = [0n, 0n, 0n];", "cheapest(3, minutes.slice(1))", "cheapest(1, [2n ** 100n + 1n])", "cheapest(1025, [])"]), "assign-cost: the minutes, the tables or the forged assignments are not the ones written here");
    const vans = ["the old van", "the new van", "the small van"], rounds = ["the village", "the farms", "the town"];
    const told = (cols) => cols.map((r, v) => `${vans[v]} to ${rounds[r]}`).join(", ");
    const barred = cheapestOf(3, [4, 1, 3, 2, 0, 5, 3, null, 2]);
    // the town road closed: no assignment, and the allowed cells' largest pairing, read from the output, must be one
    const open = [4, 1, null, 2, 0, null, 3, 2, null], cells = [];
    open.forEach((x, k) => x !== null && cells.push([Math.floor(k / 3), k % 3]));
    const closed = pairing(3, 3, cells), served = out[6].replace(/^the town road closed: short, \d+ served: /, "");
    const pairs = closed.largest.map((s) => JSON.parse(s)).find((p) => p.map(([v, r]) => `${vans[v]} to ${rounds[r]}`).join(", ") === served);
    assert.ok(cheapestOf(3, open) === null && pairs, "assign-cost: the town road closed seats every van, or its pairs are not a largest pairing");
    const shortB = shortBytes({ l: 3, r: 3, pairs, cl: closed.cl, cr: closed.cr });
    // a total said to be 6: the chosen minutes sum to 5; every row priced 0: the first allowed cell, row by row, whose
    // two prices pass its minutes, every chosen cell before it tight
    const c = (i, j) => minutes[i * 3 + j], flat = [0, 0, 0];
    const past = [...Array(9).keys()].map((k) => [Math.floor(k / 3), k % 3]).find(([i, j]) => flat[i] + best.v[j] > c(i, j));
    assert.ok(best.cols.every((j, i) => i >= past[0] || flat[i] + best.v[j] === c(i, j)), "a chosen cell before the first past is not tight");
    const refusals = [refused("a cheapest assignment", "the table has 8 cells, where a side of 3 has 9"), "Overflow: a cheapest assignment would overflow", refused("a cheapest assignment", `the side is 1025, where a table has at most MAX_SIDE, ${2 ** 10}, rows`)];
    assert.deepEqual(out, [
      `the rounds: ${told(best.cols)}; ${best.total} minutes`,
      `  prices: vans ${best.u.join(" ")}, rounds ${best.v.join(" ")}, in all ${[...best.u, ...best.v].reduce((s, p) => s + p, 0)}`,
      `  the only one, the vans in the order ${best.order.join(" ")}; ${B(best).length} bytes, digest ${sha(B(best)).slice(0, 16)}`,
      `  the small van barred from the farms, the same: ${sha(B(barred)) === sha(B(best))}`,
      `on Sunday: ${told(sunday.cols)}; ${sunday.total} minutes`,
      `  as cheap: ${told(sunday.second)}`,
      `the town road closed: short, ${closed.size} served: ${served}`,
      `  ${closed.cr.map((r) => rounds[r]).join(" and ")} hold every open cell; ${shortB.length} bytes, digest ${sha(shortB).slice(0, 16)}`,
      // the true rounds hold; a total of 6 is not the chosen minutes', and the new van at 0 and the village's price sum past a cell's minutes
      "  the rounds checked: holds",
      `  said to take 6 minutes: fails: the chosen costs sum to ${best.total}, not 6`,
      `  the new van priced 0: fails: the cell (${past.join(", ")}): the prices sum past the cost`,
      `8 cells: ${refusals[0]}`, `2^100 + 1 minutes: ${refusals[1]}`, `1025 vans: ${refusals[2]}`,
    ], "assign-cost: what the program prints is not what its vans and rounds give");
    // the library, asked the same
    const { Assignment, cheapest, cheapestBytes, verifyCheapest } = fw.ground.assign;
    const tables = [[3, minutes, best], [3, [4, 1, 3, 2, 0, 5, 3, null, 2], barred], [2, [1, 2, 2, 3], sunday], [1, [7], seven], [4, [9, 2, 7, 8, 6, 4, 3, 7, 5, 8, 1, 8, 7, 6, 9, 4], four], [3, Array(9).fill(0), zeros]];
    const asked = tables.map(([n, t]) => cheapest(n, t));
    assert.deepEqual(asked.map((a) => Buffer.from(cheapestBytes(a))), tables.map(([, , a]) => B(a)), "the library assigns otherwise");
    const shut3 = cheapest(3, open), [kind, short] = shut3;
    assert.ok(kind === "short" && closed.largest.includes(JSON.stringify(short.pairs.map((p) => [...p]))) && JSON.stringify([short.coverLeft, short.coverRight]) === JSON.stringify([closed.cl, closed.cr]), "the library's shortfall is not a largest pairing with the fixed cover");
    assert.deepEqual(Buffer.from(cheapestBytes(shut3)), shortBytes({ l: 3, r: 3, pairs: short.pairs, cl: closed.cl, cr: closed.cr }), "the library writes the shortfall otherwise");
    const o = best.order;
    const [six, nought] = [new Assignment(best.cols, 6n, best.u, best.v, o, undefined), new Assignment(best.cols, 5n, flat, best.v, o, undefined)];
    assert.deepEqual([verifyCheapest(3, minutes, asked[0]), verifyCheapest(3, minutes, ["found", six])[0], verifyCheapest(3, minutes, ["found", nought])[0]], [[], `the chosen costs sum to ${best.total}, not 6`, `the cell (${past.join(", ")}): the prices sum past the cost`], "the library's checker does not hold the rounds and find the total and the price");
    assert.deepEqual([refusal(() => cheapest(3, minutes.slice(1))), refusal(() => cheapest(1, [2n ** 100n + 1n])), refusal(() => cheapest(1025, []))], refusals, "the library refuses the three otherwise");
    for (const v of [...asked.map((a) => a[1]), short, six, nought]) v.free();
  }
});

test("the two programs of 0.9.15 hold their own claims: each table's closed sets, their order, the next after any set, the pseudo-closed sets and the base found again by trying every set of attributes, held first to §6.65's worked numbers; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // a table by trying every set of attributes: a set is its members, increasing; the group of a set, what a group
  // shares, the closure; the order by the smallest attribute in exactly one of two sets, the set holding it later
  const table = (m, rows) => {
    const all = [...Array(2 ** m).keys()].map((k) => [...Array(m).keys()].filter((a) => (k >> a) & 1));
    const extent = (b) => rows.map((r, g) => [r, g]).filter(([r]) => b.every((a) => r.includes(a))).map(([, g]) => g);
    const intent = (gs) => [...Array(m).keys()].filter((a) => gs.every((g) => rows[g].includes(a)));
    const closure = (b) => intent(extent(b));
    const key = (b) => b.join(" ");
    const before = (b, c) => { const d = [...Array(m).keys()].find((a) => b.includes(a) !== c.includes(a)); return d !== undefined && c.includes(d); };
    const sorted = (sets) => [...sets].sort((b, c) => (before(b, c) ? -1 : before(c, b) ? 1 : 0));
    const closed = sorted(all.filter((b) => key(closure(b)) === key(b)));
    // pseudo-closed, by its definition, smaller sets first: not closed, and holding the closure of every
    // pseudo-closed set inside it and not equal to it
    const pseudo = [];
    for (const b of [...all].sort((x, y) => x.length - y.length)) {
      if (key(closure(b)) === key(b)) continue;
      if (pseudo.every((q) => !(q.length < b.length && q.every((a) => b.includes(a))) || closure(q).every((a) => b.includes(a)))) pseudo.push(b);
    }
    const rules = sorted(pseudo).map((p) => [p, closure(p).filter((a) => !p.includes(a))]);
    // the least set that holds x and keeps every rule
    const close = (x, rs) => { let s = [...x]; for (let grew = true; grew;) { grew = false; for (const [p, q] of rs) if (p.every((a) => s.includes(a)) && q.some((a) => !s.includes(a))) { s = [...new Set([...s, ...q])].sort((u, v) => u - v); grew = true; } } return s; };
    const next = (after) => closed.find((c) => after === undefined || before(after, c));
    return { m, rows, all, extent, closure, key, before, closed, pseudo, rules, close, next, t: closed.length + pseudo.length };
  };
  const set = (b) => (b.length ? b.join(" ") : "none");
  const contextText = (T) => `concept-context\nobjects ${T.rows.length}\nattributes ${T.m}\n${T.rows.map((r) => `row ${set(r)}\n`).join("")}`;
  const listingText = (m, sets) => `concept-listing\nattributes ${m}\nafter start\n${sets.map((b) => `intent ${set(b)}\n`).join("")}`;
  const basisText = (m, rules) => `concept-basis\nattributes ${m}\n${rules.map(([p, q]) => `premise ${set(p)}\ngives ${set(q)}\n`).join("")}`;
  // the checkers' first reasons as §6.65 orders them: a listing's sets each closed, one from the start beginning with
  // the intersection of every row, then a whole listing's sets met with every row and any other's each the next after
  // the one before; a base's conclusions each what its premise's closure adds, the premises keeping each other's
  // rules, then the first closed set inside what the rules give from nothing and every set the rules close closed. A
  // step that no forged answer here breaks is held, not worded
  const listingReason = (T, sets, after) => {
    const open = sets.findIndex((b) => T.key(T.closure(b)) !== T.key(b));
    if (open >= 0) return `listed set ${open}, ${set(sets[open])}, is not closed in the table`;
    assert.ok(after !== undefined || !sets.length || T.key(sets[0]) === T.key(T.closed[0]), "a forged listing from the start begins elsewhere, which this test does not word");
    if (after !== undefined || !sets.length || sets.at(-1).length !== T.m) {
      for (const [i, c] of sets.entries()) {
        const want = T.next(i ? sets[i - 1] : after);
        assert.ok(want && T.key(want) === T.key(c), "a forged part of a listing passes over a closed set, which this test does not word");
      }
      return null;
    }
    for (const b of sets) for (const [g, r] of T.rows.entries()) {
      const met = b.filter((a) => r.includes(a));
      if (!sets.some((c) => T.key(c) === T.key(met))) return `the closed set ${set(met)}, listed set ${set(b)} met with row ${g}, is not listed`;
    }
    return null;
  };
  const basisReason = (T, rules) => {
    for (const [i, [p, q]] of rules.entries()) {
      const adds = T.closure(p).filter((a) => !p.includes(a));
      if (T.key(adds) !== T.key(q)) return `rule ${i} gives ${set(q)} where the table gives ${set(adds)} from ${set(p)}`;
    }
    for (const [p, q] of rules) for (const [p2] of rules) if (p !== p2 && p.every((a) => p2.includes(a))) assert.ok(q.every((a) => p2.includes(a)), "a forged base breaks the rule of nested premises, which this test does not word");
    assert.ok(T.closed[0].every((a) => T.close([], rules).includes(a)), "a forged base gives less from nothing than the first closed set, which this test does not word");
    for (const b of T.closed) for (const a of [...Array(T.m).keys()].filter((x) => !b.includes(x))) {
      const ba = [...b, a].sort((u, v) => u - v);
      if (!T.closure(ba).every((x) => T.close(ba, rules).includes(x))) return `the rules do not close ${set(ba)}, which the table closes further`;
    }
    return null;
  };
  // §6.65's worked numbers first
  const three = table(3, [[0], [1], [2]]);
  assert.deepEqual([contextText(three).length, three.closed.length, three.rules.length, three.t], [57, 5, 3, 8], "the table of three objects, each with its own attribute, is not §6.65's");
  assert.equal(basisText(3, three.rules), "concept-basis\nattributes 3\npremise 1 2\ngives 0\npremise 0 2\ngives 1\npremise 0 1\ngives 2\n", "its base is not §6.65's 87 bytes");
  for (const n of [3, 4, 5]) {
    const own = table(n, [...Array(n).keys()].map((g) => [g])), but = table(n, [...Array(n).keys()].map((g) => [...Array(n).keys()].filter((a) => a !== g)));
    assert.deepEqual([own.closed.length, own.rules.length, but.closed.length], [n + 2, (n * (n - 1)) / 2, 2 ** n], `the tables of ${n} objects are not §6.65's extremes`);
  }
  const none = table(2, []), empty = table(0, [[], []]), one = table(1, [[0]]), lone = table(1, [[]]);
  assert.deepEqual([none.closed, none.rules, empty.closed, empty.rules, one.closed, one.rules, lone.closed, lone.rules, one.t, lone.t], [[[0, 1]], [[[], [0, 1]]], [[]], [], [[0]], [[[], [0]]], [[], [0]], [], 2, 2], "the extremes are not §6.65's");
  const chain = table(3, [[0], [0, 1], [0, 1, 2]]);
  assert.equal(basisText(3, chain.rules), "concept-basis\nattributes 3\npremise none\ngives 0\npremise 0 2\ngives 1\n", "the chain's base is not the documentation's");
  const lists = (T) => T.closed.map(set);

  {
    const src = read("examples/js/concept-closure.mjs"), out = printed("concept-closure");
    const rows = [[0, 1], [2, 3, 4], [3, 4], [0, 2, 3]];
    assert.ok(has(src, ["const market = new Context(5, [[0, 1], [2, 3, 4], [3, 4], [0, 2, 3]]);", "concepts(market, undefined, 100)", "nextIntent(market, set)", "next([2, 3])", "next([4])", "nextIntent(market, [0, 1, 2, 3, 4])", "concepts(market, undefined, 3)", "concepts(market, three.last, 6)", "named(set) !== \"milk\"", "new Listing(5, undefined, [[], [1]])", "new Context(5, [[0, 5]])", "new Context(1025, [])", "const back = [[2, 3], [3, 4], [3]];"]), "concept-closure: the market, the sets asked after, the forged listings or the refused are not the ones written here");
    const T = table(5, rows);
    const goods = ["bread", "cakes", "eggs", "milk", "cheese"], stalls = ["the baker", "the farm", "the dairy", "the corner shop"];
    const named = (b) => (b.length === 5 ? "everything" : b.map((g) => goods[g]).join(", ")), sold = (b) => (b.length ? named(b) : "nothing");
    const listing = Buffer.from(listingText(5, T.closed));
    const left = T.closed.filter((b) => named(b) !== "milk");
    const refusals = ["OutsideDomain: bit sets is not defined here: member 5 is not below the 5 members", refused("a table", "1025 attributes is more than the 1024 a table may have"), refused("a listing", "listed set 1 does not come after listed set 0 in the order")];
    assert.deepEqual(out, [
      `the market: ${T.closed.length} groups, every one: true`,
      ...T.closed.map((b) => `  ${sold(b)}: ${T.extent(b).map((g) => stalls[g]).join(", ") || "no stall"}`),
      `  ${listing.length} bytes, digest ${sha(listing).slice(0, 16)}`,
      `after eggs and milk: ${sold(T.next([2, 3]))}; after cheese alone: ${sold(T.next([4]))}`,
      `after everything, none follows: ${T.next([0, 1, 2, 3, 4]) === undefined}`,
      `three, then six more: the same groups: true, ended: ${3 + 6 >= T.closed.length}`,
      "  the groups checked: holds",
      `  milk left out: fails: ${listingReason(T, left)}`,
      `  cakes alone as a group: fails: ${listingReason(T, [[], [1]])}`,
      `a sixth good: ${refusals[0]}`, `1025 goods: ${refusals[1]}`, `out of order: ${refusals[2]}`,
    ], "concept-closure: what the program prints is not what its stalls and goods give");
    // the library, asked the same
    const { Context, Listing, concepts, nextIntent, verifyListing } = fw.make.concept;
    const market = new Context(5, rows), all = concepts(market, undefined, 100);
    assert.deepEqual([Buffer.from(all.bytes()), all.whole, all.intents.map(set)], [listing, true, lists(T)], "the library lists the market otherwise");
    assert.deepEqual([[2, 3], [4], [0, 1, 2, 3, 4], undefined].map((b) => set(nextIntent(market, b) ?? ["end"])), [[2, 3], [4], [0, 1, 2, 3, 4], undefined].map((b) => set(T.next(b) ?? ["end"])), "the library steps otherwise");
    const part = concepts(market, undefined, 3), more = concepts(market, part.last, 6);
    assert.deepEqual([...part.intents, ...more.intents].map(set), lists(T), "the library goes on otherwise");
    const [miss, alone] = [new Listing(5, undefined, left), new Listing(5, undefined, [[], [1]])];
    assert.deepEqual([verifyListing(market, all), verifyListing(market, miss)[0], verifyListing(market, alone)[0]], [[], listingReason(T, left), listingReason(T, [[], [1]])], "the library's checker does not hold the groups and find the one left out and the set that is no group");
    assert.deepEqual([refusal(() => new Context(5, [[0, 5]])), refusal(() => new Context(1025, [])), refusal(() => new Listing(5, undefined, [[2, 3], [3, 4], [3]]))], refusals, "the library refuses the three otherwise");
    for (const v of [market, all, part, more, miss, alone]) v.free();
  }
  {
    const src = read("examples/js/concept-implications.mjs"), out = printed("concept-implications");
    const rows = [[0, 1, 3], [0, 1], [2, 4], [1, 2, 4], [0, 1, 2, 3, 4]];
    assert.ok(has(src, ["const walks = new Context(5, [[0, 1, 3], [0, 1], [2, 4], [1, 2, 4], [0, 1, 2, 3, 4]]);", "implications(walks, 100)", "for (const set of [[0], [3], [0, 2]])", "new Basis(5, rules.rules.slice(1))", "named(p) === \"a stream\" ? [1, 3] : more", "implications(walks, 11)", "new Basis(5, [[[2], [2]]])", "new Basis(5, [[[2], []]])"]), "concept-implications: the walks, the sets asked after, the forged bases or the refused are not the ones written here");
    const T = table(5, rows);
    const things = ["a stream", "a wood", "a hill", "a pub", "a view"];
    const named = (b) => (b.length === 5 ? "everything" : b.map((t) => things[t]).join(" and "));
    const basis = Buffer.from(basisText(5, T.rules));
    const rest = T.rules.slice(1), pub = T.rules.map(([p, q]) => [p, named(p) === "a stream" ? [1, 3] : q]);
    // one short of t, the sets the walk meets: the closed and the pseudo-closed
    const short = T.t - 1;
    const refusals = [`BudgetSpent: the budget of ${short} evaluations is spent`, refused("an implication base", "rule 0 gives what its premise already holds"), refused("an implication base", "rule 0 gives nothing")];
    assert.deepEqual(out, [
      `the walks: ${T.rules.length} rules, the fewest that give every other`,
      ...T.rules.map(([p, q]) => `  ${named(p)} gives ${named(q)}`),
      `  ${basis.length} bytes, digest ${sha(basis).slice(0, 16)}`,
      ...[[0], [3], [0, 2]].map((b) => `from ${named(b)}: ${named(T.close(b, T.rules))}; the walks agree: ${T.key(T.close(b, T.rules)) === T.key(T.closure(b))}`),
      "  the rules checked: holds",
      `  the first rule left out: fails: ${basisReason(T, rest)}`,
      `  a stream said to give a pub: fails: ${basisReason(T, pub)}`,
      `a budget of ${short}, one short: ${refusals[0]}`, `a hill gives a hill: ${refusals[1]}`, `a hill gives nothing: ${refusals[2]}`,
    ], "concept-implications: what the program prints is not what its walks give");
    // no list of one rule fewer of the form X gives closure(X) less X, with different premises, gives every rule
    const forms = T.all.filter((x) => T.key(T.closure(x)) !== T.key(x)).map((x) => [x, T.closure(x).filter((a) => !x.includes(a))]);
    const combos = (xs, k) => (k === 0 ? [[]] : xs.flatMap((x, i) => combos(xs.slice(i + 1), k - 1).map((c) => [x, ...c])));
    assert.ok(combos(forms, T.rules.length - 1).every((rs) => T.all.some((x) => T.key(T.close(x, rs)) !== T.key(T.closure(x)))), "the walks have a base of one rule fewer");
    // the library, asked the same
    const { Basis, Context, concepts, implications, verifyBasis } = fw.make.concept;
    const walks = new Context(5, rows), made = implications(walks, 100), every = concepts(walks, undefined, 100);
    assert.deepEqual([Buffer.from(made.bytes()), made.rules.map(([p, q]) => [[...p], [...q]])], [basis, T.rules], "the library makes the walks' base otherwise");
    assert.deepEqual(T.all.map((x) => set(made.closure(x))), T.all.map((x) => set(T.closure(x))), "the library's base closes a set otherwise than the walks do");
    assert.deepEqual([refusal(() => implications(walks, short)), refusal(() => implications(walks, T.t).length)], [refusals[0], "accepted"], "the library's budget is not t");
    const [less, said] = [new Basis(5, rest), new Basis(5, pub)];
    assert.deepEqual([verifyBasis(walks, every, made), verifyBasis(walks, every, less)[0], verifyBasis(walks, every, said)[0]], [[], basisReason(T, rest), basisReason(T, pub)], "the library's checker does not hold the rules and find the one left out and the one that does not hold");
    assert.deepEqual([refusal(() => new Basis(5, [[[2], [2]]])), refusal(() => new Basis(5, [[[2], []]]))], refusals.slice(1), "the library refuses the two otherwise");
    const three3 = new Context(3, [[0], [1], [2]]), base3 = implications(three3, 8);
    assert.deepEqual([Buffer.from(three3.bytes()).length, Buffer.from(base3.bytes()).toString(), refusal(() => implications(three3, 7))], [57, basisText(3, three.rules), "BudgetSpent: the budget of 7 evaluations is spent"], "the library's table of three is not §6.65's");
    for (const v of [walks, made, every, less, said, three3, base3]) v.free();
  }
});

test("the two programs of 0.9.16 hold their own claims: every shared run found again by trying every pair of positions and every window held as a set, held first to §6.66's worked numbers and sums; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const refusal = (run) => { try { run(); return "holds"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // every maximal shared run, by trying every pair of positions: equal there, not equal just before (or at a start),
  // and as long as it goes; listed in order of the two positions
  const runsOf = (a, b, least) => {
    const out = [];
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
      if (a[i] !== b[j] || (i > 0 && j > 0 && a[i - 1] === b[j - 1])) continue;
      let l = 1;
      while (i + l < a.length && j + l < b.length && a[i + l] === b[j + l]) l++;
      if (l >= least) out.push([i, j, l]);
    }
    return out;
  };
  // the position pairs that hold the same window of w tokens, each window compared token by token
  const pairsAt = (a, b, w) => {
    let n = 0;
    for (let i = 0; i + w <= a.length; i++) for (let j = 0; j + w <= b.length; j++) if (a.slice(i, i + w).every((x, k) => x === b[j + k])) n++;
    return n;
  };
  // a sequence's different windows as a set, and the overlap's counts from the two sets
  const windowsOf = (a, w) => new Set([...Array(Math.max(0, a.length - w + 1)).keys()].map((i) => JSON.stringify(a.slice(i, i + w))));
  const overlapOf = (a, b, w) => {
    const [x, y] = [windowsOf(a, w), windowsOf(b, w)];
    const shared = [...x].filter((s) => y.has(s)).length, either = new Set([...x, ...y]).size;
    assert.equal(either, x.size + y.size - shared, "the windows of either are not the two less those in both");
    return { w, m: a.length, n: b.length, first: x.size, second: y.size, shared, either, pairs: pairsAt(a, b, w) };
  };
  const gcd = (p, q) => (q ? gcd(q, p % q) : p);
  const frac = (p, q) => { const g = gcd(p, q); return q / g === 1 ? `${p / g}` : `${p / g}/${q / g}`; };
  const runsText = (least, m, n, runs) => `shared-runs\nleast ${least}\nfirst ${m}\nsecond ${n}\n${runs.map(([i, j, l]) => `run ${i} ${j} ${l}\n`).join("")}`;
  const overlapText = (o) => `overlap\nwidth ${o.w}\nfirst ${o.m}\nsecond ${o.n}\nfirst-distinct ${o.first}\nsecond-distinct ${o.second}\nshared ${o.shared}\npairs ${o.pairs}\n`;
  const within = (runs, i, j, l) => runs.some(([p, q, k]) => p === i && q === j && k === l);
  // the runs checker's first reason as §6.66 orders it: the two lengths, then each run, every pair inside it equal,
  // then its left flank, then its right; a step no forged value here breaks is held, not worded
  const runsReason = (a, b, [m, n], runs) => {
    assert.ok(m === a.length && n === b.length, "a forged value here has lengths other than its sequences', which this test does not word");
    for (const [k, [i, j, l]] of runs.entries()) {
      const at = `run ${k + 1}, at ${i} of the first sequence and ${j} of the second`;
      const off = [...Array(l).keys()].find((d) => a[i + d] !== b[j + d]);
      if (off !== undefined) return refused("shared runs", `${at}, holds two unequal tokens, at ${i + off} and ${j + off}`);
      assert.ok(i === 0 || j === 0 || a[i - 1] !== b[j - 1], "a forged run here extends on the left, which this test does not word");
      if (i + l < a.length && j + l < b.length && a[i + l] === b[j + l]) return refused("shared runs", `${at}, can be extended on the right`);
    }
    return null;
  };

  // §6.66's worked numbers first
  const [abc, cba] = [[..."ABCABBA"], [..."CBABAC"]];
  const worked = runsText(2, 7, 6, runsOf(abc, cba, 2));
  assert.deepEqual([runsOf(abc, cba, 2), worked.length, sha(worked)], [[[0, 2, 2], [3, 2, 2], [5, 1, 2], [5, 3, 2]], 77, "cc281142f11cf8af3c8db484ba9af4246061d5a09e7674c1bf9d64e72ae4a547"], "ABCABBA against CBABAC at least 2 is not §6.66's");
  assert.equal(sha(runsText(1, 0, 0, runsOf([], [], 1))), "9dcfdb75964d9f2f85a9f5388b130d809b5fe6f466c0cef0d04aab21438e3feb", "two empty sequences are not §6.66's");
  // and the documentation's overlap of the two at width 2
  const doc = overlapOf(abc, cba, 2);
  assert.deepEqual([doc.first, doc.second, doc.shared, doc.pairs, frac(doc.shared, doc.either)], [5, 4, 2, 4, "2/7"], "ABCABBA against CBABAC at width 2 is not the documentation's");
  const rose = "a rose is a rose is a rose".split(" "), shingles = overlapOf(rose, rose, 4);
  assert.deepEqual([[...windowsOf(rose, 4)].map((s) => JSON.parse(s).join(",")), shingles.first, shingles.second, shingles.shared, shingles.pairs, sha(overlapText(shingles))], [["a,rose,is,a", "rose,is,a,rose", "is,a,rose,is"], 3, 3, 3, 9, "3953b014faecdb773313992cc88b533bf994cd6f81daa68f04caf008156ccf25"], "the account's rose against itself at width 4 is not §6.66's");
  // every ordered pair of short sequences: the runs at least 1 to 3 and the pairs at widths 1 to 3 sum to §6.66's,
  // and the pairs are the runs' l - w + 1 (D3)
  const sequences = (letters, most) => { const all = [[]]; for (let n = 1; n <= most; n++) for (const s of all.filter((x) => x.length === n - 1)) for (const c of letters) all.push([...s, c]); return all; };
  for (const [letters, most, runsSum, pairsSum] of [["abc", 5, [716151, 150264, 27243], [897627, 181476, 31212]], ["ab", 7, [770558, 279036, 94712], null]]) {
    const seqs = sequences(letters, most), runs = [0, 0, 0], pairs = [0, 0, 0];
    for (const a of seqs) for (const b of seqs) for (const w of [1, 2, 3]) {
      const found = runsOf(a, b, w);
      runs[w - 1] += found.length;
      if (!pairsSum) continue;
      const p = pairsAt(a, b, w);
      pairs[w - 1] += p;
      if (p !== found.reduce((s, [, , l]) => s + l - w + 1, 0)) assert.fail(`the pairs of ${a.join("")} and ${b.join("")} at width ${w} are not their runs' (D3)`);
    }
    assert.deepEqual([seqs.length, runs, pairsSum ? pairs : null], [letters === "abc" ? 364 : 255, runsSum, pairsSum], `the pairs of sequences over ${letters} do not sum to §6.66's`);
  }
  // (ab)^1024 against (ac)^1024 share exactly 2^20 runs, and with d after each one more
  const [ab, ac] = ["ab", "ac"].map((s) => [...s.repeat(1024)]);
  assert.equal(runsOf(ab, ac, 1).length, 2 ** 20, "(ab)^1024 and (ac)^1024 do not share 2^20 runs");

  const { SharedRuns, Overlap, commonRuns, overlap } = fw.ground.align;
  {
    const src = read("examples/js/align-common-run.mjs"), out = printed("align-common-run");
    const twelve = ["the station", "the market", "the church", "the school", "the park", "the mill", "the bridge", "the inn"];
    const seven = ["the hospital", "the market", "the church", "the school", "the library", "the inn", "the park", "the mill", "the bridge", "the quay"];
    assert.ok(has(src, ['  "the station", "the market", "the church", "the school",\n  "the park", "the mill", "the bridge", "the inn"\n];', '  "the hospital", "the market", "the church", "the school", "the library",\n  "the inn", "the park", "the mill", "the bridge", "the quay"\n];', "const cells = (twelve.length + 1) * (seven.length + 1);", "commonRuns(twelve, seven, 2, cells)", "commonRuns(twelve, seven, 1, cells)", "runs.windowPairs(2)", "new SharedRuns(2, twelve.length, seven.length, [[1, 1, 4], [4, 6, 3]])", "new SharedRuns(2, twelve.length, seven.length, [[1, 1, 2], [4, 6, 3]])", "new SharedRuns(2, twelve.length, seven.length, [[4, 6, 3]])", "commonRuns(twelve, seven, 0, cells)", "commonRuns(twelve, seven, 2, cells - 1)"]), "align-common-run: the routes, the stretches asked after, the forged runs or the refused are not the ones written here");
    const cells = (twelve.length + 1) * (seven.length + 1), two = runsOf(twelve, seven, 2), ones = runsOf(twelve, seven, 1);
    const text = Buffer.from(runsText(2, twelve.length, seven.length, two));
    const forged = [[[1, 1, 4], [4, 6, 3]], [[1, 1, 2], [4, 6, 3]], [[4, 6, 3]]];
    assert.ok(forged[2].every((r) => within(two, ...r)) && !within(two, ...forged[0][0]) && !within(two, ...forged[1][0]), "the run left out is not a true one, or the two forged ones are");
    const lengths = [twelve.length, seven.length], reasons = forged.map((r) => runsReason(twelve, seven, lengths, r));
    const refusals = [refused("shared runs", "the least length is 0, and a shared run has at least 1 token"), refused("shared runs", `sequences of ${twelve.length} and ${seven.length} tokens make a table of ${cells} cells, and the limit is ${cells - 1}`)];
    assert.deepEqual(out, [
      `the 12 and the 7: ${two.length} stretches together, the longest ${Math.max(...two.map(([, , l]) => l))} stops`,
      ...two.map(([i, j, l]) => `  at ${i} on the 12 and ${j} on the 7: ${twelve.slice(i, i + l).join(", ")}`),
      `  ${text.length} bytes, digest ${sha(text).slice(0, 16)}`,
      `at one stop or more: ${ones.length} stretches; alone: ${ones.filter(([, , l]) => l === 1).map(([i]) => twelve[i]).join(", ")}`,
      `places where both have the same two stops in a row: ${pairsAt(twelve, seven, 2)}`,
      `  the stretches checked: ${runsReason(twelve, seven, lengths, two) ?? "holds"}`,
      `  the first a stop longer: ${reasons[0] ?? "holds"}`, `  the first a stop shorter: ${reasons[1] ?? "holds"}`, `  the first left out: ${reasons[2] ?? "holds"}`,
      `no stop at all: ${refusals[0]}`, `a table one cell short: ${refusals[1]}`,
    ], "align-common-run: what the program prints is not what its routes give");
    // the library, asked the same
    const runs = commonRuns(twelve, seven, 2, cells), all = commonRuns(twelve, seven, 1, cells), values = forged.map((r) => new SharedRuns(2, twelve.length, seven.length, r));
    assert.deepEqual([runs.runs, Buffer.from(runs.bytes()), runs.digest(), all.runs, runs.windowPairs(2)], [two, text, sha(text), ones, pairsAt(twelve, seven, 2)], "the library finds the routes' runs otherwise");
    assert.deepEqual([refusal(() => runs.check(twelve, seven)), ...values.map((v) => refusal(() => v.check(twelve, seven)))], ["holds", ...reasons.map((r) => r ?? "holds")], "the library's checker does not hold the stretches, find the two forged and pass the one left out");
    assert.deepEqual([refusal(() => commonRuns(twelve, seven, 0, cells)), refusal(() => commonRuns(twelve, seven, 2, cells - 1)), refusal(() => commonRuns(twelve, seven, 2, cells).free())], [...refusals, "holds"], "the library refuses the two otherwise, or the table of the routes");
    for (const v of [runs, all, ...values]) v.free();
  }
  {
    const src = read("examples/js/align-resemblance.mjs"), out = printed("align-resemblance");
    const first = "rain in the morning then sun in the afternoon and rain again at night".split(" ");
    const second = "sun in the morning then rain in the afternoon and sun again at night".split(" ");
    const later = "sun in the afternoon".split(" ");
    assert.ok(has(src, ['const monday = "rain in the morning then sun in the afternoon and rain again at night";', 'const tuesday = "sun in the morning then rain in the afternoon and sun again at night";', "const windows = first.length - 2 + (second.length - 2);", "const cells = windows * 3;", "overlap(first, second, 3, cells)", "overlap(first, second, 1, cells)", 'const later = "sun in the afternoon".split(" ");', "overlap(later, first, 3, cells)", "const most = windows * windows * 3;", "new Overlap(3, first.length, second.length, 12, 12, 8, 8)", "commonRuns(first, second, 3, table)", "new Overlap(3, first.length, second.length, 12, 12, 7, 8)", "overlap(later, later, 5, cells)", "overlap(first, second, 0, cells)"]), "align-resemblance: the forecasts, the widths asked after, the forged counts or the refused are not the ones written here");
    const [three, one, part, wide] = [overlapOf(first, second, 3), overlapOf(first, second, 1), overlapOf(later, first, 3), overlapOf(later, later, 5)];
    const windows = first.length - 2 + (second.length - 2), cells = windows * 3, most = windows * windows * 3;
    // the reads the program allows are what §6.66 counts: the windows of both times the width, and for the recount
    // the windows of both, squared, times the width
    assert.ok([[three, 3], [one, 1], [part, 3], [wide, 5]].every(([o, w]) => (Math.max(0, o.m - w + 1) + Math.max(0, o.n - w + 1)) * w <= cells) && (Math.max(0, three.m - 2) + Math.max(0, three.n - 2)) ** 2 * 3 <= most, "the program allows fewer reads than its overlaps need");
    const text = Buffer.from(overlapText(three)), runs = runsOf(first, second, 3), tied = runs.reduce((s, [, , l]) => s + l - 3 + 1, 0);
    // the recount's first reason: the counts in their order, the first that differs named with both numbers; the
    // forged ones agree with the true in the counts before shared, which this test does not word
    const forgedShared = 8, forgedPairs = 8;
    assert.ok(three.first === 12 && three.second === 12 && forgedShared !== three.shared, "the forged overlap differs from the true one before its shared windows");
    const recount = refused("an overlap", `the overlap's shared is ${forgedShared}, and a direct count gives ${three.shared}`);
    const extra = refused("an overlap", `the overlap's count of window pairs is ${forgedPairs}, and the runs give ${tied}`);
    const refusals = [refused("an overlap", "neither sequence has a window, so the resemblance has no denominator"), refused("an overlap", "a window has at least 1 token, and the width is 0")];
    assert.ok(wide.either === 0 && three.pairs === tied, "the five-word windows are not none, or the pairs are not the runs' (D3)");
    assert.deepEqual(out, [
      `windows of three words: ${three.first} and ${three.second}, ${three.shared} in both, ${three.pairs} places alike`,
      `  alike: ${frac(three.shared, three.either)}; the first in the second ${frac(three.shared, three.first)}`,
      `  ${text.length} bytes, digest ${sha(text).slice(0, 16)}`,
      `windows of one word: ${one.first} and ${one.second}, ${one.shared} in both, alike: ${frac(one.shared, one.either)}`,
      `sun in the afternoon, in the first: ${frac(part.shared, part.first)}, the first in it ${frac(part.shared, part.second)}`,
      "  the counts recounted: holds", `  one shared too many: ${recount}`,
      `  tied to the ${runs.length} shared runs: holds`, `  a place too many: ${extra}`,
      `windows of five words: ${wide.first} and ${wide.second}, ${wide.shared} in both, alike: ${refusals[0]}`,
      `a window of no word: ${refusals[1]}`,
    ], "align-resemblance: what the program prints is not what its forecasts give");
    // the library, asked the same
    const [o3, o1, op, ow] = [overlap(first, second, 3, cells), overlap(first, second, 1, cells), overlap(later, first, 3, cells), overlap(later, later, 5, cells)];
    const counts = (o) => [o.firstDistinct, o.secondDistinct, o.shared, o.pairs, o.either];
    assert.deepEqual([o3, o1, op, ow].map(counts), [three, one, part, wide].map((o) => [o.first, o.second, o.shared, o.pairs, o.either]), "the library counts the forecasts' windows otherwise");
    assert.deepEqual([o3.resemblance(), o3.firstContained(), o3.secondContained(), o1.resemblance(), op.firstContained(), op.secondContained(), Buffer.from(o3.bytes()), o3.digest()], [frac(three.shared, three.either), frac(three.shared, three.first), frac(three.shared, three.second), frac(one.shared, one.either), frac(part.shared, part.first), frac(part.shared, part.second), text, sha(text)], "the library's ratios or text are not the forecasts'");
    const sr = commonRuns(first, second, 3, (first.length + 1) * (second.length + 1)), fs = new Overlap(3, first.length, second.length, 12, 12, forgedShared, forgedPairs), fp = new Overlap(3, first.length, second.length, 12, 12, 7, forgedPairs);
    assert.deepEqual([sr.runs, refusal(() => o3.check(first, second, most)), refusal(() => fs.check(first, second, most)), refusal(() => o3.checkRuns(sr)), refusal(() => fp.checkRuns(sr)), refusal(() => ow.resemblance()), refusal(() => overlap(first, second, 0, cells))], [runs, "holds", recount, "holds", extra, ...refusals], "the library's checkers or refusals are not the forecasts'");
    assert.deepEqual([refusal(() => overlap(first, second, 3, cells - 1)).slice(0, 13), refusal(() => o3.check(first, second, most - 1)).slice(0, 13)], ["OutsideDomain", "OutsideDomain"], "the library takes the forecasts' windows with fewer reads than §6.66 counts");
    for (const v of [o3, o1, op, ow, sr, fs, fp]) v.free();
  }
  // a sample of short pairs against the library: every pair over two letters up to three, their runs at least 1 and 2,
  // their overlaps at widths 1 and 2
  const seqs = sequences("ab", 3);
  for (const a of seqs) for (const b of seqs) for (const w of [1, 2]) {
    const r = commonRuns(a, b, w, 2n ** 64n - 1n), o = overlap(a, b, w, 2n ** 64n - 1n), want = overlapOf(a, b, w);
    assert.deepEqual([r.runs, o.firstDistinct, o.secondDistinct, o.shared, o.pairs], [runsOf(a, b, w), want.first, want.second, want.shared, want.pairs], `the library's runs or overlap of ${a.join("")} and ${b.join("")} at ${w} are not found again`);
    r.free(); o.free();
  }
  // and the most runs: (ab)^1024 and (ac)^1024 given whole, with d after each refused
  const most = commonRuns(ab, ac, 1, 2n ** 64n - 1n);
  assert.deepEqual([most.count, refusal(() => commonRuns([...ab, "d"], [...ac, "d"], 1, 2n ** 64n - 1n)).slice(0, 13)], [2 ** 20, "OutsideDomain"], "the library does not give 2^20 runs and refuse one more");
  most.free();
});

test("the program of 0.9.17 holds its own claims: the strong parts found again by closure, numbered by a plain depth-first search, the trees level by level and the cycle by its rule, held first to §6.67's worked numbers and Tarjan's figure; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (op, reason) => `OutsideDomain: ${op} is not defined here: ${reason}`;
  const refusal = (run) => { try { run(); return "holds"; } catch (e) { return `${e.name}: ${e.message}`; } };
  const nodes = (n) => [...Array(n).keys()];
  // the strong parts of n nodes and their edges [u, v], each found apart from the library: who reaches whom along
  // zero or more edges, by closure; a part's number from a plain depth-first search, the nodes in increasing order
  // and each node's targets in increasing order, a part completed when the first of its nodes the search reaches is
  // finished and the part completed i-th of k numbered k - 1 - i; the two trees level by level, a node's parent the
  // least node of its part one level nearer with the edge; and the cycle by its rule
  const strongOf = (n, edges) => {
    const r = nodes(n).map((u) => nodes(n).map((v) => u === v));
    for (const [u, v] of edges) r[u][v] = true;
    for (const k of nodes(n)) for (const u of nodes(n)) if (r[u][k]) for (const v of nodes(n)) if (r[k][v]) r[u][v] = true;
    const same = (u, v) => r[u][v] && r[v][u];
    const out = nodes(n).map((u) => edges.filter(([x]) => x === u).map(([, v]) => v).sort((a, b) => a - b));
    const seen = Array(n).fill(false), firsts = [];
    const visit = (u) => {
      const first = !seen.some((s, w) => s && same(u, w));
      seen[u] = true;
      for (const v of out[u]) if (!seen[v]) visit(v);
      if (first) firsts.push(u);
    };
    for (const u of nodes(n)) if (!seen[u]) visit(u);
    const k = firsts.length, part = nodes(n).map((v) => k - 1 - firsts.findIndex((f) => same(f, v)));
    const rootOf = (v) => Math.min(...nodes(n).filter((u) => part[u] === part[v]));
    const tree = (step) => {
      const parent = nodes(n).map((v) => (rootOf(v) === v ? v : -1)), depth = parent.map((p) => (p >= 0 ? 0 : -1));
      for (let d = 1; d < n; d++) for (const v of nodes(n)) {
        if (depth[v] >= 0) continue;
        const near = edges.map(step).filter(([p, w]) => w === v && part[p] === part[v] && depth[p] === d - 1).map(([p]) => p);
        if (near.length) [parent[v], depth[v]] = [Math.min(...near), d];
      }
      assert.ok(depth.every((d) => d >= 0), "a node of a strong part is not reached inside it from its least node and back");
      return [parent, depth];
    };
    const [outParent, outDepth] = tree(([u, v]) => [u, v]), [inParent, inDepth] = tree(([u, v]) => [v, u]);
    const q = nodes(k).find((p) => edges.some(([u, v]) => part[u] === p && part[v] === p));
    const cycle = [];
    if (q !== undefined) {
      const root = Math.min(...nodes(n).filter((v) => part[v] === q));
      if (edges.some(([u, v]) => u === root && v === root)) cycle.push(root);
      else for (let w = Math.min(...nodes(n).filter((v) => part[v] === q && inDepth[v] === 1)); ; w = outParent[w]) { cycle.unshift(w); if (w === root) break; }
    }
    const order = nodes(n).sort((a, b) => part[a] - part[b] || a - b);
    return { n, k, part, outParent, outDepth, inParent, inDepth, cycle, order, rootOf, firsts };
  };
  // the bytes as §6.67 writes them: the line filled with spaces to a multiple of 8 with its line feed, then each list
  // as u32 in little-endian order
  const bytesOf = (s) => {
    let line = `graph-strong ${s.n} ${s.k} ${s.cycle.length}`;
    while ((line.length + 1) % 8) line += " ";
    const nums = [...s.part, ...s.outParent, ...s.outDepth, ...s.inParent, ...s.inDepth, ...s.cycle], b = Buffer.alloc(line.length + 1 + 4 * nums.length);
    b.write(`${line}\n`);
    nums.forEach((x, i) => b.writeUInt32LE(x, line.length + 1 + 4 * i));
    return b;
  };
  const fields = (s) => [s.part, s.outParent, s.outDepth, s.inParent, s.inDepth, s.cycle, s.order, s.k];

  // §6.67's worked numbers first: one node with an edge to itself, 48 bytes; the documentation's examples
  const loop = strongOf(1, [[0, 0]]), loopBytes = bytesOf(loop);
  assert.deepEqual([loopBytes.length, loopBytes.subarray(0, 24).toString(), loopBytes.subarray(24).every((x) => x === 0), sha(loopBytes).slice(0, 16)], [48, "graph-strong 1 1 1     \n", true, "5eac3a7bbad1e302"], "one node with an edge to itself is not §6.67's 48 bytes");
  assert.deepEqual(fields(strongOf(6, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 3], [5, 4]])), [[1, 1, 1, 2, 2, 0], [0, 0, 1, 3, 3, 5], [0, 1, 2, 0, 1, 0], [0, 2, 0, 3, 3, 5], [0, 2, 1, 0, 1, 0], [0, 1, 2], [5, 0, 1, 2, 3, 4], 3], "the triangle pointing at a pair is not the documentation's");
  assert.deepEqual([strongOf(3, [[0, 1], [1, 0], [1, 2], [2, 2]]), strongOf(3, [[2, 1], [1, 0]])].map((s) => [s.part, s.cycle, s.order]), [[[0, 0, 1], [0, 1], [0, 1, 2]], [[2, 1, 0], [], [2, 1, 0]]], "the pair before a loop, or the path back to 0, is not the documentation's");
  // Tarjan's Fig. 3, vertices 1 to 8 numbered 0 to 7: the components of part (c), and the roots the search finds
  // those part (b) marks, each its component's least vertex
  const fig3 = strongOf(8, [[0, 1], [1, 2], [1, 7], [2, 3], [2, 6], [3, 4], [4, 2], [4, 5], [6, 3], [6, 5], [7, 0], [7, 6]]);
  const groups = nodes(fig3.k).map((p) => fig3.order.filter((v) => fig3.part[v] === p));
  assert.deepEqual([[...groups].sort((a, b) => a[0] - b[0]), [...fig3.firsts].sort(), fig3.firsts.every((f) => fig3.rootOf(f) === f)], [[[0, 1, 7], [2, 3, 4, 6], [5]], [0, 2, 5], true], "Tarjan's Fig. 3 does not part into {1, 2, 8}, {3, 4, 5, 7} and {6}, the search's roots 1, 3 and 6, each its part's least");

  // every graph of up to four nodes, 66,067 of them, a loop allowed: the graphs with no cycle are the counts of
  // labelled graphs long known, and those of one part the same times 2^n for the loops, none of no nodes; and the
  // library gives every field, the bytes, and a check that passes
  const { Rows, StrongComponents, strongCheck, strongComponents } = fw.ground.graph;
  const got = (p) => [[...p.part()], [...p.outParent()], [...p.outDepth()], [...p.inParent()], [...p.inDepth()], [...p.cycle()], [...p.order()], p.count()];
  const rowsOf = (n, list) => new Rows(n, list.map(([u]) => u), list.map(([, v]) => v), list.map(([, , w]) => w ?? 1));
  let graphs = 0;
  const acyclic = [], whole = [];
  for (const n of [0, 1, 2, 3, 4]) {
    const pairs = nodes(n).flatMap((u) => nodes(n).map((v) => [u, v]));
    acyclic.push(0);
    whole.push(0);
    for (let mask = 0; mask < 2 ** pairs.length; mask++) {
      const edges = pairs.filter((_, i) => (mask >> i) & 1), s = strongOf(n, edges);
      graphs++;
      if (!s.cycle.length) acyclic[n]++;
      if (s.k === 1) whole[n]++;
      const rows = rowsOf(n, edges), p = strongComponents(rows);
      const ok = JSON.stringify(got(p)) === JSON.stringify(fields(s)) && Buffer.from(p.bytes()).equals(bytesOf(s)) && refusal(() => strongCheck(rows, p)) === "holds";
      rows.free();
      p.free();
      if (!ok) assert.fail(`the library parts ${n} nodes with the edges ${JSON.stringify(edges)} otherwise`);
    }
  }
  assert.deepEqual([graphs, acyclic, whole], [66067, [1, 1, 3, 25, 543], [0, 2, 4, 18 * 8, 1606 * 16]], "the graphs of up to four nodes are not as many, or not as many without a cycle or of one part, as long known");

  {
    const src = read("examples/js/graph-strong.mjs"), out = printed("graph-strong");
    const places = ["the station", "the square", "the church", "the market", "the park", "the harbour", "the library", "the hospital"];
    const streets = [[0, 1, 4], [1, 2, 2], [2, 3, 3], [3, 1, 2], [3, 4, 5], [4, 5, 3], [5, 4, 3], [2, 6, 2], [4, 7, 4], [7, 7, 1]];
    assert.ok(has(src, ['  "the station", "the square", "the church", "the market",\n  "the park", "the harbour", "the library", "the hospital"\n];', "const streets = [\n" + nodes(streets.length / 2).map((i) => `  ${streets.slice(2 * i, 2 * i + 2).map(([u, v, w]) => `["${places[u]}", "${places[v]}", ${w}]`).join(", ")}`).join(",\n") + "\n];", "const rows = new Rows(places.length, ends(0), ends(1), streets.map((street) => street[2]));", 'for (const name of ["the church", "the market"])', "const swap = part.map((k) => (k === 2 ? 3 : k === 3 ? 2 : k));", "const back = part.map((k) => (k === 0 ? 1 : k === 1 ? 0 : k));", "StrongComponents.fromParts(part.slice(1), ...lists)", "const past = part.map((k, v) => (v === 0 ? 8 : k));"]), "graph-strong: the places, the streets, the parts swapped or the refused are not the ones written here");
    const edges = streets.map(([u, v]) => [u, v]), s = strongOf(places.length, edges), text = bytesOf(s), at = (name) => places.indexOf(name);
    // what the comments say: every street between two parts goes to a higher number; the library's part and the
    // harbour's are the two swapped, which no street joins; the station's and the square's the two swapped, a street
    // from the one to the other; the church and the market are of the square's part, rooted at the square
    assert.ok(edges.every(([u, v]) => s.part[u] <= s.part[v]), "a street goes back to a lower number");
    assert.deepEqual([s.part[at("the library")], s.part[at("the harbour")], s.part[at("the station")], s.part[at("the square")]], [2, 3, 0, 1], "the parts swapped are not the library's and the harbour's, and the station's and the square's");
    assert.ok(!edges.some(([u, v]) => [s.part[u], s.part[v]].sort().join() === "2,3") && edges.some(([u, v]) => u === at("the station") && v === at("the square")), "a street joins the library's part and the harbour's, or none runs from the station to the square");
    assert.ok(["the church", "the market"].every((name) => s.rootOf(at(name)) === at("the square")) && s.cycle[0] === at("the square"), "the church and the market are not reached from the square, or the way round does not start there");
    const swapOf = (a, b) => s.part.map((k) => (k === a ? b : k === b ? a : k));
    // the check's first reason as §6.67 orders it, for the parts renumbered. Steps 0 to 3 are held, not worded: the
    // sizes; every parent edge, and every step of the cycle, an edge; each parent of its node's part at one less
    // depth; one root a part, the same in both trees. So are the second half of step 4, step 5 and step 6: a cycle
    // is named, of distinct nodes, and no node is below its part's root. What is worded is step 4's first half: the
    // first edge, by node and then by target, that goes back to a lower number
    const isEdge = (u, v) => edges.some(([a, b]) => a === u && b === v);
    const checkReason = (part) => {
      const roots = (depth) => nodes(s.n).filter((v) => depth[v] === 0), unworded = (step) => `a renumbering here breaks ${step}, which this test does not word`;
      assert.ok(part.length === s.n && part.every((p) => p < s.k) && [...s.outParent, ...s.inParent, ...s.cycle].every((v) => v < s.n), unworded("step 0"));
      assert.ok(nodes(s.n).every((v) => (s.outDepth[v] === 0 || isEdge(s.outParent[v], v)) && (s.inDepth[v] === 0 || isEdge(v, s.inParent[v]))) && s.cycle.every((c, i) => isEdge(c, s.cycle[(i + 1) % s.cycle.length])), unworded("step 1"));
      assert.ok([[s.outParent, s.outDepth], [s.inParent, s.inDepth]].every(([parent, depth]) => nodes(s.n).every((v) => (depth[v] === 0 ? parent[v] === v : part[parent[v]] === part[v] && depth[parent[v]] === depth[v] - 1))), unworded("step 2"));
      assert.ok(nodes(s.k).every((q) => roots(s.outDepth).filter((v) => part[v] === q).length === 1) && roots(s.outDepth).join() === roots(s.inDepth).join(), unworded("step 3"));
      assert.ok(s.cycle.length > 0 && new Set(s.cycle).size === s.cycle.length && roots(s.outDepth).every((r) => nodes(s.n).every((u) => part[u] !== part[r] || u >= r)), unworded("step 4's second half, step 5 or step 6"));
      const back = [...edges].sort((a, b) => a[0] - b[0] || a[1] - b[1]).find(([u, v]) => part[u] > part[v]);
      return back ? refused("graph strong check", `the edge (${back[0]}, ${back[1]}) goes back from part ${part[back[0]]} to ${part[back[1]]}`) : null;
    };
    const lengths = [s.part.length - 1, s.outParent.length, s.outDepth.length, s.inParent.length, s.inDepth.length];
    const refusals = [refused("graph strong", `lists of lengths ${lengths.slice(0, -1).join(", ")} and ${lengths.at(-1)} for the part numbers, the parents and depths out and the parents and depths in: each node has one of each`), refused("graph strong", `node 0: its part number 8 is not below ${places.length}, the number of nodes`)];
    const named = (vs) => vs.map((v) => places[v]).join(", "), reasons = [s.part, swapOf(2, 3), swapOf(0, 1)].map(checkReason);
    assert.deepEqual(out, [
      `${s.k} parts among ${places.length} places, in an order the streets follow:`,
      ...nodes(s.k).map((p) => `  ${p}: ${named(s.order.filter((v) => s.part[v] === p))}`),
      ...["the church", "the market"].map((name) => `  ${name}: ${s.outDepth[at(name)]} from the square, ${s.inDepth[at(name)]} back to it`),
      `a way round: ${named(s.cycle)}, and back`,
      `  ${text.length} bytes, digest ${sha(text).slice(0, 16)}`,
      `  the parts checked: ${reasons[0] ?? "holds"}`, `  the harbour before the library: ${reasons[1] ?? "holds"}`, `  the square before the station: ${reasons[2] ?? "holds"}`,
      `a place left out: ${refusals[0]}`, `a part numbered 8: ${refusals[1]}`,
    ], "graph-strong: what the program prints is not what its streets give");
    // the library, asked the same; the minutes, all made 1, change nothing
    const rows = rowsOf(places.length, streets), ones = rowsOf(places.length, edges), parts = strongComponents(rows), plain = strongComponents(ones);
    assert.deepEqual([got(parts), Buffer.from(parts.bytes()), parts.digest(), plain.digest()], [fields(s), text, sha(text), sha(text)], "the library finds the town's parts otherwise, or reads the minutes");
    const made = (part) => StrongComponents.fromParts(part, s.outParent, s.outDepth, s.inParent, s.inDepth, s.cycle), values = [swapOf(2, 3), swapOf(0, 1)].map(made);
    assert.deepEqual([refusal(() => strongCheck(rows, parts)), ...values.map((v) => refusal(() => strongCheck(rows, v)))], reasons.map((r) => r ?? "holds"), "the library's checker does not hold the parts, pass the harbour's before the library's and refuse the square's before the station's as written here");
    assert.deepEqual([refusal(() => made(s.part.slice(1))), refusal(() => made(s.part.map((k, v) => (v === 0 ? 8 : k))))], refusals, "the library refuses a place left out and a part numbered 8 otherwise");
    for (const v of [rows, ones, parts, plain, ...values]) v.free();
  }
});

test("the program of 0.9.18 holds its own claims: every pair of a high score and a low one compared one by one, the share an exact fraction and the bytes as §6.68 writes them, held first to §6.68's worked numbers and to Mann and Whitney's example, relation, moments and Table I; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refused = (kind, op, reason) => `${kind}: ${op} is not defined here: ${reason}`;
  const verdict = (run) => { try { return run() ? "holds" : "does not hold"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // a score is a whole number or a fraction [n, d], d above 0, compared by cross-multiplying whole numbers
  const exact = (s) => (Array.isArray(s) ? [BigInt(s[0]), BigInt(s[1])] : [BigInt(s), 1n]);
  const cmp = (a, b) => { const [[p, q], [r, t]] = [exact(a), exact(b)], x = p * t, y = r * q; return x > y ? 1 : x < y ? -1 : 0; };
  // the pairs of two lists counted one by one, as §6.68 defines them: every high item against every low item
  const pairsOf = (high, low) => {
    const c = { high: high.length, low: low.length, greater: 0, tied: 0, less: 0 };
    for (const a of high) for (const b of low) { const o = cmp(a, b); if (o > 0) c.greater++; else if (o === 0) c.tied++; else c.less++; }
    return c;
  };
  const gcd = (p, q) => (q ? gcd(q, p % q) : p);
  const frac = (p, q) => { const g = gcd(p, q); return q / g === 1 ? `${p / g}` : `${p / g}/${q / g}`; };
  const shareOf = (c) => (c.high * c.low ? frac(2 * c.greater + c.tied, 2 * c.high * c.low) : null);
  const parts = (r) => { const [p, q = 1] = r.split("/").map(Number); return [p, q]; };
  const sumsToOne = (a, b) => { const [[p, q], [r, t]] = [parts(a), parts(b)]; return p * t + r * q === q * t; };
  // the bytes as §6.68 writes them, ledger fields: the record's name, then the sides and the three counts in decimal
  const field = (name, value) => `${name} ${Buffer.byteLength(value)}\n${value}\n`;
  const bytesOf = (c) => Buffer.from(field("record", "score-pairs-in-order") + ["high", "low", "greater", "tied", "less"].map((k) => field(k, `${c[k]}`)).join(""));
  const countsText = (c) => `above in ${c.greater}, level in ${c.tied}, below in ${c.less}`;

  // §6.68's worked numbers first
  const worked = pairsOf([3, 5, 5, 9], [1, 5, 7]), six = bytesOf({ high: 4, low: 3, greater: 6, tied: 2, less: 4 });
  assert.deepEqual([worked, shareOf(worked), six.length, sha(six)], [{ high: 4, low: 3, greater: 6, tied: 2, less: 4 }, "7/12", 78, "28dabb998986d3577a03733f5544503b688add22a78e7eb8bfd243a23ed27b97"], "[3, 5, 5, 9] against [1, 5, 7] is not §6.68's 6, 2 and 4, share 7/12, in its 78 bytes");
  const thirds = pairsOf([[1, 2]], [[1, 3], [1, 2], [2, 3]]);
  assert.deepEqual([thirds.greater, thirds.tied, thirds.less, shareOf(thirds), shareOf(pairsOf([], [1]))], [1, 1, 1, "1/2", null], "a half against the thirds is not the documentation's, or no pair has a share");
  // Mann and Whitney: an arrangement of x's and y's in order, each item read as its place, and U the times a y
  // precedes an x; their example of p. 60, and their U = mn + m(m + 1)/2 - T, T the y's ranks summed, on every
  // arrangement of nine places
  const places = (word, letter) => [...word].flatMap((c, i) => (c === letter ? [i + 1] : []));
  const precedes = (word) => { let ys = 0, u = 0; for (const c of word) if (c === "y") ys++; else u += ys; return u; };
  const example = "x1x2x3x4x5y1x6y2y3y4y5y6".replace(/\d/g, "");
  assert.deepEqual([precedes(example), pairsOf(places(example, "x"), places(example, "y")).greater], [1, 1], "Mann and Whitney's example is not U = 1, or not one pair in order");
  const words = (n, m) => { const out = []; for (let mask = 0; mask < 2 ** (n + m); mask++) { const w = [...Array(n + m)].map((_, i) => ((mask >> i) & 1 ? "x" : "y")).join(""); if (places(w, "x").length === n) out.push(w); } return out; };
  for (let n = 0; n <= 9; n++) for (const w of words(n, 9 - n)) {
    const m = 9 - n, c = pairsOf(places(w, "x"), places(w, "y")), T = places(w, "y").reduce((s, r) => s + r, 0);
    if (c.greater !== precedes(w) || c.greater !== m * n + (m * (m + 1)) / 2 - T || c.tied) assert.fail(`${w}: the pairs in order are not U, or not mn + m(m + 1)/2 - T`);
  }
  // their mean nm/2 and variance nm(n + m + 1)/12 over the arrangements, all alike, for samples of up to five each
  for (let n = 1; n <= 5; n++) for (let m = 1; m <= 5; m++) {
    const us = words(n, m).map(precedes), k = us.length, square = us.reduce((s, u) => s + (2 * u - n * m) ** 2, 0);
    if (2 * us.reduce((s, u) => s + u, 0) !== n * m * k || 12 * square !== 4 * n * m * (n + m + 1) * k) assert.fail(`the U of ${n} x's and ${m} y's have not Mann and Whitney's mean and variance`);
  }
  // Table I's figure at n = m = 8, U = 3, printed .001, is 7 of 12,870 arrangements; the example's P(U ≤ 1), .002
  const atMost = (n, u) => words(n, n).filter((w) => precedes(w) <= u).length;
  assert.deepEqual([atMost(8, 3), words(8, 8).length, (atMost(8, 3) / words(8, 8).length).toFixed(3), atMost(6, 1), (atMost(6, 1) / words(6, 6).length).toFixed(3)], [7, 12870, "0.001", 2, "0.002"], "Table I's P(U ≤ 3) at 8 and 8, or the example's P(U ≤ 1), is not as printed");

  // every pair of lists of up to four scores over three values, 14,641 of them: the library's counts, share and
  // bytes are those counted here, its check passes them, and the sides swapped give shares that sum to 1
  const { PairsFold, PairsInOrder, checkPairs, pairsInOrder } = fw.measure.score;
  const lists = [[]];
  for (let k = 0; k < lists.length && lists[k].length < 4; k++) for (const v of [1, 2, 3]) lists.push([...lists[k], v]);
  let swept = 0;
  for (const high of lists) for (const low of lists) {
    const c = pairsOf(high, low), p = pairsInOrder(high, low), q = pairsInOrder(low, high), s = shareOf(c);
    const ok = [p.greater, p.tied, p.less].join() === [c.greater, c.tied, c.less].join() && p.high === c.high && p.low === c.low && (p.share ?? null) === s
      && Buffer.from(p.bytes()).equals(bytesOf(c)) && checkPairs(high, low, p, 16) && (!s || sumsToOne(q.share, s));
    p.free();
    q.free();
    swept++;
    if (!ok) assert.fail(`the library counts, writes, checks or swaps ${JSON.stringify(high)} against ${JSON.stringify(low)} otherwise`);
  }
  assert.equal(swept, 14641, "the pairs of the lists of up to four scores over three values are not 121 times 121");

  {
    const src = read("examples/js/score-pairs-in-order.mjs"), out = printed("score-pairs-in-order");
    const spam = [[7, 9, 4, 9], [6, 3]], rest = [[2, 4, 1, 3, 5], [4, 2, 6]], x = [1, 2, 3, 4, 5, 7], y = [6, 8, 9, 10, 11, 12];
    assert.ok(has(src, [`const spam = ${JSON.stringify(spam).replace(/,/g, ", ")};`, `const rest = ${JSON.stringify(rest).replace(/,/g, ", ")};`, `const x = ${JSON.stringify(x).replace(/,/g, ", ")};`, `const y = ${JSON.stringify(y).replace(/,/g, ", ")};`, "const [high, low] = [spam.flat(), rest.flat()];", "const [early, late] = [0, 1].map((k) => foldOf(spam[k], rest[k]));", "const [lateFirst, earlyAgain] = [1, 0].map((k) => foldOf(spam[k], rest[k]));", "const swapped = pairsInOrder(low, high);", "pairsInOrder(high.map((s) => 2 * s + 1), low.map((s) => 2 * s + 1))", "const pairs = high.length * low.length;", "[BigInt(week.greater) + 1n, BigInt(week.tied) - 1n]", "checkPairs(high, low, week, pairs - 1)", "new PairsInOrder(30, 5, 12, 6, 8)", "pairsInOrder([], [])"]), "score-pairs-in-order: the week's points, the arrangement, the forged counts or the refused are not the ones written here");
    const [high, low] = [spam.flat(), rest.flat()], week = pairsOf(high, low), text = bytesOf(week), pairs = high.length * low.length;
    // what the comments say: Mann and Whitney's arrangement read as places, none shared; doubling and adding 1 rises
    assert.deepEqual([x, y], [places(example, "x"), places(example, "y")], "the arrangement's places are not Mann and Whitney's");
    assert.ok(high.concat(low).every((a) => high.concat(low).every((b) => (a < b) === (2 * a + 1 < 2 * b + 1))), "doubling and adding 1 does not keep the order of the points");
    const forged = { ...week, greater: week.greater + 1, tied: week.tied - 1 };
    const claim = (c) => (["high", "low", "greater", "tied", "less"].every((k) => c[k] === week[k]) ? "holds" : "does not hold");
    const mw = pairsOf(x, y), swapped = pairsOf(low, high), moved = pairsOf(high.map((s) => 2 * s + 1), low.map((s) => 2 * s + 1));
    const refusals = [`BudgetSpent: the budget of ${pairs - 1} evaluations is spent`, refused("OutsideDomain", "pairs in order", `greater, tied and less do not sum to high times low, ${6 * 8}`)];
    assert.ok(30 + 5 + 12 !== 6 * 8 && week.tied >= 1, "the counts refused add up, or the week has no level pair to claim as above");
    assert.deepEqual(out, [
      `${week.high} spam and ${week.low} other: ${pairs} pairs, ${countsText(week)}`,
      `  share in order ${shareOf(week)}, a level pair counted a half`,
      `  ${text.length} bytes, digest ${sha(text).slice(0, 16)}`,
      `the two parts merged, either way: digest ${sha(bytesOf(pairsOf([...spam[0], ...spam[1]], [...rest[0], ...rest[1]]))).slice(0, 16)} and ${sha(bytesOf(pairsOf([...spam[1], ...spam[0]], [...rest[1], ...rest[0]]))).slice(0, 16)}`,
      `  the sides swapped: share ${shareOf(swapped)}, ${countsText(swapped)}`,
      `  every point doubled and 1 added: ${countsText(moved)}`,
      `  the counts checked pair by pair: ${claim(week)}`, `  a level pair claimed as above: ${claim(forged)}`, `  a pair past the budget: ${refusals[0]}`,
      `Mann and Whitney's example: U = ${precedes(example)} of ${mw.high * mw.low}, ${mw.tied} level`,
      `counts that do not add up: ${refusals[1]}`, `no mail at all: ${shareOf(pairsOf([], [])) ?? "no share"}`,
    ], "score-pairs-in-order: what the program prints is not what its week of mail gives");
    // the library, asked the same: the fold of the week, its two parts merged either way, and the checker
    const foldOf = (h, l) => { const f = new PairsFold(); for (const s of h) f.addHigh(s); for (const s of l) f.addLow(s); return f; };
    const whole = foldOf(high, low), result = whole.result(), early = foldOf(spam[0], rest[0]), late = foldOf(spam[1], rest[1]), late2 = foldOf(spam[1], rest[1]), early2 = foldOf(spam[0], rest[0]);
    early.merge(late);
    late2.merge(early2);
    const merged = [early.result(), late2.result()], made = new PairsInOrder(forged.greater, forged.tied, forged.less, forged.high, forged.low);
    assert.deepEqual([[result.greater, result.tied, result.less].map(Number), result.share, Buffer.from(result.bytes()), result.digest(), merged.map((r) => r.digest())], [[week.greater, week.tied, week.less], shareOf(week), text, sha(text), [sha(text), sha(text)]], "the library folds the week otherwise");
    assert.deepEqual([verdict(() => checkPairs(high, low, result, pairs)), verdict(() => checkPairs(high, low, made, pairs)), verdict(() => checkPairs(high, low, result, pairs - 1)), verdict(() => new PairsInOrder(30, 5, 12, 6, 8))], [claim(week), claim(forged), ...refusals], "the library's checker or its refusals answer otherwise");
    for (const v of [whole, result, early, late, late2, early2, ...merged, made]) v.free();
  }
});

test("the programs of 0.9.19 hold their own claims: the floor of a square root and its remainder found by halving, and the nearest float by its definition, held first to Brent and Zimmermann's root of 123,456,789 and to §6.48's worked floats, ties and edge; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
  // the floor of a square root by halving an interval that holds it, lo² ≤ n < hi²: no Newton step, and no division
  // but by 2; the remainder is what is left
  const rootOf = (n) => {
    let [lo, hi] = [0n, 1n];
    while (hi * hi <= n) hi *= 2n;
    while (hi - lo > 1n) { const mid = (lo + hi) / 2n; if (mid * mid <= n) lo = mid; else hi = mid; }
    return { s: lo, r: n - lo * lo };
  };
  // a claimed root and remainder, as §6.48 defines the one true pair: both not negative, s² + r = n and r ≤ 2s
  const holds = (n, s, r) => s >= 0n && r >= 0n && r <= 2n * s && s * s + r === n;
  // the nearest float to p/q, q above 0, by its definition: x = |p/q| lies in [2^e, 2^(e + 1)), the floats there are
  // spaced 2^u, u = e − 52 but never below −1074, and the float is N·2^u for N the whole number nearest x / 2^u, a tie
  // to the even N, all in BigInt; null where N·2^u is 2^1024 or more, past the largest float
  const bitlen = (v) => v.toString(2).length;
  const nearest = (p, q) => {
    if (p === 0n) return 0;
    const a = p < 0n ? -p : p;
    let e = bitlen(a) - bitlen(q);
    if (e >= 0 ? a < q << BigInt(e) : a << BigInt(-e) < q) e--;
    const u = Math.max(e - 52, -1074);
    const [num, den] = u >= 0 ? [a, q << BigInt(u)] : [a << BigInt(-u), q];
    let N = num / den;
    const twice = 2n * (num % den);
    if (twice > den || (twice === den && N % 2n === 1n)) N++;
    if (N > 0n && bitlen(N) + u > 1024) return null;
    const x = Number(N) * 2 ** u;
    return p < 0n ? -x : x;
  };
  const bitsOf = (x) => { const v = new DataView(new ArrayBuffer(8)); v.setFloat64(0, x); return v.getBigUint64(0); };
  const ofBits = (b) => { const v = new DataView(new ArrayBuffer(8)); v.setBigUint64(0, b); return v.getFloat64(0); };

  // Brent and Zimmermann's worked root (p. 26), and the documentation's: 17 is 4² + 1, and 3² + 8 is not the floor's
  assert.deepEqual([rootOf(123456789n), holds(17n, 4n, 1n), holds(17n, 3n, 8n), rootOf(0n)], [{ s: 11111n, r: 2468n }, true, false, { s: 0n, r: 0n }], "the root of 123,456,789 is not the book's 11,111 with 2,468 left, the documentation's 17 is not so, or the root of 0 is not 0");
  // §6.48's worked floats: a tenth either way and a third, as JavaScript writes them, which it rounds to the nearest;
  // the ties at 2^53 + 1 and 2^53 + 3, to the even; the least subnormal, half of it to 0 and just above half to it; a
  // negative too small for any float, -0; the largest float, the last fraction below the refusal, and the refusal
  const big = 2n ** 1024n;
  assert.deepEqual(
    [nearest(1n, 10n), nearest(-1n, 10n), nearest(1n, 3n), nearest(2n ** 53n + 1n, 1n), nearest(2n ** 53n + 3n, 1n)],
    [0.1, -0.1, 1 / 3, 2 ** 53, 2 ** 53 + 4], "a tenth, a third or a tie is not §6.48's float");
  assert.deepEqual(
    [nearest(1n, 2n ** 1074n), nearest(1n, 2n ** 1075n), nearest(2n ** 10n + 1n, 2n ** 1085n), Object.is(nearest(-1n, 2n ** 1076n), -0)],
    [Number.MIN_VALUE, 0, Number.MIN_VALUE, true], "the least subnormal, half of it or just above half is not §6.48's");
  assert.deepEqual([nearest(big - 2n ** 971n, 1n), nearest(big - 2n ** 970n - 1n, 1n), nearest(big - 2n ** 970n, 1n), nearest(-(big - 2n ** 970n), 1n)], [Number.MAX_VALUE, Number.MAX_VALUE, null, null], "the largest float, or the edge of the refusal at 2^1024 − 2^970, is not §6.48's");

  // every n below 2^12 and every p/q with |p| and q below 2^6: the library's root and remainder, and its float, are
  // those found here, its checks pass them, and refuse one less as the root and the float whose bits are one more
  const { Root, WideInteger, WideRational, checkNearest, checkRoot } = fw.ground.wide;
  for (let k = 0n; k < 4096n; k++) {
    const n = new WideInteger(k, 64), made = n.sqrtRem(), { s, r } = rootOf(k);
    const [root, rest] = [made.root, made.remainder], ok = root.toBigInt() === s && rest.toBigInt() === r && checkRoot(n, made);
    const [less, more] = [new WideInteger(s - 1n, 64), new WideInteger(r + 2n * s - 1n, 64)], forged = new Root(less, more);
    // and one more left over, within the bounds where 2s allows it, so that only s² + r = n refuses it
    const over = new Root(new WideInteger(s, 64), new WideInteger(r + 1n, 64)), inside = r + 1n <= 2n * s;
    const refused = !checkRoot(n, forged) && !holds(k, s - 1n, r + 2n * s - 1n) && (!inside || (!checkRoot(n, over) && !holds(k, s, r + 1n)));
    for (const v of [n, made, root, rest, less, more, forged, over]) v.free();
    if (!ok || !refused) assert.fail(`the library roots ${k} otherwise, or passes one less as its root, or one more left over`);
  }
  for (let p = -63n; p <= 63n; p++) for (let q = 1n; q < 64n; q++) {
    const v = WideRational.parse(`${p}/${q}`, 64), x = nearest(p, q), y = v.nearestF64(), up = ofBits(bitsOf(x) + 1n);
    const ok = Object.is(x, y) && checkNearest(v, x) && !checkNearest(v, up);
    v.free();
    if (!ok) assert.fail(`the library's nearest float to ${p}/${q} is ${y}, not ${x}, or its check answers otherwise`);
  }

  {
    const src = read("examples/js/wide-integer.mjs"), out = printed("wide-integer");
    assert.ok(has(src, ["const root = whole.sqrtRem();", "const twice = root.root.add(root.root);", "const [less, more] = [root.root.sub(wide(1)), root.remainder.add(twice).sub(wide(1))];", "const checks = [root, forged].map((claim) => checkRoot(whole, claim));", "refusal(() => wide(-1).sqrtRem())"]), "wide-integer: the root, the forged claim or the refused are not the ones written here");
    let whole = 1n;
    for (let n = 1n; n <= 40n; n++) whole *= n;
    const { s, r } = rootOf(whole);
    // the root's words: the kind and the operation are §6.48's, the reason the crate's own
    const negative = "OutsideDomain: a wide square root is not defined here: a whole square root is taken of a number that is not below zero";
    assert.ok(s * s <= whole && whole < (s + 1n) * (s + 1n) && r <= 2n * s, "the root of the orders of 40 is not its floor");
    assert.deepEqual(out.slice(-3), [
      `the root of the orders of 40: ${s}, remainder ${r}`,
      `  checked: ${holds(whole, s, r)}; one less, the rest left over: ${holds(whole, s - 1n, r + 2n * s - 1n)}`,
      `  the root of -1: ${negative}`,
    ], "wide-integer: what the program prints of the root is not what the orders of 40 give");
    // the library, asked the same
    const n = new WideInteger(whole, 64), made = n.sqrtRem(), minus = new WideInteger(-1, 64);
    const forged = new Root(new WideInteger(s - 1n, 64), new WideInteger(r + 2n * s - 1n, 64));
    assert.deepEqual([made.root.toBigInt(), made.remainder.toBigInt(), checkRoot(n, made), checkRoot(n, forged), refusal(() => minus.sqrtRem())], [s, r, true, false, negative], "the library roots the orders of 40 otherwise");
    for (const v of [n, made, minus, forged]) v.free();
  }
  {
    const src = read("examples/js/wide-rational.mjs"), out = printed("wide-rational");
    assert.ok(has(src, ["const near = lit.nearestF64();", "lamp.nearestF64()", "view.setFloat64(0, near);", "view.setBigUint64(0, view.getBigUint64(0) + 1n);", "const [fit, past] = [checkNearest(lit, near), checkNearest(lit, above)];"]), "wide-rational: the floats or the checks are not the ones written here");
    // all 40 lit is 0.98^40, 49^40 over 50^40 in lowest terms; one lamp's chance is 49/50, which JavaScript writes 0.98
    const [p, q] = [49n ** 40n, 50n ** 40n], near = nearest(p, q), above = ofBits(bitsOf(near) + 1n);
    const claim = (x) => `${Object.is(x, near)}`;
    assert.ok(nearest(49n, 50n) === 0.98 && above > near, "one lamp's chance is not 0.98, or the float above is not above");
    assert.deepEqual(out.slice(-3), [
      `the nearest float to all 40 lit: ${near}`,
      `  to one lamp's chance: ${nearest(49n, 50n)}`,
      `  checked: ${claim(near)}; the float above it: ${claim(above)}`,
    ], "wide-rational: what the program prints of the float is not what 40 lamps give");
    // the library, asked the same
    const lit = WideRational.parse(`${p}/${q}`, 64);
    assert.deepEqual([lit.nearestF64(), checkNearest(lit, near), checkNearest(lit, above)], [near, true, false], "the library's nearest float to all 40 lit, or its check, is otherwise");
    lit.free();
  }
});

test("the program of 0.9.20 holds its own claims: each direction found from the nearest float, one exact comparison and one step of its bits, the edge by §6.69's thresholds and a float's value read from its bits, held first to §6.69's worked figures; then the library asked the same", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const printed = (s) => read(`examples/out/${s}.js.txt`).split("\n").filter((l) => l);
  const has = (src, parts) => parts.every((s) => src.includes(s));
  const refusal = (run) => { try { run(); return "accepted"; } catch (e) { return `${e.name}: ${e.message}`; } };
  const bitlen = (v) => v.toString(2).length;
  const bitsOf = (x) => { const v = new DataView(new ArrayBuffer(8)); v.setFloat64(0, x); return v.getBigUint64(0); };
  const ofBits = (b) => { const v = new DataView(new ArrayBuffer(8)); v.setBigUint64(0, b); return v.getFloat64(0); };
  const hex = (x) => bitsOf(x).toString(16).padStart(16, "0");
  // the nearest float to a/q, a ≥ 0 and q above 0, by its definition, as the test of 0.9.19 writes it: N·2^u for N the
  // whole number nearest the value over 2^u, the spacing of the floats where it lies, a tie to the even N; null where
  // that is 2^1024 or more
  const nearest = (a, q) => {
    if (a === 0n) return 0;
    let e = bitlen(a) - bitlen(q);
    if (e >= 0 ? a < q << BigInt(e) : a << BigInt(-e) < q) e--;
    const u = Math.max(e - 52, -1074);
    const [num, den] = u >= 0 ? [a, q << BigInt(u)] : [a << BigInt(-u), q];
    let N = num / den;
    const twice = 2n * (num % den);
    if (twice > den || (twice === den && N % 2n === 1n)) N++;
    return N > 0n && bitlen(N) + u > 1024 ? null : Number(N) * 2 ** u;
  };
  // a finite float's exact value from its bits, a fraction [n, d] not reduced: (2^52 + f)·2^(E − 1075), or f·2^−1074
  // where the exponent field E is 0, with the float's sign
  const exactOf = (x) => {
    const b = bitsOf(x), E = Number((b >> 52n) & 0x7ffn), f = b & (2n ** 52n - 1n), m = E ? 2n ** 52n + f : f, e = E ? E - 1075 : -1074;
    const [n, d] = e >= 0 ? [m << BigInt(e), 1n] : [m, 1n << BigInt(-e)];
    return [b >> 63n ? -n : n, d];
  };
  const gcd = (p, q) => (q ? gcd(q, p % q) : p < 0n ? -p : p);
  const reduced = ([n, d]) => { const g = gcd(n, d) || 1n; return d / g === 1n ? `${n / g}` : `${n / g}/${d / g}`; };
  const below = ([n, d], p, q) => n * q < p * d, above = ([n, d], p, q) => n * q > p * d;
  // a direction, as §6.69 defines it: once the sign is known, to nearest, down on the magnitude (Floor above zero,
  // Ceiling below it, and towards zero) or up on it; the result passes the largest float exactly from 2^1024 − 2^970
  // to nearest, from 2^1024 down and above MAX up; there the edge decides; elsewhere down is the nearest, stepped down
  // a float where it lies above the value, and up the nearest stepped up where it lies below; a zero keeps the sign
  const MAX = 2n ** 1024n - 2n ** 971n;
  const DIRECTIONS = ["nearest_even", "floor", "ceiling", "towards_zero"], EDGES = ["refuse", "extended", "largest"];
  const direction = (p, q, dir, edge = "refuse") => {
    if (p === 0n) return 0;
    const a = p < 0n ? -p : p, sign = p < 0n ? -1 : 1;
    const mag = dir === "nearest_even" ? "near" : dir === "towards_zero" || (dir === "floor") === p > 0n ? "down" : "up";
    const past = mag === "near" ? a >= (2n ** 1024n - 2n ** 970n) * q : mag === "down" ? a >= 2n ** 1024n * q : a > MAX * q;
    if (past) return edge === "refuse" ? null : edge === "largest" || mag === "down" ? sign * Number.MAX_VALUE : sign * Infinity;
    let m = nearest(a, q) ?? Number.MAX_VALUE;
    if (mag === "down" && above(exactOf(m), a, q)) m = ofBits(bitsOf(m) - 1n);
    if (mag === "up" && below(exactOf(m), a, q)) m = ofBits(bitsOf(m) + 1n);
    return sign < 0 ? -m : m;
  };
  // a fraction in lowest terms whose denominator is not a power of two is no float's value
  const powerOfTwo = (q) => (q & (q - 1n)) === 0n;

  // §6.69's worked figures: 1/3, −1/3 and 1/10 in each direction; 2^1024 − 2^971 + 1 and ±2^1100 under each edge;
  // ±1/2^1100; the Rational of the documentation; their enclosures; and three floats read as fractions
  const bits = (p, q, edge) => DIRECTIONS.map((d) => { const x = direction(p, q, d, edge); return x === null ? "refused" : hex(x); });
  assert.deepEqual(bits(1n, 3n), ["3fd5555555555555", "3fd5555555555555", "3fd5555555555556", "3fd5555555555555"], "1/3 is not §6.69's");
  assert.deepEqual(bits(-1n, 3n), ["bfd5555555555555", "bfd5555555555556", "bfd5555555555555", "bfd5555555555555"], "−1/3 is not §6.69's");
  assert.deepEqual(bits(1n, 10n), ["3fb999999999999a", "3fb9999999999999", "3fb999999999999a", "3fb9999999999999"], "1/10 is not §6.69's");
  const [top, inf, ninf, nmax] = ["7fefffffffffffff", "7ff0000000000000", "fff0000000000000", "ffefffffffffffff"];
  assert.deepEqual(EDGES.map((e) => bits(MAX + 1n, 1n, e)), [[top, top, "refused", top], [top, top, inf, top], [top, top, top, top]], "2^1024 − 2^971 + 1 is not §6.69's under each edge");
  const huge = 2n ** 1100n;
  assert.deepEqual(EDGES.map((e) => bits(huge, 1n, e)), [["refused", "refused", "refused", "refused"], [inf, top, inf, top], [top, top, top, top]], "2^1100 is not §6.69's under each edge");
  assert.deepEqual(EDGES.map((e) => bits(-huge, 1n, e)), [["refused", "refused", "refused", "refused"], [ninf, ninf, nmax, nmax], [nmax, nmax, nmax, nmax]], "−2^1100 is not §6.69's under each edge");
  assert.deepEqual([bits(1n, huge), bits(-1n, huge)], [["0000000000000000", "0000000000000000", "0000000000000001", "0000000000000000"], ["8000000000000000", "8000000000000001", "8000000000000000", "8000000000000000"]], "±1/2^1100 is not §6.69's");
  assert.deepEqual(bits(1252281126245216946637n, 9938239455012149n), ["40fec3655a9483fb", "40fec3655a9483fa", "40fec3655a9483fb", "40fec3655a9483fa"], "the documentation's Rational is not §6.69's");
  const enclose = (p, q, edge = "refuse") => [direction(p, q, "floor", edge), direction(p, q, "ceiling", edge)];
  assert.deepEqual([enclose(1n, 3n), enclose(1n, 10n), enclose(1n, huge), enclose(0n, 1n), enclose(huge, 1n), enclose(huge, 1n, "extended")], [[0.3333333333333333, 0.33333333333333337], [0.09999999999999999, 0.1], [0, 5e-324], [0, 0], [null, null], [Number.MAX_VALUE, Infinity]], "an enclosure is not §6.69's");
  assert.deepEqual([reduced(exactOf(0.1)), reduced(exactOf(5e-324)), reduced(exactOf(-2.5))], ["3602879701896397/36028797018963968", `1/${2n ** 1074n}`, "-5/2"], "0.1, 5e-324 or −2.5 is not the fraction §6.69 reads");

  // every p/q with |p| and q below 2^6, both sides of each threshold, two values in the last binade below 2^1024, and
  // values among the subnormal floats and either side of the least normal one, 2^54 over 2^1076, and §6.69's two values
  // a quarter unit below a power of two, 1 − 3/2^55 and 2^−1022 − 3/2^1077, in every direction under every edge: the
  // library's float is the one found here, refused exactly where it is, and its checks pass it and refuse the floats a
  // step either side, the other zero, and where it is refused both zeros, both largest floats and both infinities; the
  // enclosure checked as the floor and the ceiling, refused under largest
  const { WideRational, checkEnclosure, checkF64, checkF64Exact } = fw.ground.wide;
  const values = [];
  for (let p = -63n; p <= 63n; p++) for (let q = 1n; q < 64n; q++) values.push([p, q]);
  for (const t of [MAX, 2n ** 1024n - 2n ** 970n, 2n ** 1024n]) for (const s of [1n, -1n]) values.push([s * (2n * t - 1n), 2n], [s * t, 1n], [s * (2n * t + 1n), 2n]);
  for (const s of [1n, -1n]) {
    values.push([s * 2n ** 1023n, 1n], [s * 3n * 2n ** 1022n + s, 1n], [s * (2n ** 55n - 3n), 2n ** 55n], [s * (2n ** 55n - 3n), 2n ** 1077n]);
    for (const k of [1n, 2n, 3n, 5n, 6n, 7n, 9n, 2n ** 54n - 1n, 2n ** 54n, 2n ** 54n + 1n, 2n ** 54n + 2n]) values.push([s * k, 2n ** 1076n]);
  }
  for (const [p, q] of values) {
    const v = WideRational.parse(`${p}/${q}`, 64);
    for (const d of DIRECTIONS) for (const e of EDGES) {
      const x = direction(p, q, d, e), y = refusal(() => v.toF64(d, e)) === "accepted" ? v.toF64(d, e) : null;
      const steps = x === null || !Number.isFinite(x) ? [] : [ofBits(bitsOf(x) - 1n), ofBits(bitsOf(x) + 1n), ...(x === 0 ? [-x] : [])].filter((z) => !Number.isNaN(z));
      const ok = Object.is(x, y) && (x === null ? [0, -0, Number.MAX_VALUE, -Number.MAX_VALUE, Infinity, -Infinity].every((z) => !checkF64(v, z, d, e)) : checkF64(v, x, d, e) && steps.every((z) => !checkF64(v, z, d, e)));
      if (!ok) assert.fail(`the library gives ${p}/${q} ${d} under ${e} as ${y}, not ${x}, or its check answers otherwise`);
    }
    for (const e of EDGES) {
      const [lo, hi] = enclose(p, q, e), held = e !== "largest" && lo !== null && hi !== null;
      const got = refusal(() => v.encloseF64(e)) === "accepted" ? [...v.encloseF64(e)] : null;
      if (!(held ? got && Object.is(got[0], lo) && Object.is(got[1], hi) && checkEnclosure(v, lo, hi, e) : got === null)) assert.fail(`the library encloses ${p}/${q} under ${e} otherwise`);
    }
    v.free();
  }

  const src = read("examples/js/wide-float.mjs"), out = printed("wide-float");
  assert.ok(has(src, ["const [lo, hi] = lit.encloseF64();", "const written = WideRational.fromF64(0.98, 64);", "const orders = times(whole(1), 2, 171);", "const shuffles = times(orders, 172, 200);", "const exact = WideRational.fromF64(least, 17);", "refusal(() => WideRational.fromF64(least, 16))", 'checkF64(once, 0, "ceiling")']), "wide-float: the values, the floats read back or the claims are not the ones written here");
  // all 40 lit is 49^40 over 50^40, in lowest terms; its floor and ceiling are a step apart in bits
  const [p, q] = [49n ** 40n, 50n ** 40n], lit = DIRECTIONS.map((d) => direction(p, q, d)), [lo, hi] = enclose(p, q);
  assert.ok(bitsOf(hi) === bitsOf(lo) + 1n && below(exactOf(lo), p, q) && above(exactOf(hi), p, q), "all 40 lit lies on a float, or its two floats are not neighbours");
  // the float 0.98 against the lamp's 49/50, and 49/50 itself as a float's value
  const written = exactOf(0.98), [down, up] = enclose(49n, 50n);
  // a Rational's own float is the library's: it is held only to lie within three units of the nearest found here
  const { Rational } = fw.ground.num;
  const step = new Rational(49, 50), off = [];
  let r = new Rational(1, 1), last;
  for (let n = 1; n <= 22; n++) {
    const next = r.mul(step); r.free(); r = next;
    const units = Number(bitsOf(r.toNumber()) - bitsOf(nearest(49n ** BigInt(n), 50n ** BigInt(n))));
    assert.ok(Math.abs(units) <= 3, `a Rational's own float for ${n} lamps is ${units} units from the nearest`);
    if (units) off.push(`${n} lamps ${units > 0 ? "+" : ""}${units}`);
    last = r.toNumber();
  }
  step.free(); r.free();
  // the orders of 171 lamps pass the largest float, and one order of 200 lies below the least, below half of it too
  let orders = 1n;
  for (let k = 2n; k <= 171n; k++) orders *= k;
  let shuffles = orders;
  for (let k = 172n; k <= 200n; k++) shuffles *= k;
  assert.ok(orders > MAX && shuffles > 2n ** 1075n, "the orders of 171 do not pass the largest float, or one order of 200 is not below half the least");
  const least = enclose(1n, shuffles)[1], [n1, d1] = exactOf(least);
  const words = {
    overflow: "Overflow: the nearest float would overflow",
    enclosure: "OutsideDomain: an enclosure is not defined here: a saturated end does not hold the value",
    budget: "BudgetSpent: the budget of 16 evaluations is spent",
  };
  const saturated = DIRECTIONS.every((d) => direction(orders, 1n, d, "largest") === Number.MAX_VALUE);
  assert.deepEqual(out, [
    "a lamp lights with a chance of 49/50; all 40 lit, as a float:",
    ...DIRECTIONS.map((d, i) => `  ${d}: ${lit[i]}`),
    `  between ${hex(lo)} and ${hex(hi)}`,
    `  checked: ${Object.is(lit[1], lo) && Object.is(lit[2], hi)}; swapped: ${Object.is(lit[1], hi) && Object.is(lit[2], lo)}; the floor's as the nearest: ${Object.is(lo, lit[0])}`,
    `the float 0.98 is ${reduced(written)}, below 49/50: ${below(written, 49n, 50n)}`,
    `  49/50 lies between ${down} and ${up}`,
    `  as the floor: ${Object.is(down, 0.98)}; as the nearest: ${Object.is(direction(49n, 50n, "nearest_even"), 0.98)}; 49/50: ${powerOfTwo(50n)}`,
    `a Rational's own float, in units from the nearest: ${off.join(", ")}`,
    `  for 22: its own ${last}, the nearest ${direction(49n ** 22n, 50n ** 22n, "nearest_even")}, the floor ${direction(49n ** 22n, 50n ** 22n, "floor")}`,
    `the orders of 171 lamps, to nearest: ${direction(orders, 1n, "nearest_even") === null ? words.overflow : "accepted"}`,
    `  extended: the floor ${hex(direction(orders, 1n, "floor", "extended"))}, the ceiling ${hex(direction(orders, 1n, "ceiling", "extended"))}`,
    `  largest, the largest float in all four directions: ${saturated}`,
    `  enclosed, extended: ${enclose(orders, 1n, "extended").map(hex).join(" to ")}`,
    `  enclosed, largest: ${words.enclosure}`,
    `one order of 200 lamps in a shuffle, to nearest: ${hex(direction(1n, shuffles, "nearest_even"))}`,
    `  enclosed: ${enclose(1n, shuffles).map(hex).join(" to ")}`,
    `  the least float is ${n1}/2^${bitlen(d1) - 1}, ${bitlen(d1)} bits in ${Math.ceil(bitlen(d1) / 64)} limbs`,
    `  under 16 limbs: ${words.budget}`,
    `  0 claimed as the ceiling: ${Object.is(direction(1n, shuffles, "ceiling"), 0)}; the least float: ${Object.is(direction(1n, shuffles, "ceiling"), least)}`,
  ], "wide-float: what the program prints is not what the lamps give");
  // the library, asked the same
  const lamp = WideRational.parse("49/50", 64), w = WideRational.fromF64(0.98, 64), big = WideRational.parse(`${orders}`, 64);
  assert.deepEqual([checkF64Exact(lamp, w, "floor"), checkF64Exact(lamp, lamp, "nearest_even"), `${w}`, refusal(() => big.toF64()), refusal(() => big.encloseF64("largest")), refusal(() => WideRational.fromF64(least, 16))], [true, false, reduced(written), words.overflow, words.enclosure, words.budget], "the library reads 0.98, or refuses the orders of 171 or the least float in 16 limbs, otherwise");
  for (const v of [lamp, w, big]) v.free();
});

// the home page runs every one of them again: a square for each, carrying the digest of what Node printed and how
// Python's and Rust's outputs compare with it
test("the home page holds a square for every program a browser can run, with the digest of what Node printed", () => {
  const h = html["/"], R = runs(root);
  const cells = [...h.matchAll(/<a href="\/algorithms\/([a-z0-9-]+)\/#code" data-s="\1" data-j="([0-9a-f]{16})" data-py="(\w+)" data-rs="(\w+)" aria-label="[^"]+"><\/a>/g)];
  assert.equal(cells.length, R.size, `the home page has ${cells.length} squares for ${R.size} programs`);
  const out = (s, l) => { const f = join(root, "examples", "out", `${s}.${l}.txt`); return existsSync(f) ? readFileSync(f, "utf8").replace(/\s+$/, "") : null; };
  const kinds = Object.fromEntries(digests(root).map((d) => [d.s, d]));
  for (const [, s, j, py, rs] of cells) {
    assert.ok(R.has(s), `the home page has a square for ${s}, which a browser cannot run`);
    assert.equal(j, createHash("sha256").update(out(s, "js")).digest("hex").slice(0, 16), `${s}'s square does not carry the digest of what Node printed`);
    // the same bytes is the same bytes: a square says so only when the outputs are equal
    for (const [lang, k] of [["py", py], ["rs", rs]]) {
      assert.equal(k, kinds[s][lang], `${s}'s square says ${lang} printed ${k}`);
      assert.equal(k === "same", out(s, lang) === out(s, "js"), `${s}: ${lang} is marked ${k}`);
    }
  }
  // the page's scripts are one chunk: it holds the code that runs them, and that code names the Worker
  const entry = h.match(/<script type="module" crossorigin src="(\/assets\/index-[\w-]+\.js)">/);
  assert.ok(entry, "the home page loads no script");
  const code = readFileSync(join(dist, entry[1]), "utf8");
  assert.ok(code.includes(".th-grid:not(.th-docs) a") && code.includes(".th-docs a") && /run-worker-[\w-]+\.js/.test(code), "the home page's script does not run the programs and the library's examples in their Worker");
  assert.match(h, /<a href="#three">your browser can run them all again<\/a>/, "the opening claim does not link to the programs run again");
});

// and after them the library's own examples: a square for each that ran.json counts, carrying its count, linking to the
// example's JavaScript in its own editor on its algorithm's page, an entry's example named by its entry too; the counts
// the page states are ran.json's
test("the home page holds a square for each of the library's own examples, with the asserts it made in Node", async () => {
  const { examples } = await import("../tools/docs.mjs");
  const ex = new Map(examples(L).map((e) => [e.slug, e]));
  const h = html["/"], ran = json("examples/docs/ran.json"), counts = ran.asserts, D = docRuns(root);
  assert.equal(ran.version, pin);
  assert.deepEqual(Object.keys(counts).sort(), [...D.keys()].sort(), "ran.json counts the asserts of other examples than a page can run");
  const cells = [...h.matchAll(/<a href="\/algorithms\/([a-z0-9-]+)\/#dx-([a-z0-9-]+)-javascript" data-d="\2" data-a="(\d+)" aria-label="([^"]+)"><\/a>/g)];
  assert.equal(cells.length, Object.keys(counts).length, `the home page has ${cells.length} squares for ${Object.keys(counts).length} examples`);
  for (const [, page, s, a, label] of cells) {
    const e = ex.get(s);
    assert.ok(e && page === e.cap, `${s}'s square leads to /algorithms/${page}/, not its algorithm's page`);
    assert.equal(Number(a), counts[s], `${s}'s square does not carry its count`);
    assert.ok(counts[s] > 0, `${s} makes no assert`);
    assert.match(html[`/algorithms/${page}/`] || "", new RegExp(`id="dx-${s}-javascript"`), `${s}'s square links to no example's JavaScript`);
    assert.ok(label.endsWith(e.own ? ", the library's own example" : `, ${e.entry}, the library's own example`) && label.includes(`(${e.code})`), `${s}'s square is named "${label}"`);
  }
  const made = Object.values(counts).reduce((x, y) => x + y, 0), runAll = runs(root).size + cells.length;
  assert.ok(h.includes(`Then it runs the library's own ${cells.length} examples, the ones its documentation gives, which check themselves: ${made} asserts in all, each to hold here as it held in Node.`), "the home page does not state the examples' count and asserts");
  assert.ok(h.includes(`<button type="button" class="btn ghost th-go">Run all ${runAll}</button>`), "the button does not count both");
  assert.ok(h.includes('<span><i class="k-held"></i>every assert held, as many as in Node</span>'), "the key does not say what a held example looks like");
});

test("the home page's tool shows its sample, its question and its programs from src/text/text.js, the library's rules and the one wasm npm published", async () => {
  // the page, its Worker and lab-check share one source: the sample and question the page shows are text.js's, and its
  // programs are the ones lab-check runs in Python, JavaScript and Rust
  const home = await import("../src/text/text.js");
  const h = html["/"], sec = h.match(/<section class="home-sec try-sec" id="try"[\s\S]*?<\/section>/)?.[0];
  assert.ok(sec, "the home page has no tool for your own text");
  assert.ok(sec.includes(`<textarea id="try-text" rows="11" spellcheck="false">${esc(home.SAMPLE)}</textarea>`), "the textarea does not hold text.js's sample");
  assert.ok(sec.includes(`<input id="try-q" type="text" value="${esc(home.QUESTION)}"`), "the question is not text.js's");
  assert.deepEqual([...sec.matchAll(/<option value="(\d+)"/g)].map((m) => +m[1]), home.SLOTS, "the slots offered are not text.js's");
  const unhtml = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const p = home.programs({ question: home.QUESTION, slots: 256 });
  for (const lang of ["python", "javascript", "rust"]) {
    const code = sec.match(new RegExp(`id="ed-p-${lang}"[^>]*><pre class="ed-code"><code>([\\s\\S]*?)</code></pre>`))?.[1];
    assert.equal(code && unhtml(code), p[lang], `the home page's ${lang} program is not text.js's`);
  }
  // the rules it fetches are the library's own test files, as the examples use them
  for (const f of ["lex-splitter.txt", "lex-porter-1980.txt"]) {
    assert.ok(sec.includes(`<a href="/text/${f}" download>${f}</a>`), `the home page does not offer ${f}`);
    assert.ok(read(`dist/text/${f}`) === read(`examples/data/${f}`) && read(`public/text/${f}`) === read(`examples/data/${f}`), `/text/${f} is not the library's ${f}`);
    assert.ok(home.RULES[f.startsWith("lex-splitter") ? "splitter" : "porter"] === `/text/${f}`, `the Worker does not fetch /text/${f}`);
  }
  // its Worker is built as its own module, and loads the one wasm file the site serves, the bytes npm published
  const assets = readdirSync(join(dist, "assets")), worker = assets.filter((f) => /^text-worker-[\w-]+\.js$/.test(f)), wasm = assets.filter((f) => f.endsWith(".wasm"));
  assert.equal(worker.length, 1, `the build has ${worker.length} home Workers`);
  assert.equal(wasm.length, 1, `the build has ${wasm.length} wasm files`);
  assert.ok(read(`dist/assets/${worker[0]}`).includes(wasm[0]), "the Worker does not load the wasm the site serves");
  assert.ok(readFileSync(join(dist, "assets", wasm[0])).equals(readFileSync(join(root, "node_modules/@fastwsp/fastwsp/pkg/fastwsp_bg.wasm"))), "the wasm served is not npm's");
  // the claims above it: its numbers are the library's
  const levels = 1 + Math.max(...caps.map((c) => c.level));
  assert.ok(h.includes(`so the ${caps.length} stand in ${["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][levels] ?? levels} levels`), "the home page does not give the library's levels");
  for (const claim of ["One answer in three languages.", "No dependencies.", "It stacks.", "Made for workers."]) assert.ok(h.includes(`<li><b>${claim}</b>`), `the home page does not claim "${claim}"`);
  // no dependency: the npm package names none, as the claim says
  const npm = json("node_modules/@fastwsp/fastwsp/package.json");
  assert.deepEqual([npm.dependencies, npm.peerDependencies, npm.optionalDependencies].filter(Boolean).flatMap(Object.keys), [], "the npm package depends on something");
});

test("the home page's second tool reads a text in pieces and gives the lines the whole text gives, its paragraphs cut only where LEX-SPLIT cuts them", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const home = await import("../src/text/text.js"), st = await import("../src/text/stream.js");
  const rules = { splitter: read("public/text/lex-splitter.txt"), porter: read("public/text/lex-porter-1980.txt") };
  const whole = (text, question) => { const L = home.lines(home.run(fw, rules, { text, question, slots: 64 })); return [L[0], L[2]]; };
  const pieces = (text, n) => { const out = []; for (let i = 0; i < text.length; i += n) out.push(text.slice(i, i + n)); return out; };
  // texts that try the cuts: three kinds of line end (a \r\n cut in two among them), blank lines of spaces, tabs and
  // no-break spaces, letters past ASCII, a question mark ending a paragraph, the made-up text
  const texts = [
    home.SAMPLE,
    home.SAMPLE.replace(/\n/g, "\r\n"),
    home.SAMPLE.replace(/\n/g, "\r"),
    home.SAMPLE.replace(/\n\n/g, "\n  \u00a0\t\n"),
    "Café crème? Déjà vu. Naïve façade!\n\n" + home.SAMPLE + "\n\nWhy do they agree?",
    [...st.made(300000)].join(""),
    // wrapped as a book is, every few words: a paragraph's lines are one run, so a cut at a line end would show
    home.SAMPLE.split("\n\n").map((p) => p.replace(/(.{1,28})(?: |$)/g, "$1\n").trim()).join("\n\n") + "\n\nAsk Dr.\nSmith why.",
  ];
  for (const [k, text] of texts.entries()) for (const n of [1, 7, 64, 4096, 1 << 20]) {
    if (n === 1 && text.length > 5000) continue;
    assert.deepEqual(st.streamLines(st.streamAll(fw, rules, pieces(text, n), { question: home.QUESTION })), whole(text, home.QUESTION), `text ${k}, read in pieces of ${n}: not the lines of the whole text`);
  }
  // the sentences found are the whole text's, word for word
  const s = st.streamAll(fw, rules, pieces(home.SAMPLE, 13), { question: home.QUESTION }), w = home.run(fw, rules, { text: home.SAMPLE, question: home.QUESTION, slots: 64 });
  assert.deepEqual(s.texts, w.ranked.map(([i]) => w.sentences[i]), "the five's words are not the whole text's sentences");
  // what fastwsp is handed at once: whole paragraphs, each cut after a line of spaces alone, the whole kept
  const made = [...st.made(400000)].join(""), runs = [...st.runsOf(made, 5000)];
  assert.ok(runs.length > 50 && runs.join("") === made, "the runs are not the text, cut");
  for (const r of runs.slice(0, -1)) assert.ok(r.endsWith("\n\n"), "a run handed to fastwsp ends inside a paragraph");
  // a paragraph longer than the cap is cut at a line end, and counted; one sentence a line splits the same
  const one = Array.from({ length: 400 }, (_, i) => `Line ${i} says the weight is exact.`).join("\n");
  const cut = st.streamAll(fw, rules, pieces(one, 500), { question: "Is the weight exact?", cap: 2000 });
  assert.ok(cut.cuts > 0, "a paragraph past the cap was not cut");
  assert.deepEqual(st.streamLines(cut), whole(one, "Is the weight exact?"), "cut at line ends, a text of one sentence a line split differently");
  // the made-up text: the same for the same size, a piece at a time
  assert.equal([...st.made(100000)].join(""), [...st.made(100000)].join(""), "the made-up text is not the same twice");
  // its Worker is built as its own module, loads the one wasm the site serves, and the page holds the tool
  const assets = readdirSync(join(dist, "assets")), worker = assets.filter((f) => /^stream-worker-[\w-]+\.js$/.test(f)), wasm = assets.filter((f) => f.endsWith(".wasm"));
  assert.equal(worker.length, 1, `the build has ${worker.length} streaming Workers`);
  assert.ok(read(`dist/assets/${worker[0]}`).includes(wasm[0]), "the streaming Worker does not load the wasm the site serves");
  const h = html["/"];
  assert.match(h, /<div class="big" id="big" aria-labelledby="big-h">/, "the home page has no tool for a text of any size");
  assert.deepEqual([...h.matchAll(/data-mb="(\d+)"/g)].map((m) => +m[1]), [8, 32, 128], "the made-up sizes offered");
  assert.match(h, /<input type="file" id="big-file"/, "the home page takes no file");
});

test("no count of the library is typed into the source: each is read from the library's data as it is built", () => {
  // a count typed by hand is right for one release and wrong from the next; the pages, the lab and the README
  // say their counts from library.json, wspds.json and the registry, or not at all
  const files = ["index.html", "lab/index.html", "notebook/index.html", "README.md"];
  const walk = (d) => { for (const n of readdirSync(join(root, d))) { const p = `${d}/${n}`; if (statSync(join(root, p)).isDirectory()) { if (n !== "target") walk(p); } else if (/\.(js|mjs|html|css)$/.test(n)) files.push(p); } };
  walk("src/lab"); walk("src/site"); walk("tools");
  const tens = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";
  // "19 values for 18 places" is the library's own message about a matrix, not a count of it
  const typed = new RegExp(`(?<!values for )\\b(?:\\d{2,3}|(?:${tens})(?:-[a-z]+)?|(?:a|one) hundred(?: and [a-z-]+)?)\\s+(?:of\\s+(?:its|the)\\s+)?(?:tools|blocks|algorithms|capabilities|works|places|playgrounds|strata|papers|questions)\\b`, "gi");
  const found = files.flatMap((f) => [...read(f).matchAll(typed)].map((m) => `${f}: "${m[0]}"`));
  assert.deepEqual(found, [], "a count of the library typed by hand");
  // and no span of the years its works were written in (the lab's history says its own from the registry)
  const spans = files.flatMap((f) => [...read(f).matchAll(/\b(?:19|20)\d\d\s*[–-]\s*(?:19|20)\d\d\b/g)].map((m) => `${f}: "${m[0]}"`));
  assert.deepEqual(spans, [], "a span of years typed by hand");
  // the lab's bench counts its tools from the registry, in words
  assert.match(read("src/lab/scenes/bench.js"), /headline: \(\{ REG \}\) => \[REG \? `\$\{inWords\(REG\.capabilities\.length\)\} tools\.`/, "the bench's headline no longer counts the registry");
});

test("what the lab and the JavaScript examples say the npm package lacks, the npm package at the pinned version lacks", async () => {
  // such a claim names the entry as JavaScript would call it, so it can be looked up in the package itself; when a
  // release adds the entry, this fails until the lab or the example uses it, or says what it does instead
  const api = await import("@fastwsp/fastwsp");
  const NAME = "[a-z]+(?:\\.[A-Za-z]+)+";
  const files = ["index.html", "lab/index.html", "notebook/index.html", "tools/pages.mjs"];
  const walk = (d) => { for (const n of readdirSync(join(root, d))) { const p = `${d}/${n}`; if (statSync(join(root, p)).isDirectory()) walk(p); else if (/\.(js|mjs|html)$/.test(n)) files.push(p); } };
  walk("src/lab"); walk("src/site"); walk("examples/js");
  const claims = [], loose = [];
  for (const f of files) {
    const text = read(f).replace(/\n\s*(?:\*|\/\/)\s*/g, " ");   // a comment's sentence, on one line
    for (const m of text.matchAll(new RegExp(`npm package has no (${NAME})`, "g"))) claims.push([f, m[1]]);
    for (const m of text.matchAll(new RegExp(`(${NAME})(?: and (${NAME}))? (?:is|are) not (?:yet )?in the npm package`, "g"))) {
      for (const n of [m[1], m[2]].filter(Boolean)) claims.push([f, n]);
    }
    // a claim that cannot be looked up: no JavaScript name, or another way of saying it
    for (const m of text.matchAll(/npm package has (?:no (?![a-z]+\.[A-Za-z])|neither|it not|not )|(?:^|[\s'"(])(?![a-z]+\.[A-Za-z])[\w.]+ (?:is|are) not (?:yet )?in the npm package/g)) loose.push(`${f}: "${m[0].trim()}"`);
  }
  assert.deepEqual(loose, [], 'say what the npm package lacks by its JavaScript name: "the npm package has no a.b" or "a.b is not in the npm package"');
  const has = (name) => name.split(".").reduce((o, k) => (o == null ? undefined : o[k]), api) !== undefined;
  const wrong = claims.filter(([, n]) => has(n)).map(([f, n]) => `${f}: ${n}`);
  assert.deepEqual(wrong, [], `the npm package ${pin} has what the site says it lacks: use it, or say what is done instead`);
});

// ----------------------------------------------------------------------------------- notices out, private things in
test("the notices of everything the site redistributes are served and linked from every page", () => {
  assert.ok(isServed("/licenses/"), "no /licenses/ page");
  const page = html["/licenses/"];
  for (const pkg of ["@fastwsp/fastwsp", "babylonjs"]) {
    const dir = join(root, "node_modules", pkg);
    const notice = ["NOTICE", "NOTICE.md"].map((n) => join(dir, n)).find(existsSync);
    const version = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
    assert.ok(decode(page.replace(/<[^>]+>/g, "")).includes(`${pkg} ${version}`), `/licenses/ does not name ${pkg} ${version}`);
    if (notice) for (const line of readFileSync(notice, "utf8").split("\n").map((l) => l.replace(/^#+\s*/, "").trim()).filter(Boolean).slice(0, 2))
      assert.ok(decode(page).includes(line), `/licenses/ lacks ${pkg}'s notice: "${line}"`);
  }
  assert.ok(page.includes("Apache License") && page.includes("Version 2.0, January 2004"), "the Apache License's text is not on /licenses/");
  for (const f of readdirSync(join(dist, "fonts")).filter((n) => n.startsWith("LICENSE"))) assert.ok(page.includes(`/fonts/${f}`), `/licenses/ does not link ${f}`);
  for (const u of content) assert.ok(html[u].includes('href="/licenses/"'), `${u}: no link to the licences`);
});

// ------------------------------------------------------------------------------------------- an algorithm's rule, typeset
test("each typeset rule is MathML made at build time, beside the documentation's own words, and no page carries a style the CSP would refuse", () => {
  const F = json("src/data/formulas.json").formulas;
  const flat = (x) => x.replace(/\s+/g, " ");
  for (const [code, f] of Object.entries(F)) {
    const c = caps.find((x) => x.code === code);
    assert.ok(c, `src/data/formulas.json has ${code}, which the pinned release does not`);
    const docs = flat([...c.docs.map((d) => d.doc || ""), (L.modules[c.module] || {}).doc || ""].join("\n\n"));
    for (const x of f.says) assert.ok(docs.includes(flat(x)), `${code}: the documentation of ${pin} does not say "${x.slice(0, 60)}"`);
    const h = html[`/algorithms/${slug(c)}/`];
    const box = (h.match(/<figure class="formula-box"[\s\S]*?<\/figure>/) || [""])[0];
    assert.ok(box, `${code}'s page has no typeset rule`);
    assert.equal((box.match(/<math display="block">/g) || []).length, f.math.length, `${code}'s page does not typeset each line of its rule`);
    for (const m of f.math) assert.ok(box.includes(`<span class="f-is">${shownIs(m.is)}</span>`), `${code}: the line "${m.is}" is not shown`);
    assert.ok(box.indexOf("<math") < box.indexOf('class="f-plain"'), `${code}: the typeset rule does not come before the documentation's words`);
  }
  // the Content-Security-Policy allows no inline style, so a style attribute would be dropped and reported in every browser
  for (const u of pages) assert.doesNotMatch(html[u], /<[a-z][^>]*\sstyle="/i, `${u} carries an inline style, which the CSP refuses`);
  // MathML trims a plain space at either end of a text run, so "\text{for } c" would read "forc"
  for (const u of pages) assert.doesNotMatch(html[u], /<mtext>(?: |[^<]* <\/mtext>)/, `${u}: a formula's text begins or ends with a space MathML drops`);
  // a long sum wraps between its terms, each its own <math>: the + that begins one is the operator between two terms,
  // spaced on both sides, not a sign
  // (a formula in a line of text may begin with a sign: the design lists "+ − × ÷ √", the only operations its fit uses)
  for (const u of pages) assert.doesNotMatch(html[u], /<math display="block"><semantics><mrow><mo(?: form="prefix")?>\+<\/mo>/, `${u}: a wrapped term's + is set as a sign, with no space after it`);
});

// ------------------------------------------------------------------------------------------- an algorithm's card
// a card in the index says what the algorithm is called, who made it and when, its whole rule (a line showing, the
// rest a step away but all in the page, as its own page typesets them), what fastwsp calls it, and its level on the
// map of all of them; a stratum's page shows the very same cards
test("each algorithm's card carries its name, its people and their years, every line of its rule, what fastwsp calls it and its level", () => {
  const F = json("src/data/formulas.json").formulas;
  const tx = (h) => [...h.matchAll(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/g)].map((m) => m[1]);
  const cardsOf = (h) => Object.fromEntries(h.split('<li class="acard ix"').slice(1).map((x) => x.split("</ul>")[0]).map((x) => [x.match(/<a href="\/algorithms\/([a-z0-9-]+)\/" class="acard-name">/)?.[1], x]));
  const idx = cardsOf(html["/algorithms/"]), stackAll = html["/algorithms/stack/"], people = html["/people/"];
  assert.equal(Object.keys(idx).length, caps.length, "the index does not hold a card for each algorithm");
  for (const c of caps) {
    const k = idx[slug(c)];
    assert.ok(k, `the index has no card for ${c.code}`);
    assert.ok(k.includes(`class="acard-name">${esc(cap(c.name))}</a>`), `${c.code}'s card does not give its name`);
    // who made it, each linked to the people page, with the year of the work
    const who = (k.match(/<span class="acard-who">([\s\S]*?)<\/span>\s*(?:<div class="ac-rule"|<p class="ac-fw")/) || [])[1];
    assert.ok(who, `${c.code}'s card does not say who made it`);
    if (!c.works.length) assert.equal(who, '<span class="own">written for fastwsp</span>', `${c.code}'s card does not say it was written for fastwsp`);
    else {
      const ids = [...who.matchAll(/<a class="who" href="\/people\/#([^"]+)">/g)].map((m) => m[1]);
      assert.ok(ids.length, `${c.code}'s card names no one`);
      for (const id of ids) assert.ok(people.includes(`id="${id}"`), `${c.code}'s card links to /people/#${id}, which is no one there`);
      for (const y of c.credit.match(/\b(?:1[6-9]|20)\d\d\b/g) || []) assert.ok(who.includes(`<span class="yr">${y}</span>`), `${c.code}'s card does not give the year ${y}`);
    }
    // its rule: every line, as its own page typesets it, the first one showing
    const f = F[c.code], page = html[`/algorithms/${slug(c)}/`];
    if (!f) assert.ok(!k.includes('class="ac-rule"'), `${c.code} has no typed rule, yet its card shows one`);
    else {
      const rule = (k.match(/<div class="ac-rule">[\s\S]*?<\/ol>(?:<p class="ac-step"[\s\S]*?<\/p>)?<\/div>/) || [""])[0];
      assert.ok(rule, `${c.code}'s card does not show its rule`);
      const box = (page.match(/<figure class="formula-box"[\s\S]*?<\/figure>/) || [""])[0];
      assert.deepEqual(tx(rule), tx(box), `${c.code}'s card does not carry every line of its rule as its page does`);
      assert.equal((rule.match(/<math display="block">/g) || []).length, f.math.length, `${c.code}'s card does not typeset each line`);
      f.math.forEach((m, i) => assert.ok(rule.includes(`<li${i ? " hidden" : ""}><div class="f-m"><math display="block">`) && rule.includes(`<span class="ac-is">${shownIs(m.is)}</span>`), `${c.code}'s card: line ${i + 1} is not there, or not as it should show`));
      assert.equal((rule.match(/<li>/g) || []).length, 1, `${c.code}'s card shows more than one line at first`);
      if (f.math.length > 1) assert.ok(rule.includes(`<p class="ac-step" hidden><button type="button" class="ac-prev"`) && rule.includes(`<span class="ac-at" aria-live="polite">1 of ${f.math.length}</span>`), `${c.code}'s card cannot step through its ${f.math.length} lines`);
      else assert.ok(!rule.includes("ac-step"), `${c.code}'s card steps through one line`);
    }
    // what fastwsp calls it: the first two of its entries, and how many more
    const fw = (k.match(/<p class="ac-fw"><span class="ac-k">In fastwsp<\/span> ([\s\S]*?)<\/p>/) || [])[1];
    assert.ok(fw, `${c.code}'s card does not say what fastwsp calls it`);
    assert.deepEqual([...fw.matchAll(/<code>([^<]*)<\/code>/g)].map((m) => decode(m[1])), c.entry.slice(0, 2), `${c.code}'s card does not give its entries`);
    assert.equal(fw.includes(`and ${c.entry.length - 2} more`), c.entry.length > 2, `${c.code}'s card does not count its other entries`);
    for (const e of c.entry) assert.ok(k.match(/data-find="([^"]*)"/)[1].includes(esc(e.toLowerCase())), `${c.code} cannot be found by ${e}`);
    // its level, linking to where it stands on the map of all of them
    assert.ok(k.includes(`<a class="ac-lv" href="/algorithms/stack/#${slug(c)}" title="Where it stands on the map of all ${caps.length}">level ${c.level}</a>`), `${c.code}'s card does not give its level on the map`);
    assert.ok(stackAll.includes(`id="${slug(c)}"`), `the map of all has no box for ${c.code}'s card to land on`);
  }
  for (const t of L.strata) {
    const mine = cardsOf(html[`/algorithms/${t.name}/`]);
    for (const [s, k] of Object.entries(mine)) assert.equal(k.trimEnd(), idx[s].trimEnd(), `/algorithms/${t.name}/: the card for ${s} is not the index's`);
  }
});

// ------------------------------------------------------------------------------------------- the playground
// /play/: one frame, written whole into the page (the text built in, the play's steps, each an algorithm with its rule
// and its people, and how they stack), so it reads before any script runs, and is reached from every page
const PLAY_STEPS = ["LEX-SPLIT", "LEX-PORTER", "GRAPH-ROWS", "GRAPH-PROPAGATE", "RANK-PAGERANK"];
// what every play's page holds, whichever play it is: its steps, in the order it takes them, each an algorithm of the
// library with its rule and its people; how they stack; what it tells a search engine; the rules it reads by; and its
// script with its three Workers
function playHolds(h, path, CODES, what) {
  const F = json("src/data/formulas.json").formulas;
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  // the play's steps, in order: each an algorithm of the library, linked, with its rule as its own page typesets it
  // (or none where it has none) and the people it is credited to, each to be found on the people page
  const tx = (x) => [...x.matchAll(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/g)].map((m) => m[1]);
  const steps = (h.match(/<ol class="pg-steps">([\s\S]*?)<\/ol>\s*<\/aside>/) || [, ""])[1].split('<li data-code="').slice(1);
  assert.deepEqual(steps.map((x) => x.slice(0, x.indexOf('"'))), CODES, `${what}: its steps are not its algorithms, in the order it takes them`);
  steps.forEach((x, i) => {
    const c = caps.find((k) => k.code === CODES[i]);
    assert.ok(c, `the library has no ${CODES[i]}`);
    assert.ok(x.includes(`<a href="/algorithms/${slug(c)}/">${esc(cap(c.name))}</a> <span class="pg-ms" data-ms="${c.code}"></span>`), `${c.code}: its step does not link to its page by its name, with a place for its time`);
    assert.match(x, /<p class="pg-does">[^<]{30,}<\/p>/, `${c.code}: its step does not say what it does here`);
    const page = html[`/algorithms/${slug(c)}/`], box = (page.match(/<figure class="formula-box"[\s\S]*?<\/figure>/) || [""])[0];
    if (!F[c.code]) assert.ok(!x.includes('class="ac-rule"'), `${c.code} has no typed rule, yet its step shows one`);
    else {
      assert.deepEqual(tx(x), tx(box), `${c.code}: its step does not carry every line of its rule as its page does`);
      assert.equal((x.match(/<li>/g) || []).length, 1, `${c.code}: its step shows more than one line of its rule at first`);
    }
    const who = (x.match(/<p class="pg-who"><code>([A-Z0-9-]+)<\/code> ([\s\S]*?)<\/p>/) || []);
    assert.equal(who[1], c.code, `${c.code}: its step does not give its code`);
    if (!c.works.length) assert.equal(who[2], '<span class="own">written for fastwsp</span>', `${c.code}: its step does not say it was written for fastwsp`);
    else for (const [, id] of who[2].matchAll(/<a class="who" href="\/people\/#([^"]+)">/g)) assert.ok(html["/people/"].includes(`id="${id}"`), `${c.code}: its step links to /people/#${id}, which is no one there`);
    if (c.works.length) assert.ok(/<a class="who" /.test(who[2]), `${c.code}: its step names no one`);
  });
  // how they stack: one map, of the five and all they rest on, the five edged
  const maps = [...h.matchAll(/<figure class="stack-map">[\s\S]*?<\/figure>/g)].map((m) => m[0]);
  assert.equal(maps.length, 1, `${what} does not draw how its algorithms stack, once`);
  const reachOf = (c, seen = new Set()) => { for (const r of byCode[c].rests_on) if (!seen.has(r)) { seen.add(r); reachOf(r, seen); } return seen; };
  const all = new Set(CODES); for (const c of CODES) for (const r of reachOf(c)) all.add(r);
  const tree = [...all].flatMap((a) => byCode[a].rests_on.filter((b) => !byCode[a].rests_on.some((o) => o !== b && reachOf(o).has(b))).map((b) => [a, b]));
  const { boxes } = checkMap(maps[0], byCode, tree, what);
  assert.deepEqual(boxes.map((n) => n.code).sort(), [...all].sort(), `${what}: its map is not its algorithms and all they rest on`);
  for (const n of boxes) assert.equal(n.cls.includes("called"), CODES.includes(n.code), `${what}: on its map ${n.code} is ${n.cls.includes("called") ? "" : "not "}edged as called`);
  // what it tells a search engine: an application, free, about its five algorithms
  const app = ldOf(h).find((b) => b["@type"] === "WebApplication");
  assert.ok(app && app.url === SITE.url + path && app.isAccessibleForFree === true && app.softwareVersion === pin, `${what} does not say it is an application, free, at the pinned version`);
  assert.deepEqual(app.about.map((a) => a.termCode), CODES);
  for (const a of app.about) assert.ok(isServed(new URL(a.url).pathname), `${what} is about ${a.url}, which is not served`);
  // the rules and the list it reads are served, and the page links to each
  for (const file of ["lex-splitter.txt", "lex-porter-1980.txt", "stop-english.txt"]) {
    assert.ok(isServed(`/text/${file}`), `/text/${file} is not served`);
    assert.ok(h.includes(`href="/text/${file}"`), `${what} does not link to /text/${file}`);
  }
  // its script and its three Workers are built: the page's bundle names each Worker's file, and each is served
  const script = (h.match(/<script type="module" crossorigin src="(\/assets\/play\/[^"]+\.js)"/) || [])[1];
  assert.ok(script && isServed(script), `${what} loads no script of its own`);
  // the page's script and every part of it another play shares
  const parts = new Set([script]);
  for (const p of parts) for (const [, rel] of read(`dist${p}`).matchAll(/(?:from|import)\s*"(\.{1,2}\/[^"]+\.js)"/g)) parts.add(new URL(rel, `http://x${p}`).pathname);
  const bundle = [...parts].map((p) => read(`dist${p}`)).join("\n");
  for (const w of ["play-worker", "check-worker", "store-worker"]) {
    const file = (bundle.match(new RegExp(`/assets/${w}-[A-Za-z0-9_-]+\\.js`)) || [])[0];
    assert.ok(file && isServed(file), `${what}: its script does not start its ${w}, or the file is not served`);
  }
  assert.ok(!/fastwsp_bg|WebAssembly\.instantiate/.test(read(`dist${(bundle.match(/\/assets\/check-worker-[A-Za-z0-9_-]+\.js/) || [])[0]}`)), "the Worker that counts again loads fastwsp");
}
test("the playground is a page of its own: its frame, the text built in, its play's steps each with its rule and people, and how they stack", async () => {
  const h = html["/play/"];
  assert.ok(h, "no /play/");
  const { PIECES } = await import("../src/notebook/tiling.js");
  const { D, WINDOWS, KS, DEFAULTS } = await import("../src/play/lights.js");
  const { MOST } = await import("../src/play/store.js");
  // reached: from the header of every page that has the site's (the lab is a world of its own), the sitemap and llms.txt
  const headed = content.filter((u) => html[u].includes('<nav class="site-nav"'));
  assert.ok(headed.length >= content.length - 1, "more than one page has no header of the site's");
  for (const u of headed) assert.match(html[u], /<nav class="site-nav" aria-label="Site">[\s\S]*?<a href="\/play\/"(?: aria-current="page")?>Play<\/a>[\s\S]*?<\/nav>/, `${u}: its header does not lead to the playground`);
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "the playground's own header does not mark it");
  // the plays, from one to the next: this one marked, the others linked, each a page that is served
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <strong aria-current="page">What lights up</strong> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "the playground does not lead from its first play to the others");
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}/play/</loc>`), "the sitemap leaves the playground out");
  assert.ok(read("dist/llms.txt").includes(`](${SITE.url}/play/)`), "llms.txt leaves the playground out");
  // the text built in, as the Worker is handed it: a paragraph a passage, word for word
  const view = (h.match(/<div class="pg-view pg-text" id="pg-view-text"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "";
  assert.deepEqual([...view.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1])), PIECES, "the text in the page is not the text the play is run on");
  // the dials offer what the play takes, set at its defaults
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-window"), WINDOWS.map((w) => ({ value: String(w), on: w === DEFAULTS.window })), "the window's dial is not the play's windows");
  assert.deepEqual(options("pg-k"), KS.map((k) => ({ value: String(k), on: k === DEFAULTS.k })), "the top k's dial is not the play's");
  assert.ok(h.includes(`<input type="range" id="pg-d" min="0" max="${D.length - 1}" step="1" value="${D.indexOf(DEFAULTS.d)}"`) && h.includes(`<output id="pg-d-out" for="pg-d">${DEFAULTS.d}</output>`), "the d dial is not the play's stops, at its default");
  assert.ok(h.includes(`up to ${MOST.toLocaleString("en-GB")} characters`), "the page does not say the most it takes of a text");
  playHolds(h, "/play/", PLAY_STEPS, "the playground");
});

// the play as its Worker runs it, run here in Node on the text built in: the library's result, then the same counted
// again with nothing of the library's (the play's own check, which the page asks a second Worker for)
test("the playground's play, on the text built in: every word found where it stands, every result counted again without the library, and a wrong result caught", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, stopList, locate, plainText, RULES } = await import("../src/play/words.js");
  const { run, check, joins, D, WINDOWS, KS, DEFAULTS } = await import("../src/play/lights.js");
  const { nameOf } = await import("../src/play/store.js");
  const { PIECES } = await import("../src/notebook/tiling.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  // the stop list: its first word says what it is; then words in lower case, none twice
  const listed = rules.stop.trim().split(/\s+/).slice(1), stop = stopList(rules.stop);
  assert.equal(rules.stop.trim().split(/\s+/)[0], "stop-words");
  assert.equal(stop.size, listed.length, "the stop list holds a word twice");
  for (const w of listed) assert.match(w, /^[a-z]+(?:'[a-z]+)?$/, `the stop list holds "${w}", which is no word in lower case`);
  assert.throws(() => stopList("the of and"), /stop-words/);
  // the text read
  const W = readWords(fw, rules, PIECES.join("\n\n"), undefined, ["Tides", "the", "zebra", "moon's"]);
  assert.deepEqual(W.paragraphs.length, PIECES.length, "a passage is not a paragraph");
  assert.equal(W.first.length, W.sentences.length + 1);
  assert.equal(W.first[W.sentences.length], W.term.length);
  const porter = fw.ground.lex.SuffixRules.read(rules.porter);
  for (let s = 0; s < W.sentences.length; s++) for (let i = W.first[s]; i < W.first[s + 1]; i++) {
    assert.ok(W.at[i] >= 0, `a word of sentence ${s + 1} is not found where it stands`);
    const written = W.sentences[s].slice(W.at[i], W.at[i] + W.len[i]).toLowerCase();
    if (W.term[i] >= 0) {
      assert.ok(!stop.has(written) && written.length >= 2, `"${written}" is a term, and the stop list holds it or it is one character`);
      assert.equal(porter.stem(written.replace(/’/g, "'").replace(/'s$/, "")), W.terms[W.term[i]], `"${written}" is not under its stem`);
    } else assert.ok(stop.has(written.replace(/’/g, "'")) || stop.has(written.replace(/['’]s$/, "")) || [...written.replace(/['’]s$/, "")].length < 2, `"${written}" is left out, and nothing says why`);
  }
  W.terms.forEach((stem, t) => {
    assert.equal(W.count[t], W.term.filter((x) => x === t).length, `${stem} is counted wrongly`);
    assert.equal(porter.stem(W.shown[t]), stem, `${stem} is shown as "${W.shown[t]}", which is another term`);
  });
  assert.equal(new Set(W.terms).size, W.terms.length, "a term is listed twice");
  // a word asked for is read as the text's words are: found by its stem, a stop word and a stranger not at all
  assert.deepEqual(W.asked, [W.terms.indexOf("tide"), -1, -1, W.terms.indexOf("moon")]);
  assert.ok(W.terms.indexOf("tide") >= 0 && W.terms.indexOf("moon") >= 0, "the text built in has no tide or no moon to start from");
  assert.equal(locate("İstanbul is far.", ["i̇stanbul", "is", "far"]), null, "a sentence whose lower case is longer is located all the same");
  assert.deepEqual(locate("The Tide's high tide.", ["the", "tide's", "high", "tide"]), [0, 4, 11, 16]);
  // the joins: each way once, a term never joined to itself, and a wider window never joins fewer
  let before = 0;
  for (const w of WINDOWS) {
    const j = joins(W, w), n = W.terms.length, pairs = new Map(Array.from(j.from, (a, e) => [a * n + j.to[e], j.count[e]]));
    assert.equal(pairs.size, j.from.length, `within ${w}: a join is listed twice`);
    for (const [key, c] of pairs) { const a = Math.floor(key / n), b = key % n; assert.notEqual(a, b); assert.equal(pairs.get(b * n + a), c, `within ${w}: a join does not count the same both ways`); }
    // counted here another way: every two words of a sentence, by how far apart they stand
    const own = new Map();
    for (let s = 0; s < W.sentences.length; s++) {
      const ts = Array.from(W.term.slice(W.first[s], W.first[s + 1]));
      ts.forEach((a, i) => ts.forEach((b, k) => { if (i !== k && Math.abs(i - k) <= w && a >= 0 && b >= 0 && a !== b) own.set(a * n + b, (own.get(a * n + b) || 0) + 1); }));
    }
    assert.deepEqual([...pairs].sort((x, y) => x[0] - y[0]), [...own].sort((x, y) => x[0] - y[0]), `within ${w}: the joins are not every two terms that near in a sentence`);
    assert.ok(j.from.length >= before, `within ${w}: fewer joins than within less`);
    before = j.from.length;
  }
  // the play, over the dials: what the library gives, counted again without it
  const seeds = ["moon", "water", "dough", "queen", "stones", "wall"].map((w) => W.shown.indexOf(w));
  assert.ok(seeds.every((t) => t >= 0), "a word the test starts from is not shown in the text");
  let runs = 0;
  for (const seed of seeds) for (const window of WINDOWS) for (const d of seed === seeds[0] ? D : [DEFAULTS.d]) for (const k of window === DEFAULTS.window ? KS : [DEFAULTS.k]) {
    const r = run(fw, W, { seed, window, d, k }), where = `${W.shown[seed]}, within ${window}, d ${d}, top ${k}`, c = check(W, r);
    runs++;
    assert.ok(c.frames, `${where}: a step drawn is not within its slack of the walk counted again`);
    assert.ok(c.estimates, `${where}: a share is ${c.worst} from the walk counted again, and ${r.radius} was proved`);
    assert.ok(c.order, `${where}: the order given is not the order counted again`);
    const given = r.groups.flat();
    assert.equal(new Set(given).size, given.length, `${where}: a term is given twice`);
    assert.ok(given.length >= k, `${where}: fewer than the top ${k} are given`);
    assert.equal(r.decided, r.groups.every((g) => g.length === 1), `${where}: decided, and a group of more than one`);
    assert.ok(r.frames[0].every((v, t) => v === (t === seed ? 1 : 0)), `${where}: before its first step the walk is not all on the word picked`);
    assert.equal(r.frames.length, r.ts.length);
    for (const [v, near] of Object.entries(r.near)) { assert.ok(near.length <= 6 && near.every(([u, n], i) => u !== +v && n >= 1 && (!i || near[i - 1][1] >= n)), `${where}: the terms ${W.shown[v]} stands with are not its commonest first`); assert.ok(near.length <= r.links[v]); }
  }
  assert.ok(runs >= 40, "the dials were hardly turned");
  // a wrong result is caught, each kind by its own count: an order turned round, a share moved, a step moved
  const r = run(fw, W, { seed: seeds[0], ...DEFAULTS });
  assert.deepEqual(check(W, r) && [check(W, r).frames, check(W, r).estimates, check(W, r).order], [true, true, true]);
  assert.equal(check(W, { ...r, groups: [r.groups[0], r.groups[2], r.groups[1], ...r.groups.slice(3)] }).order, false, "two places turned round are not caught");
  assert.equal(check(W, { ...r, groups: r.groups.slice(0, -1) }).order, false, "a place left out is not caught");
  const moved = Float64Array.from(r.estimates); moved[r.groups[1][0]] += r.radius + 1e-6;
  assert.equal(check(W, { ...r, estimates: moved }).estimates, false, "a share moved past the proved distance is not caught");
  const stepped = r.frames.map((f) => Float64Array.from(f)); stepped[5][r.groups[1][0]] += 1e-6;
  assert.equal(check(W, { ...r, frames: stepped }).frames, false, "a step drawn too high is not caught");
  assert.throws(() => run(fw, W, { seed: W.terms.length, ...DEFAULTS }), /seed/);
  // a file's words as plain text: Markdown's marks off, its words kept
  assert.equal(plainText("notes.md", "# The tide\n\nIt **rises** and _falls_, see [the moon](https://example.org/moon) and `pull`.\n\n---\n\n> Twice a day."),
    "The tide.\n\nIt rises and falls, see the moon and pull.\n\nTwice a day.");
  assert.equal(plainText("plain.txt", "# kept as it is *here*"), "# kept as it is *here*");
  assert.equal(nameOf("../../etc/my notes: one.txt"), "etc-my notes- one.txt");
  assert.equal(nameOf("..."), "text");
});

// /play/find/, the second play, in the same frame: reached from the first play and from the sitemap and llms.txt; its
// dials, its questions and its steps as its modules have them; and the ranking it opens with, written into the page
// when the site was built, held against the play run here
const FIND_STEPS = ["LEX-SPLIT", "LEX-PORTER", "RANK-BM25", "RANK-PRECISION-AT-K", "RANK-DCG", "RANK-AVERAGE-PRECISION", "RANK-NDCG"];
async function findOn(text, opts = {}, ask = null) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const find = await import("../src/play/find.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const W = readWords(fw, rules, text, undefined, find.asks(ask ?? opts));
  return { fw, find, W, r: find.run(fw, W, find.settle(W, { ...find.DEFAULTS, ...opts })) };
}
test("Find and score is a page of its own in the playground's frame: its dials, its questions, its steps, and the ranking it opens with, as a fresh count gives it", async () => {
  const path = "/play/find/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const { TOPICS, marksOf } = await import("../src/play/topics.js");
  const { termsHtml, rankedHtml, textHtml, answerHtml } = await import("../src/play/find-view.js");
  const { MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { find, W, r } = await findOn(PIECES.join("\n\n"), { question: TOPICS[0].q, marks: marksOf(TOPICS[0]) });
  const { SIZES, K1, B, KS, DEFAULTS, CURVE } = find;
  // reached: from the first play, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Find and score out");
  assert.ok(read("dist/llms.txt").includes(`](${SITE.url}${path})`), "llms.txt leaves Find and score out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Find and score's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Find and score</span></li></ol></nav>'), "Find and score's breadcrumb is not FastWSP, Play, Find and score");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <strong aria-current="page">Find and score</strong> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Find and score does not lead to the other plays");
  assert.match(h, /<h1>Find and score<\/h1>/);
  // the dials offer what the play takes, set at its defaults
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2], says: decode(m[3]) }));
  assert.deepEqual(options("pg-size").map(({ value, on }) => ({ value, on })), SIZES.map((x) => ({ value: String(x), on: x === DEFAULTS.size })), "the passage's dial is not the play's sizes");
  assert.deepEqual(options("pg-k").map(({ value, on }) => ({ value, on })), KS.map((k) => ({ value: String(k), on: k === DEFAULTS.k })), "the top k's dial is not the play's");
  for (const [id, stops, at] of [["pg-k1", K1, DEFAULTS.k1], ["pg-b", B, DEFAULTS.b]])
    assert.ok(h.includes(`<input type="range" id="${id}" min="0" max="${stops.length - 1}" step="1" value="${stops.indexOf(at)}"`) && h.includes(`<output id="${id}-out" for="${id}">${at}</output>`), `the ${id} dial is not the play's stops, at its default`);
  // the questions the text comes with, the first asked, and one of a visitor's own
  assert.deepEqual(options("pg-topic"), [...TOPICS.map((t, i) => ({ value: String(i + 1), on: i === 0, says: t.q })), { value: "own", on: false, says: "A question of your own" }], "the questions offered are not the text's own");
  assert.ok(h.includes(`<input type="search" id="pg-ask" class="pg-ask" value="${esc(TOPICS[0].q)}" placeholder="Ask the text a question"`), "the question asked at first is not the first of the text's own");
  // every mark of every question is on a sentence the text has, and each question finds one of its own marked
  // sentences by its words
  for (const t of TOPICS) {
    const t2 = await findOn(PIECES.join("\n\n"), { question: t.q, marks: marksOf(t) });
    for (const [s, g] of Object.entries(t.marks)) assert.ok(+s < t2.W.sentences.length && (g === 1 || g === 2), `"${t.q}" marks sentence ${s} with ${g}`);
    assert.equal(Object.values(t.marks).filter((g) => g === 2).length, 1, `"${t.q}" does not mark one sentence as answering it best`);
    assert.equal(t2.r.relevant, Object.keys(t.marks).length, `"${t.q}": not every mark is counted`);
    assert.ok(Array.from(t2.r.gains).some((g, i) => g > 0 && t2.r.scores[i] !== "0"), `"${t.q}" finds none of the sentences marked for it`);
    assert.ok(t2.r.query.length >= 2, `"${t.q}" asks with fewer than two terms of the text`);
  }
  // the ranking the page opens with is the play run here, written by what the page writes it with: the question's
  // words, the passages in order with their marks and scores, the same in the text's order, and the answer
  const c = find.check(W, r);
  assert.deepEqual([c.scores, c.order, c.measures], [true, true, true], "the ranking the page opens with does not hold against a second count");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.equal(part(/<span class="pg-terms" id="pg-terms">([\s\S]*?)<\/span><\/p>/, "question in words"), termsHtml(W, r), "the question's words in the page are not the play's");
  assert.equal(part(/<ol class="pg-ranked" id="pg-ranked">([\s\S]*?)<\/ol>/, "ranking"), rankedHtml(W, r), "the ranking in the page is not the play's");
  const rank = new Uint32Array(r.N); r.order.forEach((p, i) => { rank[p] = i; });
  const [inorder, drawn] = textHtml(W, r, rank);
  assert.equal(part(/<ol class="pg-ranked pg-inorder" id="pg-inorder">([\s\S]*?)<\/ol>/, "text in its own order"), inorder, "the text in the page, a passage a row, is not the play's");
  assert.equal(drawn, "", "the text built in is not drawn whole");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${answerHtml(W, r, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-marked">${r.relevant} passages marked</span>`), "the page does not say how many passages are marked");
  // the text itself, word for word and in order, a sentence a row
  const rows = [...inorder.matchAll(/<p class="pr-text">([\s\S]*?)<\/p>/g)].map((m) => decode(m[1].replace(/<\/?mark[^>]*>/g, "")));
  assert.deepEqual(rows, W.sentences, "the text's rows are not its sentences");
  assert.equal((inorder.match(/class="pr para/g) || []).length, PIECES.length - 1, "a paragraph does not open apart from the one before");
  // what the prose says of this ranking is this ranking
  const at = Array.from(r.gains).flatMap((g, i) => (g > 0 ? [i + 1] : []));
  assert.ok(h.includes(`${r.relevant} sentences are marked, and BM25 puts them at ranks ${at.slice(0, -1).join(", ")} and ${at[at.length - 1]} of ${r.N}: one of them shares no word with the question`), "the page's account of the first question's marks is not the count's");
  assert.equal(Array.from(r.gains).filter((g, i) => g > 0 && r.scores[i] === "0").length, 1, "the page says one marked sentence shares no word with the question, and that is not so");
  assert.ok(h.includes(`here ${r.precision}. `) && h.includes(`here ${r.ap.exact}. `) && h.includes(`${r.ndcg.lo[r.k - 1].toFixed(4)} at ${r.k}, where 1 could not be better`), "the measures the page quotes are not the count's");
  assert.ok(h.includes(`up to ${MOST.toLocaleString("en-GB")} characters`) && h.includes(`lists the first ${SHOWN.passages} of the ranking`) && h.includes(`at the first ${CURVE} ranks`), "the page does not say how much of a long text it takes and shows");
  // no inline style, which the site's policy would not apply
  assert.doesNotMatch(h.slice(h.indexOf('<div class="pg"')), /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, FIND_STEPS, "Find and score");
});

test("Find and score, on the text built in: passages never cross a paragraph, every ranking counted again without the library over every dial, the measures as worked by hand, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const { TOPICS, marksOf } = await import("../src/play/topics.js");
  const view = await import("../src/play/find-view.js");
  const text = PIECES.join("\n\n");
  const { fw, find, W } = await findOn(text, { question: TOPICS[0].q });
  const { SIZES, K1, B, KS, DEFAULTS, CURVE, passages, documents, gainsOf, settle, score, run, again, check } = find;
  // the passages: every sentence in one, in order, none across a paragraph's end; a paragraph is one passage at size 0
  const ends = new Set(); let s = 0; for (const n of W.paragraphs) { s += n; ends.add(s); }
  for (const size of SIZES) {
    const first = passages(W, size);
    assert.equal(first[0], 0); assert.equal(first[first.length - 1], W.sentences.length);
    for (let p = 0; p + 1 < first.length; p++) {
      assert.ok(first[p + 1] > first[p], `size ${size}: an empty passage`);
      assert.ok(first[p + 1] - first[p] <= (size || Infinity), `size ${size}: a passage of ${first[p + 1] - first[p]} sentences`);
      for (let x = first[p] + 1; x < first[p + 1]; x++) assert.ok(!ends.has(x), `size ${size}: a passage runs past a paragraph's end`);
    }
    if (!size) assert.equal(first.length - 1, PIECES.length, "a paragraph is not one passage");
    const docs = documents(W, first);
    assert.deepEqual(docs.flat(), Array.from(W.term).filter((t) => t >= 0), `size ${size}: the passages' terms are not the text's, in order`);
  }
  // a passage is worth the most any of its sentences is marked
  const marks = marksOf(TOPICS[0]);
  assert.deepEqual(Array.from(gainsOf(marks, passages(W, 0))), [0, 2, 0, 0]);
  assert.deepEqual(Array.from(gainsOf(null, passages(W, 0))), [0, 0, 0, 0]);
  assert.deepEqual(Array.from(gainsOf(Uint8Array.of(9), passages(W, 1))).slice(0, 2), [2, 0], "a mark is worth more than 2");
  // the question as the text has it: its terms as often as asked, a common word and a stranger told apart
  const asked = (await findOn(text, { question: "Why do the TIDES follow a zebra's moon, tides?" })).W.phrases[0];
  assert.deepEqual(asked.map(([w, t]) => [w, t < 0 ? t : W.terms[t]]), [["why", -1], ["do", -1], ["the", -1], ["tides", "tide"], ["follow", "follow"], ["a", -1], ["zebra's", -2], ["moon", "moon"], ["tides", "tide"]]);
  const settled = settle((await findOn(text, { question: "Why do the TIDES follow a zebra's moon, tides?" })).W, {});
  assert.deepEqual(settled.query.map((t) => W.terms[t]), ["tide", "follow", "moon", "tide"]);
  // a text just loaded: with no question, the two terms it holds most; with one, the question
  const none = (await findOn(text, { question: "" })).W, top2 = [...W.terms.keys()].sort((x, y) => W.count[y] - W.count[x] || x - y).slice(0, 2);
  assert.deepEqual(settle(none, { start: true }).words, top2.map((t) => [W.shown[t], t]));
  assert.deepEqual(settle(none, {}).query, [], "with no question and no start, something is asked");
  assert.deepEqual(settle(W, { start: true }).words, W.phrases[0], "a question asked is set aside for the commonest terms");
  // the measures, worked by hand: gains 2 0 1 0 1 down the ranking, k 3
  const m = score(fw, [2, 0, 1, 0, 1], 3);
  assert.equal(m.precision, "2/3"); assert.deepEqual(m.precisions, ["1", "1/2", "2/3", "1/2", "3/5"]);
  assert.equal(m.ap.exact, "34/45"); assert.equal(m.relevant, 3); assert.deepEqual(m.cg, [2, 2, 3, 3, 4]);
  assert.deepEqual(m.ncg, ["1", "2/3", "3/4", "3/4", "1"]);
  const dcg = 2 + 1 / Math.log2(3) + 1 / Math.log2(5), ideal = 2 + 1 + 1 / Math.log2(3);
  assert.ok(m.dcg.lo[4] <= dcg + 1e-12 && dcg <= m.dcg.hi[4] + 1e-12 && m.dcg.hi[4] - m.dcg.lo[4] < 1e-12, "the discounted gain worked by hand is not enclosed");
  assert.ok(m.ndcg.lo[4] <= dcg / ideal + 1e-12 && dcg / ideal <= m.ndcg.hi[4] + 1e-12 && Math.abs(m.ndcg.lo[4] - 0.8432) < 1e-4, "nDCG worked by hand is not enclosed");
  const nothing = score(fw, [0, 0, 0], 3);
  assert.deepEqual([nothing.precision, nothing.relevant, nothing.ap, nothing.ncg, nothing.ndcg], ["0", 0, null, null, null], "with nothing marked, a measure that divides by the marks is given");
  // the play, over every dial and every question the text comes with: counted again without the library
  let runs = 0, worst = 0;
  for (const [ti, t] of TOPICS.entries()) for (const size of SIZES) for (const k1 of ti ? [DEFAULTS.k1] : K1) for (const b of ti ? [DEFAULTS.b] : B) for (const k of size === DEFAULTS.size ? KS : [DEFAULTS.k]) {
    const { W: Wt, r } = await findOn(text, { question: t.q, marks: marksOf(t), size, k1, b, k }), where = `"${t.q}", size ${size}, k1 ${k1}, b ${b}, k ${k}`, c = check(Wt, r);
    runs++;
    assert.ok(c.scores, `${where}: a score is not within its fixed point of the score counted again (the worst ${c.worst / 2 ** -r.f} units under)`);
    assert.ok(c.order, `${where}: the order given is not the order counted again`);
    assert.ok(c.measures, `${where}: a measure is not what the marks give`);
    worst = Math.max(worst, c.worst / 2 ** -r.f);
    assert.equal(r.order.length, r.N); assert.equal(new Set(r.order).size, r.N, `${where}: a passage is ranked twice`);
    assert.equal(r.precisions.length, Math.min(r.N, CURVE));
    assert.equal(r.parts.length, Math.min(r.N, 50)); assert.ok(r.parts.every((p) => p.length === r.distinct.length));
    // each term's own part of a score: the parts, each as often as its term is asked, are the score but for their floors
    r.parts.forEach((p, i) => {
      const sum = r.distinct.reduce((n, term, j) => n + Number(p[j]) * r.query.filter((x) => x === term).length, 0);
      assert.ok(Math.abs(sum - Number(r.scores[i])) <= 6 * r.query.length, `${where}: rank ${i + 1}'s parts come to ${sum} and its score is ${r.scores[i]}`);
    });
  }
  assert.ok(runs >= 60, "the dials were hardly turned");
  assert.ok(worst > 0 && worst <= 3 * 6, `the furthest a score lay under the real one was ${worst} units`);
  // a part run again is the play run whole with the other marks: the ranking stands, the measures are the new marks'
  const { r } = await findOn(text, { question: TOPICS[0].q, marks: marksOf(TOPICS[0]) });
  const other = Uint8Array.from(marksOf(TOPICS[0])); other[10] = 1; other[14] = 0;
  const whole = (await findOn(text, { question: TOPICS[0].q, marks: other, k: 10 })).r, worthNow = gainsOf(other, r.first);
  const part = again(fw, { gains: Array.from(r.order, (p) => worthNow[p]) }, { k: 10 });
  for (const key of Object.keys(part)) assert.deepEqual(part[key], whole[key], `a part run again gives another ${key} than the whole play`);
  assert.deepEqual(check(W, { ...r, ...part }) && [check(W, { ...r, ...part }).scores, check(W, { ...r, ...part }).order, check(W, { ...r, ...part }).measures], [true, true, true]);
  // a wrong result is caught, each kind by its own count
  const turned = Uint32Array.from(r.order); [turned[0], turned[1]] = [turned[1], turned[0]];
  assert.equal(check(W, { ...r, order: turned }).scores, false, "two passages turned round under their scores are not caught");
  const swapped = [...r.scores]; [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  assert.equal(check(W, { ...r, order: turned, scores: swapped }).order, false, "two places turned round with their scores are not caught");
  const raised = [...r.scores]; raised[3] = String(BigInt(raised[3]) + 100n);
  assert.equal(check(W, { ...r, scores: raised }).scores, false, "a score 100 units over is not caught");
  const lowered = [...r.scores]; lowered[3] = String(BigInt(lowered[3]) - 100n);
  assert.equal(check(W, { ...r, scores: lowered }).scores, false, "a score 100 units under is not caught");
  assert.equal(check(W, { ...r, precision: "3/5" }).measures, false, "a wrong precision is not caught");
  assert.equal(check(W, { ...r, ap: { ...r.ap, exact: "2/3" } }).measures, false, "a wrong average precision is not caught");
  const off = { lo: Float64Array.from(r.ndcg.lo), hi: Float64Array.from(r.ndcg.hi) }; off.lo[4] += 0.01; off.hi[4] += 0.01;
  assert.equal(check(W, { ...r, ndcg: off }).measures, false, "an nDCG a hundredth off is not caught");
  const cg = [...r.cg]; cg[2]++;
  assert.equal(check(W, { ...r, cg }).measures, false, "a wrong cumulated gain is not caught");
  const forgot = Uint8Array.from(r.gains); forgot[0] = 0;
  assert.equal(check(W, { ...r, gains: forgot }).measures, false, "measures of other marks than those given are not caught");
  assert.equal(check(W, { ...r, holds: r.holds.map((n) => n + 1) }).scores, false, "a wrong count of the passages holding a term is not caught");
  // a lead is proved where it is more than the fixed point could hide, and only there
  const two = { ...r, scores: ["1000", "981", "981", "0"], N: 4 };
  assert.deepEqual([0, 1, 2, 3].map((i) => view.proved(two, i)), [true, false, true, true], "a lead of 19 units is proved for six terms, or one of none");
  // what is written is escaped: a text's own marks are words, never markup
  const evil = await findOn('The <img src=x onerror=alert(1)> tide & the "moon" rise. A <b>bold</b> moon sets.\n\nThe tide turns.', { question: 'tide <b> "moon"' });
  const rankOf = new Uint32Array(evil.r.N); evil.r.order.forEach((p, i) => { rankOf[p] = i; });
  for (const out of [view.rankedHtml(evil.W, evil.r), view.textHtml(evil.W, evil.r, rankOf)[0], view.termsHtml(evil.W, evil.r), view.answerHtml(evil.W, evil.r, { ok: false, why: "<i>x</i>" })]) {
    assert.doesNotMatch(out, /<img|<b>bold|<i>|onerror=alert\(1\)>/, "a text's markup is written into the page as markup");
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:li|span|button|p|b|svg|rect|small|mark|sup)\b/, `the play writes a ${tag}`);
  }
  assert.ok(view.rankedHtml(evil.W, evil.r).includes("&lt;img src=x onerror=alert(1)&gt;") && view.rankedHtml(evil.W, evil.r).includes("&amp; the &quot;"), "a text's own marks are not kept as its words");
  // a long passage is written as far as its first words, and says it goes on
  const long = await findOn(`${Array.from({ length: 400 }, (_, i) => `river${i % 7} mill`).join(" ")}.\n\nA mill by a river.`, { question: "mill river" });
  const row = view.rankedHtml(long.W, long.r).split("\n")[Array.from(long.r.order).indexOf(0)];
  assert.ok(row.endsWith("…</p>" + row.slice(row.indexOf('<span class="pr-score">'))) && decode(row.match(/<p class="pr-text">([\s\S]*?)<\/p>/)[1].replace(/<\/?mark[^>]*>/g, "")).split(/\s+/).length <= view.WORDS_SHOWN + 1, "a passage of 800 words is written out whole in the ranking");
});

// /play/guess/, the third play, in the same frame: reached from the other plays and from the sitemap and llms.txt; its
// dial, its buttons and its steps as its modules have them; and the game it opens with, written into the page when
// the site was built, held against the play run here. Which passage the game hides is not in the page.
const GUESS_STEPS = ["LEX-SPLIT", "LEX-PORTER", "SEED-STREAMS", "BITS-SET", "STAT-INFORMATION-GAIN"];
const GUESS_HOLDS = { draw: true, counts: true, gains: true, choice: true, line: true };
async function guessOn(text, opts = {}) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const guess = await import("../src/play/guess.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const W = readWords(fw, rules, text, undefined, guess.asks(opts));
  return { fw, guess, W, r: guess.run(fw, W, guess.settle(W, { ...guess.DEFAULTS, ...opts })) };
}
test("Ask to guess is a page of its own in the playground's frame: its dial, its buttons, its steps, and the game it opens with, as a fresh count gives it, the hidden passage untold", async () => {
  const path = "/play/guess/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/guess-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { guess, W, r } = await guessOn(PIECES.join("\n\n"));
  const { SIZES, DEFAULTS, MOST, ended } = guess;
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Ask to guess out");
  assert.ok(read("dist/llms.txt").includes(`](${SITE.url}${path})`), "llms.txt leaves Ask to guess out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Ask to guess's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Ask to guess</span></li></ol></nav>'), "Ask to guess's breadcrumb is not FastWSP, Play, Ask to guess");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <strong aria-current="page">Ask to guess</strong> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Ask to guess does not lead back to the other plays");
  assert.match(h, /<h1>Ask to guess<\/h1>/);
  // the dial offers what the play takes, set at its default; the buttons and the views are those its script looks for
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-size"), SIZES.map((x) => ({ value: String(x), on: x === DEFAULTS.size })), "the passage's dial is not the play's sizes");
  for (const [id, says, more] of [["pg-best", "Ask the best question", ""], ["pg-out", "Play it out", ' aria-pressed="false"'], ["pg-restart", "Start again", " disabled"], ["pg-hide", "Hide another", ""]])
    assert.ok(h.includes(`<button type="button" class="pg-btn" id="${id}"${more}>${says}</button>`), `the page has no ${says} button as its script takes it`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)">([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["text", "true", "the text"], ["worth", "false", "the questions"], ["game", "false", "the game"]], "the views are not the text, the questions and the game");
  const script = read("src/play/guess-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // the game the page opens with is the play run here, written by what the page writes it with: number 1, nothing asked
  const c = guess.check(W, r);
  assert.deepEqual(c, GUESS_HOLDS, "the game the page opens with does not hold against a second count");
  assert.deepEqual([r.seed, r.size, r.rounds.length, ended(r)], [DEFAULTS.seed, DEFAULTS.size, 0, ""], "the page's first game is not the default one, with nothing asked");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.equal(part(/<span class="pg-terms" id="pg-asked">([\s\S]*?)<\/span><\/p>/, "questions asked"), view.askedHtml(W, r), "the questions asked in the page are not the play's");
  const [passages, drawn, tiles] = view.textHtml(W, r);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), passages, "the text in the page, a passage a span, is not the play's");
  assert.deepEqual([drawn, tiles], ["", r.N], "the text built in is not drawn whole");
  assert.ok(h.includes(`<ol class="gb" id="pg-board" role="img" data-n="${view.boardSize(tiles)}" aria-label="${esc(view.boardSays(r, tiles))}">${view.boardHtml(tiles)}</ol>`), "the board in the page is not a tile for each passage");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "game table"), view.gameRowsHtml(W, r), "the game's table in the page is not the play's");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-left">${esc(view.leftSays(r))}</span>`) && h.includes(`<span class="pg-marked" id="pg-game">game ${r.seed}</span>`), "the page does not say how many passages are possible, or which game it is");
  // the text itself, word for word and in order: a paragraph a <p>, a sentence a numbered passage, every term a word to press
  const paras = []; let s0 = 0; for (const n of W.paragraphs) { paras.push(W.sentences.slice(s0, s0 + n).join(" ")); s0 += n; }
  assert.deepEqual([...passages.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1].replace(/<sup class="gn">\d+<\/sup>/g, "").replace(/<[^>]+>/g, ""))), paras, "the text's paragraphs in the page are not its sentences");
  assert.deepEqual([...passages.matchAll(/<span class="gp" data-p="(\d+)"><sup class="gn">(\d+)<\/sup>/g)].map((m) => [+m[1], +m[2]]), Array.from({ length: r.N }, (_, p) => [p, p + 1]), "the passages are not numbered in the text's order");
  const pressed = [...passages.matchAll(/<span class="pw" data-t="(\d+)">([^<]*)<\/span>/g)].map((m) => +m[1]);
  assert.deepEqual(pressed, Array.from(W.term).filter((t, w) => t >= 0 && W.at[w] >= 0), "the words to press in the text are not its terms, in order");
  // which passage is hidden is not written: no passage is marked as it, and nothing names its number
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /class="gp[^"]* it"|class="[^"]*\bout\b|pg-it|hidden (?:one|passage) is number/, "the page tells which passage its first game hides, or rules one out, before a question is asked");
  // what the prose says of this game is this game
  const a = r.yes[r.pick], own = r.line.length;
  assert.ok(Math.abs(r.bits[0].lo - Math.log2(r.N)) < 1e-9 && h.includes(`Telling ${r.N} passages apart takes log<sub>2</sub> ${r.N} bits, ${r.bits[0].lo.toFixed(2)} here`), "the bits the page says the text takes are not the count's");
  assert.ok(h.includes(`the best word is <b>${esc(W.shown[r.pick])}</b>: ${a} of the ${r.N} sentences hold it, and asking is worth ${r.splits.lo[r.splits.a.indexOf(a)].toFixed(3)} bits.`), "the best first question the page names is not the count's");
  assert.deepEqual([own, r.line[own - 1].left], [5, 1], "fastwsp's own first game is no longer what the page's words say");
  assert.ok(h.includes("as fastwsp asks its best every time, here five questions, against") && h.includes(`A game is ${MOST} questions at most.`), "the page does not say how long fastwsp's own game is, or how long a game may be");
  assert.ok(h.includes(`up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`draws its first ${SHOWN.sentences} sentences`) && h.includes(`lists its ${SHOWN.terms} commonest terms`), "the page does not say how much of a long text it takes and shows");
  // no inline style, which the site's policy would not apply
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, GUESS_STEPS, "Ask to guess");
});

test("Ask to guess, on the text built in: the draw is the library's and its rule's, every game counted again without the library, a game asked in parts is the game asked whole, its edges, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/guess-view.js");
  const { passages } = await import("../src/play/find.js");
  const text = PIECES.join("\n\n");
  const { fw, guess, W, r } = await guessOn(text);
  const { SIZES, DEFAULTS, MOST, SEEDS, STREAM, holders, hiddenOf, plainDraw, settle, left, ended, outAt, run, again, check } = guess;
  const { Seed } = fw.ground.seed, { splitGain, informationGain } = fw.measure.stat;
  const T = W.terms.length;
  // the draw: the library's, and the same by the rule it states, in plain whole numbers
  for (const seed of [0, 1, 2, 7, 999_999, 2 ** 31, 2 ** 40 + 5]) {
    const s = new Seed(seed);
    for (let k = 0; k < 6; k++) assert.equal(BigInt.asUintN(64, s.draw(STREAM, k)), plainDraw(seed, STREAM, k), `seed ${seed}, draw ${k}: the plain draw is not the library's`);
    assert.notEqual(BigInt.asUintN(64, s.draw("another stream", 0)), plainDraw(seed, STREAM, 0), "another stream draws the same");
    s.free();
  }
  // a draw past the largest multiple of N is passed over, so no passage is likelier than another
  const lim = ((1n << 64n) / 34n) * 34n, fed = [lim, lim + 5n, 34n * 1000n + 7n];
  assert.deepEqual(hiddenOf((k) => fed[k], 34), { hidden: 7, draws: 3 }, "a draw past the largest multiple of N is not passed over");
  assert.deepEqual(hiddenOf(() => -(1n << 63n) + 3n, 34), hiddenOf(() => (1n << 63n) + 3n, 34), "a draw given as a signed number is not read as its 64 bits");
  const hid = new Set(); for (let seed = 0; seed < 400; seed++) hid.add(hiddenOf((k) => plainDraw(seed, STREAM, k), 34).hidden);
  assert.equal(hid.size, 34, "400 games do not hide every one of 34 passages");
  // each term's passages, as the text has them
  for (const size of SIZES) {
    const first = passages(W, size), H = holders(W, first), N = first.length - 1;
    for (let t = 0; t < T; t++) {
      const mine = []; for (let p = 0; p < N; p++) if (Array.from(W.term.subarray(W.first[first[p]], W.first[first[p + 1]])).includes(t)) mine.push(p);
      assert.deepEqual(Array.from(H.into.subarray(H.at[t], H.at[t + 1])), mine, `size ${size}: the passages that hold ${W.shown[t]}`);
    }
  }
  // a game's options as a text has them: its number, each question a term of the text once, twenty at most
  assert.deepEqual(settle(W, { size: 7, seed: -1, asked: [3, 3, T, -1, 2.5, "4", 5] }), { size: DEFAULTS.size, seed: DEFAULTS.seed, asked: [3, 5] });
  assert.deepEqual(settle(W, { size: 0, seed: SEEDS - 1, asked: Array.from({ length: 30 }, (_, i) => i) }), { size: 0, seed: SEEDS - 1, asked: Array.from({ length: MOST }, (_, i) => i) });
  assert.equal(settle(W, { seed: SEEDS }).seed, DEFAULTS.seed, "a game's number past the last is taken");
  // game 1, nothing asked: what the first state must be, by hand
  assert.deepEqual([r.N, left(r), ended(r), r.rounds.length, r.bits.length], [34, 34, "", 0, 1]);
  assert.deepEqual(Array.from(r.alive), Array.from({ length: 34 }, (_, p) => p));
  const near = (a, n) => Math.min(a, n - a), most = Math.max(...Array.from(r.yes, (a) => near(a, 34)));
  assert.deepEqual([...r.best].sort((x, y) => x - y), [...new Set(Array.from(r.yes).filter((a) => near(a, 34) === most))].sort((x, y) => x - y), "the best splits are not those nearest half");
  assert.equal(r.pick, Array.from(r.yes).findIndex((a) => near(a, 34) === most), "the question asked is not the first of the best in the text");
  // a question's worth is the information gain of its answer, each passage a class of its own: the library's own
  // gain of that table is the split's, exactly
  for (const t of [r.pick, 0, 5]) {
    const holds = new Set(r.into.subarray(r.at[t], r.at[t + 1])), table = [Array.from({ length: 34 }, (_, p) => +holds.has(p)), Array.from({ length: 34 }, (_, p) => +!holds.has(p))];
    const whole = informationGain(table), split = splitGain([holds.size, 34 - holds.size]);
    assert.deepEqual([whole.order(split), whole.equals(split)], [0, true], `${W.shown[t]}: the gain of its table is not its split's`);
    const i = r.splits.a.indexOf(r.yes[t]), iv = split.gain;
    assert.deepEqual([r.splits.lo[i], r.splits.hi[i]], [iv.lo, iv.hi], `${W.shown[t]}: the worth the play gives is not the library's`);
    iv.free(); whole.free(); split.free();
  }
  // every game, over each way to cut the text: counted again in plain numbers, fastwsp's own game ending as it should,
  // and the game played by its own questions the same game
  const lengths = new Set();
  for (const size of SIZES) for (let seed = 0; seed < 40; seed++) {
    const g = run(fw, W, settle(W, { size, seed })), what = `size ${size}, game ${seed}`;
    assert.deepEqual(check(W, g), GUESS_HOLDS, `${what} does not hold against a second count`);
    const last = g.line.length ? g.line[g.line.length - 1].left : g.N;
    assert.ok(last === 1 || g.line.length === MOST || run(fw, W, settle(W, { size, seed, asked: g.line.map((x) => x.t) })).pick < 0, `${what}: fastwsp's own game stops before it must`);
    assert.ok(g.line.every((x, i) => x.tied && x.left < x.n && (i === 0 ? x.n === g.N : x.n === g.line[i - 1].left)), `${what}: a question of fastwsp's own is not a best one, or rules nothing out`);
    const played = run(fw, W, settle(W, { size, seed, asked: g.line.map((x) => x.t) }));
    assert.deepEqual([played.rounds, played.line, played.bits], [g.line, g.line, g.lineBits], `${what}: played by fastwsp's own questions it is another game`);
    assert.deepEqual(check(W, played), GUESS_HOLDS, `${what}, played out, does not hold against a second count`);
    if (size === 1) lengths.add(g.line.length);
    // when each passage fell: the first question whose answer it does not share with the hidden one
    const out = outAt(played);
    for (let p = 0; p < g.N; p++) {
      const q = played.rounds.findIndex((x) => Array.from(g.into.subarray(g.at[x.t], g.at[x.t + 1])).includes(p) !== Array.from(g.into.subarray(g.at[x.t], g.at[x.t + 1])).includes(g.hidden));
      assert.equal(out[p], q + 1, `${what}: passage ${p} fell at another question`);
    }
    assert.deepEqual(Array.from(out).flatMap((q, p) => (q ? [] : [p])), Array.from(played.alive), `${what}: the passages never ruled out are not the possible ones`);
  }
  assert.ok(lengths.size > 3, "forty games on sentences are all much the same length");
  // a game asked a question at a time, each on the game as it stood, is the game asked whole; so is one asked by words
  const asked = [W.shown.indexOf("tides"), W.shown.indexOf("loaf"), r.pick, W.shown.indexOf("water"), 0];
  assert.ok(asked.every((t) => t >= 0), "the words this test asks are not terms of the text");
  const whole = run(fw, W, settle(W, { asked }));
  let stood = r;
  for (const t of asked) stood = { ...stood, ...again(fw, { ...stood, ask: [t] }, {}) };
  const twos = { ...r, ...again(fw, { ...r, ask: asked.slice(0, 2) }, {}) }, rest = { ...twos, ...again(fw, { ...twos, ask: [asked[1], ...asked.slice(2), asked[0], T + 3] }, {}) };
  for (const key of ["asked", "rounds", "bits", "alive", "yes", "splits", "best", "multiplied", "pick"]) {
    assert.deepEqual(stood[key], whole[key], `asked a question at a time, the game's ${key} is another`);
    assert.deepEqual(rest[key], whole[key], `asked in two parts, a question twice and one that is no term among them, the game's ${key} is another`);
  }
  assert.deepEqual(check(W, stood), GUESS_HOLDS, "a game asked in parts does not hold against a second count");
  const byWords = await guessOn(text, { ask: `Tides, the LOAF ${W.shown[r.pick]} zzz water loaf` });
  assert.deepEqual(byWords.r.asked, asked.slice(0, 4), "a game asked by a link's words is not the game asked by its terms");
  // fastwsp's own game forks from the game asked at the first question that is not its own, and stands whatever is asked after
  assert.deepEqual([whole.line, whole.lineBits], [r.line, r.lineBits], "fastwsp's own game changes with the questions asked");
  // a question that tells nothing is still a question: its worth is 0 and nothing falls
  const none = run(fw, W, settle(W, { asked: [asked[0], asked[0] === 0 ? 1 : asked[0]] }));
  assert.equal(none.rounds.length, 1, "a term asked twice is two questions");
  // the edges: one passage; passages no word tells apart; the questions used up
  const one = await guessOn("The cat sat on the mat and looked at the moon.");
  assert.deepEqual([one.r.N, ended(one.r), one.r.pick, one.r.line.length, one.r.bits[0].lo, check(one.W, one.r)], [1, "found", -1, 0, 0, GUESS_HOLDS]);
  assert.match(view.answerHtml(one.W, one.r, undefined), /The text is one passage here, so there is nothing to guess\./);
  assert.equal(view.leftSays(one.r), "one passage, nothing to guess");
  const pairs = await guessOn("The cat sat. The cat sat. The dog ran. The dog ran.", { ask: "cat dog" });
  assert.deepEqual([pairs.r.N, left(pairs.r), ended(pairs.r), pairs.r.pick, pairs.r.line.length, check(pairs.W, pairs.r)], [4, 2, "stuck", -1, 1, GUESS_HOLDS]);
  assert.match(view.answerHtml(pairs.W, pairs.r, undefined), /<b>2<\/b> passages are left that no word tells apart: they hold the same terms\. The hidden one is number <b>\d<\/b>\.<\/p>\n<blockquote class="pg-it">/);
  assert.match(view.leftSays(pairs.r), /^2 possible · 1\.00 bits to find · no word tells them apart$/);
  const lone = Array.from({ length: 40 }, (_, i) => `Word${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"ab"[Math.floor(i / 26)]}zz stands alone.`).join(" ");
  const forty = await guessOn(lone, { seed: 5 }), spent = run(fw, forty.W, settle(forty.W, { seed: 5, asked: forty.r.line.map((x) => x.t) }));
  assert.deepEqual([forty.r.N, forty.r.line.length, ended(spent), left(spent) > 1, check(forty.W, spent)], [40, MOST, "spent", true, GUESS_HOLDS], "forty passages with a word each are not twenty questions that leave some possible");
  assert.match(view.answerHtml(forty.W, spent, undefined), /All 20 questions are asked, and <b>\d+<\/b> of 40 passages are still possible\./);
  // the hidden passage is told only once the game is over
  for (const g of [r, whole]) assert.doesNotMatch(view.answerHtml(W, g, undefined), /pg-it|is number/, "the answer tells the hidden passage while the game goes on");
  const over = run(fw, W, settle(W, { asked: r.line.map((x) => x.t) }));
  assert.equal(ended(over), "found");
  // a game found takes no more questions, whatever a link goes on to ask
  const more = [...W.terms.keys()].filter((t) => !over.asked.includes(t)).slice(0, 3), past = run(fw, W, settle(W, { asked: [...over.asked, ...more] }));
  assert.deepEqual([past.asked, ended(past), check(W, past)], [over.asked, "found", GUESS_HOLDS], "a question is asked of a game already found");
  assert.ok(view.answerHtml(W, over, undefined).includes(`<p class="pg-said">Found in <b>${over.rounds.length} questions</b>: the hidden passage is number <b>${over.hidden + 1}</b> of 34.</p>\n<blockquote class="pg-it"><b>${over.hidden + 1}</b> ${esc(W.sentences[over.hidden])}</blockquote>`), "a game found does not name and quote the hidden passage");
  // a wrong result is caught, each kind by its own count
  const bad = (change, verdict, what) => { const g = structuredClone(whole); change(g); assert.equal(check(W, g)[verdict], false, `${what} is not caught`); };
  bad((g) => { g.hidden = (g.hidden + 1) % g.N; }, "draw", "another passage hidden than the game's number draws");
  bad((g) => { g.draws++; }, "draw", "a draw too many");
  bad((g) => { g.yes[g.pick]++; }, "counts", "a wrong count of the possible that hold a term");
  bad((g) => { g.alive = g.alive.slice(1); }, "counts", "a possible passage left out");
  bad((g) => { g.rounds[1].left--; }, "counts", "a wrong count of the passages a question left");
  bad((g) => { g.rounds[0].answer ^= 1; }, "counts", "a wrong answer");
  bad((g) => { g.into[g.at[3]] = (g.into[g.at[3]] + 1) % g.N; }, "counts", "a term's passage moved");
  bad((g) => { g.splits.lo[0] += 0.001; g.splits.hi[0] += 0.001; }, "gains", "a worth a thousandth off");
  bad((g) => { g.rounds[2].lo -= 0.01; g.rounds[2].hi -= 0.01; }, "gains", "a question's worth a hundredth off");
  bad((g) => { g.bits[1] = { lo: g.bits[1].lo + 0.01, hi: g.bits[1].hi + 0.01 }; }, "gains", "the bits left a hundredth off");
  bad((g) => { g.pick = (g.pick + 1) % T; }, "choice", "another question picked than the first of the best");
  bad((g) => { g.best = [g.splits.a[0]]; }, "choice", "a split given as best that is not");
  bad((g) => { g.rounds[0].tied = !g.rounds[0].tied; }, "choice", "a question wrongly said to be as good as the best");
  bad((g) => { g.line.pop(); g.lineBits.pop(); }, "line", "fastwsp's own game cut short");
  bad((g) => { const [x, y] = g.line; g.line[0] = { ...y, n: x.n }; }, "line", "fastwsp's own game asking another question than its best");
  // what is written is escaped: a text's own marks are words, never markup
  const evil = await guessOn('The <img src=x onerror=alert(1)> tide & the "moon" rise. A <b>bold</b> moon sets.\n\nThe <i>tide</i> turns twice.', { ask: "tide moon" });
  for (const out of [view.textHtml(evil.W, evil.r)[0], view.askedHtml(evil.W, evil.r), view.gameRowsHtml(evil.W, evil.r), view.answerHtml(evil.W, evil.r, { ok: false, why: "<i>x</i>" }), view.boardHtml(3)]) {
    assert.doesNotMatch(out, /<img|<b>bold|<i>|onerror=alert\(1\)>/, "a text's markup is written into the page as markup");
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:li|span|p|b|small|sup|tr|td|blockquote)\b/, `the play writes a ${tag}`);
  }
  const kept = view.textHtml(evil.W, evil.r)[0];
  assert.ok(kept.includes("The &lt;<span") && kept.includes("(1)&gt; <span") && kept.includes("&amp; the &quot;<span"), "a text's own marks are not written as its words");
  assert.deepEqual([...kept.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1].replace(/<sup class="gn">\d+<\/sup>/g, "").replace(/<[^>]+>/g, ""))), ['The <img src=x onerror=alert(1)> tide & the "moon" rise. A <b>bold</b> moon sets.', "The <i>tide</i> turns twice."], "a text's own marks are not kept as its words");
  // a long text is drawn as far as the page draws one, with a tile for each passage drawn
  const long = await guessOn(Array.from({ length: 900 }, (_, i) => `The river${i % 7} turns mill${i % 11} and wheel${i % 13} today.`).join(" "));
  const [, said, count] = view.textHtml(long.W, long.r);
  assert.deepEqual([long.r.N, count, view.boardSize(count), check(long.W, long.r)], [900, 400, "many", GUESS_HOLDS]);
  assert.match(said, /^The first [\d,]+ of the text's [\d,]+ words are drawn; the play counts them all\.$/);
  assert.match(view.boardSays(long.r, count), /900 still possible, 0 ruled out; the first 400 of 900 are drawn\.$/);
});

// /play/turns/, the fourth play, in the same frame: reached from the other plays and from the sitemap and llms.txt;
// its dials, its cutoffs, its buttons and its steps as its modules have them; and the run it opens with, written into
// the page when the site was built, held against the play run here.
const TURNS_STEPS = ["LEX-SPLIT", "LEX-PORTER", "LEX-TEXTTILING", "LEX-TEXTTILING-DEPTH", "STAT-PK", "STAT-WINDOWDIFF"];
const TURNS_HOLDS = { scores: true, depths: true, cuts: true, probes: true };
async function turnsOn(text, opts = {}, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const turns = await import("../src/play/turns.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const W = readWords(fw, rules, text, undefined, turns.asks(opts));
  return { fw, turns, W, r: turns.run(fw, W, turns.settle(W, { ...turns.DEFAULTS, ...opts }), step) };
}
test("Where it turns is a page of its own in the playground's frame: its dials, its cutoffs, its buttons, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/turns/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/turns-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { turns, W, r, fw } = await turnsOn(PIECES.join("\n\n"));
  const { WS, KS, CUTOFFS, BASES, DEFAULTS, APART, cutsOf, value } = turns, cut = DEFAULTS.cut;
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Where it turns out");
  assert.ok(read("dist/llms.txt").includes(`](${SITE.url}${path})`), "llms.txt leaves Where it turns out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Where it turns's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Where it turns</span></li></ol></nav>'), "Where it turns's breadcrumb is not FastWSP, Play, Where it turns");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <strong aria-current="page">Where it turns</strong> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Where it turns does not lead back to the other plays");
  assert.match(h, /<h1>Where it turns<\/h1>/);
  // the dials offer what the play takes, set at its defaults; the cutoffs, the buttons and the views are those its script looks for
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-w"), WS.map((x) => ({ value: String(x), on: x === DEFAULTS.w })), "the sequence's dial is not the play's sizes");
  assert.deepEqual(options("pg-k"), KS.map((x) => ({ value: String(x), on: x === DEFAULTS.k })), "the block's dial is not the play's sizes");
  assert.ok(h.includes(`<span class="pg-seg pg-cuts" id="pg-cut" role="radiogroup" aria-labelledby="pg-cut-h">${CUTOFFS.map((c) => `<button type="button" role="radio" data-cut="${c.id}" aria-checked="${c.id === cut}" title="${esc(c.says)}">${esc(c.name)}</button>`).join("")}</span>`), "the cutoffs offered are not the play's, the default one chosen");
  for (const [id, says, more] of [["pg-mark", "Mark a turn here", ' aria-pressed="false" disabled'], ["pg-reset", "The paragraphs' own", " disabled"]])
    assert.ok(h.includes(`<button type="button" class="pg-btn" id="${id}"${more}>${says}</button>`), `the page has no ${says} button as its script takes it`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)">([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["text", "true", "the text"], ["curve", "false", "the curve"], ["score", "false", "the score"]], "the views are not the text, the curve and the score");
  const script = read("src/play/turns-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // the run the page opens with is the play run here, written by what the page writes it with
  const c = turns.check(W, r);
  assert.deepEqual(c, TURNS_HOLDS, "the run the page opens with does not hold against a second count");
  assert.deepEqual([r.w, r.k, r.own, r.rows.map((x) => x.id)], [DEFAULTS.w, DEFAULTS.k, false, [...CUTOFFS, ...BASES].map((x) => x.id)], "the page's first run is not the default one, held against the paragraphs");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  const [text, drawn, gaps] = view.textHtml(W, r, view.marksOf(r, cut));
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, a sequence a span, is not the play's");
  assert.deepEqual([drawn, gaps], ["", r.units - 1], "the text built in is not drawn whole, a mark at every gap");
  assert.ok(h.includes(`<div class="ts" id="pg-strip" role="img" aria-label="${esc(view.stripSays(r, cut))}"><div class="ts-rows" id="pg-lanes">\n${view.stripHtml(W, r, cut)}\n      </div><i class="ts-x" id="pg-strip-x" hidden></i></div>`), "the strip in the page is not the play's");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "score table"), view.rowsHtml(r, cut), "the score's table in the page is not the play's");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, cut, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r, cut))}</span>`), "the page does not say how many cuts there are and how they score");
  assert.ok(h.includes('<span class="pg-key tk-off"></span>the cutoff<span id="pg-curve-floor" hidden> (here under nought, so it lies on the floor and every valley is deep enough to cut)</span>.'), "the curve's caption cannot say when a cutoff lies on the floor");
  // the text itself, word for word and in one run: a sequence a span of exactly its words, a mark at each gap, every term a word to press
  const whole = W.sentences.join(" "), seqs = [...text.matchAll(/<span class="tq" data-u="(\d+)">([\s\S]*?)<\/span>(?=<span class="tg|<\/p>)/g)];
  const plain = (x) => decode(x.replace(/<[^>]+>/g, ""));
  assert.deepEqual(seqs.map((m) => +m[1]), Array.from({ length: r.units }, (_, u) => u), "the sequences are not numbered in the text's order");
  assert.equal(seqs.map((m) => plain(m[2])).join(""), whole, "the text in the page is not its sentences, word for word");
  const begins = []; let at = 0;
  for (let s = 0; s < W.sentences.length; s++) { for (let i = W.first[s]; i < W.first[s + 1]; i++) begins.push(at + W.at[i]); at += W.sentences[s].length + 1; }
  let upto = 0;
  seqs.forEach((m, u) => { if (u) assert.equal(upto, begins[u * r.w], `sequence ${u} does not begin at word ${u * r.w}`); upto += plain(m[2]).length; });
  const marks = [...text.matchAll(/<span class="tg( cut)?( turn)?" data-g="(\d+)" title="([^"]*)">/g)];
  assert.deepEqual(marks.map((m) => +m[3]), Array.from({ length: r.units - 1 }, (_, g) => g), "the gaps are not marked in the text's order");
  assert.deepEqual([marks.filter((m) => m[1]).map((m) => +m[3]), marks.filter((m) => m[2]).map((m) => +m[3])], [cutsOf(r, cut), Array.from(r.seams)], "the cuts and the turns marked in the text are not the run's");
  marks.forEach((m) => assert.equal(m[4], `Gap ${+m[3] + 1}, after word ${(+m[3] + 1) * r.w}`));
  assert.deepEqual([...text.matchAll(/<span class="pw" data-t="(\d+)">([^<]*)<\/span>/g)].map((m) => +m[1]), Array.from(W.term).filter((t, w) => t >= 0 && W.at[w] >= 0), "the words to press in the text are not its terms, in order");
  // the strip: a band a stretch, a line a cut, a tick a turn, each where the text has it
  const lanes = view.stripHtml(W, r, cut, [W.terms.indexOf("moon")]).split("\n"), xs = (lane, cls) => [...lane.matchAll(new RegExp(`<line class="${cls}" x1="([\\d.]+)"`, "g"))].map((m) => +m[1]);
  const xOf = (word) => +((view.STRIP * word) / r.n).toFixed(1);
  assert.deepEqual([lanes.length, xs(lanes[0], "ts-c"), xs(lanes[1], "ts-t")], [3, cutsOf(r, cut).map((g) => xOf((g + 1) * r.w)), Array.from(r.seams, (g) => xOf((g + 1) * r.w))], "the strip's cuts and turns are not where the run has them");
  assert.equal((lanes[0].match(/<rect class="ts-[ab]"/g) || []).length, cutsOf(r, cut).length + 1, "the strip has not a band for each stretch");
  assert.ok(lanes[2].includes('<span class="ts-k">moon</span>') && xs(lanes[2], "ts-w").length === W.count[W.terms.indexOf("moon")], "a word followed has not a tick wherever it stands");
  const moonAt = Array.from(W.term, (t, i) => (t === W.terms.indexOf("moon") ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(xs(lanes[2], "ts-w"), [...new Set(moonAt.map((i) => ((view.STRIP * (i + 0.5)) / r.n).toFixed(1)))].map(Number), "a word followed has a tick where it does not stand");
  // what the prose says of this run is this run
  const and = (xs) => `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`, after = (x, gs) => and(Array.from(gs, (g) => String((g + 1) * x.w)));
  const row = (x, id) => x.rows.find((y) => y.id === id), near = (await turnsOn(PIECES.join("\n\n"), { w: WS[0], k: KS.at(-1) })).r;
  assert.deepEqual([cutsOf(r, cut), Array.from(r.seams), r.probe, cutsOf(near, "quarter")], [[6, 15, 22, 30], [7, 15, 23], 4, [15, 31, 47, 62]], "the first run is no longer what the page's words say");
  assert.ok(h.includes(`the ${view.cutoffOf(cut).name} cutoff cuts after words ${after(r, cutsOf(r, cut))}; its paragraphs begin nearest the gaps after words ${after(r, r.seams)}.`), "the cuts and the turns the page names are not the run's");
  assert.ok(h.includes(`Sequences of ${near.w} words with blocks of ${near.k} find these turns more closely, cutting after words ${after(near, cutsOf(near, "quarter"))} under the fixed cutoff.`) && value(row(near, "quarter").pk) < value(row(r, cut).pk), "the closer run the page names is not closer, or not as it says");
  assert.ok(h.includes("half as long as the mean stretch between two turns, here four sequences."), "the page does not say how long its probe is");
  const three = (x) => value(x).toFixed(3);
  assert.ok(h.includes(`Here the ${view.cutoffOf(cut).name} cutoff scores Pk ${three(row(r, cut).pk)} and WindowDiff ${three(row(r, cut).windowDiff)}; cutting nowhere, ${three(row(r, "none").pk)} and ${three(row(r, "none").windowDiff)}; cutting everywhere, ${three(row(r, "every").pk)} and ${three(row(r, "every").windowDiff)}.`), "the scores the page's words give are not the run's");
  assert.ok(value(row(r, "every").windowDiff) - value(row(r, "every").pk) > value(row(r, "none").windowDiff) - value(row(r, "none").pk), "WindowDiff is no harder on cutting everywhere than Pk, as the page says it is");
  assert.ok(h.includes(`kept at least ${APART} gaps apart`) && h.includes(`the cosine times 2<sup>${r.f}</sup> rounded down`), "the page does not say how far apart cuts are kept, or how a score is held");
  assert.ok(h.includes(`up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`its first ${SHOWN.sentences} sentences`) && h.includes(`its ${SHOWN.terms} commonest terms`), "the page does not say how much of a long text it takes and shows");
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, TURNS_STEPS, "Where it turns");
  void fw;
});

test("Where it turns, on the text built in: every dial counted again without the library, the probes worked by hand and against the library, the cuts scored again are the run whole, its edges, and a wrong result caught", async () => {
  const { PIECES, probeCount: notebookCount } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/turns-view.js");
  const { SHOWN } = await import("../src/play/words.js");
  const text = PIECES.join("\n\n");
  const calls = {};
  const { fw, turns, W, r } = await turnsOn(text, {}, (code, fn) => { calls[code] = (calls[code] || 0) + 1; return fn(); });
  const { WS, KS, CUTOFFS, BASES, DEFAULTS, F, LANES, TURNS_MOST, run, again, settle, check, score, seamsOf, probeOf, turnsOf, probes, probeCount, cutsOf, blocksOf, sidesOf, cutoffDepth, stretches, spread, value, starts, tokens } = turns;
  const plain = (x) => JSON.parse(JSON.stringify(x, (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v)));
  // a whole run: one pass of the block comparison, the depth stage a cutoff, and each row's probe read twice
  const rows = CUTOFFS.length + BASES.length;
  assert.deepEqual(calls, { "LEX-TEXTTILING": 1, "LEX-TEXTTILING-DEPTH": CUTOFFS.length, "STAT-PK": rows, "STAT-WINDOWDIFF": rows }, "a run does not take the steps the page lists");
  // every size the dials offer holds against the second count, and its shape is the text's
  for (const w of WS) for (const k of KS) {
    const x = (await turnsOn(text, { w, k })).r, what = `sequences of ${w}, blocks of ${k}`;
    assert.deepEqual(check(W, x), TURNS_HOLDS, `${what}: the run does not hold against a second count`);
    assert.deepEqual([x.n, x.units, x.scores.length, x.smoothed.length, x.depths.length], [W.term.length, Math.ceil(W.term.length / w), Math.ceil(W.term.length / w) - 1, x.scores.length, x.scores.length], `${what}: the run is not the text's size`);
    assert.ok(Array.from(x.scores).every((s) => s >= 0 && s <= 2 ** F), `${what}: a score is no cosine at 2^${F}`);
    // a cut is a gap deeper than the cutoff the picture draws, and never nearer another than the play keeps them
    for (const { id } of CUTOFFS) {
      const cuts = cutsOf(x, id), line = cutoffDepth(x, id);
      assert.ok(cuts.every((g) => value(x.depths[g]) > line - 1e-6 && value(x.depths[g]) > 0), `${what}, ${id}: a cut is no deeper than the cutoff drawn`);
      assert.ok(cuts.every((g, i) => !i || g - cuts[i - 1] >= turns.APART), `${what}, ${id}: two cuts are nearer than the play keeps them`);
    }
    assert.ok(cutsOf(x, "conservative").every((g) => cutsOf(x, "liberal").includes(g)) || cutsOf(x, "conservative").length <= cutsOf(x, "liberal").length, `${what}: the conservative cutoff cuts more than the liberal one`);
  }
  // where the paragraphs begin, and the gaps they are taken at: the nearest, a tie to the later, none past either end
  assert.deepEqual([Array.from(starts(W)), Array.from(r.starts), Array.from(r.turns), Array.from(r.seams)], [[155, 322, 482], [155, 322, 482], [155, 322, 482], [7, 15, 23]]);
  assert.deepEqual(Array.from(seamsOf([9, 10, 29, 30, 31, 50, 50, 119, 131], 20, 6)), [0, 1, 2], "a turn is not taken at the nearest gap, a tie to the later, none past the last gap");
  assert.deepEqual([probeOf(32, 3), probeOf(6, 0), probeOf(2, 5), probeOf(100, 1), probeOf(10, 1), probeOf(11, 2), probeOf(9, 1), probeOf(7, 2)], [4, 3, 1, 25, 3, 2, 2, 1], "the probe is not half the mean stretch, to the nearest sequence, a half going up");
  assert.deepEqual(Array.from(turnsOf([322, "155", 322, 0, -4, 2.5, 637, 9999, "x", 636], 637)), [155, 322, 636], "a reader's turns are not whole words inside the text, each once, in order");
  assert.deepEqual([turnsOf(Array.from({ length: 900 }, (_, i) => i + 1), 5000).length, turnsOf(Array.from({ length: 900 }, (_, i) => i + 1), 500).length, TURNS_MOST > 0], [900, 499, true], "a reader's turns are held to fewer than the text has gaps");
  assert.deepEqual([settle(W, { w: 7, k: "x" }), plain(settle(W, { w: "30", k: "10", turns: ["155", 4000, 0] }))], [{ w: DEFAULTS.w, k: DEFAULTS.k, turns: null }, { w: 30, k: 10, turns: [155] }], "sizes the play does not offer are taken");
  assert.deepEqual([turns.asks({}), turns.asks({ follow: ["moon", "tide", "loaf", "wall"] }).length], [[], LANES]);
  const linked = await turnsOn(text, { follow: ["Tides", "zzz", "the", "LOAF"] });
  assert.deepEqual(linked.W.asked.map((t) => (t < 0 ? null : linked.W.terms[t])), ["tide", null, null], "a link's words are not read as the text's own words are");
  // the probes, worked by hand: six sequences, a turn at gap 2, cuts at gaps 1 and 2, a probe of two
  const hand = probes(6, [2], [1, 2], 2);
  assert.deepEqual([Array.from(hand.ref), Array.from(hand.hyp), probeCount(6, [2], [1, 2], 2)], [[0, 1, 1, 0], [1, 2, 1, 0], { probes: 4, pkPenalties: 1, windowDiffPenalties: 2, pk: "1/4", windowDiff: "1/2" }]);
  assert.deepEqual(probeCount(4, [1], [1], 2), { probes: 2, pkPenalties: 0, windowDiffPenalties: 0, pk: "0", windowDiff: "0" });
  assert.deepEqual(probeCount(4, [0], [0, 1, 2], 1), { probes: 3, pkPenalties: 2, windowDiffPenalties: 2, pk: "2/3", windowDiff: "2/3" });
  // and against the library and the notebook's own count, over segmentations drawn here
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, some = (units, p) => Array.from({ length: units - 1 }, (_, g) => g).filter(() => rnd() < p);
  for (let i = 0; i < 60; i++) {
    const units = 2 + Math.floor(rnd() * 60), ref = some(units, 0.2), hyp = some(units, rnd()), k = 1 + Math.floor(rnd() * (units - 1));
    const mine = probeCount(units, ref, hyp, k), p = fw.measure.stat.segmentProbes(units, ref, hyp, k);
    assert.deepEqual(mine, { probes: Number(p.probes), pkPenalties: Number(p.pkPenalties), windowDiffPenalties: Number(p.windowDiffPenalties), pk: p.pk, windowDiff: p.windowDiff }, `${units} units, a probe of ${k}: the page's count is not the library's`);
    assert.deepEqual(mine, notebookCount(units, ref, hyp, k), `${units} units, a probe of ${k}: the page's count is not the notebook's`);
    p.free();
  }
  // the default run's rows: each a cutoff's cuts or one of the two that need no reading, scored as the page's count scores them
  assert.deepEqual(r.rows.map((x) => [x.id, x.cuts]), [["liberal", 4], ["conservative", 4], ["quarter", 3], ["none", 0], ["every", r.units - 1]]);
  for (const x of r.rows) assert.deepEqual({ probes: x.probes, pkPenalties: x.pkPenalties, windowDiffPenalties: x.windowDiffPenalties, pk: x.pk, windowDiff: x.windowDiff }, probeCount(r.units, Array.from(r.seams), cutsOf(r, x.id), r.probe), `${x.id}: its row is not the page's count`);
  assert.deepEqual([r.rows[0].pk, r.rows[2].pk, r.rows[3].pk, r.rows[4].pk, r.rows[4].windowDiff], ["5/28", "1/7", "3/7", "4/7", "1"]);
  // each cutoff as the picture draws it, worked here from the depths: on this text the liberal one falls under nought
  // (the curve's caption says so when it does), the conservative one does not, and the fixed one is a quarter of the scale
  const ds = r.depths.map((d) => value(d)), dMean = ds.reduce((a, d) => a + d, 0) / ds.length, dSd = Math.sqrt(ds.reduce((a, d) => a + (d - dMean) ** 2, 0) / ds.length);
  assert.deepEqual([Math.abs(cutoffDepth(r, "liberal") - (dMean - dSd)) < 1e-6, Math.abs(cutoffDepth(r, "conservative") - (dMean - dSd / 2)) < 1e-6, cutoffDepth(r, "quarter"), cutoffDepth(r, "liberal") < 0, cutoffDepth(r, "conservative") > 0], [true, true, 2 ** (F - 2), true, true], "a cutoff is not drawn at its depth");
  // What is written of a run, word for word. With a turn marked beside another a probe can hold two of them and one
  // cut: WindowDiff counts that and Pk lets it pass, so the two differ and neither can be written for the other.
  const marked = (await turnsOn(text, { turns: [155, 300, 322, 482] })).r;
  assert.deepEqual([Array.from(marked.seams), marked.probe, marked.rows[0].pk, marked.rows[0].windowDiff, marked.rows[0].pkPenalties, marked.rows[0].windowDiffPenalties], [[7, 14, 15, 23], 3, "6/29", "8/29", 6, 8], "two turns in one probe: WindowDiff does not count what Pk lets pass");
  assert.deepEqual([view.sumSays(r, "liberal"), view.sumSays(marked, "liberal"), view.sumSays(marked, "quarter")], ["4 cuts · Pk 0.179 · WindowDiff 0.179", "4 cuts · Pk 0.207 · WindowDiff 0.276", "3 cuts · Pk 0.172 · WindowDiff 0.241"], "the run in a line is not its cuts and its two measures, each its own");
  assert.deepEqual([view.stripSays(r, "liberal"), view.stripSays(marked, "quarter")], [
    "The text end to end, 637 words. fastwsp cuts it into 5 stretches, after words 140, 320, 460 and 620. Its paragraphs begin nearest the gaps after words 160, 320 and 480.",
    "The text end to end, 637 words. fastwsp cuts it into 4 stretches, after words 140, 320 and 460. You say it turns after words 160, 300, 320 and 480.",
  ], "the strip is not read aloud as it is drawn");
  const cells = (html, id, facts) => [...html.split("\n").find((l) => l.startsWith(facts ? `<tr class="pg-facts" data-cut="${id}"` : `<tr data-cut="${id}"`)).matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
  assert.deepEqual([cells(view.rowsHtml(r, "liberal"), "every"), cells(view.rowsHtml(marked, "liberal"), "liberal"), cells(view.rowsHtml(marked, "liberal"), "liberal", true), cells(view.rowsHtml(marked, "liberal"), "none")],
    [["a cut at every gap", "31", "0.571 4/7", "1.000"], ["liberal", "4", "0.207 6/29", "0.276 8/29"], ["Pk 0.207 6/29, WindowDiff 0.276 8/29"], ["no cut at all", "0", "0.345 10/29", "0.345 10/29"]], "a row of the table is not its cuts, then Pk, then WindowDiff");
  const answered = view.answerHtml(W, marked, "liberal", undefined).split("\n");
  assert.deepEqual([answered[0], answered[2], answered[3], answered[4]], [
    '<p class="pg-said">fastwsp cuts the text into <b>5 stretches</b>, at 4 of its 31 gaps: after words 140, 320, 460 and 620.</p>',
    '<p class="pg-proof">You say it turns after words 160, 300, 320 and 480. Against your turns, by a probe of 3 sequences: <b>Pk 0.207</b> (6/29) and <b>WindowDiff 0.276</b> (8/29), each the share of 29 probes that the cuts get wrong: 0 is every probe right.</p>',
    '<p class="pg-proof">For scale, cutting nowhere scores Pk 0.345 and WindowDiff 0.345; cutting at every gap, 0.655 and 1.000.</p>',
    '<p class="pg-again">Counting it again in whole numbers…</p>',
  ], "the answer is not the run, in the words the page gives it");
  // the second count as it is written: all of it holding, a part of it not, and a count that could not run
  const verdict = (c) => view.answerHtml(W, r, "liberal", c).split("\n").at(-1);
  assert.ok(verdict({ ok: true, ...TURNS_HOLDS }).startsWith('<p class="pg-again ok">') && !verdict({ ok: true, ...TURNS_HOLDS }).includes("✗") && (verdict({ ok: true, ...TURNS_HOLDS }).match(/✓/g) || []).length === 4, "a second count that holds is not said to");
  for (const part of Object.keys(TURNS_HOLDS)) {
    const v = verdict({ ok: true, ...TURNS_HOLDS, [part]: false });
    assert.ok(v.startsWith('<p class="pg-again no">') && (v.match(/✗/g) || []).length === 1 && (v.match(/✓/g) || []).length === 3, `a second count whose ${part} do not hold is said to hold`);
  }
  assert.ok(verdict({ ok: true, ...TURNS_HOLDS, depths: false }).includes('<span class="pg-not">✗ the smoothing and every depth</span>'), "the part of the second count that failed is not the one marked");
  assert.equal(verdict({ ok: false, why: "a < b" }), '<p class="pg-again no">The second count could not run: a &lt; b.</p>');
  // the cuts scored again against other turns are the run whole on those turns, and take the measures' steps alone
  const part = { n: r.n, w: r.w, units: r.units, starts: r.starts, cuts: r.cuts };
  for (const given of [[100, 300], [155], [], [1, 636], [10, 20, 30], [322, 322, 482, 5000, -3, 2.5], null]) {
    const took = {}, what = `turns at ${JSON.stringify(given)}`;
    const scored = again(fw, part, given ? { turns: Array.from(turnsOf(given, r.n)) } : {}, (code, fn) => { took[code] = (took[code] || 0) + 1; return fn(); });
    const whole = (await turnsOn(text, given ? { turns: given } : {})).r, stood = { ...r, ...scored };
    assert.deepEqual(plain(stood), plain(whole), `${what}: the cuts scored again are not the run whole`);
    assert.deepEqual(check(W, stood), TURNS_HOLDS, `${what}: the cuts scored again do not hold against a second count`);
    assert.equal(stood.own, !!given, `${what}: whose turns they are is not said`);
    assert.deepEqual(Object.keys(took).filter((code) => !code.startsWith("STAT-")), [], `${what}: scoring again reads the text again`);
    if (!stood.seams.length) assert.deepEqual([stood.rows, stood.probe], [null, 0], `${what}: with no turn at a gap there is something scored`);
  }
  assert.deepEqual(score(fw, part, [322]).rows.map((x) => x.id), r.rows.map((x) => x.id));
  // what the page shows of a gap: its two blocks, cut short at the text's ends, and the terms of each side
  assert.deepEqual([blocksOf(r, 6), blocksOf(r, 0), blocksOf(r, r.units - 2)], [{ left: [20, 140], right: [140, 260] }, { left: [0, 20], right: [20, 140] }, { left: [(r.units - 1 - r.k) * r.w, (r.units - 1) * r.w], right: [(r.units - 1) * r.w, r.n] }]);
  const sides = sidesOf(W, r, 6), inBlock = ([a, b]) => new Set(Array.from(W.term.slice(a, b)).filter((t) => t >= 0)), L = inBlock([20, 140]), R = inBlock([140, 260]);
  assert.deepEqual([new Set(sides.both), new Set(sides.before), new Set(sides.after)], [new Set([...L].filter((t) => R.has(t))), new Set([...L].filter((t) => !R.has(t))), new Set([...R].filter((t) => !L.has(t)))], "a gap's two sides are not the terms of its two blocks");
  assert.deepEqual(sides.before.slice(0, 2).map((t) => W.terms[t]), ["dough", "flour"]);
  assert.deepEqual([Array.from(stretches(5, [1, 3])), Array.from(stretches(3, []))], [[0, 0, 1, 1, 2], [0, 0, 0]], "a sequence is not in the stretch its cuts put it in");
  const sp = spread(W, r, cutsOf(r, "liberal")), by = (name) => sp[W.terms.indexOf(name)];
  assert.deepEqual([by("moon"), by("dough"), by("two"), sp.length, Math.max(...sp) <= 5], [1, 1, 4, W.terms.length, true], "a word's stretches are not counted");
  assert.deepEqual(tokens(W).slice(0, 4), Array.from(W.term.slice(0, 4), (t) => (t < 0 ? null : t)));
  // edges: a text of one sequence has no gap; one paragraph has no turn to score against; a text that never turns is not cut
  const one = await turnsOn("Bread.");
  assert.deepEqual([one.r.units, one.r.scores.length, one.r.cuts.map((c) => c.boundaries.length), one.r.rows, check(one.W, one.r)], [1, 0, [0, 0, 0], null, TURNS_HOLDS]);
  assert.match(view.answerHtml(one.W, one.r, "liberal", undefined), /^<p class="pg-said">The text is 1 word: one sequence of 20 at most, with no gap to cut at\./);
  assert.deepEqual([view.sumSays(one.r, "liberal"), view.stripSays(one.r, "liberal")], ["too short to cut", "The text is one sequence: too short to cut."]);
  const flat = await turnsOn(Array.from({ length: 30 }, (_, i) => `The moon pulls the sea and the tide follows the moon, turn ${i % 3}.`).join(" "));
  assert.deepEqual([flat.r.starts.length, flat.r.seams.length, flat.r.rows, flat.r.probe, check(flat.W, flat.r)], [0, 0, null, 0, TURNS_HOLDS], "a text of one paragraph is scored against something");
  assert.ok(view.answerHtml(flat.W, flat.r, "liberal", undefined).includes("The text is one paragraph, so there is nothing to hold the cuts against.") && view.rowsHtml(flat.r, "liberal").includes("There is no turn to hold the cuts against."));
  assert.equal(view.sumSays(flat.r, "quarter"), `${cutsOf(flat.r, "quarter").length} cuts · no turn to score them against`.replace(/^1 cuts/, "1 cut"));
  const same = await turnsOn(`${Array.from({ length: 40 }, () => "Bread bread bread bread bread.").join(" ")}\n\n${Array.from({ length: 40 }, () => "Bread bread bread bread bread.").join(" ")}`);
  assert.deepEqual([same.r.cuts.map((c) => c.boundaries.length), Array.from(same.r.seams), same.r.rows.map((x) => x.pk), check(same.W, same.r)], [[0, 0, 0], [9], ["1/3", "1/3", "1/3", "1/3", "2/3"], TURNS_HOLDS], "a text of one word is cut, or its one turn is not scored");
  assert.match(view.answerHtml(same.W, same.r, "liberal", undefined), /fastwsp cuts the text <b>nowhere<\/b>: none of its 19 gaps is a valley deep enough\./);
  const many = await turnsOn(Array.from({ length: 60 }, (_, i) => `Paragraph ${i} speaks of thing${i} and thing${i} alone, thing${i} again.`).join("\n\n"));
  assert.deepEqual([many.r.seams.length, many.r.probe, many.r.rows[4].pk, check(many.W, many.r)], [many.r.units - 1, 1, "0", TURNS_HOLDS], "a text that turns at every gap does not score a cut at every gap as right");
  // a wrong result is caught, each kind by its own count
  const bad = (change, verdict, what, from = r) => { const g = structuredClone(from); change(g); assert.equal(check(W, g)[verdict], false, `${what} is not caught`); };
  bad((g) => { g.scores[3]++; }, "scores", "a score one too high");
  bad((g) => { g.scores[9]--; }, "scores", "a score one too low");
  bad((g) => { g.scores = g.scores.slice(1); }, "scores", "a score left out");
  bad((g) => { g.units++; }, "scores", "a sequence too many");
  bad((g) => { g.k = 3; }, "scores", "another block size than the scores were made with");
  bad((g) => { g.smoothed[2] = g.smoothed[3]; }, "depths", "a smoothed score moved");
  bad((g) => { g.depths[6] = "1"; }, "depths", "a wrong depth");
  bad((g) => { g.depths.pop(); }, "depths", "a depth left out");
  bad((g) => { g.cuts[0].boundaries = g.cuts[0].boundaries.slice(1); }, "cuts", "a cut left out");
  bad((g) => { g.cuts[2].boundaries = Uint32Array.from([...g.cuts[2].boundaries, 30]); }, "cuts", "a cut the fixed cutoff does not make");
  bad((g) => { g.cuts[1].boundaries[0]++; }, "cuts", "a cut moved by a gap");
  bad((g) => { [g.cuts[0], g.cuts[2]] = [g.cuts[2], g.cuts[0]]; }, "cuts", "two cutoffs' cuts changed about");
  bad((g) => { g.seams[0]--; }, "probes", "a turn taken at another gap");
  bad((g) => { g.starts[1]++; }, "probes", "a paragraph said to begin a word later");
  bad((g) => { g.own = true; g.turns = g.turns.slice(1); }, "probes", "turns that are not the ones the gaps are of");
  bad((g) => { g.probe++; }, "probes", "a probe a sequence too long");
  bad((g) => { g.rows[0].pkPenalties++; }, "probes", "a penalty too many");
  bad((g) => { g.rows[0].pk = "3/14"; }, "probes", "another Pk than the probes give");
  bad((g) => { g.rows[4].windowDiff = "27/28"; }, "probes", "another WindowDiff than the probes give");
  bad((g) => { g.rows[3].cuts = 1; }, "probes", "a cut where none is made");
  bad((g) => { g.rows.pop(); }, "probes", "a row left out");
  bad((g) => { g.rows = null; g.probe = 0; }, "probes", "no score where there are turns to score against");
  // what is written is escaped: a text's own marks are words, never markup
  const evil = await turnsOn(`The <img src=x onerror=alert(1)> tide & the "moon" rise. A <b>bold</b> moon sets over the <i>sea</i> again and again, night on night, as the tide comes in.\n\nBread is flour & water, "salt" and <script>yeast</script>, kneaded and left to rise by the fire for a night and a day.`, { w: 10, k: 3 });
  const term = evil.W.terms.indexOf("tide");
  for (const out of [view.textHtml(evil.W, evil.r, view.marksOf(evil.r, "liberal"))[0], view.stripHtml(evil.W, evil.r, "liberal", [term]), view.rowsHtml(evil.r, "liberal"), view.answerHtml(evil.W, evil.r, "liberal", { ok: false, why: "<i>x</i>" })]) {
    assert.doesNotMatch(out, /<img|<b>bold|<i>|<script|onerror=alert\(1\)>/, "a text's markup is written into the page as markup");
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|small|sup|tr|td|button|div|svg|rect|line)\b/, `the play writes a ${tag}`);
  }
  const kept = view.textHtml(evil.W, evil.r)[0];
  assert.equal(decode(kept.replace(/<[^>]+>/g, "")), evil.W.sentences.join(" "), "a text's own marks are not kept as its words");
  assert.ok(kept.includes("The &lt;") && kept.includes("&amp; the &quot;"), "a text's own marks are not written as its words");
  // a long text is drawn as far as the page draws one, its gaps with it; the strip and the answer cover all of it
  const long = await turnsOn(Array.from({ length: 2400 }, (_, i) => `The river${i % 7} turns mill${i % 11} and wheel${i % 13} today${i % 400 ? "." : ".\n\n"}`).join(" "));
  const [drawnText, said, gaps] = view.textHtml(long.W, long.r);
  assert.deepEqual([check(long.W, long.r), long.W.sentences.length > SHOWN.sentences, gaps < long.r.units - 1, gaps > 0], [TURNS_HOLDS, true, true, true]);
  assert.match(said, /^The first [\d,]+ of the text's [\d,]+ words are drawn; the play cuts and scores them all\.$/);
  assert.equal((drawnText.match(/<span class="tg"/g) || []).length, gaps, "a long text's gaps are not marked as far as it is drawn");
  assert.ok(view.stripHtml(long.W, long.r, "liberal").split("\n")[0].match(/<line class="ts-c"/g).length >= 1 && view.answerHtml(long.W, long.r, "liberal", undefined).includes(`The text is ${long.r.n.toLocaleString("en-GB")} words`));
});

// /play/weigh/, the fifth play, in the same frame: reached from the other plays and from the sitemap and llms.txt;
// its dials, its margins, its box for a sentence and its steps as its modules have them; and the run it opens with,
// written into the page when the site was built, held against the play run here.
const WEIGH_STEPS = ["LEX-SPLIT", "LEX-PORTER", "SEED-STREAMS", "DATA-NAIVE-BAYES", "TEXT-GRAMMAR", "NET-FORWARD", "NET-REJECT-OPTION", "STAT-SELECTIVE"];
const WEIGH_HOLDS = { parts: true, weights: true, held: true, score: true, view: true };
const WEIGH_SAY = "The baker watched the tide rise over the old stone wall";
async function weighOn(text, opts = {}, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const weigh = await import("../src/play/weigh.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const o = { ...weigh.DEFAULTS, ...opts }, W = readWords(fw, rules, text, step, weigh.asks(o));
  return { fw, weigh, W, r: weigh.run(fw, W, weigh.settle(W, o), step) };
}
test("Weigh the words is a page of its own in the playground's frame: its dials, its margins, its box for a sentence, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/weigh/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/weigh-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { weigh, W, r } = await weighOn(PIECES.join("\n\n"));
  const { PARTS, DEALS, MARGINS, DEFAULTS, FOLDS, SAY_MOST, TOLD_MOST } = weigh, margin = DEFAULTS.margin;
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Weigh the words out");
  assert.ok(read("dist/llms.txt").includes(`- [Weigh the words](${SITE.url}${path}): the playground's fifth play`), "llms.txt leaves Weigh the words out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Weigh the words's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Weigh the words</span></li></ol></nav>'), "Weigh the words's breadcrumb is not FastWSP, Play, Weigh the words");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <strong aria-current="page">Weigh the words</strong> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Weigh the words does not lead back to the other plays");
  for (const other of ["/play/", "/play/find/", "/play/guess/", "/play/turns/"]) assert.ok(html[other].includes(`<a href="${path}">Weigh the words</a>`), `${other} does not lead to Weigh the words`);
  assert.match(h, /<h1>Weigh the words<\/h1>/);
  // the dials offer what the play takes, set at its defaults; the margins, the box, the button and the views are those its script looks for
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-parts"), PARTS.map((x) => ({ value: String(x), on: x === DEFAULTS.parts })), "the parts' dial is not the play's");
  assert.deepEqual(options("pg-deal"), Array.from({ length: DEALS }, (_, i) => ({ value: String(i + 1), on: i + 1 === DEFAULTS.deal })), "the deal's dial is not the play's deals");
  assert.ok(h.includes(`<span class="pg-seg pg-cuts" id="pg-margin" role="radiogroup" aria-labelledby="pg-margin-h">${MARGINS.map((m) => `<button type="button" role="radio" data-margin="${m.id}" aria-checked="${m.id === margin}" title="${esc(m.says)}">${esc(m.name)}</button>`).join("")}</span>`), "the margins offered are not the play's, the default one chosen");
  assert.ok(h.includes(`<input type="search" id="pg-say" class="pg-ask" placeholder="Type a sentence, or press words" maxlength="${SAY_MOST}" autocomplete="off" spellcheck="false" enterkeyhint="go">`), "the box for a sentence does not take as much as the play reads");
  assert.ok(h.includes('<button type="button" class="pg-btn" id="pg-go">Weigh it</button>'), "the page has no Weigh it button as its script takes it");
  // the two places the arrow keys work in can be reached by the keyboard in any browser, scrolling or not
  for (const id of ["pg-view-scale", "pg-view-text"]) assert.match(h, new RegExp(`<div class="pg-view [a-z -]+" id="${id}" tabindex="0" role="group" aria-label="[^"]+"`), `#${id} cannot take the keys`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)"><span class="pg-the">the <\/span>([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["scale", "true", "scale"], ["text", "false", "text"], ["weights", "false", "weights"], ["score", "false", "score"]], "the views are not the scale, the text, the weights and the score");
  assert.match(read("src/play/play.css"), /@media \(max-width: 360px\) \{ \.pg-the \{ display: none; \} \}/, "on the narrowest screens the four views are not named without their article");
  const script = read("src/play/weigh-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // the run the page opens with is the play run here, written by what the page writes it with
  const c = weigh.check(W, r);
  assert.deepEqual(c, WEIGH_HOLDS, "the run the page opens with does not hold against a second count");
  assert.deepEqual([r.asked, r.k, r.deal, r.view.s, r.rows.map((x) => x.id)], [DEFAULTS.parts, 4, DEFAULTS.deal, 0, MARGINS.map((m) => m.id)], "the page's first run is not the default one, its first sentence on the scale");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.ok(h.includes(`<p class="pg-h pg-title" id="pg-title">On the scale <b id="pg-what">sentence 1</b></p>`), "the page does not name the sentence on its scale");
  assert.ok(h.includes(`<div id="pg-scale" role="group" aria-label="${esc(view.scaleSays(W, r, r.view, margin))}">\n${view.scaleHtml(W, r, r.view, margin)}\n      </div>`), "the scale in the page is not the play's");
  const [text, drawn, sentences] = view.textHtml(W, r, margin, r.view.s);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, part by part, is not the play's");
  assert.deepEqual([drawn, sentences], ["", r.n], "the text built in is not drawn whole");
  assert.equal(part(/<tbody id="pg-weights">([\s\S]*?)<\/tbody>/, "weights"), view.weightsHtml(W, r), "the weights' table in the page is not the play's");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "score table"), view.rowsHtml(r, margin), "the score's table in the page is not the play's");
  assert.equal(part(/<table class="wc" id="pg-grid" aria-labelledby="pg-grid-cap">([\s\S]*?)<\/table>/, "grid"), view.gridHtml(W, r, margin), "the grid of the answers in the page is not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-grid-cap">${view.gridSays(r, margin)}</p>`), "the grid in the page is not said to be under the margin shown");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, margin, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r, margin))}</span>`), "the page does not say how the test went");
  // the text itself, word for word: a part a section, a sentence a span, and the one the test has wrong marked
  const spans = [...text.matchAll(/<span class="ws([a-z ]*)" data-s="(\d+)"(?: data-says="([^"]*)")?>([\s\S]*?)<\/span>/g)];
  assert.deepEqual(spans.map((m) => +m[2]), Array.from({ length: r.n }, (_, s) => s), "the sentences are not in the text's order");
  assert.deepEqual(spans.map((m) => decode(m[4])), W.sentences, "the text in the page is not its sentences, word for word");
  assert.deepEqual(spans.filter((m) => m[1].trim()).map((m) => [+m[2], m[1].trim(), m[3] ?? null]), [[0, "on", null], [19, "no", "→ part 2"]], "the sentence on the scale and the one the test has wrong are not marked so");
  assert.deepEqual([...text.matchAll(/<section class="wp" data-c="(\d)"><p class="wp-h"><b>Part (\d)<\/b> <span>sentences (\d+) to (\d+) · (\d+) words counted<\/span><\/p>/g)].map((m) => m.slice(1).map(Number)), [[0, 1, 1, 9, 75], [1, 2, 10, 18, 85], [2, 3, 19, 26, 74], [3, 4, 27, 34, 73]], "the parts are not the text's four paragraphs, each with its sentences and words");
  // the scale: a row a word of the sentence, a line a part, the first sentence's words as the text writes them
  const scale = view.scaleHtml(W, r, r.view, margin);
  assert.deepEqual([...scale.matchAll(/<li class="wg-w([a-z ]*)" data-i="(\d+)"(?: data-t="(\d+)")?>([^<]*)<\/li>/g)].map((m) => [m[4], m[1].trim()]),
    [["no word yet", "base"], ["To", "nt"], ["bake", ""], ["a", "nt"], ["loaf", ""], ["of", "nt"], ["bread", ""], ["you", "nt"], ["need", ""], ["flour", ""], ["water", ""], ["salt", ""], ["and", "nt"], ["yeast", ""]], "the scale's rows are not the first sentence's words");
  assert.deepEqual([(scale.match(/<polyline class="wl/g) || []).length, (scale.match(/<polyline class="wl lead own"/g) || []).length, (scale.match(/<polyline class="wl next"/g) || []).length, (scale.match(/<rect class="wr/g) || []).length, /class="wm"/.test(scale)], [4, 1, 1, 14, false], "the scale has not a line a part and a row a word, or draws a margin under any lead");
  assert.ok(scale.includes(`<p class="pg-cap wg-ends">At the end <b>part 1</b> (its own) leads; part 2 is 9.31 bits behind, part 3 9.95, part 4 10.51.</p>`), "the scale does not say where the first sentence ends");
  // what the prose says of this run is this run
  const row = (x, id) => x.rows.find((y) => y.id === id), many = (await weighOn(PIECES.join("\n\n"), { parts: PARTS.at(-1) })).r;
  assert.deepEqual([row(r, "any"), row(r, "one"), row(many, "any").wrong, many.by], [{ id: "any", right: 33, wrong: 1, asked: 0, coverage: "1", risk: "1/34" }, { id: "one", right: 32, wrong: 0, asked: 2, coverage: "16/17", risk: "0" }, 17, "sentences"], "the first run is no longer what the page's words say");
  assert.ok(h.includes("On the text built in, any lead answers all 34 sentences and gets one wrong. Asking for 1 bit, two go unanswered and none of the answers is wrong: fewer wrong answers are paid for in fewer answers. Divide the text into eight parts and the cuts fall inside its paragraphs. Two halves of one subject use the same words, and 17 of the 34 answers are wrong."), "the test the page's words give is not the run's");
  const stones = W.shown.indexOf("stones"), T = r.terms;
  assert.deepEqual([weigh.telling(W, r, 1), weigh.countsOf(W, r, [stones]), r.tokens[3], T], [[stones], [[0, 0, 0, 8]], 73, 173]);
  const exact = (a, b) => Math.log2(a / b) * 2 ** 16, near = (units, a, b) => units <= exact(a, b) && units > exact(a, b) - 2;
  assert.ok(near(r.weights[3 * T + stones], 9, 246) && near(r.weights[2 * T + stones], 1, 247), "the weights the page works by hand are not the logarithms it says, each within two units below");
  assert.ok(h.includes("stones stands eight times in part 4 and nowhere else. Its weight towards part 4 is the logarithm of 9 over 246, −4.77 bits; towards part 3, of 1 over 247, −7.95 bits. The difference, 3.18 bits, is what the word is worth to part 4: one reading of it makes part 4 about 9.0 times likelier against the next part than it was."), "the weight the page works by hand is not the run's");
  assert.ok(h.includes(`type one that belongs to no part: <a href="/play/weigh/?say=${WEIGH_SAY.replace(/ /g, "+")}">${WEIGH_SAY}</a>. There the tide has part 2 ahead by 3.11 bits, until the stone wall carries the sentence to part 4.`), "the sentence the page offers is not weighed as it says");
  assert.ok(h.includes(`dealt into ${["", "", "", "", "", "five"][FOLDS]} hands, and each hand is weighed by a network counted on the other four`) && h.includes(`whole number of 2<sup>−${r.f}</sup> bits`) && h.includes("more than 2<i>n</i> + 1 units"), "the page does not say how the test is dealt, how a weight is held, or what any lead asks");
  assert.ok(h.includes(`up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`its first ${SHOWN.sentences} sentences`) && h.includes(`its ${SHOWN.terms} commonest terms`) && h.includes(`a sentence's first ${view.ROWS_MOST} words`), "the page does not say how much of a long text it takes and shows");
  assert.equal((view.weightsHtml(W, r).match(/<tr data-t=/g) || []).length, TOLD_MOST, "the weights' table does not hold as many words as the play shows");
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, WEIGH_STEPS, "Weigh the words");
});

test("Weigh the words, on the text built in: every dial and every deal counted again without the library, the deal and the logarithm against the library's, the margins by hand, a sentence typed, its edges, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/weigh-view.js");
  const { plainDraw } = await import("../src/play/stream.js");
  const { SHOWN } = await import("../src/play/words.js");
  const TEXT = PIECES.join("\n\n"), base = await weighOn(TEXT), { fw, weigh, W, r } = base;
  const { PARTS, DEALS, MARGINS, FOLDS, STREAM, F, check, partsOf, parted, dealt, answer, lead, marginOf, doc, partOf, netOf, sums, log2Fixed } = weigh;
  // every dial and every deal: the play holds against the plain count, and the steps it takes are its own
  for (const parts of PARTS) for (let deal = 1; deal <= DEALS; deal++) {
    const codes = [], x = await weighOn(TEXT, { parts, deal }, (code, fn) => { codes.push(code); return fn(); });
    assert.deepEqual(check(x.W, x.r), WEIGH_HOLDS, `${parts} parts, deal ${deal}: the play does not hold against a second count`);
    assert.deepEqual([...new Set(codes)].filter((c) => c !== "read"), WEIGH_STEPS, `${parts} parts, deal ${deal}: the steps taken are not the play's, in the order the page lists them`);
    assert.deepEqual([codes.filter((c) => c === "DATA-NAIVE-BAYES").length, codes.filter((c) => c === "STAT-SELECTIVE").length, codes.filter((c) => c === "NET-REJECT-OPTION").length], [1, MARGINS.length, MARGINS.length]);
  }
  // the default run, as it is: the parts, the deal, the counts, and the test under each margin
  assert.deepEqual([Array.from(r.starts), r.by, r.documents, r.tokens, r.n, r.terms, Array.from(r.hand).join("")], [[0, 9, 18, 26], "paragraphs", [9, 9, 8, 8], [75, 85, 74, 73], 34, 173, "4022313101103242302420301110142032"]);
  assert.deepEqual(r.rows, [
    { id: "any", right: 33, wrong: 1, asked: 0, coverage: "1", risk: "1/34" }, { id: "one", right: 32, wrong: 0, asked: 2, coverage: "16/17", risk: "0" },
    { id: "two", right: 31, wrong: 0, asked: 3, coverage: "31/34", risk: "0" }, { id: "four", right: 23, wrong: 0, asked: 11, coverage: "23/34", risk: "0" },
  ]);
  // the deal: the library's draws are the plain ones; each part's sentences go round the hands in the order of their draws
  const seed = new fw.ground.seed.Seed(1);
  for (let i = 0; i < 40; i++) assert.equal(BigInt.asUintN(64, seed.draw(STREAM, i)), plainDraw(1, STREAM, i), `draw ${i} of the deal's stream is not the plain one`);
  seed.free?.();
  assert.deepEqual(Array.from(dealt([0, 3], 5, (i) => [5n, 1n, 3n, 2n, 2n][i])), [2, 0, 1, 0, 1], "a part's sentences are not dealt in the order of their draws, the earlier first where two draw alike");
  assert.deepEqual(Array.from(dealt([0], 7, (i) => BigInt(i))), [0, 1, 2, 3, 4, 0, 1], "more sentences than hands do not go round again");
  for (let deal = 1; deal <= DEALS; deal++) {
    const x = (await weighOn(TEXT, { deal })).r, of = Array.from({ length: x.k }, () => new Array(FOLDS).fill(0));
    x.hand.forEach((h, s) => { of[parted(x.starts, x.n)[s]][h]++; });
    of.forEach((row, c) => assert.ok(row.every((n) => n === Math.floor(x.documents[c] / FOLDS) || n === Math.ceil(x.documents[c] / FOLDS)), `deal ${deal}: part ${c + 1} is not dealt evenly: ${row}`));
  }
  assert.notDeepEqual(Array.from((await weighOn(TEXT, { deal: 2 })).r.hand), Array.from(r.hand), "another deal deals the same hands");
  // the logarithm: within two units under the true one, exact at the powers of two, and as the library's own weights
  assert.deepEqual([log2Fixed(1, 2), log2Fixed(8, 1), log2Fixed(1, 1), log2Fixed(3, 1), log2Fixed(1, 3)], [-65536, 196608, 0, 103872, -103873]);
  for (const [a, b] of [[1, 173], [9, 258], [7, 3], [1000001, 999983], [1, 4294967296], [123456789, 2], [5, 5]]) {
    const exact = Math.log2(a / b) * 2 ** F, got = log2Fixed(a, b);
    assert.ok(got <= exact + 1e-6 && got > exact - 2, `the logarithm of ${a}/${b} is ${got}, not within two units under ${exact}`);
  }
  const T = r.terms, tides = W.shown.indexOf("tides");
  assert.deepEqual([r.weights[1 * T + tides], Array.from(r.bias)], [log2Fixed(9, 173 + 85), [9, 9, 8, 8].map((d) => log2Fixed(d, 34))], "a weight is not the logarithm of one more than the word's count over the part's words and the vocabulary, or a bias not that of the part's share");
  // the parts: at paragraph breaks nearest the even places, else even places; two sentences a part at least
  const shape = (n, paragraphs) => ({ sentences: new Array(n), paragraphs });
  const cut = (n, paragraphs, asked) => { const p = partsOf(shape(n, paragraphs), asked); return [p.k, p.by, Array.from(p.starts)]; };
  assert.deepEqual([cut(34, [9, 9, 8, 8], 2), cut(34, [9, 9, 8, 8], 3), cut(34, [9, 9, 8, 8], 4), cut(34, [9, 9, 8, 8], 6)], [[2, "paragraphs", [0, 18]], [3, "paragraphs", [0, 9, 26]], [4, "paragraphs", [0, 9, 18, 26]], [6, "sentences", [0, 6, 11, 17, 23, 28]]]);
  assert.deepEqual([cut(34, [34], 4), cut(10, [1, 9], 2), cut(3, [3], 4), cut(4, [2, 2], 8), cut(5, [1, 1, 1, 1, 1], 4), cut(0, [], 4)], [[4, "sentences", [0, 9, 17, 26]], [2, "sentences", [0, 5]], [0, "none", []], [2, "paragraphs", [0, 2]], [2, "paragraphs", [0, 3]], [0, "none", []]]);
  // an even place as far from the break before it as from the one after: the earlier break is taken
  assert.deepEqual([cut(8, [3, 2, 3], 2), cut(8, [2, 4, 2], 2)], [[2, "paragraphs", [0, 3]], [2, "paragraphs", [0, 2]]]);
  assert.deepEqual(Array.from(parted([0, 2, 5], 7)), [0, 0, 1, 1, 1, 2, 2]);
  // an answer: the largest, where it leads every other by more than the margin; a tie is none
  assert.deepEqual([answer([10, 7, 3], 0, 3, 2), answer([10, 7, 3], 0, 3, 3), answer([7, 10, 10], 0, 3, 0), answer([0, 0, 5, 9, 2], 2, 3, 3), lead([4, 9, 6], 0, 3), lead([5, 5], 0, 2)], [0, -1, -1, 1, { best: 1, by: 3 }, { best: 0, by: 0 }]);
  assert.deepEqual([marginOf("any", 5), marginOf("one", 5), marginOf("two", 0), marginOf("four", 3), marginOf("one", 40000), marginOf("no such", 2)], [11, 65536, 131072, 262144, 80001, 5], "a margin is not its bits, and never less than the rounding could make");
  // every sentence's scores are its words' weights in the network counted without its hand, added to that network's bias
  for (const s of [0, 19, 33]) {
    const net = netOf(r, s), own = Array.from({ length: r.k }, (_, c) => doc(W, s).reduce((a, t) => a + net.weights[net.at + c * T + t], net.bias[c]));
    assert.deepEqual(Array.from(r.held.subarray(s * r.k, (s + 1) * r.k)), own, `sentence ${s + 1}: its scores are not its words' weights added`);
    assert.deepEqual(sums(r, doc(W, s), s).at(-1), own);
    const v = weigh.again(fw, partOf(r, doc(W, s), s), {}).view;
    assert.deepEqual([v.s, v.out.map(Number), v.tokens, check(W, { ...r, view: v })], [s, own, doc(W, s).length, WEIGH_HOLDS], `sentence ${s + 1} weighed again is not what the test gave it`);
  }
  assert.notDeepEqual(Array.from(netOf(r, 0).weights.subarray(netOf(r, 0).at, netOf(r, 0).at + r.k * T)), Array.from(r.weights), "the network a sentence of the text meets is the one that counted it");
  // the one the test has wrong: sentence 20, of part 3, given to part 2 by 0.68 bits, and not answered under a bit
  const v20 = weigh.again(fw, partOf(r, doc(W, 19), 19), {}).view, e20 = view.endOf(r, v20, "any");
  assert.deepEqual([v20.decided, e20.best, e20.next, e20.own, (e20.by / 2 ** F).toFixed(2), W.sentences[19]], [[1, -1, -1, -1], 1, 3, 2, "0.68", "The queen lays the eggs, up to two thousand a day in summer."]);
  assert.equal(view.sentenceSays(W, r, 19, "any").join(""), view.viewSays({ ...r, view: v20 }, v20, "any"), "what the test says of a sentence is not what its weighing says");
  assert.equal(view.sentenceSays(W, r, 19, "one").join(""), "Sentence 20 is of part 3. The network counted without it has part 2 ahead of part 4 by 0.68 bits, not the 1 bit asked for: no answer.");
  // a sentence typed: read as the text is, weighed by the network counted on the whole text
  const said = await weighOn(TEXT, { say: WEIGH_SAY }), sv = said.r.view, term = (w) => W.shown.indexOf(w);
  assert.deepEqual(sv.words, [["the", -1], ["baker", -2], ["watched", -2], ["the", -1], ["tide", term("tides")], ["rise", term("rise")], ["over", -1], ["the", -1], ["old", -2], ["stone", term("stones")], ["wall", term("wall")]]);
  const typed = [term("tides"), term("rise"), term("stones"), term("wall")];
  assert.deepEqual([sv.s, sv.terms, sv.x, sv.tokens, sv.out.map(Number), sv.decided], [-1, typed, [1, 1, 1, 1], 4, Array.from({ length: 4 }, (_, c) => typed.reduce((a, t) => a + r.weights[c * T + t], r.bias[c])), [3, 3, -1, -1]]);
  assert.deepEqual([check(said.W, said.r), check(said.W, said.r, said.W.phrases[0]), check(said.W, { ...said.r, view: { ...sv, words: null } }).view], [WEIGH_HOLDS, WEIGH_HOLDS, false], "a sentence typed does not hold against the plain count, or holds with no sentence to hold it against");
  const twice = (await weighOn(TEXT, { say: "tide tide wall" })).r.view;
  assert.deepEqual([twice.terms, twice.x, twice.out.map(Number)], [[term("tides"), term("wall")], [2, 1], Array.from({ length: 4 }, (_, c) => r.bias[c] + 2 * r.weights[c * T + term("tides")] + r.weights[c * T + term("wall")])], "a word said twice does not weigh twice");
  const none = await weighOn(TEXT, { say: "xyzzy the of" });
  assert.deepEqual([none.r.view.terms, none.r.view.out.map(Number), none.r.view.decided, check(none.W, none.r)], [[], Array.from(r.bias), [-1, -1, -1, -1], WEIGH_HOLDS], "a sentence with no word of the text is not left to the parts' sizes, two of them level");
  assert.deepEqual([weigh.asks({ say: "  " }), weigh.asks({}), weigh.asks({ say: "x".repeat(500) })[0].length, weigh.settle(W, { parts: 5, deal: 99, pick: 400 }), weigh.settle(W, { parts: "8", deal: "3", pick: 33, say: "a wall" })], [[], [], weigh.SAY_MOST, { parts: 4, deal: 1, pick: 0, say: false }, { parts: 8, deal: 3, pick: 33, say: true }]);
  // what the views show is the run: the marks, the grid, the table, the scale
  const part = parted(r.starts, r.n);
  for (const { id } of MARGINS) {
    const to = view.verdicts(W, r, id), x = r.rows.find((y) => y.id === id), grid = view.gridOf(W, r, id);
    assert.deepEqual([to.filter((c, s) => c === part[s]).length, to.filter((c, s) => c >= 0 && c !== part[s]).length, to.filter((c) => c < 0).length], [x.right, x.wrong, x.asked], `${id}: what the text shows of the test is not what the library counted`);
    assert.deepEqual([grid.map((row) => row.reduce((a, b) => a + b, 0)), grid.reduce((a, row, c) => a + row[c], 0), grid.reduce((a, row) => a + row[r.k], 0)], [r.documents, x.right, x.asked], `${id}: the grid is not the test's answers, part by part`);
    const marks = [...view.textHtml(W, r, id)[0].matchAll(/<span class="ws( no| mute)" data-s="(\d+)" data-says="([^"]*)"/g)].map((m) => [+m[2], m[3]]);
    assert.deepEqual(marks, Array.from(to, (c, s) => [s, c === part[s] ? null : c < 0 ? "no answer" : `→ part ${c + 1}`]).filter((m) => m[1]), `${id}: the sentences marked in the text are not those the test has wrong or leaves`);
  }
  assert.deepEqual(view.gridOf(W, r, "any")[2], [0, 1, 7, 0, 0]);
  assert.deepEqual([view.sumSays(r, "one"), view.sumSays(r, "any")], ["32 of 34 sentences answered · 0 wrong", "34 of 34 sentences answered · 1 wrong"]);
  // the words that tell the parts apart best, the furthest lean first, each with how often it stands in each part
  const told = weigh.telling(W, r, 5);
  assert.deepEqual([told.map((t) => W.shown[t]), weigh.countsOf(W, r, told)], [["stones", "tides", "moon", "wall", "loaf"], [[0, 0, 0, 8], [0, 8, 0, 0], [0, 8, 0, 0], [0, 0, 0, 7], [6, 0, 0, 0]]]);
  assert.ok(view.weightsHtml(W, r).startsWith(`<tr data-t="${told[0]}"><td><button type="button" class="pg-pick" data-t="${told[0]}">stones</button></td><td>part 4</td><td class="n">3.18</td><td class="n pg-wide wt-of">0 · 0 · 0 · 8</td></tr>`), "the weights' table does not begin with the most telling word, its lean and its counts");
  // a sentence of the text on the scale: the part that leads, the next, and its own, each drawn as what it is
  const wrong = weigh.run(fw, W, weigh.settle(W, { ...weigh.DEFAULTS, pick: 19 }));
  assert.deepEqual([...view.scaleHtml(W, wrong, wrong.view, "any").matchAll(/<polyline class="([^"]*)" data-c="(\d+)"/g)].map((m) => [m[1], +m[2]]), [["wl", 0], ["wl own", 2], ["wl next", 3], ["wl lead", 1]]);
  const rows = view.rowsHtml(r, "one");
  assert.ok(rows.includes('<tr data-margin="one" class="hot"><td><button type="button" class="pg-pick" data-margin="one" aria-pressed="true">1 bit</button></td><td class="n">32 <small>of 34</small></td><td class="n pg-wide">32</td><td class="n pg-wide">0</td><td class="n pg-wide">0.000</td></tr>') && rows.includes('<tr class="pg-facts" data-margin="any"><td colspan="5">33 right, 1 wrong: risk 0.029 <small>1/34</small></td></tr>'), "the score's rows are not the test's");
  // the scale of the sentence typed: its words as rows, the lead changing hands, the margin's band only where it is wide enough to see
  const sc = view.scaleOf(said.W, said.r, sv);
  assert.deepEqual([sc.labels.map(([w]) => w), sc.steps.at(-1), sc.cut, sc.steps.map((row) => lead(row, 0, 4).best)], [["no word yet", "the", "baker", "watched", "the", "tide", "rise", "over", "the", "old", "stone", "wall"], sv.out.map(Number), false, [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 3]]);
  for (const row of sc.rel) assert.ok(Math.abs(row.reduce((a, b) => a + b, 0)) < 1e-9, "a row of the scale is not drawn against the mean of the parts");
  const bands = MARGINS.map(({ id }) => /<rect class="wm"/.test(view.scaleHtml(said.W, said.r, sv, id)));
  assert.deepEqual(bands, [false, true, true, true], "the margin's band is not drawn under a margin of a bit or more, or is drawn under any lead");
  const drawnScale = view.scaleHtml(said.W, said.r, sv, "two", 5);
  assert.deepEqual([(drawnScale.match(/<li class="wg-w[^"]* on"/g) || []).length, (drawnScale.match(/<rect class="wr on" data-i="5"/g) || []).length, (drawnScale.match(/class="wg-w un"/g) || []).length, (drawnScale.match(/class="wg-w nt"/g) || []).length, /<polyline class="wl[^"]*own/.test(drawnScale)], [1, 1, 3, 4, false]);
  assert.deepEqual([...drawnScale.matchAll(/<ol class="wg-pulls">([\s\S]*?)<\/ol>/g)].map((m) => [...m[1].matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((x) => x[1]))[0], ["the parts' sizes", "left out", "not in the text", "not in the text", "left out", "part 2 +2.33", "part 1 +0.80", "left out", "left out", "not in the text", "part 4 +2.40", "part 4 +2.27"]);
  assert.deepEqual([view.rowSays(said.W, said.r, sv, 0).join(""), view.rowSays(said.W, said.r, sv, 2).join(""), view.rowSays(said.W, said.r, sv, 1).join(""), view.rowSays(said.W, said.r, sv, 5).join(""), view.rowSays(said.W, said.r, sv, 99).join("")], [
    "Before any word, each part has its share of the text's sentences and nothing else: part 1 and part 2 stand level.",
    "“baker” is not a word of this text, so the network has no weight for it. It adds nothing, and part 1 and part 2 stand level.",
    "“the” is left out: the stop list holds it, or it is one character. It adds nothing, and part 1 and part 2 stand level.",
    "“tide” weighs most towards part 2: +2.33 bits against the mean of the parts (part 4 −0.77, part 3 −0.78, part 1 −0.78). After it part 2 leads part 1 by 3.11 bits.",
    "Press a word on the scale to see what it adds to each part.",
  ]);
  assert.equal(view.viewSays(said.r, sv, "two", (x) => `<b>${x}</b>`), "What you typed, weighed by the network counted on the whole text, has part 4 ahead of part 2 by 1.52 bits, not the 2 bits asked for: <b>no answer</b>.");
  assert.equal(view.viewSays(none.r, none.r.view, "any"), "What you typed, weighed by the network counted on the whole text, has part 1 and part 2 level: no answer.");
  const answerSaid = view.answerHtml(said.W, said.r, "any", { ok: true, ...WEIGH_HOLDS });
  assert.ok(answerSaid.includes('<p class="pg-said">What you typed, weighed by the network counted on the whole text, gives it to <b>part 4</b>, 1.52 bits ahead of part 2.</p>') && answerSaid.includes("Of its 11 words, 4 are words of this text (tides, rise, stones and wall); baker, watched and old are not in it and weigh nothing. Common words are left out."), "the answer does not say what a sentence typed came to and which of its words counted");
  // the second count, as the answer writes it: while it counts, where it could not run, and each part that fails
  assert.ok(view.answerHtml(W, r, "any", undefined).endsWith('<p class="pg-again">Counting it again in whole numbers…</p>'));
  assert.ok(view.answerHtml(W, r, "any", { ok: false, why: "its Worker <stopped>" }).endsWith('<p class="pg-again no">The second count could not run: its Worker &lt;stopped&gt;.</p>'));
  for (const k of Object.keys(WEIGH_HOLDS)) {
    const a = view.answerHtml(W, r, "any", { ok: true, ...WEIGH_HOLDS, [k]: false });
    assert.deepEqual([(a.match(/class="pg-not">✗/g) || []).length, (a.match(/class="pg-yes">✓/g) || []).length, a.includes('<p class="pg-again no">')], [1, 4, true], `a second count that fails on ${k} is not said to`);
  }
  // a wrong result is caught, each by the part of the count that covers it
  const copy = (x) => ({ ...x, starts: x.starts.slice(), hand: x.hand.slice(), documents: x.documents.slice(), tokens: x.tokens.slice(), weights: x.weights.slice(), bias: x.bias.slice(), heldWeights: x.heldWeights.slice(), heldBias: x.heldBias.slice(), held: x.held.slice(), rows: x.rows.map((y) => ({ ...y })), view: { ...x.view, out: x.view.out.slice(), decided: x.view.decided.slice(), terms: x.view.terms.slice(), x: x.view.x.slice() } });
  const faults = [
    ["parts", (x) => { x.starts[1] += 1; }], ["parts", (x) => { const h = x.hand[0]; x.hand[0] = x.hand[1]; x.hand[1] = h; }], ["parts", (x) => { x.tokens[2] += 1; }], ["parts", (x) => { x.documents[0] -= 1; }], ["parts", (x) => { x.by = "sentences"; }],
    ["weights", (x) => { x.weights[5] += 1; }], ["weights", (x) => { x.bias[3] -= 1; }], ["weights", (x) => { x.heldWeights[4 * x.k * x.terms + 7] += 1; }], ["weights", (x) => { x.heldBias[2] += 1; }],
    ["held", (x) => { x.held[19 * x.k + 1] += 1; }], ["held", (x) => { x.held[x.held.length - 1] -= 1; }],
    ["score", (x) => { x.rows[0].wrong += 1; }], ["score", (x) => { x.rows[1].coverage = "1"; }], ["score", (x) => { x.rows[2].risk = null; }], ["score", (x) => { x.rows[3].asked -= 1; }],
    ["view", (x) => { x.view.out[0] = String(Number(x.view.out[0]) + 1); }], ["view", (x) => { x.view.decided[1] = -1; }], ["view", (x) => { x.view.tokens += 1; }], ["view", (x) => { x.view.x[0] += 1; }], ["view", (x) => { x.view.s = 1; }],
  ];
  for (const [k, spoil] of faults) {
    const x = copy(r);
    spoil(x);
    assert.equal(check(W, x)[k], false, `a wrong result is not caught: ${spoil}`);
  }
  assert.deepEqual(check(W, copy(r)), WEIGH_HOLDS, "a copy of the run does not hold");
  // a text too short to divide: nothing to weigh, and said so; one just long enough has two parts
  const short = await weighOn("One sentence here. And a second one. A third to end.");
  assert.deepEqual([short.r.k, short.r.rows, short.r.view, check(short.W, short.r), view.sumSays(short.r, "any")], [0, null, null, WEIGH_HOLDS, "too short to divide"]);
  assert.ok(view.answerHtml(short.W, short.r, "any", { ok: true, ...WEIGH_HOLDS }).includes("The text is 3 sentences: too short to divide into parts.") && view.textHtml(short.W, short.r, "any")[0].startsWith('<p class="tx"><span class="ws" data-s="0">One sentence here.</span>') && view.rowsHtml(short.r, "any").includes("pg-norow") && view.weightsHtml(short.W, short.r).includes("pg-norow") && view.gridHtml(short.W, short.r, "any") === "");
  const four = await weighOn("The mill grinds grain. The mill wheel turns.\n\nThe forge burns charcoal. The forge fire glows.", { parts: 8 });
  assert.deepEqual([four.r.k, four.r.asked, Array.from(four.r.starts), check(four.W, four.r)], [2, 8, [0, 2], WEIGH_HOLDS]);
  assert.ok(view.answerHtml(four.W, four.r, "any", undefined).includes("divided into <b>2 parts</b>, not the 8 asked for: a part needs two sentences"));
  // a text's own marks are its words, never markup; a long sentence is drawn as far as the scale draws one
  const evil = await weighOn(`The <b>mill</b> grinds "grain" & more. The mill wheel turns <i>slowly</i>.\n\nThe forge burns <script>charcoal</script>. The forge fire glows & glows.`, { parts: 2 });
  for (const out of [view.textHtml(evil.W, evil.r, "any")[0], view.scaleHtml(evil.W, evil.r, evil.r.view, "any"), view.weightsHtml(evil.W, evil.r), view.answerHtml(evil.W, evil.r, "any", undefined)])
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|small|sup|tr|td|button|div|svg|rect|line|polyline|path|ol|li|section)\b/, `the play writes a ${tag}`);
  assert.deepEqual([...view.textHtml(evil.W, evil.r, "any")[0].matchAll(/<span class="ws[^"]*" data-s="\d+"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => decode(m[1])), evil.W.sentences, "a text's own marks are not kept as its words");
  const longSentence = `${Array.from({ length: 180 }, (_, i) => ["mill", "grinds", "grain", "slowly", "today", "river"][i % 6]).join(" ")}. The mill wheel turns.\n\nThe forge burns charcoal. The forge fire glows.`;
  const long = await weighOn(longSentence, { parts: 2 }), lsc = view.scaleOf(long.W, long.r, long.r.view);
  assert.deepEqual([lsc.cut, lsc.labels.length, lsc.labels.at(-1), lsc.steps.at(-1), check(long.W, long.r)], [true, view.ROWS_MOST + 2, ["and 120 more words", -4], long.r.view.out.map(Number), WEIGH_HOLDS]);
  assert.equal(view.rowSays(long.W, long.r, long.r.view, view.ROWS_MOST + 1)[0], "The rest of the sentence");
  // a long text is drawn as far as the page draws one, and the test covers all of it
  const topics = ["mill", "forge", "hive", "tide"], many = Array.from({ length: 900 }, (_, i) => `The ${topics[Math.floor(i / 225)]}${i % 5} and the ${topics[Math.floor(i / 225)]} wheel${i % 3} turn${i % 15 === 14 ? ".\n\n" : "."}`).join(" ");
  const big = await weighOn(many), [, bigNote, bigDrawn] = view.textHtml(big.W, big.r, "any");
  assert.deepEqual([big.r.n, big.r.k, big.r.by, check(big.W, big.r), bigDrawn, bigNote, big.r.rows[0].wrong], [900, 4, "paragraphs", WEIGH_HOLDS, SHOWN.sentences, "The first 400 of the text's 900 sentences are drawn; the play counts and weighs them all.", 0]);
});

// /play/learn/, the sixth play, in the same frame: reached from the other plays and from the sitemap and llms.txt;
// its dials, its stepper, its strip and its steps as its modules have them; and the run it opens with, written into
// the page when the site was built, held against the play run here.
const LEARN_STEPS = ["LEX-SPLIT", "LEX-PORTER", "SEED-STREAMS", "TEXT-GRAMMAR", "REPAIR-PERCEPTRON", "NET-FORWARD", "DATA-NAIVE-BAYES", "STAT-MCNEMAR"];
const LEARN_HOLDS = { parts: true, run: true, curve: true, held: true, score: true };
async function learnOn(text, opts = {}, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const learn = await import("../src/play/learn.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const o = { ...learn.DEFAULTS, ...opts }, W = readWords(fw, rules, text, step, learn.asks(o));
  return { fw, learn, W, r: learn.run(fw, W, learn.settle(W, o), step) };
}
test("Learn by mistakes is a page of its own in the playground's frame: its dials, its stepper, its strip, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/learn/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/learn-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const TEXT = PIECES.join("\n\n"), { learn, W, r } = await learnOn(TEXT);
  const { PARTS, ORDERS, PASSES, DEFAULTS, FOLDS, MOST } = learn, M = view.mistakesOf(r);
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Learn by mistakes out");
  assert.ok(read("dist/llms.txt").includes(`- [Learn by mistakes](${SITE.url}${path}): the playground's sixth play`), "llms.txt leaves Learn by mistakes out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Learn by mistakes's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Learn by mistakes</span></li></ol></nav>'), "Learn by mistakes's breadcrumb is not FastWSP, Play, Learn by mistakes");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <strong aria-current="page">Learn by mistakes</strong> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Learn by mistakes does not lead back to the other plays");
  for (const other of ["/play/", "/play/find/", "/play/guess/", "/play/turns/", "/play/weigh/"]) assert.ok(html[other].includes(`<a href="${path}">Learn by mistakes</a>`), `${other} does not lead to Learn by mistakes`);
  assert.match(h, /<h1>Learn by mistakes<\/h1>/);
  // the dials offer what the play takes, set at its defaults; the stepper and the views are those its script looks for
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-parts"), PARTS.map((x) => ({ value: String(x), on: x === DEFAULTS.parts })), "the parts' dial is not the play's");
  assert.deepEqual(options("pg-order"), Array.from({ length: ORDERS }, (_, i) => ({ value: String(i + 1), on: i + 1 === DEFAULTS.order })), "the order's dial is not the play's orders");
  assert.deepEqual(options("pg-passes"), PASSES.map((x) => ({ value: String(x), on: x === DEFAULTS.passes })), "the passes' dial is not the play's");
  assert.ok(h.includes('<button type="button" class="pg-btn" id="pg-replay" aria-pressed="false" disabled>Play the mistakes</button>'), "the page has no button to play the mistakes, as its script takes it");
  assert.ok(h.includes(`<label class="pg-ctl pg-ctl-t"><span>After mistake</span><input type="range" id="pg-t" min="0" max="${M}" step="1" value="${M}" disabled><output id="pg-t-out" for="pg-t">${esc(view.stepSays(r, M))}</output></label>`), "the stepper does not stand at the run's last mistake");
  // the three places the arrow keys work in can be reached by the keyboard in any browser, scrolling or not
  for (const id of ["pg-view-weights", "pg-view-text", "pg-view-curve"]) assert.match(h, new RegExp(`<div class="pg-view [a-z -]+" id="${id}" tabindex="0" role="group" aria-label="[^"]+"`), `#${id} cannot take the keys`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)"><span class="pg-the">the <\/span>([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["weights", "true", "weights"], ["text", "false", "text"], ["curve", "false", "curve"], ["score", "false", "score"]], "the views are not the play's four, the weights first");
  const script = read("src/play/learn-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // the run the page opens with is the play run here, written by what the page writes it with, as it stands after its last mistake
  const c = learn.check(W, r);
  assert.deepEqual(c, LEARN_HOLDS, "the run the page opens with does not hold against a second count");
  assert.deepEqual([r.asked, r.k, r.order, r.passes, M, r.ran, r.converged, r.changed, r.right[M], r.taken.length], [DEFAULTS.parts, 4, DEFAULTS.order, DEFAULTS.passes, 11, 2, true, 140, 34, 34], "the page's first run is not the default one");
  const X = learn.sparse(W, r.cols, r.hand), st = learn.standAt(r, X, M), given = learn.givenAt(r, X, st), lastOn = learn.mistakeAt(r, M - 1).s;
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.ok(h.includes(`<p class="pg-h pg-title" id="pg-title">Followed through the mistakes <span class="pg-terms" id="pg-picked"><span class="pt none">no word yet</span></span></p>`), "the page does not say no word is followed yet");
  assert.ok(h.includes(`<div class="ts ts-read" id="pg-strip" role="img" aria-label="${esc(view.stripSays(r))}"><div class="ts-rows" id="pg-lanes">\n${view.stripHtml(W, r)}\n      </div><i class="ts-x" id="pg-strip-x" hidden></i></div>`), "the strip in the page is not the play's");
  assert.ok(h.includes(`<table><thead id="pg-weights-head">${view.weightsHead(r)}</thead><tbody id="pg-weights">\n${view.weightsHtml(W, r, st)}\n      </tbody></table>`), "the weights' table in the page is not the play's, as it ends");
  assert.ok(h.includes(`<span id="pg-weights-cap">${esc(view.weightsSays(r))}</span>`), "the page does not say how much of the network the mistakes moved");
  const [text, drawn, sentences] = view.textHtml(W, r, given, lastOn);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, part by part, is not the play's");
  assert.deepEqual([drawn, sentences], ["", r.n], "the text built in is not drawn whole");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "test's table"), view.rowsHtml(r), "the test's table in the page is not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-test-cap">${esc(view.testSays(r))}</p>`), "the page does not say what the exact test makes of the run");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r, M))}</span>`), "the page does not say how many sentences the network ends with right");
  // the text itself, word for word: a part a section, a sentence a span; at the end none is wrong, and the last one mistaken is marked
  const spans = [...text.matchAll(/<span class="ws([a-z ]*)" data-s="(\d+)"(?: data-says="([^"]*)")?>([\s\S]*?)<\/span>/g)];
  assert.deepEqual(spans.map((m) => +m[2]), Array.from({ length: r.n }, (_, s) => s), "the sentences are not in the text's order");
  assert.deepEqual(spans.map((m) => decode(m[4])), W.sentences, "the text in the page is not its sentences, word for word");
  assert.deepEqual(spans.filter((m) => m[1].trim()).map((m) => [+m[2], m[1].trim(), m[3] ?? null]), [[8, "on", null]], "the sentence last mistaken is not marked, or a sentence is marked wrong at the end of a run that has them all right");
  assert.deepEqual([...text.matchAll(/<section class="wp" data-c="(\d)"><p class="wp-h"><b>Part (\d)<\/b> <span>sentences (\d+) to (\d+)<\/span><\/p>/g)].map((m) => m.slice(1).map(Number)), [[0, 1, 1, 9], [1, 2, 10, 18], [2, 3, 19, 26], [3, 4, 27, 34]], "the parts are not the text's four paragraphs");
  // the weights: a row a word the run leans on, the furthest first, and a last row for the parts' own shares; the cells the last mistake moved are ringed
  const table = view.weightsHtml(W, r, st).split("\n");
  assert.equal(table.length, view.TOLD_MOST + 1, "the weights' table does not hold as many words as the play shows, and the parts' own shares");
  assert.equal(table[0], `<tr data-t="${W.shown.indexOf("day")}"><th scope="row"><button type="button" class="pg-pick" data-t="${W.shown.indexOf("day")}" aria-pressed="false">day</button></th><td class="n lw m2">−1</td><td class="n lw p4">+3</td><td class="n lw m2">−1</td><td class="n lw m2">−1</td><td class="pg-wide lw-to">part 2, by 4</td></tr>`, "the weights' table does not begin with the word the run leans on furthest");
  assert.equal(table.at(-1), `<tr class="lw-own" data-t="-1"><th scope="row">a part's own share</th><td class="n lw z up">0</td><td class="n lw z">0</td><td class="n lw z dn">0</td><td class="n lw z">0</td><td class="pg-wide lw-to"></td></tr>`, "the table does not end on the parts' own shares, the last mistake's two ringed");
  const strip = view.stripHtml(W, r);
  assert.deepEqual([(strip.match(/<rect class="ts-[ab]"/g) || []).length, (strip.match(/<line class="ts-c"/g) || []).length, strip.includes(`<span class="ts-k">2 passes</span>`), strip.includes("ts-many")], [2, 11, true, false], "the strip has not a band a pass and a tick a mistake");
  // what the prose says of this run is this run
  const orders = [];
  for (let order = 1; order <= ORDERS; order++) { const x = (await learnOn(TEXT, { order })).r; orders.push([view.mistakesOf(x), x.converged, x.tests[0].right, x.counted.right, view.apart(x.tests[0])]); }
  const one = (await learnOn(TEXT, { passes: 1 })).r, eight = (await learnOn(TEXT, { parts: 8 })).r;
  assert.deepEqual(orders, [[11, true, 31, 33, false], [15, true, 30, 33, false], [8, true, 31, 33, false], [16, true, 28, 33, false], [12, true, 29, 32, false], [14, true, 30, 32, false], [13, true, 29, 32, false], [15, true, 28, 33, false]], "the eight orders are no longer what the page's words say");
  assert.deepEqual([Array.from(r.right), one.converged, one.ran, one.right.at(-1), view.mistakesOf(eight), eight.by, view.topOf(r)], [[9, 9, 15, 23, 27, 29, 27, 27, 32, 31, 33, 34], false, 1, 34, 28, "sentences", 3], "the first run is no longer what the page's words say");
  assert.ok(h.includes(`On the text built in, the first sentence read is sentence 13, of part 2, and it goes to part 1 with every other: mistake 1. After five mistakes 29 of the 34 sentences are right, and <a href="/play/learn/?view=curve&amp;at=6">mistake 6 leaves 27</a>: a mistake moves the weights towards its own sentence, and other sentences may fall out. Eleven mistakes are enough. The second pass reads all 34 sentences without one, and the run stops there, having moved 140 of the network's 696 weights, none further than 3 from nought. Give it one pass only and it ends with every sentence right and no way of knowing it: only a pass without a mistake shows that.`), "the page does not tell its first run as it went");
  assert.ok(h.includes("The word it ends leaning on furthest is day, at −1, +3, −1 and −1 towards the four parts. It stands four times in the text. The weights are a record of the mistakes made, not a count of the text, and another order leaves another record: over the eight orders offered, the run takes from 8 to 16 mistakes, and settles every time. Divide the text into eight parts, cut inside its paragraphs, and it takes 28."), "the page does not say what the run leans on, or what another order or more parts take");
  assert.ok(h.includes("On the text built in, the last weights have 31 of the 34 sentences right, the averaged weights 31, and counting 33. Is counting better? The exact McNemar test looks only at the sentences the two disagree on: here the last weights have none right that counting has wrong, and counting has two the other way. Were the two as good as each other, a split as uneven would come up with chance 1/2 (0.50). Over the eight orders offered, the last weights have from 28 to 31 right and counting from 32 to 33, and the chance is never under one in twenty. On 34 sentences counting looks a little better, and nothing here proves it."), "the page does not hold learning against counting as the run has it");
  assert.equal(W.count[W.shown.indexOf("day")], 4);
  assert.ok(h.includes(`dealt into ${["", "", "", "", "", "five"][FOLDS]} hands, and the whole run is made again five times, each time without one hand`) && h.includes(`as <a href="/play/weigh/">Weigh the words</a> counts it`), "the page does not say how the test is dealt, or where counting is shown");
  assert.ok(h.includes(`${MOST.sentences} of its sentences, each part keeping its share, and its ${MOST.terms} commonest terms`) && h.includes(`up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`its first ${SHOWN.sentences} sentences`) && h.includes(`the ${view.TOLD_MOST} words the run ends leaning furthest on`) && h.includes(`the text's ${SHOWN.terms} commonest terms`), "the page does not say how much of a long text it learns from and shows");
  // the two inks of the weights, and the rings of a mistake, are in the stylesheet the page loads
  const css = read("src/play/play.css");
  for (let d = 1; d <= view.LEVELS; d++) assert.ok(css.includes(`.lw.p${d} {`) && css.includes(`.lw.m${d} {`), `the stylesheet has no tint for a weight of depth ${d}`);
  assert.ok(css.includes(".lw.up { outline: 2px solid var(--good); }") && css.includes(".lw.dn { outline: 2px dashed var(--down); }") && css.includes('html:root[data-theme="dark"] .pg { --down: ') && css.includes(".pg-learnt .ws[data-says]::before { content: attr(data-says);"), "a weight moved up and one moved down are not told apart by more than their colour, or what the weights say of a sentence does not stand before it");
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, LEARN_STEPS, "Learn by mistakes");
});

test("Learn by mistakes, on the text built in: every dial counted again without the library, the perceptron by hand, the averaged weights against the library's fractions, the exact test by hand, the weights step by step, its edges, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/learn-view.js");
  const { plainDraw } = await import("../src/play/stream.js");
  const { SHOWN } = await import("../src/play/words.js");
  const TEXT = PIECES.join("\n\n"), base = await learnOn(TEXT), { fw, learn, W, r } = base;
  const { PARTS, ORDERS, PASSES, FOLDS, STREAM, MOST, OUT, WAYS, check, colsOf, dealing, sparse, choose, mend, learnPlain, rightAfter, mcnemarPlain, within, settle, partAt, mistakeAt, standAt, givenAt, mistakenOf, leans, moved } = learn;
  const M = view.mistakesOf(r), N = r.taken.length, T = r.terms, part = Array.from({ length: r.n }, (_, s) => partAt(r, s));
  // every part and pass in the first order, and every order: the play holds against the plain count, and the steps
  // it takes are its own, each as often as the page says
  for (const parts of PARTS) for (let order = 1; order <= ORDERS; order++) for (const passes of order === 1 ? PASSES : [learn.DEFAULTS.passes]) {
    const codes = [], x = await learnOn(TEXT, { parts, order, passes }, (code, fn) => { codes.push(code); return fn(); }), what = `${parts} parts, order ${order}, ${passes} passes`;
    assert.deepEqual(check(x.W, x.r), LEARN_HOLDS, `${what}: the play does not hold against a second count`);
    assert.deepEqual([...new Set(codes)].filter((c) => c !== "read"), LEARN_STEPS, `${what}: the steps taken are not the play's, in the order the page lists them`);
    const calls = (c) => codes.filter((k) => k === c).length;
    assert.deepEqual([calls("SEED-STREAMS"), calls("TEXT-GRAMMAR"), calls("REPAIR-PERCEPTRON"), calls("NET-FORWARD"), calls("DATA-NAIVE-BAYES"), calls("STAT-MCNEMAR")], [1, 1, 1 + 2 * FOLDS, 2 * x.r.taken.length, FOLDS, WAYS.length], `${what}: the calls are not one run on the whole text and two on the text without each hand`);
    assert.ok(x.r.ran <= passes && x.r.converged === (view.perPass(x.r).at(-1) === 0) && view.mistakesOf(x.r) === view.perPass(x.r).reduce((a, b) => a + b, 0), `${what}: the passes made are not as many as were given at the most, the last without a mistake where the run settled`);
  }
  // the default run, as it is: the order read, the hands, every mistake, the sentences right after each, and the test
  assert.deepEqual([Array.from(r.starts), r.by, r.n, T, r.all, Array.from(r.taken, (s) => s + 1), Array.from(r.hand).join("")],
    [[0, 9, 18, 26], "paragraphs", 34, 173, 173, [13, 17, 12, 23, 31, 8, 20, 28, 6, 26, 4, 16, 2, 10, 11, 18, 32, 1, 27, 29, 25, 34, 15, 22, 24, 14, 33, 30, 19, 21, 9, 5, 7, 3], "4332112004020323111124003231420210"]);
  assert.deepEqual(Array.from({ length: M }, (_, m) => { const e = mistakeAt(r, m); return [e.pass, e.s + 1, e.own + 1, e.chosen + 1]; }), [[0, 13, 2, 1], [0, 23, 3, 2], [0, 31, 4, 2], [0, 8, 1, 3], [0, 20, 3, 4], [0, 4, 1, 3], [0, 10, 2, 3], [0, 25, 3, 1], [0, 14, 2, 1], [0, 21, 3, 2], [0, 9, 1, 3]]);
  assert.deepEqual([Array.from(r.right), r.ran, r.converged, r.changed, Array.from(r.bias)], [[9, 9, 15, 23, 27, 29, 27, 27, 32, 31, 33, 34], 2, true, 140, [0, 0, 0, 0]]);
  assert.deepEqual(r.tests, [{ id: "last", right: 31, wrong: 3, wins: 0, losses: 2, exact: "1/2", lo: 0.5, hi: 0.5 }, { id: "mean", right: 31, wrong: 3, wins: 0, losses: 2, exact: "1/2", lo: 0.5, hi: 0.5 }]);
  assert.deepEqual([r.counted, Array.from(r.heldLast).join(""), Array.from(r.heldMean).join(""), Array.from(r.heldCounted).join("")], [{ right: 33, wrong: 1 }, "0000000001111011112302222233333333", "0000000001111011112332222233333333", "0000000001111111112122222233333333"]);
  // the order: the library's draws are the plain ones; the sentences are read in the order of their draws, the
  // earlier first where two draw alike, and each part's are dealt round the hands as they are read
  const seed = new fw.ground.seed.Seed(1);
  for (let i = 0; i < 40; i++) assert.equal(BigInt.asUintN(64, seed.draw(STREAM, i)), plainDraw(1, STREAM, i), `draw ${i} of the order's stream is not the plain one`);
  seed.free?.();
  const dealt = dealing(6, [0, 0, 0, 1, 1, 1], 2, (s) => [5n, 1n, 3n, 2n, 2n, 9n][s]);
  assert.deepEqual([Array.from(dealt.taken), Array.from(dealt.hand)], [[1, 3, 4, 2, 0, 5], [2, 0, 1, 0, 1, 2]], "the sentences are not read in the order of their draws, or a part's are not dealt in turn");
  assert.deepEqual(Array.from(dealing(7, [0, 0, 0, 0, 0, 0, 0], 1, (s) => BigInt(s)).hand), [0, 1, 2, 3, 4, 0, 1], "more sentences than hands do not go round again");
  assert.notDeepEqual(Array.from((await learnOn(TEXT, { order: 2 })).r.taken), Array.from(r.taken), "another order reads the sentences in the same order");
  // a text of more sentences than the play reads keeps each part's share, the first by their draws; and its commonest terms
  const wide = dealing(1000, Array.from({ length: 1000 }, (_, s) => (s < 600 ? 0 : 1)), 2, (s) => plainDraw(3, STREAM, s)), kept = [0, 0], hands = [new Array(FOLDS).fill(0), new Array(FOLDS).fill(0)];
  wide.taken.forEach((s) => { kept[s < 600 ? 0 : 1]++; hands[s < 600 ? 0 : 1][wide.hand[s]]++; });
  assert.deepEqual([wide.taken.length, kept, hands, Array.from(wide.hand).filter((x) => x === OUT).length], [MOST.sentences, [240, 160], [[48, 48, 48, 48, 48], [32, 32, 32, 32, 32]], 600], "a long text is not learned from each part's share of its sentences, dealt evenly");
  const firstOf = Array.from({ length: 600 }, (_, s) => s).sort((a, b) => (plainDraw(3, STREAM, a) < plainDraw(3, STREAM, b) ? -1 : 1)).slice(0, 240).sort((a, b) => a - b);
  assert.deepEqual(Array.from(wide.taken).filter((s) => s < 600).sort((a, b) => a - b), firstOf, "the sentences kept of a part are not its first by their draws");
  assert.deepEqual([Array.from(colsOf({ terms: ["a", "b", "c", "d"], count: [2, 5, 5, 1] })), colsOf({ terms: new Array(500).fill("x"), count: Array.from({ length: 500 }, (_, i) => i % 7) }).length], [[1, 2, 0, 3], MOST.terms], "the network's inputs are not the commonest terms, the earlier first where two are as common");
  // the perceptron by hand: a tie goes to the lowest part and is a mistake where that is not the sentence's; a mistake
  // adds the sentence to its part's row and takes it from the row chosen, and can be taken off again
  const w = new Int32Array(6), b = new Int32Array(2), x = { c: Int32Array.of(0, 2), v: Int32Array.of(1, 2) };
  assert.equal(choose(w, b, 2, 3, x), 0);
  mend(w, b, 3, x, 1, 0);
  assert.deepEqual([Array.from(w), Array.from(b), choose(w, b, 2, 3, x)], [[-1, 0, -2, 1, 0, 2], [-1, 1], 1]);
  mend(w, b, 3, x, 1, 0, -1);
  assert.deepEqual([Array.from(w), Array.from(b)], [[0, 0, 0, 0, 0, 0], [0, 0]], "a mistake taken off the weights does not leave them as they were");
  // two sentences, a term each: two mistakes in the first pass, none in the second, and the averaged weights summed
  // over three passes of two, as the library's own fractions have them
  const two = [{ c: Int32Array.of(0), v: Int32Array.of(1) }, { c: Int32Array.of(1), v: Int32Array.of(1) }], tiny = learnPlain(two, [1, 0], [0, 1], 2, 2, 3);
  assert.deepEqual([Array.from(tiny.mistakes), tiny.ran, tiny.converged, Array.from(tiny.w), Array.from(tiny.b), Array.from(tiny.sumW), Array.from(tiny.sumB)], [[0, 0, 0, 0, 1, 1], 2, true, [-1, 1, 1, -1], [0, 0], [-6, 5, 6, -5], [-1, 1]]);
  assert.deepEqual(Array.from(rightAfter(two, [1, 0], [0, 1], tiny.mistakes, 2, 2)), [1, 1, 2]);
  const { parse } = fw.ground.text, { perceptron, averagedPerceptron } = fw.search.repair;
  const zeros2 = parse("arch 2-2 linear"), mean2 = averagedPerceptron(zeros2, [[[1, 0], 1], [[0, 1], 0]], 3);
  assert.deepEqual([mean2.network.layers()[0].slice(0, 2), Array.from(mean2.mistakes).map((m) => Array.from(m, Number)), Number(mean2.passes), mean2.converged], [[[["-1", "5/6"], ["1", "-5/6"]], ["-1/6", "1/6"]], [[0, 0, 0], [0, 1, 1]], 2, true], "the library's averaged weights are not each weight's mean over every sentence of every pass asked for");
  // the default run's averaged weights: the library's fractions times the passes and the sentences are the plain sums
  const X = sparse(W, r.cols, r.hand), taken = Array.from(r.taken), plain = learnPlain(X, part, taken, r.k, T, r.passes);
  const dense = (s) => { const d = new Array(T).fill(0); X[s].c.forEach((c, i) => { d[c] = X[s].v[i]; }); return d; };
  const zeros = parse(`arch ${T}-${r.k} linear`), points = taken.map((s) => [dense(s), part[s]]), last = perceptron(zeros, points, r.passes), mean = averagedPerceptron(zeros, points, r.passes);
  const times = (text, n) => { const [a, d = "1"] = String(text).split("/"); assert.equal((BigInt(a) * BigInt(n)) % BigInt(d), 0n, `${text} times ${n} is no whole number`); return Number((BigInt(a) * BigInt(n)) / BigInt(d)); };
  const [rowsLast, biasLast] = last.network.layers()[0], [rowsMean, biasMean] = mean.network.layers()[0];
  assert.deepEqual([rowsLast.flat().map(Number), biasLast.map(Number)], [Array.from(plain.w), Array.from(plain.b)], "the library's last weights are not the plain perceptron's");
  assert.deepEqual([rowsMean.flat().map((v) => times(v, r.passes * N)), biasMean.map((v) => times(v, r.passes * N))], [Array.from(plain.sumW), Array.from(plain.sumB)], "the library's averaged weights, times the passes and the sentences, are not the plain sums");
  assert.deepEqual([Array.from(plain.w), Array.from(plain.mistakes), Number(last.edit.length)], [Array.from(r.weights), Array.from(r.mistakes), r.changed]);
  // the exact test by hand, and as the library has it; a chance held between two doubles exactly
  assert.deepEqual([[3, 9], [0, 1], [0, 0], [0, 2], [0, 5], [5, 7], [10, 10], [1, 0], [21, 51]].map(([a, c]) => mcnemarPlain(a, c)), ["299/2048", "1", "1", "1/2", "1/16", "793/1024", "1", "1", "315787126925820937/590295810358705651712"]);
  for (let a = 0; a <= 12; a++) for (let c = 0; c <= 12; c++) {
    const m = fw.measure.stat.mcnemar(a, c), p = mcnemarPlain(a, c);
    assert.deepEqual([m.exact, within(p, m.bounds.lo, m.bounds.hi), mcnemarPlain(c, a)], [p, true, p], `${a} wins and ${c} losses: the exact test's chance is not the fraction counted by hand, either way round`);
  }
  assert.deepEqual([within("1/3", 0.33, 0.34), within("1/3", 0.34, 0.35), within("1/3", 0.3, 1 / 3), within("1", 1, 1), within("1/2", 0.5, NaN), within("1/2", 0.6, 0.4), within("0", 0, 0)], [true, false, false, true, false, false, true]);
  assert.deepEqual([view.chance({ exact: "1", lo: 1, hi: 1 }), view.chance({ exact: "1/16", lo: 0.0625, hi: 0.0625 }), view.chance({ exact: "3/512", lo: 3 / 512, hi: 3 / 512 }), view.chance({ exact: null, lo: 0.00052, hi: 0.00054 }), view.chance({ exact: null, lo: 1e-9, hi: 2e-9 }), view.apart({ hi: 0.0625 }), view.apart({ hi: 0.049 })], ["1", "1/16 (0.06)", "3/512 (0.006)", "0.0005", "under 0.0001", false, true]);
  // the dials as the play settles them
  assert.deepEqual([settle(W, { parts: 5, order: 99, passes: 3 }), settle(W, { parts: "8", order: "3", passes: "20" }), settle(W, {}), learn.asks({})], [{ parts: 4, order: 1, passes: 10 }, { parts: 8, order: 3, passes: 20 }, { parts: 4, order: 1, passes: 10 }, []]);
  // the weights step by step: put on and taken off again they are the same, they end as the library's, and at every
  // step they have as many sentences right as the run says
  let st = null;
  for (let m = 0; m <= M; m++) {
    st = standAt(r, X, m, st);
    const given = givenAt(r, X, st);
    assert.equal(taken.filter((s) => given[s] === part[s]).length, r.right[m], `after ${m} mistakes the weights do not have as many sentences right as the run says`);
    assert.equal(view.mistakesBy(r, view.stripAt(r, m)), m, `the strip's place for ${m} mistakes is not the place those mistakes are made by`);
  }
  assert.deepEqual([Array.from(st.w), Array.from(st.b)], [Array.from(r.weights), Array.from(r.bias)], "all the mistakes put on the weights do not give the weights the run ends on");
  const back = standAt(r, X, 3, st), fresh = standAt(r, X, 3);
  assert.deepEqual([back.m, Array.from(back.w), Array.from(back.b)], [3, Array.from(fresh.w), Array.from(fresh.b)], "mistakes taken off the weights again do not leave them as they stood");
  assert.deepEqual([standAt(r, X, -5).m, standAt(r, X, 99).m, view.mistakesBy(r, 0), view.mistakesBy(r, 1), view.stripAt(r, 0)], [0, M, 0, M, 0]);
  assert.deepEqual([Array.from(mistakenOf(r)).join(""), moved(r, 5).map((t) => W.shown[r.cols[t]]), moved(r, Infinity).length], ["0001000111001100000110101000001000", ["day", "tides", "stones", "loaf", "dough"], 67]);
  // what is read out: of a mistake, of a word followed, of a sentence; and the run in a line
  const day = W.shown.indexOf("day"), end = standAt(r, X, M), ended = givenAt(r, X, end), often = mistakenOf(r);
  assert.deepEqual([0, 1, 5, 11].map((m) => [view.stepSays(r, m), view.sumSays(r, m)]), [["none of 11", "9 of 34 sentences right"], ["1 of 11 · pass 1", "9 of 34 sentences right"], ["5 of 11 · pass 1", "29 of 34 sentences right"], ["11 of 11 · pass 1", "34 of 34 sentences right"]]);
  assert.deepEqual([view.mistakeSays(W, r, 0).join(""), view.mistakeSays(W, r, 2).join(""), view.mistakeSays(W, r, 10).join("")], [
    "Before any mistake. Every weight is nought, so every sum ties, and a tie goes to part 1: the 9 sentences read of part 1 are right, and no other.",
    "Mistake 2, pass 1. Sentence 23, of part 3, was given to part 2. Its words (forage, visits, flowers, nectar and pollen) go up for part 3 and down for part 2.",
    "Mistake 10, pass 1. Sentence 21, of part 3, was given to part 2. Its one word (workers) goes up for part 3 and down for part 2.",
  ]);
  assert.deepEqual([view.movesOf(W, r, day), view.wordSays(W, r, day, end).join(""), view.wordSays(W, r, day, standAt(r, X, 6)).join("")], [[0, 4, 6],
    "day. As the weights stand: part 1 −1, part 2 +3, part 3 −1, part 4 −1. 3 mistakes moved it, and at the end it leans to part 2 by 4.",
    "day. As the weights stand: part 1 −1, part 2 +1, part 3 +1, part 4 −1. 3 mistakes moved it, and at the end it leans to part 2 by 4."]);
  assert.deepEqual([view.sentenceSays(r, 19, ended, often).join(""), view.sentenceSays(r, 12, givenAt(r, X, standAt(r, X, 0)), often).join(""), view.sentenceSays(r, 0, ended, often).join("")], [
    "Sentence 20, of part 3. As the weights stand it goes to its own part. The run was mistaken about it once. In the test, a network that never read it has it wrong, for part 4, and counting has it wrong, for part 2.",
    "Sentence 13, of part 2. As the weights stand it goes to part 1: wrong. The run was mistaken about it once. In the test, a network that never read it has it right, and counting has it right.",
    "Sentence 1, of part 1. As the weights stand it goes to its own part. The run was never mistaken about it. In the test, a network that never read it has it right, and counting has it right.",
  ]);
  assert.equal(view.stripSays(r), "The reading: 2 passes through 34 sentences. In pass 1, 11 mistakes. In pass 2, no mistake.");
  assert.equal(view.testSays(r), "Each of the 34 sentences read is answered by networks that never read it: the sentences are dealt into 5 hands, and each hand is held out in turn. The last weights have no sentence right that counting has wrong, and counting has 2 right that they have wrong. Were the two as good as each other, a split as uneven would come up with chance 1/2 (0.50). That is not under one in twenty: nothing here tells the two apart.");
  // the weights' table at a step: the cells of the mistaken sentence's words ringed, up for its part and down for the part chosen, and no other
  for (const m of [1, 6, M]) {
    const e = mistakeAt(r, m - 1), holds = new Set(Array.from(X[e.s].c)), rows = view.weightsRows(W, r, standAt(r, X, m));
    for (const row of rows) row.cells.forEach((cell, c) => assert.equal(/ (up|dn)$/.exec(cell.cls)?.[1] ?? null, (row.col < 0 || holds.has(row.col)) && c === e.own ? "up" : (row.col < 0 || holds.has(row.col)) && c === e.chosen ? "dn" : null, `after mistake ${m}: ${row.col < 0 ? "a part's own share" : W.shown[row.t]}, part ${c + 1}`));
    assert.deepEqual(rows.map((row) => row.cells.map((cell) => cell.text)), [...moved(r, view.TOLD_MOST).map((t) => Array.from({ length: r.k }, (_, c) => view.signed(standAt(r, X, m).w[c * T + t]))), Array.from(standAt(r, X, m).b, (v) => view.signed(v))]);
  }
  assert.deepEqual([view.cellOf(0, 3), view.cellOf(3, 3), view.cellOf(-1, 3, -1), view.cellOf(7, 3, 1), view.cellOf(1, 8), view.signed(-1234)], [{ text: "0", cls: "n lw z" }, { text: "+3", cls: "n lw p4" }, { text: "−1", cls: "n lw m2 dn" }, { text: "+7", cls: "n lw p4 up" }, { text: "+1", cls: "n lw p1" }, "−1,234"]);
  assert.ok(view.weightsHtml(W, r, end, day).startsWith(`<tr data-t="${day}" class="on"><th scope="row"><button type="button" class="pg-pick" data-t="${day}" aria-pressed="true">day</button></th>`), "the word followed is not marked in the weights' table");
  assert.equal(view.stripHtml(W, r, day).split("\n")[1], `<div class="ts-row ts-word"><span class="ts-k">day</span><svg class="ts-l" viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true"><line class="ts-w" x1="7.4" x2="7.4" y1="0" y2="14" vector-effect="non-scaling-stroke"/><line class="ts-w" x1="95.6" x2="95.6" y1="0" y2="14" vector-effect="non-scaling-stroke"/><line class="ts-w" x1="198.5" x2="198.5" y1="0" y2="14" vector-effect="non-scaling-stroke"/></svg></div>`, "a word followed has no lane on the strip with a tick at each mistake that moved it");
  // the text at a step: every sentence the weights have wrong marked with the part they give it, and the one last mistaken
  const at2 = givenAt(r, X, standAt(r, X, 2)), marks = [...view.textHtml(W, r, at2, mistakeAt(r, 1).s)[0].matchAll(/<span class="ws([a-z ]*)" data-s="(\d+)"(?: data-says="([^"]*)")?>/g)].map((m) => [+m[2], m[1].trim(), m[3] ?? null]);
  assert.deepEqual(marks, Array.from({ length: r.n }, (_, s) => [s, `${at2[s] === part[s] ? "" : "no"}${s === 22 ? `${at2[s] === part[s] ? "" : " "}on` : ""}`, at2[s] === part[s] ? null : `→ part ${at2[s] + 1}`]), "the text after two mistakes does not mark what the weights then have wrong");
  assert.equal(marks.filter((m) => m[2]).length, 34 - 15);
  // the second count, as the answer writes it: while it counts, where it could not run, and each part that fails
  assert.ok(view.answerHtml(W, r, undefined).endsWith('<p class="pg-again">Counting it again in whole numbers…</p>'));
  assert.ok(view.answerHtml(W, r, { ok: false, why: "its Worker <stopped>" }).endsWith('<p class="pg-again no">The second count could not run: its Worker &lt;stopped&gt;.</p>'));
  for (const k of Object.keys(LEARN_HOLDS)) {
    const a = view.answerHtml(W, r, { ok: true, ...LEARN_HOLDS, [k]: false });
    assert.deepEqual([(a.match(/class="pg-not">✗/g) || []).length, (a.match(/class="pg-yes">✓/g) || []).length, a.includes('<p class="pg-again no">')], [1, 4, true], `a second count that fails on ${k} is not said to`);
  }
  // a wrong result is caught, each by the part of the count that covers it
  const copy = (y) => ({ ...y, starts: y.starts.slice(), cols: y.cols.slice(), taken: y.taken.slice(), hand: y.hand.slice(), mistakes: y.mistakes.slice(), weights: y.weights.slice(), bias: y.bias.slice(), right: y.right.slice(), heldLast: y.heldLast.slice(), heldMean: y.heldMean.slice(), heldCounted: y.heldCounted.slice(), counted: { ...y.counted }, tests: y.tests.map((t) => ({ ...t })) });
  const faults = [
    ["parts", (y) => { y.starts[1] += 1; }], ["parts", (y) => { const t = y.taken[0]; y.taken[0] = y.taken[1]; y.taken[1] = t; }], ["parts", (y) => { y.hand[0] = (y.hand[0] + 1) % FOLDS; }], ["parts", (y) => { y.cols[0] = y.cols[1]; }], ["parts", (y) => { y.by = "sentences"; }], ["parts", (y) => { y.terms -= 1; }],
    ["run", (y) => { y.mistakes[2] = 2; }], ["run", (y) => { y.mistakes = y.mistakes.slice(0, -3); }], ["run", (y) => { y.weights[5] += 1; }], ["run", (y) => { y.bias[3] -= 1; }], ["run", (y) => { y.ran += 1; }], ["run", (y) => { y.converged = false; }], ["run", (y) => { y.changed += 1; }],
    ["curve", (y) => { y.right[3] += 1; }], ["curve", (y) => { y.right = y.right.slice(0, -1); }], ["curve", (y) => { y.right[0] = 0; }],
    ["held", (y) => { y.heldLast[19] = 2; }], ["held", (y) => { y.heldMean[0] = 1; }], ["held", (y) => { y.heldCounted[33] = 0; }],
    ["score", (y) => { y.tests[0].wins += 1; }], ["score", (y) => { y.tests[1].losses -= 1; }], ["score", (y) => { y.tests[0].exact = "1/4"; }], ["score", (y) => { y.tests[0].lo = 0.6; y.tests[0].hi = 0.7; }], ["score", (y) => { y.tests[1].right += 1; }], ["score", (y) => { y.counted.right += 1; }], ["score", (y) => { y.tests[0].id = "mean"; }], ["score", (y) => { y.tests = y.tests.slice(0, 1); }],
  ];
  for (const [k, spoil] of faults) {
    const y = copy(r);
    spoil(y);
    assert.equal(check(W, y)[k], false, `a wrong result is not caught: ${spoil}`);
  }
  assert.deepEqual(check(W, copy(r)), LEARN_HOLDS, "a copy of the run does not hold");
  // a chance the library gives no fraction for is still held between its two ends
  assert.equal(check(W, { ...copy(r), tests: r.tests.map((t) => ({ ...t, exact: null })) }).score, true);
  // a text too short to divide: nothing to learn, and said so; one just long enough has two parts
  const short = await learnOn("One sentence here. And a second one. A third to end.");
  assert.deepEqual([short.r.k, short.r.tests, short.r.counted, check(short.W, short.r), view.sumSays(short.r, 0), view.stepSays(short.r, 0), view.stripHtml(short.W, short.r), view.weightsHtml(short.W, short.r, null), view.rowsHtml(short.r), view.testSays(short.r), view.weightsSays(short.r), view.mistakeSays(short.W, short.r, 0).join("")],
    [0, null, null, LEARN_HOLDS, "too short to divide", "nothing to learn", "", '<tr class="pg-norow"><td colspan="2">The text is too short to divide into parts.</td></tr>', '<tr class="pg-norow"><td colspan="5">The text is too short to divide into parts: each part needs two sentences.</td></tr>', "", "", "The text is too short to divide into parts."]);
  assert.ok(view.answerHtml(short.W, short.r, { ok: true, ...LEARN_HOLDS }).includes("The text is 3 sentences: too short to divide into parts.") && view.textHtml(short.W, short.r, null)[0].startsWith('<p class="tx"><span class="ws" data-s="0">One sentence here.</span>'), "a text too short to divide is not said to be, or is not drawn");
  const four = await learnOn("The mill grinds grain. The mill wheel turns.\n\nThe forge burns charcoal. The forge fire glows.", { parts: 8 });
  assert.deepEqual([four.r.k, four.r.asked, Array.from(four.r.starts), check(four.W, four.r), view.mistakesOf(four.r), four.r.converged, four.r.tests.map((t) => [t.right, t.wins, t.losses, t.exact])], [2, 8, [0, 2], LEARN_HOLDS, 2, true, [[4, 0, 0, "1"], [4, 0, 0, "1"]]]);
  const fourSays = view.answerHtml(four.W, four.r, undefined);
  assert.ok(fourSays.includes("divided into <b>2 parts</b>, not the 8 asked for: a part needs two sentences") && fourSays.includes("The last weights and counting are right and wrong on the very same sentences: nothing here tells the two apart.") && view.testSays(four.r).includes("The last weights and counting are right and wrong on the very same sentences. That is not under one in twenty"), "a run with no sentence to tell learning from counting does not say so");
  // a text's own marks are its words, never markup
  const evil = await learnOn(`The <b>mill</b> grinds "grain" & more. The mill wheel turns <i>slowly</i>.\n\nThe forge burns <script>charcoal</script>. The forge fire glows & glows.`, { parts: 2 });
  const eX = sparse(evil.W, evil.r.cols, evil.r.hand), eSt = standAt(evil.r, eX, 1), eGiven = givenAt(evil.r, eX, eSt);
  for (const out of [view.textHtml(evil.W, evil.r, eGiven)[0], view.weightsHtml(evil.W, evil.r, eSt, evil.r.cols[0]), view.stripHtml(evil.W, evil.r, evil.r.cols[0]), view.rowsHtml(evil.r), view.answerHtml(evil.W, evil.r, undefined)])
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|tr|th|td|button|div|svg|rect|line|section)\b/, `the play writes a ${tag}`);
  assert.deepEqual([...view.textHtml(evil.W, evil.r, eGiven)[0].matchAll(/<span class="ws[^"]*" data-s="\d+"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => decode(m[1])), evil.W.sentences, "a text's own marks are not kept as its words");
  // a long text is learned from a part of itself, and says so: the sentences not read set back, each part's share read
  let rng = 20261223;
  const rnd = () => { rng = (rng + 0x6d2b79f5) | 0; let t = Math.imul(rng ^ (rng >>> 15), 1 | rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const syll = ["ba", "ko", "ri", "tu", "len", "mar", "vi", "so", "dra", "pel", "nu", "gha", "te", "wo", "shi", "an"], vocab = Array.from({ length: 900 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + "n");
  const many = Array.from({ length: 1200 }, (_, i) => { const subject = Math.floor(i / 300), ws = Array.from({ length: 7 + Math.floor(rnd() * 9) }, () => (rnd() < 0.35 ? vocab[600 + subject * 75 + Math.floor(rnd() * rnd() * 75)] : vocab[Math.floor(rnd() * rnd() * 600)])); return `${ws[0][0].toUpperCase()}${ws[0].slice(1)} ${ws.slice(1).join(" ")}.${i % 12 === 11 ? "\n\n" : ""}`; }).join(" ");
  const big = await learnOn(many, { passes: 20 }), bigM = view.mistakesOf(big.r), share = [0, 0, 0, 0];
  for (const s of big.r.taken) share[partAt(big.r, s)]++;
  assert.deepEqual([big.r.n, big.r.k, big.r.by, check(big.W, big.r), big.r.taken.length, share, big.r.terms, big.r.all > MOST.terms, Array.from(big.r.hand).filter((h) => h === OUT).length], [1200, 4, "paragraphs", LEARN_HOLDS, MOST.sentences, [100, 100, 100, 100], MOST.terms, true, 800], "a long text is not learned from its commonest terms and each part's share of its sentences");
  const bX = sparse(big.W, big.r.cols, big.r.hand), bGiven = givenAt(big.r, bX, standAt(big.r, bX, bigM)), [bigText, bigNote, bigDrawn] = view.textHtml(big.W, big.r, bGiven);
  assert.deepEqual([bigDrawn, bigNote, (bigText.match(/<span class="ws off"/g) || []).length, bigText.includes("<span>sentences 1 to 300 · 100 of them read</span>")], [SHOWN.sentences, "The first 400 of the text's 1,200 sentences are drawn.", Array.from(big.r.hand.subarray(0, SHOWN.sentences)).filter((h) => h === OUT).length, true], "a long text is not drawn as far as the page draws one, the sentences not read set back");
  const unread = Array.from(big.r.hand).indexOf(OUT);
  assert.equal(view.sentenceSays(big.r, unread, bGiven, mistakenOf(big.r)).join(""), `Sentence ${unread + 1}, of part 1. The play does not read it: a long text is learned from 400 of its sentences.`);
  assert.ok(view.answerHtml(big.W, big.r, undefined).includes(`Of its 1,200 sentences the play reads 400, each part's share of them, in the order of their draws by a network of one layer that starts at nought: 300 inputs, the commonest of the text's ${big.r.all.toLocaleString("en-GB")} terms, and 4 outputs.`), "the answer does not say how much of a long text is learned from");
  assert.equal(view.stripHtml(big.W, big.r).includes("ts-many"), bigM > view.TICKS_WIDE, "a long run's ticks are not drawn thin, or a short one's are");
  assert.equal(view.wordSays(big.W, big.r, Array.from({ length: big.r.all }, (_, t) => t).find((t) => !big.r.cols.includes(t)), standAt(big.r, bX, 0))[1], "The network has no input for it: a long text is learned from its 300 commonest terms.");
});

// /play/rules/, the seventh play, in the same frame: reached from the other plays and from the sitemap and llms.txt;
// its dials, its buttons and its steps as its modules have them; and the run it opens with, written into the page
// when the site was built, held against the play run here.
const WRITE_STEPS = ["LEX-SPLIT", "LEX-PORTER", "SEED-STREAMS", "STAT-INFORMATION-GAIN", "BUILD-DECISION-LIST", "COUNT-PARAMS", "COUNT-COMPILED", "TABLE-EXHAUSTIVE", "TABLE-AGREEMENT", "READ-STRUCTURE", "READ-POSITION", "SYM-PERMUTE", "SYM-RESCALE", "TABLE-SAME-FUNCTION", "COUNT-EDIT", "SYM-CANONICAL", "DATA-NAIVE-BAYES", "STAT-MCNEMAR"];
const WRITE_HOLDS = { parts: true, suggested: true, answers: true, network: true, read: true, shuffle: true, held: true, score: true };
async function writeOn(text, opts = {}, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const rules = await import("../src/play/rules.js");
  const files = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const o = { ...rules.DEFAULTS, ...opts }, W = readWords(fw, files, text, step, rules.asks(o));
  const r = rules.run(fw, W, rules.settle(W, o), step), g = r.k ? rules.kept(W, r) : null;
  // a part of the play run again, as the page's Worker runs it, on what the page keeps of the run
  const again = (more) => ({ ...r, ...rules.again(fw, g, more, step) });
  return { fw, rules, W, r, g, again };
}
test("Write the rules is a page of its own in the playground's frame: its dials, its buttons, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/rules/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/rules-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { MOST: TERMS_MOST } = await import("../src/play/learn.js");
  const TEXT = PIECES.join("\n\n"), { rules, W, r, g, again } = await writeOn(TEXT);
  const { PARTS, SHUFFLES, DEFAULTS, FOLDS, RULES_MOST, SUGGESTED, SCALES } = rules;
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Write the rules out");
  assert.ok(read("dist/llms.txt").includes(`- [Write the rules](${SITE.url}${path}): the playground's seventh play`), "llms.txt leaves Write the rules out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Write the rules's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Write the rules</span></li></ol></nav>'), "Write the rules's breadcrumb is not FastWSP, Play, Write the rules");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <strong aria-current="page">Write the rules</strong> <a href="/play/squeeze/">Squeeze the words</a> <a href="/play/stops/">Where it stops</a></nav>'), "Write the rules does not lead back to the other plays");
  for (const other of ["/play/", "/play/find/", "/play/guess/", "/play/turns/", "/play/weigh/", "/play/learn/"]) assert.ok(html[other].includes(`<a href="${path}">Write the rules</a>`), `${other} does not lead to Write the rules`);
  assert.match(h, /<h1>Write the rules<\/h1>/);
  // the dials offer what the play takes, set at its defaults; the buttons and the views are those its script looks for
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2], says: m[3] }));
  assert.deepEqual(options("pg-parts"), PARTS.map((x) => ({ value: String(x), on: x === DEFAULTS.parts, says: String(x) })), "the parts' dial is not the play's");
  assert.deepEqual(options("pg-shuffle"), [{ value: "0", on: true, says: "as compiled" }, ...Array.from({ length: SHUFFLES }, (_, i) => ({ value: String(i + 1), on: false, says: `shuffle ${i + 1}` }))], "the units' dial is not the network as compiled and the play's shuffles");
  for (const [id, says] of [["pg-suggest", "Suggest a rule"], ["pg-anew", "The list suggested"], ["pg-clear", "Clear the list"]]) assert.ok(h.includes(`<button type="button" class="pg-btn" id="${id}" disabled>${says}</button>`), `the page has no button ${says}, waiting for its script`);
  assert.match(h, /<div class="pg-view [a-z -]+" id="pg-view-text" tabindex="0" role="group" aria-label="[^"]+"/, "the text cannot take the keys");
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)"><span class="pg-the">the <\/span>([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["rules", "true", "rules"], ["network", "false", "network"], ["text", "false", "text"], ["score", "false", "score"]], "the views are not the play's four, the rules first");
  const script = read("src/play/rules-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // the run the page opens with is the play run here, written by what the page writes it with
  const c = rules.check(W, r), L = r.list, word = (i) => view.wordOf(W, r, L.rules[i][0]);
  assert.deepEqual(c, WRITE_HOLDS, "the run the page opens with does not hold against a second count");
  assert.deepEqual([r.asked, r.k, r.by, r.n, r.terms, r.shuffle, r.shuffled, r.none, L.rules.map(([, to], i) => [word(i), to]), L.def, r.tally, r.net.params, r.net.law, r.agrees, r.read.structure.same, r.read.position.same],
    [DEFAULTS.parts, 4, "paragraphs", 34, 173, 0, null, false, [["stones", 3], ["loaf", 0], ["dough", 0], ["tides", 1], ["wall", 3], ["moon", 1]], 2, { rules: [[7, 7], [6, 6], [3, 3], [5, 5], [1, 1], [2, 2]], rest: [10, 8], right: 32 }, 190, 190, "1", true, true], "the page's first run is not the default one");
  assert.deepEqual([L, r.suggested.gains.length], [{ rules: r.suggested.rules, def: r.suggested.def }, SUGGESTED], "the list the page opens with is not the one the library suggests");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.ok(h.includes(`<p class="pg-h pg-title" id="pg-title">Rules, read from the top</p>`), "the stage has not its title");
  assert.equal(part(/<ol class="rl" id="pg-rules" aria-label="The list of rules, the first at the top">([\s\S]*?)<\/ol>/, "list"), view.listHtml(W, r, -2, false), "the list in the page is not the play's, waiting for its script");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-rules-cap">${esc(view.listCap(r))}</p>`) && h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r))}</span>`), "the page does not say how the list is read, or how many sentences it has right");
  const p0 = rules.pointOf(g, L, 0);
  assert.ok(h.includes(`<span class="rn-ts" id="pg-point" role="group" aria-label="The words of the list the sentence holds">${view.pointHtml(W, r, p0, false)}</span>`), "the words to switch are not the list's, as the text's first sentence holds them");
  assert.ok(h.includes(`<div class="rn-box" id="pg-netbox">${view.netHtml(W, r, p0)}</div>`), "the network in the page is not the play's, with the first sentence's words in it");
  assert.ok(h.includes(`<span id="pg-net-cap">${esc(view.netCap(r))}</span>`), "the page does not say how many weights the network has");
  const [text, drawn, sentences] = view.textHtml(W, r, 0);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, part by part, is not the play's");
  assert.deepEqual([drawn, sentences], ["", r.n], "the text built in is not drawn whole");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "test's table"), view.rowsHtml(r), "the test's table in the page is not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-test-cap">${esc(view.testSays(r))}</p>`), "the page does not say what the exact test makes of the lists");
  assert.equal(part(/<ol class="rl-hands" id="pg-hands" aria-label="The list suggested without each hand">([\s\S]*?)<\/ol>/, "lists of the test"), view.handsHtml(W, r), "the lists suggested without each hand are not the play's");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  // before its script runs nothing in the list or the network can be pressed
  const list = view.listHtml(W, r, -2, false);
  assert.deepEqual([(list.match(/<select class="rl-to" [^>]*disabled>/g) || []).length, (list.match(/<button [^>]* disabled>/g) || []).length, (list.match(/<button /g) || []).length, (view.pointHtml(W, r, p0, false).match(/ disabled>/g) || []).length], [7, 18, 18, 6], "a control of the list or the network is live before the script");
  const live = view.listHtml(W, r, 2);
  assert.deepEqual([(live.match(/ disabled>/g) || []).length, live.split("\n")[2].startsWith('<li data-i="2" class="on"><span class="rl-n">3</span><span class="rl-if">holds <b>dough</b></span>'), live.split("\n").at(-1).startsWith('<li class="rl-rest" data-i="-1"><span class="rl-n"></span><span class="rl-if">any other sentence</span>')], [2, true, true], "the live list does not keep the first rule from going up and the last from going down, or does not mark the rule stood at");
  // the text itself, word for word: a part a section, a sentence a span, before each the rule that answers it; two sentences are wrong
  const spans = [...text.matchAll(/<span class="ws([a-z ]*)" data-s="(\d+)"(?: data-rule="(\d+)")?(?: data-says="([^"]*)")?>([\s\S]*?)<\/span>/g)];
  assert.deepEqual(spans.map((m) => +m[2]), Array.from({ length: r.n }, (_, s) => s), "the sentences are not in the text's order");
  assert.deepEqual(spans.map((m) => decode(m[5])), W.sentences, "the text in the page is not its sentences, word for word");
  assert.deepEqual(spans.map((m) => (m[3] ? +m[3] - 1 : L.rules.length)), Array.from(r.fired), "a sentence does not carry the number of the rule that answers it");
  assert.deepEqual(spans.filter((m) => m[1].trim()).map((m) => [+m[2], m[1].trim(), m[4] ?? null]), [[0, "on", null], [9, "no", "→ part 3"], [13, "no", "→ part 3"]], "the first sentence is not the one in the network, or the sentences the list has wrong are not marked");
  assert.deepEqual([...text.matchAll(/<section class="wp" data-c="(\d)"><p class="wp-h"><b>Part (\d)<\/b> <span>sentences (\d+) to (\d+)<\/span><\/p>/g)].map((m) => m.slice(1).map(Number)), [[0, 1, 1, 9], [1, 2, 10, 18], [2, 3, 19, 26], [3, 4, 27, 34]], "the parts are not the text's four paragraphs");
  // the network as drawn: a line a weight that is not nought, five a rule; the units, and the outputs with what they hold
  const net = view.netHtml(W, r, p0);
  assert.deepEqual([(net.match(/<line class="rn-e/g) || []).length, (net.match(/<line class="rn-e neg/g) || []).length, (net.match(/<line class="rn-e[a-z ]* on"/g) || []).length, (net.match(/<circle /g) || []).length, [...net.matchAll(/<tspan class="rn-v" dx="6">([^<]*)<\/tspan>/g)].map((m) => m[1]), net.includes('<text class="rn-p top"') && net.includes(">part 1<tspan"), net.startsWith(`<svg class="rn" id="pg-net" viewBox="0 0 ${view.NET_WIDE} `)],
    [30, 6, 4, 28, ["32", "0", "1", "0"], true, true], "the network drawn is not the list's, with the first sentence's words in it");
  // what the prose says of this run is this run
  const shuffles = Array.from({ length: SHUFFLES }, (_, i) => again({ list: L, shuffle: i + 1 }));
  assert.deepEqual(shuffles.map((x) => [rules.check(W, x).shuffle, x.shuffled.same, x.shuffled.structure.same, x.shuffled.position, x.shuffled.canonical, x.shuffled.moved]), [62, 62, 62, 66, 62, 66, 60, 57].map((moved) => [true, true, true, null, 0, moved]), "the eight shuffles are no longer what the page's words say");
  let full = r;
  const added = [];
  while (!full.none) { full = again({ list: { rules: full.list.rules, def: null }, suggest: true }); if (!full.none) added.push(view.wordOf(W, r, full.list.rules.at(-1)[0])); }
  const ten = again({ list: { rules: Array.from({ length: RULES_MOST }, (_, i) => [i, i % 4]), def: null } });
  assert.deepEqual([added, full.list.rules.length, full.tally.right, full.tally.rest, ten.net.params, ten.table.length / 4, rules.check(W, full), rules.check(W, ten)], [["pulls", "sea"], 8, 34, [8, 8], 474, 1024, WRITE_HOLDS, WRITE_HOLDS], "what the library adds when asked for more, or a list of ten, is no longer what the page's words say");
  assert.deepEqual([r.tests.rules, r.tests.counted, r.tests.wins, r.tests.losses, r.tests.exact, view.apart(r.tests)], [{ right: 26, wrong: 8 }, { right: 33, wrong: 1 }, 0, 7, "1/64", true], "the test is no longer what the page's words say");
  assert.ok(h.includes("with six rules, 64, 32, 16, 8, 4 and 2. The part named last starts at 1. So the first rule that holds outweighs everything after it together, 64 against 63 at the most"), "the page does not say how the rules are weighed");
  assert.ok(h.includes("The network for the six rules has 190 weights: 84, 78 and 28 into its three layers. fastwsp has a law for the size of what its compiler writes, and the law says 190 before anything is compiled. The network is then run at every way the list's words can stand in a sentence, 64 of them for six words, and each answer is held against the list's. They agree at every one. A list of ten rules compiles to 474 weights and has 1,024 points to answer at, which is why the list stops at ten."), "the page does not say how large the network is");
  assert.ok(h.includes(`scales every unit by ${SCALES.slice(0, -1).join(", ")} or ${SCALES.at(-1)}. On the list the page opens with, <a href="/play/rules/?shuffle=1&amp;view=network">shuffle 1</a> leaves 62 of the 190 weights other numbers than they were. The outputs are the same at all 64 points`) && SCALES.join() === "2,3,1/2,1/3", "the page does not say what a shuffle does to its first list");
  assert.ok(h.includes("The reader that goes by position reads nothing from a shuffled network, under any of the eight shuffles: nothing is where it looks. The reader that goes by structure reads the same list every time."), "the page does not say what the two readers make of a shuffle");
  assert.ok(h.includes("On the text built in the six rules are on stones, loaf, dough, tides, wall and moon, and they give 32 of the 34 sentences their part. Ask for more and the library adds pulls and sea, has all 34 right with eight rules, and then has no rule more to suggest: the sentences left are all of one part, and no word tells anything of them."), "the page does not tell the rules the library suggests");
  assert.ok(h.includes(`dealt into ${["", "", "", "", "", "five"][FOLDS]} hands, and for each hand the library suggests a list of six rules from the other four`) && h.includes(`as <a href="/play/weigh/">Weigh the words</a> counts it`), "the page does not say how the test is dealt, or where counting is shown");
  assert.ok(h.includes("On the text built in the lists have 26 of the 34 sentences right, and counting 33. The exact McNemar test looks only at the sentences the two disagree on: the lists have none right that counting has wrong, and counting has seven the other way. Were the two as good as each other, a split as uneven would come up with chance 1/64 (0.02). That is under one in twenty: on this text six rules do worse than counting, by more than a deal's luck."), "the page does not hold the lists against counting as the run has it");
  assert.ok(h.includes(`on the text built in, the list itself: <a href="/play/rules/?rules=stones-4+loaf-1">the first two rules alone</a>, for one.`), "the page gives no link to a list of the reader's own");
  assert.ok(h.includes(`any of a text's ${TERMS_MOST.terms} commonest terms, and a list holds ten rules at the most`) && RULES_MOST === 10 && h.includes(`up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`its first ${SHOWN.sentences} sentences`) && h.includes(`the list of words holds its ${SHOWN.terms} commonest terms`), "the page does not say what a rule may be made of, or how much of a long text it shows");
  // the list's rows, the network's inks and the rule's number before a sentence are in the stylesheet the page loads
  const css = read("src/play/play.css");
  for (const rule of [".pg-view.pg-ruling { container: pg-rl / inline-size; }", '.rl > li { display: grid; grid-template-columns: 1.6em minmax(0, 1fr) auto minmax(0, 12.5em) 98px;', '@container pg-rl (max-width: 600px) {', '.rl-b { width: 30px; height: 30px;', ".rn-e.neg { stroke-dasharray: 4 3; }", ".rn-e.on { stroke: var(--act1); stroke-width: 2.25; }", ".rn-n.top { fill: var(--accent); stroke: var(--accent); }", ".pg-ruled .ws[data-rule]::before { content: attr(data-rule);", ".rn-v { fill: var(--fg); font: 600 11px var(--mono); paint-order: stroke; stroke: var(--bg);"])
    assert.ok(css.includes(rule), `the stylesheet does not hold: ${rule}`);
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, WRITE_STEPS, "Write the rules");
});

test("Write the rules, on the text built in: every dial and every shuffle counted again without the library, the rules suggested by hand, the network run by hand at every point, lists of a reader's own, its edges, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/rules-view.js");
  const { plainDraw } = await import("../src/play/stream.js");
  const { SHOWN } = await import("../src/play/words.js");
  const TEXT = PIECES.join("\n\n"), base = await writeOn(TEXT), { fw, rules, W, r, g, again } = base;
  const { PARTS, SHUFFLES, FOLDS, RULES_MOST, SUGGESTED, SCALES, SHUFFLE, HANDS, SEED, check, fit, settle, asks, fired, restPart, tallyOf, tables, suggestPlain, shuffling, pointAt, ruleAt, answerAt, readLayers, runAt, valuesAt, leads, listText, sizeOf, partAt, kept, worth, pointOf } = rules;
  const L = r.list, R = L.rules.length, word = (x, c) => view.wordOf(x.W, x.r, c), col = (w) => Array.from(r.cols).indexOf(W.shown.indexOf(w));
  // every dial: the run holds against the second count, and the steps it takes are the play's
  const seen = new Set(), stepped = (code, fn) => { seen.add(code); return fn(); };
  for (const parts of PARTS) for (let shuffle = 0; shuffle <= SHUFFLES; shuffle += parts === 4 ? 1 : 4) {
    const x = await writeOn(TEXT, { parts, shuffle }, stepped);
    assert.deepEqual(check(x.W, x.r), WRITE_HOLDS, `parts ${parts}, shuffle ${shuffle}: the run does not hold against the second count`);
    assert.deepEqual([x.r.shuffle, !!x.r.shuffled, x.r.list.rules.length <= SUGGESTED, x.r.net.params, x.r.agrees], [shuffle, shuffle > 0, true, sizeOf(x.r.list.rules.length, x.r.k), "1"], `parts ${parts}, shuffle ${shuffle}: not the network of the list suggested`);
  }
  assert.deepEqual([...seen].filter((c) => c !== "read").sort(), WRITE_STEPS.slice().sort(), "the steps the play takes are not the ones its page lists");
  // the hands: each part's sentences in the order of their draws, dealt in turn
  const hand = new Array(r.n);
  for (let c = 0; c < r.k; c++) {
    const end = c + 1 < r.k ? r.starts[c + 1] : r.n, own = [];
    for (let s = r.starts[c]; s < end; s++) own.push([BigInt.asUintN(64, plainDraw(SEED, HANDS, s)), s]);
    own.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).forEach(([, s], j) => { hand[s] = j % FOLDS; });
  }
  assert.deepEqual(Array.from(r.hand), hand, "the hands are not the draws'");
  // the rules suggested, by hand: of the sentences still unanswered, the word whose holding tells most of the part,
  // in bits, by the plain formula; the library's gain lies about it, and its part is the commonest among the holders
  const part = Array.from({ length: r.n }, (_, s) => partAt(r, s)), H = (counts) => { const n = counts.reduce((a, b) => a + b, 0); return counts.reduce((e, v) => (v ? e - (v / n) * Math.log2(v / n) : e), 0); };
  const holds = (s, c) => g.X[s].c.includes(c), chosen = [];
  for (let i = 0; i < R; i++) {
    const open = Array.from({ length: r.n }, (_, s) => s).filter((s) => !chosen.some((c) => holds(s, c)));
    const prior = H(Array.from({ length: r.k }, (_, p) => open.filter((s) => part[s] === p).length));
    let best = -1, top = 0, to = 0;
    for (let c = 0; c < r.terms; c++) {
      const yes = open.filter((s) => holds(s, c)), no = open.filter((s) => !holds(s, c));
      if (!yes.length) continue;
      const by = (set) => Array.from({ length: r.k }, (_, p) => set.filter((s) => part[s] === p).length);
      const gain = prior - (yes.length / open.length) * H(by(yes)) - (no.length / open.length) * H(by(no));
      if (gain > top + 1e-12) { top = gain; best = c; to = by(yes).indexOf(Math.max(...by(yes))); }
    }
    assert.deepEqual([best, to], L.rules[i], `rule ${i + 1} is not the word that tells most, for the part most of its sentences are of`);
    assert.ok(r.suggested.gains[i][0] <= top + 1e-9 && top <= r.suggested.gains[i][1] + 1e-9 && r.suggested.gains[i][1] - r.suggested.gains[i][0] < 1e-9, `rule ${i + 1}: the library's gain does not enclose ${top}`);
    assert.deepEqual(suggestPlain(g.X, g.part, r.k, r.terms, Uint32Array.from({ length: r.n }, (_, s) => s), L.rules.slice(0, i)).slice(0, 2), L.rules[i]);
    chosen.push(best);
  }
  assert.deepEqual(L.rules.map(([c, to]) => [W.shown[r.cols[c]], to]), [["stones", 3], ["loaf", 0], ["dough", 0], ["tides", 1], ["wall", 3], ["moon", 1]]);
  // the list on sentences, by hand: the first rule whose word a sentence holds
  const answers = Array.from({ length: r.n }, (_, s) => { const i = L.rules.findIndex(([c]) => holds(s, c)); return i < 0 ? R : i; });
  assert.deepEqual([Array.from(r.fired), Array.from(fired(g.X, r.terms, L.rules))], [answers, answers], "a sentence is not answered by the first rule whose word it holds");
  assert.deepEqual([r.tally, tallyOf(r.fired, g.part, L), restPart(g.X, g.part, r.k, r.terms, L.rules, Uint32Array.from({ length: r.n }, (_, s) => s)), restPart(g.X, g.part, r.k, r.terms, [], Uint32Array.from({ length: r.n }, (_, s) => s))], [{ rules: [[7, 7], [6, 6], [3, 3], [5, 5], [1, 1], [2, 2]], rest: [10, 8], right: 32 }, r.tally, 2, 0]);
  // the network, by hand in plain numbers: two units a word, a unit a rule, an output a part, at every point
  const [l1, l2, l3] = r.net.layers, relu = (v) => Math.max(0, v), through = (x) => { const a = l1[0].map((row, u) => relu(row.reduce((n, w, i) => n + Number(w) * x[i], Number(l1[1][u])))), b = l2[0].map((row, u) => relu(row.reduce((n, w, i) => n + Number(w) * a[i], Number(l2[1][u])))); return l3[0].map((row, u) => row.reduce((n, w, i) => n + Number(w) * b[i], Number(l3[1][u]))); };
  assert.deepEqual([l1[0].length, l1[0][0].length, l2[0].length, l2[0][0].length, l3[0].length, l3[0][0].length, l1[2], l2[2], l3[2]], [12, 6, 6, 12, 4, 6, "relu", "relu", "linear"]);
  assert.deepEqual([l1[1], l2[0][2], l3[0].map((row) => row.join(" ")), l3[1]], [["0", "-1", "0", "-1", "0", "-1", "0", "-1", "0", "-1", "0", "-1"], ["0", "0", "0", "0", "1", "-1", "0", "0", "0", "0", "0", "0"], ["0 32 16 0 0 0", "0 0 0 8 0 2", "0 0 0 0 0 0", "64 0 0 0 4 0"], ["0", "0", "1", "0"]], "the network is not laid out as the page says: a pair a word, a unit a rule, the rules weighed by powers of two");
  for (let p = 0; p < 64; p++) {
    const x = pointAt(p, R), outs = through(x), first = x.indexOf(1), want = first < 0 ? L.def : L.rules[first][1];
    assert.deepEqual([outs, outs.indexOf(Math.max(...outs)), ruleAt(x), answerAt(L, x), runAt(readLayers(r.net.layers), x).map(([a, b]) => Number(a) / Number(b)), valuesAt(readLayers(r.net.layers), x).at(-1).map(Number)], [Array.from(r.table.subarray(p * 4, p * 4 + 4)), want, first < 0 ? R : first, want, outs, outs], `point ${p}: the network run by hand is not the table, or does not decide as the list`);
  }
  assert.deepEqual([pointAt(0b100010, 6), sizeOf(6, 4), sizeOf(10, 4), sizeOf(1, 2), listText(L), r.read.structure.text, r.read.position.text], [[1, 0, 0, 0, 1, 0], 190, 474, 11, "if x0 >= 1: 3\nelif x1 >= 1: 0\nelif x2 >= 1: 0\nelif x3 >= 1: 1\nelif x4 >= 1: 3\nelif x5 >= 1: 1\nelse: 2", listText(L), listText(L)]);
  assert.deepEqual([leads([[1n, 2n], [1n, 2n], [1n, 3n]]), leads([[0n, 1n], [5n, 2n], [7n, 3n]])], [0, 1], "of outputs that lead alike the lowest is not the answer");
  // a shuffle, by hand: the order and the scale of every hidden unit from plain draws; the outputs in exact fractions
  const sh = again({ list: L, shuffle: 1 }), S = sh.shuffled, draws = (i) => BigInt.asUintN(64, plainDraw(1, SHUFFLE, i));
  const order = (n, from) => Array.from({ length: n }, (_, u) => u).sort((a, b) => (draws(from + a) < draws(from + b) ? -1 : draws(from + a) > draws(from + b) ? 1 : a - b)), scale = (n, from) => Array.from({ length: n }, (_, v) => SCALES[Number(draws(from + v) % 4n)]);
  assert.deepEqual([S.order, S.scales, shuffling(R, (i) => plainDraw(1, SHUFFLE, i))], [[order(12, 0), order(6, 12)], [scale(12, 18), scale(6, 30)], { order: S.order, scales: S.scales }], "a shuffle's orders and scales are not its draws'");
  const fr = (t) => { const [a, b = "1"] = t.split("/"); return [BigInt(a), BigInt(b)]; }, eq = (x, y) => x[0] * y[1] === y[0] * x[1], times = (x, y) => [x[0] * y[0], x[1] * y[1]];
  // unit v of the first hidden layer is the compiled unit order[v], scaled: its row and its bias by its scale
  S.order[0].forEach((u, v) => { const by = fr(S.scales[0][v]); assert.ok(S.layers[0][0][v].every((w, i) => eq(fr(w), times(fr(l1[0][u][i]), by))) && eq(fr(S.layers[0][1][v]), times(fr(l1[1][u]), by)), `hidden unit ${v} is not unit ${u} scaled by ${S.scales[0][v]}`); });
  // and what goes out of a unit of the second is divided by its scale: the outputs' rows
  S.order[1].forEach((u, v) => { const by = fr(S.scales[1][v]); assert.ok(S.layers[2][0].every((row, c) => eq(times(fr(row[v]), by), fr(l3[0][c][u]))), `what rule unit ${v} sends is not unit ${u}'s, divided by ${S.scales[1][v]}`); });
  let differ = 0;
  r.net.layers.forEach(([rows, bias], l) => { rows.forEach((row, u) => row.forEach((w, i) => { if (w !== S.layers[l][0][u][i]) differ++; })); bias.forEach((b, u) => { if (b !== S.layers[l][1][u]) differ++; }); });
  assert.deepEqual([S.moved, S.same, S.position, S.structure, S.canonical, sh.shuffle, sh.read.position.same], [differ, true, null, { text: listText(L), same: true }, 0, 1, true]);
  for (let p = 0; p < 64; p++) assert.deepEqual(valuesAt(readLayers(S.layers), pointAt(p, R)).at(-1), valuesAt(readLayers(r.net.layers), pointAt(p, R)).at(-1), `point ${p}: the shuffled network's outputs are not the compiled one's`);
  assert.deepEqual(valuesAt(readLayers(S.layers), pointAt(0b100010, 6)), [["1", "0", "0", "0", "1", "0"], ["0", "0", "1/3", "0", "0", "1/2", "0", "0", "0", "0", "0", "0"], ["1/2", "1/2", "0", "0", "0", "0"], ["0", "0", "1", "68"]], "what the shuffled units hold with stones and wall in a sentence is no longer what the tests of the page stand on");
  // a list of a reader's own: made fit, and the same run whole or as a part run again
  assert.deepEqual([fit({ rules: [[3, 1], [3, 2], [-1, 0], [5, 9], [2.5, 0], [7, "2"], ["8", 0]], def: 7 }, 173, 4), fit({ rules: Array.from({ length: 14 }, (_, i) => [i, 0]), def: "1" }, 173, 4).rules.length, fit(null, 173, 4), fit({ rules: [] }, 173, 4), fit({ rules: [[1, 1]], def: null }, 173, 4)], [{ rules: [[3, 1], [7, 2], [8, 0]], def: -1 }, RULES_MOST, null, { rules: [], def: -1 }, { rules: [[1, 1]], def: -1 }], "a list is not made fit: a word once, a part the text has, ten rules at the most");
  assert.deepEqual([settle(W, { parts: 5, shuffle: 99 }), settle(W, { parts: "8", shuffle: "3", suggest: 1 }), settle(W, {}), asks({}), asks({ words: ["a", 2] })], [{ parts: 4, shuffle: 0, list: null, suggest: false }, { parts: 8, shuffle: 3, list: null, suggest: true }, { parts: 4, shuffle: 0, list: null, suggest: false }, [], ["a", "2"]]);
  const mine = { rules: [[col("tides"), 1], [col("loaf"), 0], [col("moon"), 3]], def: 3 }, whole = await writeOn(TEXT, { list: mine, shuffle: 2 }), part2 = again({ list: mine, shuffle: 2 });
  for (const k of ["list", "fired", "tally", "net", "table", "agrees", "read", "shuffle", "shuffled", "none"]) assert.deepEqual(part2[k], whole.r[k], `a list run again as a part does not give the whole run's ${k}`);
  assert.deepEqual([check(W, part2), check(W, whole.r), part2.list, part2.tally], [WRITE_HOLDS, WRITE_HOLDS, mine, { rules: [[5, 5], [6, 6], [2, 0]], rest: [21, 8], right: 19 }]);
  // a link's rules come as words, read beside the text: a word in another form is its term, and one the text has not is left out
  const linked = await writeOn(TEXT, { words: ["tide", "Loaf", "nothing", "moons"], to: [1, 0, 2, 3], def: 3 });
  assert.deepEqual([linked.r.list, check(linked.W, linked.r)], [mine, WRITE_HOLDS], "a link's words do not make the list of their terms");
  // the next rule suggested after a list of the reader's own, and none when the sentences left are all of one part
  const next = again({ list: { rules: mine.rules, def: null }, suggest: true });
  assert.deepEqual([next.list.rules.length, next.none, next.list.rules.slice(0, 3), check(W, next), suggestPlain(g.X, g.part, r.k, r.terms, Uint32Array.from({ length: r.n }, (_, s) => s), mine.rules).slice(0, 2)], [4, false, mine.rules, WRITE_HOLDS, next.list.rules[3]]);
  const eight = again({ list: { rules: [...L.rules, [col("pulls"), 1], [col("sea"), 1]], def: null }, suggest: true });
  assert.deepEqual([eight.none, eight.list.rules.length, eight.tally.right, suggestPlain(g.X, g.part, r.k, r.terms, Uint32Array.from({ length: r.n }, (_, s) => s), eight.list.rules)], [true, 8, 34, null]);
  const full = again({ list: { rules: Array.from({ length: RULES_MOST }, (_, i) => [i, i % 4]), def: 2 }, suggest: true, shuffle: 8 });
  assert.deepEqual([full.list.rules.length, full.none, full.net.params, full.table.length, full.shuffled.same, full.shuffled.position, full.shuffled.structure.same, check(W, full)], [10, false, 474, 4096, true, null, true, WRITE_HOLDS], "a full list is given another rule, or its network of ten does not hold");
  // no rule: nothing to compile, and said so
  const none = again({ list: { rules: [], def: null }, shuffle: 3 });
  assert.deepEqual([none.list, none.net, none.table, none.agrees, none.read, none.shuffle, none.shuffled, none.tally, check(W, none)], [{ rules: [], def: 0 }, null, null, null, null, 0, null, { rules: [], rest: [34, 9], right: 9 }, WRITE_HOLDS]);
  assert.deepEqual([view.listHtml(W, none).split("\n").length, view.netHtml(W, none, 0), view.pointHtml(W, none, 0), view.netCap(none), view.netSays(W, none, 0, 34).join(""), view.ruleSays(W, none, -1).join(""), view.sumSays(none)],
    [1, "", "", "", "No rule, no network. Every sentence goes to part 1. Press a word in the list of words to make a rule of it.", "Every sentence. The list has no rule, so all 34 sentences go to part 1, 9 of them rightly.", "9 of 34 sentences right"]);
  assert.ok(view.answerHtml(W, none, undefined).includes('<p class="pg-said">The list has no rule: every sentence goes to part 1, and <b>9 of the 34 sentences</b> are of it.</p>') && view.answerHtml(W, none, undefined).includes("A list with no rule compiles to nothing: there is no network to read."));
  // what is read out: of a rule, of the words in the network, of a sentence
  assert.deepEqual([view.ruleSays(W, r, 0).join(""), view.ruleSays(W, r, 5).join(""), view.ruleSays(W, r, -1).join("")], [
    "Rule 1. A sentence that holds stones goes to part 4. It answers 7 sentences that no rule above it answers, all rightly. In the network its unit sends 64 to part 4, and all that comes after it in the list sends 63 at the most.",
    "Rule 6. A sentence that holds moon goes to part 2. It answers 2 sentences that no rule above it answers, all rightly. In the network its unit sends 2 to part 2, and all that comes after it in the list sends 1 at the most.",
    "Any other sentence. 10 sentences hold none of the list's words and go to part 3, 8 of them rightly. In the network that part's output starts at 1, before any rule speaks."]);
  const wrong = again({ list: { rules: [[col("sea"), 2], [col("sea") + 1, 0], [col("tides"), 0]], def: null } });
  assert.deepEqual([view.didSays(...wrong.tally.rules[0]), view.didSays(7, 7), view.didSays(1, 1), view.didSays(1, 0), view.didSays(0, 0), view.didSays(9, 4), view.ruleSays(W, wrong, 0)[1].split(". ")[1]], ["2 sentences, none right", "7 sentences, all right", "1 sentence, right", "1 sentence, wrong", "no sentence", "9 sentences, 4 right", "It answers 2 sentences that no rule above it answers, none of them rightly"]);
  const idle = again({ list: { rules: [[col("stones"), 3], [col("stones") + 0, 3], [col("wall"), 3], [col("dry"), 0]], def: null } }), dryAt = idle.list.rules.findIndex(([c]) => c === col("dry"));
  assert.deepEqual([idle.tally.rules[dryAt], view.ruleSays(W, idle, dryAt)[1].split(". ")[1], view.listHtml(W, idle).split("\n")[dryAt].includes('<span class="rl-did rl-idle">no sentence</span>')], [[0, 0], "It answers no sentence: the rules above it answer every sentence that holds the word", true], "a rule that answers nothing is not said to");
  const p30 = pointOf(g, L, 30), stands = (p) => Array.from({ length: r.n }, (_, s) => pointOf(g, L, s)).filter((q) => q === p).length;
  assert.deepEqual([p30, pointOf(g, L, 0), view.netSays(W, r, p30, stands(p30)).join(""), view.netSays(W, r, 0, stands(0)).join(""), view.netSays(W, r, 63, stands(63)).join(""), view.netSays(W, sh, p30).join("")], [0b100010, 0b010000,
    "With stones and wall. Rule 1 answers first, on stones: part 4. The outputs are 0, 0, 1 and 68, and the largest is part 4's. 6 sentences of the text stand so.",
    "With none of the list's words. No rule answers, so part 3. The outputs are 0, 0, 1 and 0, and the largest is part 3's. 10 sentences of the text stand so.",
    "With stones, loaf, dough, tides, wall and moon. Rule 1 answers first, on stones: part 4. The outputs are 48, 10, 1 and 68, and the largest is part 4's. No sentence of the text holds just these of the list's words, and the network answers all the same.",
    "With stones and wall. Rule 1 answers first, on stones: part 4. The outputs are 0, 0, 1 and 68, and the largest is part 4's."]);
  assert.deepEqual([view.sentenceSays(W, r, 0).join(""), view.sentenceSays(W, r, 9).join(""), view.sentenceSays(W, r, 20).join("")], [
    "Sentence 1, of part 1. Rule 2 answers it, on loaf: part 1, right. In the test, a list suggested without it has it right, and counting has it right.",
    "Sentence 10, of part 2. No rule answers it, so it goes to part 3: wrong, for it is of part 2. In the test, a list suggested without it has it wrong, for part 3, and counting has it right.",
    "Sentence 21, of part 3. No rule answers it, so it goes to part 3: right. In the test, a list suggested without it has it wrong, for part 2, and counting has it right."]);
  assert.deepEqual([view.netCap(r), view.netCap(sh), view.netLabel(W, sh, p30)], [
    "190 weights, as the size law says for 6 rules and 4 parts: each word has two units that step, each rule one unit, each part one output. A unit is lit where it holds more than nought, with the number it holds.",
    "190 weights, as the size law says for 6 rules and 4 parts: each word has two units that step, each rule one unit, each part one output. Shuffle 1 put the hidden units in another order and scaled each one, in by a number and out by one over it: 62 of the weights are other numbers now, and every output is the same.",
    "The network the list compiles to, its hidden units shuffled: 6 inputs, a word each; 12 units that step, two a word; 6 units, a rule each; and 4 outputs, a part each. As the words stand, the output of part 4 is the largest."]);
  // the drawing: the same lines whatever the width, the lit ones those out of a unit that holds something; narrow, the parts' names are short
  const wide = view.netHtml(W, sh, p30), narrow = view.netHtml(W, sh, p30, 300), lit = (s) => (s.match(/<line class="rn-e[a-z ]* on"/g) || []).length, vals = (s) => [...s.matchAll(/<text class="rn-v"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  assert.deepEqual([(wide.match(/<line /g) || []).length, (narrow.match(/<line /g) || []).length, lit(wide), lit(narrow), vals(wide), vals(narrow), narrow.includes(">p. 4<tspan") && !narrow.includes(">part 4<"), wide.includes(">part 4<tspan"), narrow.startsWith('<svg class="rn" id="pg-net" viewBox="0 0 300 ')], [30, 30, 8, 8, ["1/3", "1/2", "1/2", "1/2"], ["1/3", "1/2", "1/2", "1/2"], true, true, true]);
  // what a rule of each word would do, for the list's ring: of the sentences the list leaves, how many hold it, and the part most are of
  const w = worth(g, L), w0 = worth(g, { rules: [] });
  assert.deepEqual([w.open, w.holds[col("stones")], w.holds[col("sea")], w.to[col("sea")], w.right[col("sea")], w0.open, w0.holds[col("stones")], w0.to[col("stones")], w0.right[col("stones")], Array.from(kept(W, r).part), kept(W, r).T], [10, 0, 1, 1, 1, 34, 7, 3, 7, part, 173]);
  // the test, by hand: each hand answered by a list suggested from the others
  const held = new Array(r.n);
  for (let h2 = 0; h2 < FOLDS; h2++) {
    const out = [], rest = [];
    for (let s = 0; s < r.n; s++) (hand[s] === h2 ? out : rest).push(s);
    const rs = [];
    while (rs.length < SUGGESTED) { const n = suggestPlain(g.X, g.part, r.k, r.terms, Uint32Array.from(rest), rs); if (!n) break; rs.push([n[0], n[1]]); }
    const def = restPart(g.X, g.part, r.k, r.terms, rs, Uint32Array.from(rest));
    assert.deepEqual(r.tests.lists[h2], { rules: rs, def }, `the list suggested without hand ${h2 + 1} is not the one counted here`);
    for (const s of out) { const i = rs.findIndex(([c]) => holds(s, c)); held[s] = i < 0 ? def : rs[i][1]; }
  }
  assert.deepEqual([Array.from(r.tests.held), r.tests.rules, r.tests.counted, r.tests.wins, r.tests.losses, r.tests.exact, view.chance(r.tests)], [held, { right: 26, wrong: 8 }, { right: 33, wrong: 1 }, 0, 7, "1/64", "1/64 (0.02)"]);
  assert.equal(view.handsHtml(W, r).split("\n")[0], '<li><span class="rl-hand">Without hand 1</span> stones → 4, tides → 2, pulls → 2, wall → 4, loaf → 1, dough → 1; any other → 3</li>');
  // the second count, as the answer writes it: while it counts, where it could not run, and each part that fails
  assert.ok(view.answerHtml(W, r, undefined).endsWith('<p class="pg-again">Counting it again in whole numbers…</p>'));
  assert.ok(view.answerHtml(W, r, { ok: false, why: "its Worker <stopped>" }).endsWith('<p class="pg-again no">The second count could not run: its Worker &lt;stopped&gt;.</p>'));
  for (const k of Object.keys(WRITE_HOLDS)) {
    const a = view.answerHtml(W, r, { ok: true, ...WRITE_HOLDS, [k]: false });
    assert.deepEqual([(a.match(/class="pg-not">✗/g) || []).length, (a.match(/class="pg-yes">✓/g) || []).length, a.includes('<p class="pg-again no">')], [1, 7, true], `a second count that fails on ${k} is not said to`);
  }
  // a wrong result is caught, each by the part of the count that covers it
  const layers = (ls) => ls.map(([rows, bias, act]) => [rows.map((row) => row.slice()), bias.slice(), act]);
  const copy = (y) => ({ ...y, starts: y.starts.slice(), cols: y.cols.slice(), hand: y.hand.slice(), suggested: { rules: y.suggested.rules.map((x) => x.slice()), def: y.suggested.def, gains: y.suggested.gains.map((x) => x.slice()) }, list: { rules: y.list.rules.map((x) => x.slice()), def: y.list.def }, fired: y.fired.slice(), tally: { rules: y.tally.rules.map((x) => x.slice()), rest: y.tally.rest.slice(), right: y.tally.right },
    net: { ...y.net, layers: layers(y.net.layers) }, table: y.table.slice(), read: { structure: { ...y.read.structure }, position: y.read.position && { ...y.read.position } }, shuffled: y.shuffled && { ...y.shuffled, order: y.shuffled.order.map((x) => x.slice()), scales: y.shuffled.scales.map((x) => x.slice()), layers: layers(y.shuffled.layers), structure: { ...y.shuffled.structure } },
    tests: { ...y.tests, held: y.tests.held.slice(), heldCounted: y.tests.heldCounted.slice(), lists: y.tests.lists.map((l) => l && { rules: l.rules.map((x) => x.slice()), def: l.def }), rules: { ...y.tests.rules }, counted: { ...y.tests.counted } } });
  const faults = [
    ["parts", (y) => { y.starts[1] += 1; }], ["parts", (y) => { y.hand[0] = (y.hand[0] + 1) % FOLDS; }], ["parts", (y) => { y.cols[0] = y.cols[1]; }], ["parts", (y) => { y.by = "sentences"; }], ["parts", (y) => { y.terms -= 1; }], ["parts", (y) => { y.n += 1; }],
    ["suggested", (y) => { y.suggested.rules[5][0] = col("pulls"); }], ["suggested", (y) => { y.suggested.rules[0][1] = 0; }], ["suggested", (y) => { y.suggested.def = 0; }], ["suggested", (y) => { y.suggested.rules.pop(); y.suggested.gains.pop(); }], ["suggested", (y) => { y.suggested.gains[2] = [0.1, 0.2]; }], ["suggested", (y) => { const t = y.suggested.rules[1]; y.suggested.rules[1] = y.suggested.rules[2]; y.suggested.rules[2] = t; }],
    ["answers", (y) => { y.fired[0] = 0; }], ["answers", (y) => { y.tally.right += 1; }], ["answers", (y) => { y.tally.rules[2][1] -= 1; }], ["answers", (y) => { y.tally.rest[0] += 1; }], ["answers", (y) => { y.list.def = -1; }], ["answers", (y) => { y.list.rules[1][0] = y.list.rules[0][0]; }], ["answers", (y) => { y.list.rules[3][1] = 9; }],
    ["network", (y) => { y.table[7] += 1; }], ["network", (y) => { y.net.params += 1; }], ["network", (y) => { y.net.law -= 1; }], ["network", (y) => { y.agrees = "63/64"; }], ["network", (y) => { y.net.layers[2][0][3][0] = "63"; }], ["network", (y) => { y.net.layers[0][1][1] = "0"; }], ["network", (y) => { y.net.layers[1][2] = "linear"; }], ["network", (y) => { y.table = y.table.slice(4); }], ["network", (y) => { y.net = null; }],
    ["read", (y) => { y.read.structure.same = false; }], ["read", (y) => { y.read.structure.text = y.read.structure.text.replace("x1 >= 1: 0", "x1 >= 1: 1"); }], ["read", (y) => { y.read.structure = null; }], ["read", (y) => { y.read.position = null; }], ["read", (y) => { y.read.position.text += "\n"; }],
    ["held", (y) => { y.tests.held[19] = 0; }], ["held", (y) => { y.tests.heldCounted[33] = 0; }], ["held", (y) => { y.tests.lists[2].rules[0][1] = 1; }], ["held", (y) => { y.tests.lists[4].def = 0; }], ["held", (y) => { y.tests.lists.pop(); }],
    ["score", (y) => { y.tests.wins += 1; }], ["score", (y) => { y.tests.losses -= 1; }], ["score", (y) => { y.tests.exact = "1/32"; }], ["score", (y) => { y.tests.lo = 0.6; y.tests.hi = 0.7; }], ["score", (y) => { y.tests.rules.right += 1; }], ["score", (y) => { y.tests.counted.wrong += 1; }],
  ];
  for (const [k, spoil] of faults) {
    const y = copy(r);
    spoil(y);
    assert.equal(check(W, y)[k], false, `a wrong result is not caught: ${spoil}`);
  }
  const shFaults = [(y) => { y.shuffled.order[0][0] = y.shuffled.order[0][1]; }, (y) => { y.shuffled.scales[1][2] = y.shuffled.scales[1][2] === "2" ? "3" : "2"; }, (y) => { y.shuffled.layers[0][0][3][3] = "5"; }, (y) => { y.shuffled.layers[2][0][0][5] = "65"; }, (y) => { y.shuffled.same = false; }, (y) => { y.shuffled.moved += 1; }, (y) => { y.shuffled.structure.same = false; }, (y) => { y.shuffled.structure = null; }, (y) => { y.shuffled.position = { text: "if x0 >= 1: 0\nelse: 1", same: false }; }, (y) => { y.shuffled.canonical = 3; }, (y) => { y.shuffled = null; }, (y) => { y.shuffle = 2; }];
  for (const spoil of shFaults) {
    const y = copy(sh);
    spoil(y);
    assert.equal(check(W, y).shuffle, false, `a wrong shuffle is not caught: ${spoil}`);
  }
  assert.deepEqual([check(W, copy(r)), check(W, copy(sh))], [WRITE_HOLDS, WRITE_HOLDS], "a copy of the run does not hold");
  // a chance the library gives no fraction for is still held between its two ends
  assert.equal(check(W, { ...copy(r), tests: { ...r.tests, exact: null } }).score, true);
  // a text too short to divide: nothing to write, and said so; one just long enough has two parts
  const short = await writeOn("One sentence here. And a second one. A third to end.");
  assert.deepEqual([short.r.k, short.r.tests, short.r.suggested, short.r.net, check(short.W, short.r), view.sumSays(short.r), view.listHtml(short.W, short.r), view.listCap(short.r), view.netHtml(short.W, short.r, 0), view.rowsHtml(short.r), view.testSays(short.r), view.handsHtml(short.W, short.r), view.netSays(short.W, short.r, 0).join(""), view.ruleSays(short.W, short.r, 0).join("")],
    [0, null, null, null, WRITE_HOLDS, "too short to divide", '<li class="rl-none">The text is too short to divide into parts.</li>', "", "", '<tr class="pg-norow"><td colspan="5">The text is too short to divide into parts: each part needs two sentences.</td></tr>', "", "", "The text is too short to divide into parts.", "The text is too short to divide into parts."]);
  assert.ok(view.answerHtml(short.W, short.r, { ok: true, ...WRITE_HOLDS }).includes("The text is 3 sentences: too short to divide into parts.") && view.textHtml(short.W, short.r)[0].startsWith('<p class="tx"><span class="ws" data-s="0">One sentence here.</span>'), "a text too short to divide is not said to be, or is not drawn");
  const four = await writeOn("The mill grinds grain. The mill wheel turns.\n\nThe forge burns charcoal. The forge fire glows.", { parts: 8 });
  assert.deepEqual([four.r.k, four.r.asked, Array.from(four.r.starts), check(four.W, four.r), four.r.list.rules.map(([c, to]) => [word(four, c), to]), four.r.list.def, four.r.tally.right, four.r.net.params, [four.r.tests.rules.right, four.r.tests.counted.right, four.r.tests.wins, four.r.tests.losses, four.r.tests.exact]], [2, 8, [0, 2], WRITE_HOLDS, [["mill", 0]], 1, 4, 11, [4, 4, 0, 0, "1"]]);
  assert.ok(view.answerHtml(four.W, four.r, undefined).includes("divided into <b>2 parts</b>, not the 8 asked for: a part needs two sentences") && view.answerHtml(four.W, four.r, undefined).includes("Run at all 2 ways its word can stand in a sentence, it decides as the list at every one."));
  // a text whose parts hold the same words: the library has no rule to suggest, and the page opens on a list with none;
  // with a hand held out the parts are no longer alike, and the lists of the test have a rule or two
  const alike = await writeOn(Array.from({ length: 4 }, () => "The mill grinds grain. The mill wheel turns. The grain is ground.").join("\n\n"));
  assert.deepEqual([alike.r.k, alike.r.suggested, alike.r.list, alike.r.net, alike.r.tally.right, check(alike.W, alike.r), alike.r.tests.lists.map((l) => l && l.rules.length)], [4, { rules: [], def: 0, gains: [] }, { rules: [], def: 0 }, null, 3, WRITE_HOLDS, [1, 1, 2, null, null]], "a text whose parts are alike is given a rule, or a hand that holds no sentence a list");
  // a text's own marks are its words, never markup
  const evil = await writeOn(`The <b>mill</b> grinds "grain" & more. The mill wheel turns <i>slowly</i>.\n\nThe forge burns <script>charcoal</script>. The forge fire glows & glows.`, { parts: 2 });
  const eg = kept(evil.W, evil.r), ep = pointOf(eg, evil.r.list, 0);
  for (const out of [view.textHtml(evil.W, evil.r, 0)[0], view.listHtml(evil.W, evil.r, 0), view.pointHtml(evil.W, evil.r, ep), view.netHtml(evil.W, evil.r, ep), view.rowsHtml(evil.r), view.handsHtml(evil.W, evil.r), view.answerHtml(evil.W, evil.r, undefined)])
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|tr|th|td|button|select|option|label|li|svg|g|rect|line|circle|text|tspan|section)\b/, `the play writes a ${tag}`);
  assert.deepEqual([...view.textHtml(evil.W, evil.r, 0)[0].matchAll(/<span class="ws[^"]*" data-s="\d+"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => decode(m[1])), evil.W.sentences, "a text's own marks are not kept as its words");
  // a long text: every sentence answered by the list, the rules from its commonest terms, the text drawn in part
  let rng = 20261223;
  const rnd = () => { rng = (rng + 0x6d2b79f5) | 0; let t = Math.imul(rng ^ (rng >>> 15), 1 | rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const syll = ["ba", "ko", "ri", "tu", "len", "mar", "vi", "so", "dra", "pel", "nu", "gha", "te", "wo", "shi", "an"], vocab = Array.from({ length: 900 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + "n");
  const many = Array.from({ length: 1200 }, (_, i) => { const subject = Math.floor(i / 300), ws = Array.from({ length: 7 + Math.floor(rnd() * 9) }, () => (rnd() < 0.35 ? vocab[600 + subject * 75 + Math.floor(rnd() * rnd() * 75)] : vocab[Math.floor(rnd() * rnd() * 600)])); return `${ws[0][0].toUpperCase()}${ws[0].slice(1)} ${ws.slice(1).join(" ")}.${i % 12 === 11 ? "\n\n" : ""}`; }).join(" ");
  const big = await writeOn(many), [bigText, bigNote, bigDrawn] = view.textHtml(big.W, big.r, 0);
  assert.deepEqual([big.r.n, big.r.k, big.r.by, check(big.W, big.r), big.r.terms, big.r.all > 300, big.r.fired.length, big.r.list.rules.length, big.r.tally.rules.reduce((a, [n]) => a + n, 0) + big.r.tally.rest[0], bigDrawn, bigNote, Array.from(big.r.hand).every((h2) => h2 < FOLDS)], [1200, 4, "paragraphs", WRITE_HOLDS, 300, true, 1200, SUGGESTED, 1200, SHOWN.sentences, "The first 400 of the text's 1,200 sentences are drawn.", true], "a long text is not answered sentence by sentence, or its rules are not of its commonest terms");
  assert.ok((bigText.match(/<span class="ws/g) || []).length === SHOWN.sentences && big.r.tests.rules.right + big.r.tests.rules.wrong === 1200);
});

// The plays name one another twice. In the bar, a row of one line at every width: the names in the plays' order for a
// reader of the markup, the play's own set first by the style sheet, and beside the row a button the page's script
// shows where the row has more than it has room for. Under the play, a list of the others, each with a line on what a
// reader does there, word for word the same on every page.
// /play/squeeze/, the eighth play, in the same frame: reached from the other plays and from the sitemap and llms.txt;
// its dials, its slider and its steps as its modules have them; and the run it opens with, written into the page
// when the site was built, held against the play run here.
const SQUEEZE_STEPS = ["LEX-SPLIT", "LEX-PORTER", "SEED-STREAMS", "LEX-HASHING", "DATA-NAIVE-BAYES", "STAT-SELECTIVE", "STAT-MCNEMAR", "TEXT-GRAMMAR", "NET-FORWARD", "NET-REJECT-OPTION"];
const SQUEEZE_HOLDS = { parts: true, hash: true, weights: true, answers: true, score: true, view: true };
async function squeezeOn(text, opts = {}, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const squeeze = await import("../src/play/squeeze.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const o = { ...squeeze.DEFAULTS, ...opts }, W = readWords(fw, rules, text, step, squeeze.asks(o));
  return { fw, squeeze, W, r: squeeze.run(fw, W, squeeze.settle(W, o), step) };
}
test("Squeeze the words is a page of its own in the playground's frame: its dials, its slider, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/squeeze/", h = html[path];
  assert.ok(h, `no ${path}`);
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/squeeze-view.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { squeeze, W, r } = await squeezeOn(PIECES.join("\n\n"));
  const { PARTS, WAYS, SLOTS, DEFAULTS, FOLDS } = squeeze, i = squeeze.levelOf(r, DEFAULTS.slots), R = squeeze.reading(W, r, i), v = r.view;
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Squeeze the words out");
  assert.ok(read("dist/llms.txt").includes(`- [Squeeze the words](${SITE.url}${path}): the playground's eighth play`), "llms.txt leaves Squeeze the words out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Squeeze the words's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Squeeze the words</span></li></ol></nav>'), "Squeeze the words's breadcrumb is not FastWSP, Play, Squeeze the words");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <strong aria-current="page">Squeeze the words</strong> <a href="/play/stops/">Where it stops</a></nav>'), "Squeeze the words does not lead back to the other plays");
  for (const other of ["/play/", "/play/find/", "/play/guess/", "/play/turns/", "/play/weigh/", "/play/learn/", "/play/rules/"]) assert.ok(html[other].includes(`<a href="${path}">Squeeze the words</a>`), `${other} does not lead to Squeeze the words`);
  assert.match(h, /<h1>Squeeze the words<\/h1>/);
  // the dials offer what the play takes, set at its defaults; the slider stands at the slots the page opens with, a stop a number of slots
  const options = (id) => [...(h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`)) || [, ""])[1].matchAll(/<option(?: value="([^"]*)")?( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1] ?? m[3], on: !!m[2] }));
  assert.deepEqual(options("pg-parts"), PARTS.map((x) => ({ value: String(x), on: x === DEFAULTS.parts })), "the parts' dial is not the play's");
  assert.deepEqual(options("pg-way"), Array.from({ length: WAYS }, (_, w) => ({ value: String(w + 1), on: w + 1 === DEFAULTS.way })), "the way's dial is not the play's ways");
  assert.deepEqual([r.levels, i, r.levels[i]], [[2, 4, 8, 16, 32, 64, 128, 256], 5, DEFAULTS.slots], "the text built in is not squeezed into two slots to 256, the page opening at 64");
  assert.ok(h.includes(`<label class="pg-ctl pg-ctl-t"><span>Slots</span><input type="range" id="pg-slots" min="0" max="${r.levels.length - 1}" step="1" value="${i}"><output id="pg-slots-out" for="pg-slots">64</output></label>`), "the slider is not a stop a number of slots, standing at the page's own");
  // the places the arrow keys work in can be reached by the keyboard in any browser, scrolling or not
  for (const id of ["pg-view-slots", "pg-view-text", "pg-view-curve", "pg-view-sentence"]) assert.match(h, new RegExp(`<div class="pg-view [a-z -]+" id="${id}" tabindex="0" role="group" aria-label="[^"]+"`), `#${id} cannot take the keys`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)"><span class="pg-the">the <\/span>([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["slots", "true", "slots"], ["text", "false", "text"], ["curve", "false", "curve"], ["sentence", "false", "sentence"]], "the views are not the slots, the text, the curve and the sentence");
  const script = read("src/play/squeeze-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // what the page reads out under a pointer goes by the site's one rule of what a pointer points at
  assert.ok(script.includes('import { pointed } from "../site/pointed.js";') && script.includes('pointed(ui.grid, ".sq-c", (c) => hot(+c.dataset.j));') && !/addEventListener\("(?:pointerover|pointerenter|mouseover|mouseenter|pointermove)"/.test(script.replace('ui.curve.addEventListener("pointermove", overCurve);', "")), "a slot is read out under a pointer by another rule than the site's");
  // the run the page opens with is the play run here, written by what the page writes it with
  const c = squeeze.check(W, r);
  assert.deepEqual(c, SQUEEZE_HOLDS, "the run the page opens with does not hold against a second count");
  assert.deepEqual([r.asked, r.k, r.way, v.s], [DEFAULTS.parts, 4, DEFAULTS.way, 0], "the page's first run is not the default one, its first sentence in view");
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.ok(h.includes(`<p class="pg-h pg-title" id="pg-title">Squeezed into <b id="pg-what">64 slots</b></p>`), "the page does not name the slots it opens at");
  assert.ok(h.includes(`<div id="pg-grid" role="group" aria-label="${esc(view.gridLabel(r, R))}">\n${view.gridHtml(r, R)}\n      </div>`), "the slots in the page are not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-grid-cap">${esc(view.gridSays(r, R))}</p>`), "the page does not say what the squeeze did to the words");
  const [text, drawn, sentences] = view.textHtml(W, r, i, v.s);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, part by part, is not the play's");
  assert.deepEqual([drawn, sentences], ["", r.n], "the text built in is not drawn whole");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "table of the slots"), view.rowsHtml(r, i), "the table of every number of slots in the page is not the play's");
  assert.ok(h.includes(`<svg id="pg-curve" class="pg-chart" role="img" aria-label="${esc(view.curveSays(r))}"></svg>`), "the curve does not say what it shows to a reader who cannot see it");
  assert.ok(h.includes(`<ol class="sq-ladder" id="pg-ladder" aria-label="The answer this sentence gets at each number of slots">${view.ladderHtml(r, v, i)}</ol>`), "the sentence's answers up the slots are not the play's");
  assert.equal(part(/<tbody id="pg-walk">([\s\S]*?)<\/tbody>/, "sentence slot by slot"), view.wordsHtml(W, r, R, v, i), "the sentence slot by slot in the page is not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-walk-cap">${esc(view.viewSays(r, v, i))}</p>`), "the page does not say what the networks make of the sentence in view");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(W, r, R, i, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r, i))}</span>`) && view.sumSays(r, i) === "26 of 34 sentences right · every word its own: 33", "the page does not say how the squeezed network does");
  // the slots: a square each, the words in them all the text's, the empty ones dashed and none tinted
  const cells = [...view.gridHtml(r, R).matchAll(/<li class="sq-c( e| b[0-4])" data-j="(\d+)">(\d*)<\/li>/g)];
  assert.deepEqual([cells.length, cells.map((m) => +m[2]).every((j, at) => j === at), cells.reduce((a, m) => a + Number(m[3] || 0), 0), cells.filter((m) => m[1] === " e").length, cells.every((m) => (m[1] === " e") === (m[3] === ""))], [64, true, r.terms, 7, true], "the squares are not the 64 slots in order, holding the text's 173 words between them, seven of them empty");
  assert.ok(view.gridHtml(r, R).startsWith('<ol class="sq-grid" data-slots="64">') && h.includes('<span class="pg-key sk-1"></span>under half a bit, <span class="pg-key sk-2"></span>half a bit or more, <span class="pg-key sk-3"></span>one bit, <span class="pg-key sk-4"></span>two.'), "the squares are not keyed by how far a slot leans");
  // the text itself, word for word: a sentence a span, and those the squeeze lost or won marked
  const spans = [...text.matchAll(/<span class="ws([a-z ]*)" data-s="(\d+)"(?: data-says="([^"]*)")?>([\s\S]*?)<\/span>/g)];
  assert.deepEqual(spans.map((m) => +m[2]), Array.from({ length: r.n }, (_, s) => s), "the sentences are not in the text's order");
  assert.deepEqual(spans.map((m) => decode(m[4])), W.sentences, "the text in the page is not its sentences, word for word");
  assert.deepEqual(spans.filter((m) => m[1].trim()).map((m) => [+m[2], m[1].trim(), m[3] ?? null]),
    [[0, "on", null], [5, "no", "lost → part 4"], [6, "no", "lost → part 4"], [7, "no", "lost → part 3"], [9, "no", "lost → part 4"], [13, "no", "lost → part 1"], [19, "won", "won"], [20, "no", "lost → part 2"], [23, "no", "lost → part 2"], [25, "no", "lost → part 1"]], "the sentence in view and those the squeeze lost and won are not marked so");
  // the sentence in view: its answer at each number of slots, and its counted words a row each
  assert.deepEqual([...view.ladderHtml(r, v, i).matchAll(/<button type="button" class="sq-step (ok|no|mute)" data-level="(\d)" aria-pressed="(true|false)" aria-label="([^"]+)"><b>(\d+)<\/b><span>([^<]+)<\/span><\/button>/g)].map((m) => [m[1], +m[2], m[3], m[5], m[6]]),
    [["no", 0, "false", "2", "✗ 4"], ["no", 1, "false", "4", "✗ 2"], ["no", 2, "false", "8", "✗ 2"], ["no", 3, "false", "16", "✗ 2"], ["ok", 4, "false", "32", "✓ 1"], ["ok", 5, "true", "64", "✓ 1"], ["ok", 6, "false", "128", "✓ 1"], ["ok", 7, "false", "256", "✓ 1"]], "the first sentence is not wrong under 32 slots and right from there");
  assert.ok(view.ladderHtml(r, v, i).endsWith('<li class="sq-alone ok"><b>own</b><span>✓ 1</span></li>'), "the ladder does not end with every word its own");
  assert.deepEqual([...view.wordsHtml(W, r, R, v, i).matchAll(/<tr data-t="\d+"><td><button type="button" class="pg-pick" data-t="\d+">([^<]+)<\/button><\/td><td class="sq-hash pg-wide">…([01]+)<b>([01]+)<\/b><\/td><td class="n">(\d+)<\/td>/g)].map((m) => [m[1], m[2].length + m[3].length, parseInt(m[3], 2), +m[4]]),
    [["bake", 12, 32, 32], ["loaf", 12, 3, 3], ["bread", 12, 5, 5], ["need", 12, 45, 45], ["flour", 12, 7, 7], ["water", 12, 48, 48], ["salt", 12, 1, 1], ["yeast", 12, 1, 1]], "the first sentence's counted words are not a row each, the bits in bold the slot");
  // what the prose says of this run is this run
  assert.ok(h.includes(`counts a network from such a text with a weight for each word towards each part: on this text, 173 words and 696 weights.`) && h.includes("The play has counted every number of slots already, from two to 256."), "the page does not say how many weights every word its own takes, or how far the slots go");
  const tide = W.terms.indexOf("tide");
  assert.deepEqual([W.shown[tide], squeeze.hexOf(r, tide), squeeze.slotIn(r.low[tide], 64), squeeze.slotIn(r.low[tide], 32), R.of[49].length], ["tides", "1e6b89ef2eb27931", 49, 17, 5]);
  assert.ok(h.includes(`tides is counted as its stem, tide, and tide hashes to <code>1e6b89ef2eb27931</code>. Every number of slots here is a power of two, so the remainder is the hash's last bits: at 64 slots its last six, 110001, which is slot 49. There it meets 4 other words. <a href="/play/squeeze/?word=tides">Follow tides</a> and move the slider: at 32 slots one bit fewer is read, and it is in slot 17, with every word of the slot that folded onto it.`), "the word the page follows is not hashed, or does not fall, as it says");
  assert.ok(h.includes("every word its own weight gives 33 of the 34 sentences to their own part. At 64 slots, 260 weights in place of 696, the network gives 26. At two slots it gives six. And at 256 slots, more than there are words, 86 words still share a slot: chance does not spread them evenly."), "the squeeze the page's words give is not the run's");
  assert.ok(h.includes("At 64 slots the squeeze loses eight and wins one: a chance of 5/128 (0.04).") && h.includes(`Here 16 slots get 15 right and 8 get 19: which words meet matters as much as how many. <a href="/play/squeeze/?way=2&amp;view=curve">Take another way</a> and the curve is another curve.`), "the test, or the dip, the page's words give is not the run's");
  assert.ok(h.includes(`dealt into ${["", "", "", "", "", "five"][FOLDS]} hands, and each hand is answered by a network counted on the other four, at every number of slots`) && h.includes(`no more than 2<i>n</i> + 1 units of 2<sup>−${r.f}</sup>`), "the page does not say how the test is dealt, or what lead is no answer");
  assert.ok(h.includes(`no further than ${SLOTS.at(-1).toLocaleString("en-GB")}. A text may be up to ${TEXT_MOST.toLocaleString("en-GB")} characters`) && h.includes(`its first ${SHOWN.sentences} sentences`) && h.includes(`its ${SHOWN.terms} commonest terms`) && h.includes(`the first ${view.GRID_MOST.toLocaleString("en-GB")} slots are drawn a square each`), "the page does not say how much of a long text it takes and shows");
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, SQUEEZE_STEPS, "Squeeze the words");
});

test("Squeeze the words, on the text built in: every dial counted again without the library, the hash against the library's and by hand, the slots' fold, every word its own as Weigh the words counts it, the sums against the library's scores, its edges, and a wrong result caught", async () => {
  const { PIECES } = await import("../src/notebook/tiling.js");
  const view = await import("../src/play/squeeze-view.js");
  const weigh = await import("../src/play/weigh.js");
  const { mcnemarPlain } = await import("../src/play/learn.js");
  const { SHOWN } = await import("../src/play/words.js");
  const TEXT = PIECES.join("\n\n"), base = await squeezeOn(TEXT), { fw, squeeze, W, r } = base;
  const { PARTS, WAYS, SLOTS, FOLDS, F, DEAL, DEFAULTS, check, levelsOf, salted, slotIn, need, settle, netOf, partOf, weigh: weighOne, again, fnvPlain, levelOf, weightsOf, leansOf, reading, pulls, hexOf } = squeeze;
  const T = r.terms, L = r.levels.length, i = levelOf(r, DEFAULTS.slots), R = reading(W, r, i);
  // every dial: the play holds against the plain count, and the steps it takes are its own, a count a number of slots
  for (const parts of PARTS) for (let way = 1; way <= WAYS; way++) {
    const codes = [], x = await squeezeOn(TEXT, { parts, way }, (code, fn) => { codes.push(code); return fn(); });
    assert.deepEqual(check(x.W, x.r), SQUEEZE_HOLDS, `${parts} parts, way ${way}: the play does not hold against a second count`);
    assert.deepEqual([...new Set(codes)].filter((c) => c !== "read"), SQUEEZE_STEPS, `${parts} parts, way ${way}: the steps taken are not the play's, in the order the page lists them`);
    const n = (code) => codes.filter((c) => c === code).length;
    assert.deepEqual([n("SEED-STREAMS"), n("LEX-HASHING"), n("DATA-NAIVE-BAYES"), n("STAT-SELECTIVE"), n("STAT-MCNEMAR"), n("TEXT-GRAMMAR"), n("NET-FORWARD"), n("NET-REJECT-OPTION")], [1, 1 + 2 * L, L + 1, 2 * L + 1, L, L + 1, L + 1, L + 1], `${parts} parts, way ${way}: the calls are not a count a number of slots`);
  }
  // the default run, as it is: the parts, the deal, and at each number of slots the right, the wrong, the wins and losses and the chance
  assert.deepEqual([Array.from(r.starts), r.by, r.documents, r.tokens, r.n, T, Array.from(r.hand).join(""), r.levels], [[0, 9, 18, 26], "paragraphs", [9, 9, 8, 8], [75, 85, 74, 73], 34, 173, "4022313101103242302420301110142032", [2, 4, 8, 16, 32, 64, 128, 256]]);
  assert.deepEqual(r.at.map((x) => [x.slots, x.right, x.wrong, x.none, x.wins, x.losses, x.exact]),
    [[2, 6, 28, 0, 0, 27, "1/67108864"], [4, 13, 21, 0, 0, 20, "1/524288"], [8, 19, 15, 0, 0, 14, "1/8192"], [16, 15, 19, 0, 1, 19, "21/524288"], [32, 22, 12, 0, 0, 11, "1/1024"], [64, 26, 8, 0, 1, 8, "5/128"], [128, 29, 5, 0, 1, 5, "7/32"], [256, 31, 3, 0, 0, 2, "1/2"]]);
  assert.deepEqual([r.own.slots, r.own.right, r.own.wrong, r.own.none, Array.from(r.own.to).join("")], [T, 33, 1, 0, "0000000001111111112122222233333333"]);
  for (const x of r.at) assert.ok(x.exact === mcnemarPlain(x.wins, x.losses) && x.lo <= x.hi && x.right + x.wrong + x.none === r.n, `${x.slots} slots: the chance is not the exact test's, or the sentences are not all counted`);
  // every word its own is the network of Weigh the words, dealt as its first deal: weight for weight, answer for answer
  const fwWords = await import("../src/play/words.js"), rules = Object.fromEntries(Object.entries(fwWords.RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const WW = fwWords.read(fw, rules, TEXT, undefined, []), w5 = weigh.run(fw, WW, weigh.settle(WW, { ...weigh.DEFAULTS, deal: DEAL }));
  assert.deepEqual([Array.from(r.hand), Array.from(r.own.weights), Array.from(r.own.bias), Array.from(r.own.held), Array.from(r.own.heldBias)], [Array.from(w5.hand), Array.from(w5.weights), Array.from(w5.bias), Array.from(w5.heldWeights), Array.from(w5.heldBias)], "every word its own is not the network Weigh the words counts");
  assert.deepEqual(Array.from(r.own.to), Array.from({ length: r.n }, (_, s) => weigh.answer(w5.held, s * r.k, r.k, weigh.marginOf("any", weigh.doc(WW, s).length))), "every word its own does not answer as Weigh the words does under any lead");
  assert.deepEqual([need(0), need(8), weigh.marginOf("any", 8)], [1, 17, 17], "the lead asked for is not the one the rounding could make");
  // the hash: FNV-1a as published, as the library's, and the slot the library's own hashed counts give
  assert.deepEqual([fnvPlain(""), fnvPlain("a"), fnvPlain("foobar")].map((x) => x.toString(16)), ["cbf29ce484222325", "af63dc4c8601ec8c", "85944171f73967e8"], "the page's hash is not FNV-1a at 64 bits");
  const enc = new TextEncoder();
  for (const word of ["tide", "2:tide", "naïve 日本", "", "a".repeat(300)]) assert.equal(BigInt.asUintN(64, fw.ground.lex.fnv1a64(enc.encode(word))), fnvPlain(word), `the library's hash of ${word.slice(0, 12)} is not the page's`);
  W.terms.forEach((term, t) => { const hash = fnvPlain(term); assert.ok(r.hi[t] === Number(hash >> 32n) && r.low[t] === Number(hash & 0xffffffffn) && hexOf(r, t) === hash.toString(16).padStart(16, "0"), `${term}: its hash is not FNV-1a of its stem`); });
  for (const slots of r.levels) {
    const names = W.terms.map((t) => salted(r.way, t)), got = new Map(fw.ground.lex.hashedCounts(names, slots, false).map(([j, n]) => [Number(j), Number(n)])), fill = r.at[levelOf(r, slots)].fill;
    assert.deepEqual([Array.from(fill).reduce((a, b) => a + b, 0), Array.from(fill).every((n, j) => n === (got.get(j) || 0))], [T, true], `${slots} slots: the words in each slot are not the library's hashed counts`);
    W.terms.forEach((term, t) => {
      assert.equal(slotIn(r.low[t], slots), Number(fnvPlain(term) % BigInt(slots)), `${term}: its slot of ${slots} is not its hash's remainder`);
      assert.deepEqual(Array.from(fw.ground.lex.hashedCounts([term], slots, false), ([j, n]) => [Number(j), Number(n)]), [[slotIn(r.low[t], slots), 1]], `${term}: the library puts it in another slot of ${slots}`);
      // half as many slots: the slot is the one it was, or the one that stood half the slots under it
      if (slots > 2) assert.equal(slotIn(r.low[t], slots / 2), slotIn(r.low[t], slots) % (slots / 2), `${term}: with half of ${slots} slots it does not fold onto the slot over it`);
    });
  }
  assert.deepEqual([salted(1, "tide"), salted(2, "tide"), salted(8, "tide")], ["tide", "2:tide", "8:tide"], "a way does not write its number and a colon before the stem, the first way nothing");
  // another way: other slots, the same words, the same network where every word is its own
  const second = (await squeezeOn(TEXT, { way: 2 })).r;
  assert.deepEqual([second.way, hexOf(second, W.terms.indexOf("tide")), second.at.map((x) => x.right), Array.from(second.own.weights), Array.from(second.own.to)], [2, fnvPlain("2:tide").toString(16).padStart(16, "0"), [6, 13, 19, 15, 20, 25, 30, 29], Array.from(r.own.weights), Array.from(r.own.to)], "another way is not other slots for the same words");
  assert.notDeepEqual(Array.from(second.low), Array.from(r.low));
  // the numbers of slots a text has: from two to the first no fewer than its terms, and no further than the play goes
  assert.deepEqual([levelsOf(1), levelsOf(2), levelsOf(3), levelsOf(4), levelsOf(5), levelsOf(173).at(-1), levelsOf(256).at(-1), levelsOf(257).at(-1), levelsOf(5000).at(-1), levelsOf(1e6)], [[2], [2], [2, 4], [2, 4], [2, 4, 8], 256, 256, 512, SLOTS.at(-1), SLOTS], "the slots do not go from two to the first number no fewer than the terms");
  assert.ok(SLOTS.every((s, at) => s === 2 ** (at + 1)) && view.HASH_BITS === 12, "the numbers of slots are not the powers of two, the most of them twelve bits of a hash");
  assert.deepEqual([levelOf(r, 64), levelOf(r, 1), levelOf(r, 4096), levelOf(r, 100), weightsOf(r, 64), weightsOf(r, T)], [5, 0, 7, 5, 260, 696]);
  // a weight is the logarithm of one more than the slot's count over the part's words and the slots; the bias, of the part's share
  const of = new Array(64).fill(0);
  for (let s = 9; s < 18; s++) for (const t of weigh.doc(W, s)) of[slotIn(r.low[t], 64)]++;
  assert.deepEqual([Array.from(r.at[i].weights.subarray(64, 128)), Array.from(r.at[i].bias)], [of.map((m) => weigh.log2Fixed(1 + m, 64 + 85)), [9, 9, 8, 8].map((d) => weigh.log2Fixed(d, 34))], "a slot's weight towards part 2 is not the logarithm naive Bayes gives its count");
  // the sums the play adds from the compiled weights are the scores the library gives the fold itself, sentence by sentence
  const { NaiveBayesFold } = fw.make.data, part = weigh.parted(r.starts, r.n);
  for (const level of [r.at[0], r.at[i], r.at[L - 1], r.own]) {
    const idOf = level === r.own ? (t) => t : (t) => slotIn(r.low[t], level.slots), docs = Array.from({ length: r.n }, (_, s) => weigh.doc(W, s).map(idOf));
    for (let hand = 0; hand < FOLDS; hand++) {
      const rest = new NaiveBayesFold(level.slots, r.k);
      for (let s = 0; s < r.n; s++) if (r.hand[s] !== hand) rest.add(docs[s], part[s]);
      for (let s = 0; s < r.n; s++) if (r.hand[s] === hand) {
        const net = netOf(r, level, s), sums = Array.from({ length: r.k }, (_, c) => docs[s].reduce((a, id) => a + net.weights[net.at + c * level.slots + id], net.bias[c]));
        assert.deepEqual(Array.from(rest.scores(docs[s], F), Number), sums, `${level.slots} slots, sentence ${s + 1}: the weights added are not the library's scores`);
        assert.equal(level.to[s], weigh.answer(sums, 0, r.k, need(docs[s].length)), `${level.slots} slots, sentence ${s + 1}: the answer is not the one its scores give`);
      }
      rest.free?.();
    }
  }
  // another sentence put in view is weighed as a whole run weighs it, without the text being read again; and through the library's own hashed counts
  for (const s of [5, 19, 33]) {
    const whole = (await squeezeOn(TEXT, { pick: s })).r.view, codes = [], part2 = again(fw, partOf(W, r, s), {}, (code, fn) => { codes.push(code); return fn(); }).view;
    assert.deepEqual(part2, whole, `sentence ${s + 1}: weighed again, it is not weighed as a whole run weighs it`);
    assert.deepEqual([...new Set(codes)], ["LEX-HASHING", "TEXT-GRAMMAR", "NET-FORWARD", "NET-REJECT-OPTION"], "a sentence weighed again takes other steps than its own");
    assert.deepEqual(check(W, { ...r, view: part2 }), SQUEEZE_HOLDS, `sentence ${s + 1}: weighed again, the run does not hold`);
    assert.deepEqual([part2.s, part2.tokens, part2.at.map((x) => x.to), part2.own.to], [s, weigh.doc(W, s).length, r.at.map((x) => x.to[s]), r.own.to[s]], `sentence ${s + 1}: the library answers it otherwise than the test did`);
  }
  assert.deepEqual([r.view.at[i].ids, r.view.at[i].x, r.view.at[i].out, r.view.at.map((x) => x.to), r.view.own.to], [[1, 3, 5, 7, 32, 45, 48], [2, 1, 1, 1, 1, 1, 1], ["-2798729", "-3234784", "-3497460", "-3509156"], [3, 1, 1, 1, 0, 0, 0, 0], 0], "the first sentence at 64 slots is not its seven slots, salt and yeast in one");
  assert.throws(() => weighOne(fw, { ...partOf(W, r, 0), names: ["tide"] }), /slots are not the ones its words' hashes give/, "a sentence whose slots are not its words' is weighed all the same");
  // the options: what the play offers, or its own
  assert.deepEqual([settle(W, { parts: 5, way: 9, pick: 99 }), settle(W, { parts: "8", way: "3", pick: "33" }), settle(W, {})], [{ parts: 4, way: 1, pick: 0 }, { parts: 8, way: 3, pick: 33 }, { parts: 4, way: 1, pick: 0 }]);
  // a level read: every word in one slot, the commonest first; what leans where
  const flat = R.of.flat();
  assert.deepEqual([flat.length, new Set(flat).size, R.of.every((ts, j) => ts.every((t, at) => slotIn(r.low[t], 64) === j && (!at || W.count[ts[at - 1]] >= W.count[t]))), R.used, R.most, R.meet, R.kept, R.lost, R.kept + R.lost], [T, T, true, 57, 9, 38, 98, 75, T], "a level read is not every word in its slot, or what the squeeze did to the words is counted otherwise");
  assert.deepEqual(r.at.map((_, l) => { const x = reading(W, r, l); return [x.used, x.most, x.meet, x.kept, x.lost]; }), [[2, 94, 2, 47, 126], [4, 51, 4, 56, 117], [8, 31, 8, 57, 116], [16, 18, 16, 67, 106], [31, 12, 29, 72, 101], [57, 9, 38, 98, 75], [95, 6, 35, 125, 48], [124, 4, 30, 138, 35]]);
  assert.deepEqual([Array.from(leansOf(2, 3, [5, 1, 4, 2, 1, 9]).to), Array.from(leansOf(2, 3, [5, 1, 4, 2, 1, 9]).by), Array.from(leansOf(3, 1, [4, 4, 1]).by)], [[0, 0, 1], [3, 0, 5], [0]], "a slot's lean is not its largest weight's lead over the next");
  const ps = pulls(W, r, i, 0);
  assert.deepEqual(ps.map((p) => [W.shown[p.t], p.id, p.pull.map((x) => +x.toFixed(2))]), [["bake", 32, [-0.02, -0.05, -0.02, 0.09]], ["loaf", 3, [1.42, -1.2, -0.16, -0.06]], ["bread", 5, [1.14, 1.11, -1.18, -1.08]], ["need", 45, [-0.27, 0.7, -0.27, -0.16]], ["flour", 7, [1.84, -1, -0.97, 0.13]], ["water", 48, [0.27, 0.24, -0.31, -0.21]], ["salt", 1, [1.27, 0.24, -0.31, -1.21]], ["yeast", 1, [1.27, 0.24, -0.31, -1.21]]]);
  assert.ok(ps.every((p) => Math.abs(p.pull.reduce((a, b) => a + b, 0)) < 1e-9), "what a slot adds is not held against the mean of the parts");
  // what the page says of a slot, a word, a sentence and a level
  assert.deepEqual([view.slotSays(W, r, R, 49), view.slotSays(W, r, R, 22), view.slotSays(W, r, R, 2), view.slotSays(W, r, R, -1), view.slotSays(W, r, R, 64)[0]], [
    ["Slot 49", " holds 5 words: tides (2), dances (3), slice (1), new (2) and edge (4). It leans to part 2 by 1.63 bits: 2 of its 5 words lean that way on their own."],
    ["Slot 22", " is empty: none of the text's 173 words falls in it."], ["Slot 2", " holds 1 word: fly (3). It leans to part 3 by 1.57 bits, as its one word does."],
    ["", "Point at a slot, or press one, to read which words share it. Press a word in the list of words to find its slot."], ""]);
  const tide = W.terms.indexOf("tide");
  assert.deepEqual([view.wordSays(W, r, R, tide), view.wordSays(W, r, reading(W, r, 0), tide)[1].slice(0, 83), view.wordSays(W, second, reading(W, second, i), tide)[1].slice(0, 44), view.endOfHash(r, tide, 64), view.endOfHash(r, tide, 2), view.endOfHash(r, tide, 4096)], [
    ["“tides”", " is hashed as tide: 1e6b89ef2eb27931. Its last 6 bits, 110001, are 49: slot 49, which holds 5 words: tides (2), dances (3), slice (1), new (2) and edge (4). It leans to part 2 by 1.63 bits: 2 of its 5 words lean that way on their own."],
    " is hashed as tide: 1e6b89ef2eb27931. Its last bit, 1, is 1: slot 1, which holds 94", " is hashed as 2:tide: 5a1cf4d0ceb405d9. Its ", ["100100", "110001"], ["10010011000", "1"], ["", "100100110001"]]);
  assert.deepEqual([view.markOf(1, 1, 1), view.markOf(1, 1, 2), view.markOf(1, 1, -1), view.markOf(1, 3, 1), view.markOf(1, -1, 1), view.markOf(1, 3, 2), view.markOf(1, -1, -1)], [{ cls: "", says: "" }, { cls: " won", says: "won" }, { cls: " won", says: "won" }, { cls: " no", says: "lost → part 4" }, { cls: " no", says: "lost · no answer" }, { cls: " mute", says: "wrong either way" }, { cls: " mute", says: "wrong either way" }]);
  assert.deepEqual([view.sentenceSays(r, i, 5), view.sentenceSays(r, i, 19), view.levelSays(r, i), view.levelSays(r, 0)], [
    ["Sentence 6", " is of part 1. In 64 slots: part 4, wrong. Every word its own: part 1, right."], ["Sentence 20", " is of part 3. In 64 slots: part 3, right. Every word its own: part 2, wrong."],
    ["64 slots", ": 26 of 34 sentences right, 8 wrong, with 260 weights. Against every word its own the squeeze loses 8 and wins 1: chance 5/128 (0.04)."], ["2 slots", ": 6 of 34 sentences right, 28 wrong, with 12 weights. Against every word its own the squeeze loses 27 and wins 0: chance under 0.0001."]]);
  assert.equal(view.viewSays(r, r.view, i), "Sentence 1 is of part 1. Squeezed into 64 slots, the network counted without it gives it to part 1, 6.65 bits ahead of part 2: right. With every word its own: part 1, right.");
  assert.deepEqual([0, 1, 0.49 * 2 ** F, 0.5 * 2 ** F, 2 ** F - 1, 2 ** F, 2 * 2 ** F - 1, 2 * 2 ** F, 9 * 2 ** F].map((units) => view.depthOf(r, units)), [0, 1, 1, 2, 2, 3, 3, 4, 4], "a square is not tinted by half a bit, one and two");
  const rows = view.rowsHtml(r, i);
  assert.deepEqual([(rows.match(/<tr data-level="\d"/g) || []).length, (rows.match(/<tr class="pg-facts" data-level="\d"/g) || []).length, (rows.match(/class="hot"/g) || []).length, rows.includes('<tr data-level="5" class="hot"><td><button type="button" class="pg-pick" data-level="5" aria-pressed="true">64</button></td><td class="n pg-wide">260</td><td class="n">26 <small>of 34</small></td><td class="n pg-wide">8</td><td class="n pg-wide">1</td><td class="n pg-wide">5/128 (0.04)</td></tr>'), rows.includes('<tr class="sq-own"><td>every word its own</td><td class="n pg-wide">696</td><td class="n">33 <small>of 34</small></td>')], [L, L, 1, true, true], "the table is not a row a number of slots, the one shown marked, and every word its own last");
  assert.equal(view.curveSays(r), "The sentences right at each number of slots: 2 slots 6, 4 slots 13, 8 slots 19, 16 slots 15, 32 slots 22, 64 slots 26, 128 slots 29, 256 slots 31; every word its own 33, of 34.");
  // the answer: while the second count runs, when it could not, and when a part of it fails
  assert.ok(view.answerHtml(W, r, R, i, undefined).includes('<p class="pg-again">Counting it again in whole numbers…</p>') && view.answerHtml(W, r, R, i, { ok: false, why: "it <stopped>" }).includes('<p class="pg-again no">The second count could not run: it &lt;stopped&gt;.</p>') && !view.answerHtml(W, r, R, i, null).includes("pg-again"));
  for (const k of Object.keys(SQUEEZE_HOLDS)) {
    const a = view.answerHtml(W, r, R, i, { ok: true, ...SQUEEZE_HOLDS, [k]: false });
    assert.deepEqual([(a.match(/class="pg-not">✗/g) || []).length, (a.match(/class="pg-yes">✓/g) || []).length, a.includes('<p class="pg-again no">')], [1, 5, true], `a second count that fails on ${k} is not said to`);
  }
  // a wrong result is caught, each by the part of the count that covers it
  const level = (x) => ({ ...x, weights: x.weights.slice(), bias: x.bias.slice(), held: x.held.slice(), heldBias: x.heldBias.slice(), to: x.to.slice(), ...(x.fill ? { fill: x.fill.slice() } : {}) });
  const seen = (x) => ({ ...x, ids: x.ids.slice(), x: x.x.slice(), out: x.out.slice() });
  const copy = (x) => ({ ...x, starts: x.starts.slice(), hand: x.hand.slice(), hi: x.hi.slice(), low: x.low.slice(), levels: x.levels.slice(), documents: x.documents.slice(), tokens: x.tokens.slice(), own: level(x.own), at: x.at.map(level), view: { ...x.view, at: x.view.at.map(seen), own: seen(x.view.own) } });
  const faults = [
    ["parts", (x) => { x.starts[1] += 1; }], ["parts", (x) => { const h = x.hand[0]; x.hand[0] = x.hand[1]; x.hand[1] = h; }], ["parts", (x) => { x.tokens[2] += 1; }], ["parts", (x) => { x.documents[0] -= 1; }], ["parts", (x) => { x.by = "sentences"; }],
    ["hash", (x) => { x.low[7] ^= 1; }], ["hash", (x) => { x.hi[0] += 1; }], ["hash", (x) => { x.at[5].fill[49] -= 1; x.at[5].fill[22] += 1; }], ["hash", (x) => { x.at[0].slots = 3; }], ["hash", (x) => { x.way = 2; }],
    ["weights", (x) => { x.at[5].weights[5] += 1; }], ["weights", (x) => { x.at[0].bias[1] -= 1; }], ["weights", (x) => { x.at[7].held[4 * x.k * 256 + 7] += 1; }], ["weights", (x) => { x.at[3].heldBias[2] += 1; }], ["weights", (x) => { x.own.weights[x.terms + 3] -= 1; }], ["weights", (x) => { x.own.held[0] += 1; }],
    ["answers", (x) => { x.at[5].to[5] = 0; }], ["answers", (x) => { x.at[2].to[0] = -1; }], ["answers", (x) => { x.at[5].right += 1; x.at[5].wrong -= 1; }], ["answers", (x) => { x.at[1].none += 1; }], ["answers", (x) => { x.own.to[19] = 2; }], ["answers", (x) => { x.own.right += 1; }],
    ["score", (x) => { x.at[5].wins += 1; }], ["score", (x) => { x.at[4].losses -= 1; }], ["score", (x) => { x.at[5].exact = "5/64"; }], ["score", (x) => { x.at[6].lo = 0.5; x.at[6].hi = 0.6; }],
    ["view", (x) => { x.view.at[5].out[0] = String(Number(x.view.at[5].out[0]) + 1); }], ["view", (x) => { x.view.at[0].to = 0; }], ["view", (x) => { x.view.tokens += 1; }], ["view", (x) => { x.view.at[5].x[0] += 1; }], ["view", (x) => { x.view.at[5].ids[0] = 0; }], ["view", (x) => { x.view.own.out[2] = "0"; }], ["view", (x) => { x.view.own.to = 1; }], ["view", (x) => { x.view.s = 1; }], ["view", (x) => { x.view.at.pop(); }],
  ];
  for (const [k, spoil] of faults) {
    const x = copy(r);
    spoil(x);
    assert.equal(check(W, x)[k], false, `a wrong result is not caught: ${spoil}`);
  }
  assert.deepEqual(check(W, copy(r)), SQUEEZE_HOLDS, "a copy of the run does not hold");
  assert.deepEqual(check(W, { ...copy(r), at: r.at.slice(1) }), { parts: false, hash: false, weights: false, answers: false, score: false, view: false }, "a run a number of slots short is said to hold");
  // a text too short to divide: nothing to squeeze, and said so; one just long enough has two parts
  const short = await squeezeOn("One sentence here. And a second one. A third to end.");
  assert.deepEqual([short.r.k, short.r.levels, short.r.at, short.r.own, short.r.view, check(short.W, short.r), view.sumSays(short.r, 0)], [0, [], [], null, null, SQUEEZE_HOLDS, "too short to divide"]);
  assert.ok(view.answerHtml(short.W, short.r, null, 0, { ok: true, ...SQUEEZE_HOLDS }).includes("The text is 3 sentences: too short to divide into parts.") && view.textHtml(short.W, short.r, 0)[0].startsWith('<p class="tx"><span class="ws" data-s="0">One sentence here.</span>') && view.rowsHtml(short.r, 0).includes("pg-norow") && view.curveSays(short.r) === "");
  const four = await squeezeOn("The mill grinds grain. The mill wheel turns.\n\nThe forge burns charcoal. The forge fire glows.", { parts: 8 });
  assert.deepEqual([four.r.k, four.r.asked, Array.from(four.r.starts), four.r.terms, four.r.levels, check(four.W, four.r)], [2, 8, [0, 2], 10, [2, 4, 8, 16], SQUEEZE_HOLDS]);
  assert.ok(view.answerHtml(four.W, four.r, reading(four.W, four.r, 0), 0, undefined).includes("divided into <b>2 parts</b>, not the 8 asked for: a part needs two sentences"));
  // one term alone: two slots, one of them empty, and a sentence with no counted word decided by the parts' sizes
  const one = await squeezeOn("Tide tide tide. Tide tide. The. Tide tide tide tide.");
  assert.deepEqual([one.r.terms, one.r.levels, check(one.W, one.r), reading(one.W, one.r, 0).used], [1, [2], SQUEEZE_HOLDS, 1]);
  const bare = again(one.fw, partOf(one.W, one.r, 2), {}).view;
  assert.deepEqual([bare.tokens, bare.at[0].ids, bare.at[0].x, check(one.W, { ...one.r, view: bare }).view, view.wordsHtml(one.W, one.r, reading(one.W, one.r, 0), bare, 0).includes("pg-norow")], [0, [], [], true, true], "a sentence with no counted word is not weighed by the parts' sizes alone");
  // a text's own marks are its words, never markup
  const evil = await squeezeOn(`The <b>mill</b> grinds "grain" & more. The mill wheel turns <i>slowly</i>.\n\nThe forge burns <script>charcoal</script>. The forge fire glows & glows.`, { parts: 2 });
  const eR = reading(evil.W, evil.r, 0);
  for (const out of [view.textHtml(evil.W, evil.r, 0)[0], view.gridHtml(evil.r, eR), view.rowsHtml(evil.r, 0), view.ladderHtml(evil.r, evil.r.view, 0), view.wordsHtml(evil.W, evil.r, eR, evil.r.view, 0), view.answerHtml(evil.W, evil.r, eR, 0, undefined), ...Array.from({ length: 2 }, (_, j) => view.slotSays(evil.W, evil.r, eR, j).join(""))])
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|small|tr|td|button|ol|li|section)\b/, `the play writes a ${tag}`);
  assert.deepEqual([...view.textHtml(evil.W, evil.r, 0)[0].matchAll(/<span class="ws[^"]*" data-s="\d+"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => decode(m[1])), evil.W.sentences, "a text's own marks are not kept as its words");
  // a long text: drawn as far as the page draws one, squeezed as far as the play goes, its squares as far as the grid draws
  const topics = ["mill", "forge", "hive", "tide"], many = Array.from({ length: 900 }, (_, s) => `The ${topics[Math.floor(s / 225)]}${s % 5} and the ${topics[Math.floor(s / 225)]} wheel${s} turn${s % 15 === 14 ? ".\n\n" : "."}`).join(" ");
  const big = await squeezeOn(many), [, bigNote, bigDrawn] = view.textHtml(big.W, big.r, 0), top = big.r.levels.length - 1, bR = reading(big.W, big.r, top);
  assert.deepEqual([big.r.n, big.r.k, big.r.by, big.r.terms, big.r.levels.at(-1), check(big.W, big.r), bigDrawn, bigNote], [900, 4, "paragraphs", 896, 1024, SQUEEZE_HOLDS, SHOWN.sentences, "The first 400 of the text's 900 sentences are drawn; the play counts and answers them all."]);
  const wide = await squeezeOn(Array.from({ length: 700 }, (_, s) => `The mill ${1000 + s} and the forge ${3000 + s} meet the hive ${5000 + s} at the tide ${7000 + s}${s % 10 === 9 ? ".\n\n" : "."}`).join(" ")), wR = reading(wide.W, wide.r, wide.r.levels.length - 1);
  assert.deepEqual([wide.r.terms, wide.r.levels.at(-1), (view.gridHtml(wide.r, wR).match(/<li /g) || []).length, view.gridHtml(wide.r, wR).startsWith('<ol class="sq-grid dense" data-slots="4096">'), view.gridSays(wide.r, wR).endsWith("The first 1,024 of the 4,096 slots are drawn; the play counts them all."), view.gridSays(big.r, bR).includes("are drawn;"), check(wide.W, wide.r)], [2805, 4096, view.GRID_MOST, true, true, false, SQUEEZE_HOLDS], "a text of thousands of terms is not squeezed as far as the play goes, or more squares are drawn than the grid draws");
});

// /play/stops/, the ninth play, in the same frame, on a text of its own: a pilot's log whose sentences are known.
// Reached from the other plays, the sitemap and llms.txt; its dial, its slider and its steps as its modules have
// them; and the run it opens with, written into the page when the site was built, held against the play run here.
const STOPS_STEPS = ["LEX-SPLIT", "LEX-PORTER", "LEX-PUNKT"];
const STOPS_HOLDS = { tokens: true, counts: true, scores: true, lists: true, cuts: true, marks: true };
async function stopsOn(text, opts = {}, key = undefined, step = undefined) {
  const fw = await import("@fastwsp/fastwsp");
  const { read: readWords, RULES } = await import("../src/play/words.js");
  const stops = await import("../src/play/stops.js");
  const rules = Object.fromEntries(Object.entries(RULES).map(([k, url]) => [k, read(`public${url}`)]));
  const o = { ...stops.DEFAULTS, ...opts, key }, W = readWords(fw, rules, text, step, stops.asks(o));
  return { fw, stops, rules, W, r: stops.run(fw, W, stops.settle(W, o), step, { text, rules }) };
}
// Where a cut's sentences end, each by how many of the text's characters that are not spaces stand before it: two
// cuts of one text are laid against each other by these, with nothing of the play's.
const endsBy = (sentences) => { const ends = []; let sum = 0; for (const s of sentences) ends.push((sum += s.replace(/\s+/g, "").length)); return ends; };
test("Where it stops is a page of its own in the playground's frame: its dial, its slider, its steps, and the run it opens with, as a fresh count gives it", async () => {
  const path = "/play/stops/", h = html[path];
  assert.ok(h, `no ${path}`);
  const view = await import("../src/play/stops-view.js");
  const { TEXT, KEY, LOG, NAME } = await import("../src/play/stops-text.js");
  const { MOST: TEXT_MOST } = await import("../src/play/store.js");
  const { SHOWN } = await import("../src/play/words.js");
  const { stops, W, r } = await stopsOn(TEXT, {}, KEY);
  const { THRESHOLDS, DEFAULTS, STEPS, CELLS, LEAST } = stops, last = r.steps, story = stops.storyOf(r), end = story[last], order = stops.orderOf(r), first = order[0];
  const OTHERS = ["/play/", "/play/find/", "/play/guess/", "/play/turns/", "/play/weigh/", "/play/learn/", "/play/rules/", "/play/squeeze/"];
  // reached: from the other plays, the sitemap and llms.txt; under Play in the header, and in its breadcrumb
  assert.ok(read("dist/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the sitemap leaves Where it stops out");
  assert.ok(read("dist/llms.txt").includes(`- [Where it stops](${SITE.url}${path}): the playground's ninth play`), "llms.txt leaves Where it stops out");
  assert.ok(h.includes('<a href="/play/" aria-current="page">Play</a>'), "Where it stops's header does not mark the playground");
  assert.ok(h.includes('<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">FastWSP</a></li><li><a href="/play/">Play</a></li><li><span aria-current="page">Where it stops</span></li></ol></nav>'), "Where it stops's breadcrumb is not FastWSP, Play, Where it stops");
  assert.ok(h.includes('<nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> <a href="/play/">What lights up</a> <a href="/play/find/">Find and score</a> <a href="/play/guess/">Ask to guess</a> <a href="/play/turns/">Where it turns</a> <a href="/play/weigh/">Weigh the words</a> <a href="/play/learn/">Learn by mistakes</a> <a href="/play/rules/">Write the rules</a> <a href="/play/squeeze/">Squeeze the words</a> <strong aria-current="page">Where it stops</strong></nav>'), "Where it stops does not lead back to the other plays");
  for (const other of OTHERS) assert.ok(html[other].includes(`<a href="${path}">Where it stops</a>`), `${other} does not lead to Where it stops`);
  assert.match(h, /<h1>Where it stops<\/h1>/);
  // the text it opens with is its own, and named; every other play opens with the passages still, and says of its list what it said
  assert.ok(h.includes(`<select id="pg-text"><option value="">${esc(NAME)}</option></select>`) && h.includes('<p class="pg-note" id="pg-words-note">The words that stand before a full stop are listed here once the play has run.</p>'), "the play does not name its own text, or its own list");
  for (const other of OTHERS) assert.ok(html[other].includes('<select id="pg-text"><option value="">Four passages, built in</option></select>') && html[other].includes(`<p class="pg-note" id="pg-words-note">The text's terms, the commonest first, are listed here once the page has read it.</p>`), `${other} no longer opens with the passages, or says otherwise of its list`);
  // the dial offers what the play takes, set at the paper's; the slider stands at the text read to its end, a stop a step
  const options = [...(h.match(/<select id="pg-thr">([\s\S]*?)<\/select>/) || [, ""])[1].matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)].map((m) => ({ value: m[1], on: !!m[2], says: m[3] }));
  assert.deepEqual(options, THRESHOLDS.map((t) => ({ value: t, on: t === "3/10", says: t === "3/10" ? "3/10 · the paper's" : t })), "the threshold's dial is not the play's");
  assert.equal(DEFAULTS.threshold, "3/10");
  assert.ok(h.includes(`<label class="pg-ctl pg-ctl-t"><span>Read</span><input type="range" id="pg-so" min="0" max="${last}" step="1" value="${last}"><output id="pg-so-out" for="pg-so">${r.at[last]}</output></label>`), "the slider is not a stop a step, standing at the text read to its end");
  assert.ok(h.includes('<button type="button" class="pg-btn" id="pg-replay" aria-pressed="false">Read it again</button>'), "the page has no button to read the text again");
  // the places the arrow keys work in can be reached by the keyboard in any browser, scrolling or not
  for (const id of ["pg-view-text", "pg-view-types", "pg-view-type", "pg-view-curve"]) assert.match(h, new RegExp(`<div class="pg-view [a-z -]+" id="${id}" tabindex="0" role="group" aria-label="[^"]+"`), `#${id} cannot take the keys`);
  assert.deepEqual([...h.matchAll(/<button type="button" role="radio" data-view="([a-z]+)" aria-checked="(true|false)">(?:<span class="pg-the">the <\/span>)?([^<]+)<\/button>/g)].map((m) => m.slice(1)), [["text", "true", "text"], ["types", "false", "types"], ["type", "false", "one type"], ["curve", "false", "curve"]], "the views are not the text, the types, one type and the curve");
  const script = read("src/play/stops-page.js");
  for (const [, id] of script.slice(script.indexOf("const ui = {"), script.indexOf("};", script.indexOf("const ui = {"))).matchAll(/\$\("(pg-[a-z-]+)"\)/g)) assert.ok(h.includes(` id="${id}"`), `the page's script looks for #${id}, which the page does not have`);
  // what the page reads out under a pointer goes by the site's one rule of what a pointer points at
  assert.ok(script.includes('import { pointed } from "../site/pointed.js";') && script.includes('pointed(ui.passages, ".ws-e", (e) => hot(+e.dataset.x));') && script.includes('pointed(ui.types, "tr[data-t]", (tr) => hotType(+tr.dataset.t));')
    && !/addEventListener\("(?:pointerover|pointerenter|mouseover|mouseenter|pointermove)"/.test(script.replace('chart.addEventListener("pointermove", over(chart, of));', "")), "a full stop or a type is read out under a pointer by another rule than the site's");
  // no class of the play's is one the site's own style sheet already has a rule for: such a rule set two of the
  // curve table's head cells as flex boxes once
  const siteCss = read("src/site/site.css"), mine = new Set([...read("src/play/stops-view.js").matchAll(/\bws-[a-z]+/g), ...script.matchAll(/\bws-[a-z]+/g)].map((m) => m[0]));
  assert.ok(mine.size > 15, "the play's classes were not found");
  for (const cls of mine) assert.ok(!new RegExp(`\\.${cls}(?![a-z0-9-])`).test(siteCss), `.${cls} is a rule of the site's own style sheet`);
  // and whatever they are called, no rule of that sheet ends in classes the play's own markup carries
  const stage = h.slice(h.indexOf('<div class="pg-view'), h.indexOf('<p class="pg-proof pg-built">')), carried = new Set([...stage.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)));
  assert.ok(carried.size > 40 && carried.has("ws-ref") && carried.has("on") && carried.has("pg-facts"), "the classes the play's markup carries were not found");
  for (const [selectors] of siteCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/[^{}]+(?=\{)/g)) for (const one of selectors.split(",")) {
    const tail = one.trim().split(/[\s>+~]+/).at(-1).replace(/:{1,2}[a-z-]+(\([^)]*\))?/g, ""), named = [...tail.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
    assert.ok(!(tail.startsWith(".") && named.length && named.every((c) => carried.has(c))), `the site's own sheet styles .${named.join(".")}, which the play's markup carries`);
  }
  // the run the page opens with is the play run here: the log read a piece a step, with its own sentences known
  const c = stops.check(W, r);
  assert.deepEqual(c, STOPS_HOLDS, "the run the page opens with does not hold against a second count");
  const given = read("public/text/lex-splitter.txt").split("\n").find((l) => l.startsWith("abbreviations ")).split(" ").slice(1);
  // the text's own counts by patterns: its tokens, those ending in one full stop, and the types those are of
  const toks = TEXT.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)), dotted = toks.filter((t) => /[\p{L}\p{N}]\.(?!\.)[^\p{L}\p{N}]*$/u.test(t)), core = (t) => t.match(/[\p{L}\p{N}](?:.*[\p{L}\p{N}])?/u)[0].toLowerCase();
  assert.deepEqual([r.threshold, r.n, last, r.at[last], r.tokens[last], r.periods[last], [...r.words].sort(), r.given, !!r.truth, r.beyond], ["3/10", 57, 57, 57, toks.length, dotted.length, [...new Set(dotted.map(core))].sort(), given, true, 0], "the page's first run is not the log read a piece a step at the paper's threshold, or its counts are not the text's");
  assert.deepEqual([toks.length, dotted.length, r.words.length, given.length, KEY.length], [403, 71, 40, 22, 36], "the log's counts are not the ones the page's words rest on");
  // written by what the page writes it with
  const part = (re, what) => { const m = h.match(re); assert.ok(m, `the page has no ${what}`); return m[1].trim(); };
  assert.ok(h.includes(`<p class="pg-h pg-title" id="pg-title">Read as far as <b id="pg-what">${esc(view.whatSays(r, last))}</b></p>`) && view.whatSays(r, last) === "57 of 57 pieces", "the page does not say how far the text is read");
  const [text, drawn, pieces] = view.textHtml(r, last);
  assert.equal(part(/<div id="pg-passages">([\s\S]*?)<\/div>/, "text"), text, "the text in the page, line by line, is not the play's");
  assert.deepEqual([drawn, pieces], ["", r.n], "the log is not drawn whole");
  assert.ok(h.includes('<p class="pg-more" id="pg-drawn"></p>'));
  assert.equal(part(/<tbody id="pg-types">([\s\S]*?)<\/tbody>/, "table of the types"), view.typesHtml(r, order, last, first), "the table of the types in the page is not the play's");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-types-note">${esc(view.typesNote(r, order))}</p>`), "the page does not say how many types there are");
  assert.ok(h.includes(`<p class="pg-cap" id="pg-type-cap"><b>${esc(r.words[first])}</b>${esc(view.typeSays(r, last, first)[1])}</p>`) && r.words[first] === "p.m", "the type the page opens with is not the one with the highest score, or is said otherwise");
  assert.equal(part(/<tbody id="pg-make">([\s\S]*?)<\/tbody>/, "score taken apart"), view.makeHtml(r, last, first), "the score taken apart in the page is not the play's");
  assert.ok(h.includes(`<svg id="pg-tchart" class="pg-chart" role="img" aria-label="${esc(view.typeChartSays(r, first))}"></svg>`), "the chart of one type does not say what it shows to a reader who cannot see it");
  assert.equal(part(/<ol class="ws-sights" id="pg-sights" aria-label="Where it stands in the text">([\s\S]*?)<\/ol>/, "places of the type"), view.sightsHtml(r, first, last), "the places the type stands at are not the play's");
  assert.ok(h.includes(`<svg id="pg-curve" class="pg-chart" role="img" aria-label="${esc(view.curveSays(r, story))}"></svg>`), "the curve does not say what it shows to a reader who cannot see it");
  assert.equal(part(/<tbody id="pg-rows">([\s\S]*?)<\/tbody>/, "table of the list's changes"), view.changesHtml(r, story, last), "the table of the list's changes in the page is not the play's");
  assert.ok(h.includes(`<div class="pg-answer" id="pg-answer" aria-live="polite">${view.answerHtml(r, story, { ok: true, ...c })}\n<p class="pg-proof pg-built">Counted when this page was built.`), "the answer in the page is not the play's, or does not say when it was counted");
  assert.ok(h.includes(`<span class="pg-marked" id="pg-sum">${esc(view.sumSays(r, end))}</span>`) && view.sumSays(r, end) === "8 abbreviations · 37 sentences · 4 false ends, 3 lost", "the page does not say what the list learnt makes of the text");
  // the text itself, word for word: a paragraph a paragraph of the log, a piece a span, all of it read
  assert.deepEqual([...text.matchAll(/<p class="tx">([\s\S]*?)<\/p>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, ""))), LOG.map((p) => p.join(" ")), "the text in the page is not the log, word for word");
  assert.deepEqual([...text.matchAll(/<span class="ws-p( un)?" data-x="(\d+)">/g)].map((m) => [+m[2], !!m[1]]), Array.from({ length: r.n }, (_, x) => [x, false]), "the pieces are not in the text's order, each read");
  // The lines the page draws, read off its markup alone: a mark that is an end closes a line, and one that holds
  // lets it run on. Laid against the log's own sentences, they are the cut the page says: so many lines, so many
  // ending where no sentence ends, each after No., and so many sentence ends held, after etc. and is.
  const MARK = /<span class="ws-m (end|held)( no)?" data-x="(\d+)"(?: data-says="([^"]*)")?><\/span>/g;
  const marks = [...text.matchAll(MARK)].map((m) => ({ x: +m[3], end: m[1] === "end", no: !!m[2], says: m[4] ?? "" }));
  const lines = [...text.matchAll(/<p class="tx">([\s\S]*?)<\/p>/g)].flatMap((m) => m[1].replace(MARK, (all, kind) => (kind === "end" ? "\u0001" : "")).replace(/<[^>]+>/g, "").split("\u0001").map((l) => decode(l).trim()));
  const lineEnds = endsBy(lines), keyEnds = endsBy(KEY), wrong = lines.filter((l, j) => !keyEnds.includes(lineEnds[j])), lost = KEY.filter((s, j) => !lineEnds.includes(keyEnds[j]));
  assert.equal(lines.join(" "), KEY.join(" "), "the lines the page draws are not the log");
  assert.deepEqual([marks.length, marks.every((m, j) => !j || m.x > marks[j - 1].x), lines.length, wrong.length, lost.length], [r.n - LOG.length, true, end.sentences, end.wrong, end.lost], "the lines the page draws are not the cut it says they are");
  assert.deepEqual([lines.length, wrong.map((l) => l.split(" ").at(-1)), lost.map((s) => s.split(" ").at(-1)).sort()], [37, ["No.", "No.", "No.", "No."], ["etc.", "etc.", "is."]], "the list learnt does not cut the log into 37 lines, four ending falsely after No. and three ends lost after etc. and is");
  assert.deepEqual([marks.filter((m) => m.says === "false end").map((m) => [m.end, m.no]), marks.filter((m) => m.says === "end lost").map((m) => [m.end, m.no]), marks.filter((m) => m.no !== !!m.says).length], [Array(4).fill([true, true]), Array(3).fill([false, true]), 0], "the page does not mark its four false ends and three lost ends as such, and no other");
  // a word in bold is tinted where the list holds its full stop, and nowhere else: here, after six of the eight
  // types learnt, since nothing in the log could end a sentence after a.m. or p.m.
  const tinted = [...text.matchAll(/<b class="ws-e( on)?" data-x="(\d+)">([^<]*)<\/b>/g)].filter((m) => m[1]).map((m) => ({ x: +m[2], word: core(decode(m[3])) }));
  assert.deepEqual([tinted.map((b) => b.x), [...new Set(tinted.map((b) => b.word))].sort()], [marks.filter((m) => !m.end).map((m) => m.x), ["capt", "dr", "etc", "is", "mr", "st"]], "a word is not tinted just where the list holds its full stop");
  assert.ok(h.includes("holds <b>3</b> that do end (after etc. and is.)") && h.includes("ends <b>4</b> where none ends (after no.)"), "the answer does not say after which words the cut goes wrong");
  // what the prose says of this run is this run
  assert.ok(h.includes(`carry a line of abbreviations, ${given.length} of them, written by hand`) && h.includes(`it has ${KEY.length} sentences, and cut that way it falls into ${r.n} pieces.`), "the page does not say how long the list delivered is, or how the log is cut with none");
  assert.ok(h.includes("Read to its end, the log gives away eight abbreviations: a.m, capt, dr, etc, is, mr, p.m and st. Cut with them it is 37 sentences, where it has 36 of its own.") && h.includes("leaves it at 44: it has no capt, and six lines break after Capt. The counts found that one unaided."), "the lists the page's words give are not the run's");
  assert.ok(h.includes("No. stands before a berth's number four times, and at piece 42 the counts do make it an abbreviation: for a while the cut has no false end at all.") && h.includes("The four false ends return.") && h.includes("from piece 8 the list holds it, at the cost of two ends lost. Only “the ebb had turned”, at piece 56, takes it off."), "what the page's words say of no and ebb is not the run");
  assert.ok(h.includes("After four full stops it scores 0.25. The fifth takes it to 0.31, at piece 36, and from there every Capt. Reed is one line."), "what the page's words say of capt is not the run");
  assert.ok(h.includes(`A long text is read in up to ${STEPS} steps, several pieces a step. The play keeps a score for every type at every step, so a text of very many types is read in fewer, to keep about ${CELLS.toLocaleString("en-GB")} scores at most, and never in fewer than ${["", "one", "two", "three", "four"][LEAST]}. A text may be up to ${TEXT_MOST.toLocaleString("en-GB")} characters.`) && h.includes(`its first ${SHOWN.sentences} pieces`) && h.includes(`the table draws the ${view.TYPES_MOST} types that end with the highest scores, and the list holds ${SHOWN.terms}`), "the page does not say how much of a long text it takes and shows");
  // no inline style, which the site's policy would not apply
  const frame = h.slice(h.indexOf('<div class="pg"'), h.indexOf('<section class="sec play-sec"'));
  assert.doesNotMatch(frame, /\sstyle="/, "the frame carries an inline style");
  playHolds(h, path, STOPS_STEPS, "Where it stops");
});

test("Where it stops, on its own text: every threshold's list and cut as the library gives them from the whole text, every step's list by a fold of its own, a type's counts by a pattern, the second count and each wrong result it catches, its edges, and texts that are long, bare or hostile", async () => {
  const view = await import("../src/play/stops-view.js");
  const { TEXT, KEY, LOG } = await import("../src/play/stops-text.js");
  const { SHOWN } = await import("../src/play/words.js");
  const base = await stopsOn(TEXT, {}, KEY), { fw, stops, rules, W, r } = base;
  const { THRESHOLDS, DEFAULTS, STEPS, CELLS, LEAST, ABBREVIATION, ORDINARY, check, storyOf, learntAt, stepsOf, readAt, settle, bared, listsOf, aboutOf, orderOf, tokensOf } = stops;
  const { Splitter, PunktFold } = fw.ground.lex, bare = Splitter.read(bared(rules.splitter)), keyEnds = endsBy(KEY), T = r.words.length, last = r.steps, story = storyOf(r);
  // the text module: the text is its sentences, a space between two and a blank line between two paragraphs
  assert.deepEqual([LOG.length, KEY.length, TEXT === LOG.map((p) => p.join(" ")).join("\n\n"), KEY.every((s) => /^\S.*[.!?]$/.test(s) && !/\s\s/.test(s))], [4, 36, true, true], "the log is not its sentences joined");
  // the rules with their list taken out are the rules, line for line, but for the list
  const lists = listsOf(rules.splitter), lines = rules.splitter.split("\n");
  assert.deepEqual([lists.stop, listsOf(bared(rules.splitter)).abbreviations, bared(rules.splitter).split("\n").map((l, j) => l === lines[j] || (l === "abbreviations" && lines[j].startsWith("abbreviations "))).every(Boolean), lists.abbreviations.length > 10], [".", [], true, true], "the rules read with no list are not the rules but for their list");
  // Every threshold. The list at the end is the one a single fold of the whole text gives; the cut is the library's
  // own with that list; and the false ends and lost ends are counted here, by laying that cut against the log's
  // sentences. What the page's words say of each threshold is held last.
  const SEEN = { "1/20": [22, 25, 4, 15], "1/10": [10, 35, 4, 5], "3/10": [8, 37, 4, 3], 1: [5, 46, 10, 0], 3: [2, 57, 21, 0] };
  for (const threshold of THRESHOLDS) {
    const codes = [], x = await stopsOn(TEXT, { threshold }, KEY, (code, fn) => { codes.push(code); return fn(); }), end = storyOf(x.r).at(-1);
    assert.deepEqual(check(x.W, x.r), STOPS_HOLDS, `threshold ${threshold}: the run does not hold against a second count`);
    const fold = new PunktFold(bare, undefined, threshold);
    fold.add(TEXT);
    const whole = fold.result(), learnt = learntAt(x.r, x.r.steps).map((t) => x.r.words[t]).sort();
    fold.free();
    assert.deepEqual(learnt, [...whole.abbreviations].sort(), `threshold ${threshold}: the list at the end is not the one the whole text gives`);
    const listed = bare.withAbbreviations(learnt), cut = listed.split(TEXT), ends = endsBy(cut.sentences());
    cut.free?.(); listed.free?.();
    const made = [learnt.length, ends.length, ends.filter((e) => !keyEnds.includes(e)).length, keyEnds.filter((e) => !ends.includes(e)).length];
    assert.deepEqual([learnt.length, end.sentences, end.wrong, end.lost], made, `threshold ${threshold}: the cut the play derives is not the library's with the list learnt, laid against the log's sentences`);
    assert.deepEqual(made, SEEN[threshold], `threshold ${threshold}: not what the page's words say of it`);
    // the calls it makes: the text read once by the frame, cut five times here, and folded once whole and once to each step short of the last
    const calls = (code) => codes.filter((k) => k === code).length;
    assert.deepEqual([[...new Set(codes)].sort(), calls("LEX-SPLIT"), calls("LEX-PUNKT")], [["LEX-PORTER", "LEX-PUNKT", "LEX-SPLIT", "read"], 5, x.r.steps], `threshold ${threshold}: the steps the play takes are not its own`);
  }
  // every step's list, by a fold of its own on the text as far as the step reads it
  for (let i = 1; i <= last; i++) {
    const fold = new PunktFold(bare);
    fold.add(r.pieces.slice(0, r.at[i]).join(" "));
    const so = fold.result();
    assert.deepEqual([learntAt(r, i).map((t) => r.words[t]).sort(), r.tokens[i], r.periods[i]], [[...so.abbreviations].sort(), Number(so.tokens), Number(so.periods)], `step ${i}: the list or the counts are not what the text read so far gives`);
    fold.free();
  }
  // the list's changes, as the page's table and words have them
  assert.deepEqual(story.filter((s) => s.joined.length || s.left.length).map((s) => [s.read, view.changeSays(r, s)]), [[1, "a.m joins"], [4, "st joins"], [6, "mr joins"], [8, "ebb joins"], [16, "dr joins"], [25, "p.m joins"], [36, "capt joins"], [38, "etc joins"], [42, "no joins"], [50, "no leaves"], [53, "is joins"], [56, "ebb leaves"]], "the list does not change as the page says it does");
  // the row of the table that is the list as a step has it: the last change at or before the step, a leaving as much as a joining
  assert.deepEqual([0, 1, 3, 49, 50, 52, 55, 56, 57].map((i) => view.changeAt(story, i)), [0, 1, 1, 42, 50, 50, 53, 56, 56], "the list as a step has it is not the last change at or before the step");
  assert.deepEqual([...view.changesHtml(r, story, 52).matchAll(/<tr data-step="(\d+)" class="hot">/g)].map((m) => m[1]), ["50"], "the table does not mark the row of the list as the step has it");
  // the text at a step short of its end: a piece not read yet is quiet, from the first of them, and the cut is that
  // step's, which the page's words give as 32 sentences with no false end and four ends lost
  const mid = view.textHtml(r, 42)[0], midMarks = [...mid.matchAll(/<span class="ws-m (end|held)( no)?" data-x="\d+"(?: data-says="([^"]*)")?><\/span>/g)].map((m) => ({ end: m[1] === "end", says: m[3] ?? "" }));
  assert.deepEqual([[...mid.matchAll(/<span class="ws-p( un)?" data-x="\d+">/g)].map((m) => !!m[1]), midMarks.filter((m) => m.end).length + LOG.length, midMarks.filter((m) => m.says === "false end").length, midMarks.filter((m) => m.says === "end lost").length],
    [Array.from({ length: r.n }, (_, x) => x >= 42), 32, 0, 4], "the text at piece 42 is not read as far as there, or is not cut by that step's list");
  // one type by a pattern: no stands four times before a full stop and twice without, and the read-outs say so
  const no = r.words.indexOf("no"), stood = (w) => { const all = TEXT.split(/\s+/).filter((t) => (t.match(/[\p{L}\p{N}](?:.*[\p{L}\p{N}])?/u) || [""])[0].toLowerCase() === w); return [all.filter((t) => /[\p{L}\p{N}]\.(?!\.)[^\p{L}\p{N}]*$/u.test(t)).length, all.filter((t) => /[\p{L}\p{N}][^\p{L}\p{N}.]*$/u.test(t)).length]; };
  for (const w of ["no", "capt", "ebb", "is", "approx", "a.m"]) assert.deepEqual([aboutOf(r, last, r.words.indexOf(w)).k, aboutOf(r, last, r.words.indexOf(w)).c], stood(w), `${w}: its two counts are not the text's`);
  assert.deepEqual(stood("no"), [4, 2]);
  assert.equal(view.typeSays(r, last, no).join(""), "no has stood 4 times before a full stop and twice without, among 403 tokens of which 71 end in one. Its score is −0.13, under 3/10: an ordinary word.");
  assert.equal(view.stepSays(r, story, 42).join(""), "42 of 57 pieces read: no joins. The list holds 9 types, and cut with it the whole text is 32 sentences, with no false ends and 4 ends lost.");
  assert.equal(view.typeChartSays(r, no), "The score of no as the text is read, against the threshold 3/10: on the list from piece 42, off it from piece 50; it ends at −0.13.");
  // a score taken apart for a reader is the library's, as near as doubles come: the product within a part in 10^12
  // of the score's low end, and the ratio between the ratio's two ends
  for (let t = 0; t < T; t++) {
    const a = aboutOf(r, last, t), x = last * T + t, product = a.lam * a.short * a.inside * a.pen;
    assert.ok(a.score === r.lo[x] && Math.abs(product - r.lo[x]) <= 1e-12 * Math.abs(r.lo[x]) && a.lam > r.lamLo[t] - 1e-9 && a.lam < r.lamHi[t] + 1e-9 && r.lo[x] <= r.hi[x] && r.hi[x] - r.lo[x] <= 1e-12 * Math.abs(r.hi[x]), `${r.words[t]}: its score taken apart is not the library's`);
  }
  // a wrong result is caught, each by the part of the second count it belongs to
  const copy = () => ({ ...r, tokens: [...r.tokens], periods: [...r.periods], k: r.k.slice(), c: r.c.slice(), lo: r.lo.slice(), hi: r.hi.slice(), v: r.v.slice(), single: r.single.slice(), word: r.word.slice(), fixed: r.fixed.slice(), truth: r.truth.slice() });
  const capt = r.words.indexOf("capt"), at = last * T + capt, held = Array.from(r.single).indexOf(1), wrongs = [
    ["tokens", (x) => { x.tokens[3]++; }], ["tokens", (x) => { x.periods[last]--; }],
    ["counts", (x) => { x.k[at]++; }], ["counts", (x) => { x.c[last * T + no]--; }],
    ["scores", (x) => { x.lo[at] *= 1 + 1e-9; x.hi[at] *= 1 + 1e-9; }], ["scores", (x) => { x.hi[at] = x.lo[at] * (1 - 1e-9); }],
    ["lists", (x) => { x.v[at] = ORDINARY; }], ["lists", (x) => { x.v[last * T + no] = ABBREVIATION; }],
    ["cuts", (x) => { x.single[held] = 0; }], ["cuts", (x) => { x.word[held] = (x.word[held] + 1) % x.stoppers.length; }],
    ["marks", (x) => { x.truth[0] ^= 1; }], ["marks", (x) => { x.beyond = 1; }],
  ];
  assert.deepEqual([check(W, copy()), r.v[at], r.v[last * T + no]], [STOPS_HOLDS, ABBREVIATION, ORDINARY], "a copy of the run does not hold as the run does");
  for (const [aim, spoil] of wrongs) { const x = copy(); spoil(x); assert.equal(check(W, x)[aim], false, `a wrong result is not caught by the count of the ${aim}: ${spoil}`); }
  // the options as the play takes them, and in how many steps a text is read
  assert.deepEqual([settle(W, { threshold: "7", key: "x" }), settle(W, { threshold: "1", key: ["A."] })], [{ threshold: DEFAULTS.threshold, key: null }, { threshold: "1", key: ["A."] }], "the options are not taken as the play says");
  assert.deepEqual([stepsOf(57, 40), stepsOf(4500, 5), stepsOf(6000, 6000), stepsOf(6000, 50000), stepsOf(3, 50000), stepsOf(1, 0), Array.from(readAt(5, 5)), Array.from(readAt(10, 4)), STEPS, Math.floor(CELLS / 6000), LEAST], [57, STEPS, 16, LEAST, 3, 1, [0, 1, 2, 3, 4, 5], [0, 3, 5, 8, 10], 64, 16, 4], "a text is not read in the steps the page says");
  // nothing, a text with no full stop, one sentence: each holds, and the page has words for it
  const none = await stopsOn(""), bareText = await stopsOn("Hello there"), one = await stopsOn("It rained.");
  assert.deepEqual([none.r.n, none.r.steps, none.r.words, check(none.W, none.r), view.textHtml(none.r, 0), view.typesHtml(none.r, [], 0).includes("pg-norow"), view.makeHtml(none.r, 0, -1).includes("No type is in view.")], [0, 0, [], STOPS_HOLDS, ["", "", 0], true, true]);
  assert.ok(view.answerHtml(none.r, storyOf(none.r), undefined).includes("there is <b>nothing to count</b>. The text is 0 sentences."));
  assert.deepEqual([bareText.r.n, bareText.r.steps, bareText.r.words, check(bareText.W, bareText.r)], [1, 1, [], STOPS_HOLDS]);
  assert.deepEqual([one.r.n, one.r.words, one.r.truth, check(one.W, one.r)], [1, ["rained"], null, STOPS_HOLDS]);
  assert.ok(view.answerHtml(one.r, storyOf(one.r), undefined).includes("make <b>no abbreviation</b>: no type scores 3/10. Cut with no list the text is <b>1 sentence</b>"));
  // a text whose sentences the page does not know: no cut is marked right or wrong, and the table has no columns for it
  const own = await stopsOn("We met Dr. Lee. Dr. Lee came. Dr. Lee went. Dr. Lee sang."), ownStory = storyOf(own.r);
  assert.deepEqual([own.r.n, own.r.truth, learntAt(own.r, own.r.steps).map((t) => own.r.words[t]), ownStory[0].sentences, ownStory.at(-1).sentences, check(own.W, own.r)], [8, null, ["dr"], 8, 4, STOPS_HOLDS]);
  assert.ok(view.answerHtml(own.r, ownStory, undefined).includes("Where this text's sentences truly end the page does not know") && !view.changesHtml(own.r, ownStory, own.r.steps).includes("false end") && !view.textHtml(own.r, own.r.steps)[0].includes("data-says") && view.sumSays(own.r, ownStory.at(-1)) === "1 abbreviation · 4 sentences");
  // A full stop before a line of a list ends its sentence whatever word stands before it: the library cuts there with
  // dr on its list, the page holds nothing there, leaves the word untinted and says why.
  const itemText = "We met Dr. Lee. Then came Dr.\n- Lee sang. Dr. Lee went. Dr. Lee ran.", item = await stopsOn(itemText), itemLearnt = learntAt(item.r, item.r.steps).map((t) => item.r.words[t]);
  const itemListed = bare.withAbbreviations(itemLearnt), itemCut = itemListed.split(itemText), itemSentences = itemCut.sentences();
  itemCut.free?.(); itemListed.free?.();
  assert.deepEqual([item.r.pieces, Array.from(item.r.fixed), itemLearnt, itemSentences, storyOf(item.r).at(-1).sentences, check(item.W, item.r)], [["We met Dr.", "Lee.", "Then came Dr.", "- Lee sang.", "Dr.", "Lee went.", "Dr.", "Lee ran."], [0, 0, 1, 0, 0, 0, 0, 0], ["dr"], ["We met Dr. Lee.", "Then came Dr.", "- Lee sang.", "Dr. Lee went.", "Dr. Lee ran."], 5, STOPS_HOLDS], "a full stop before a line of a list is not left to end its sentence");
  const itemHeld = stops.cutAt(item.r, item.r.steps), itemDrawn = view.textHtml(item.r, item.r.steps)[0];
  assert.ok(itemDrawn.includes('<b class="ws-e on" data-x="0">Dr.</b>') && itemDrawn.includes('<b class="ws-e" data-x="2">Dr.</b></span><span class="ws-m end" data-x="2"></span>') && itemDrawn.includes('<b class="ws-e on" data-x="4">Dr.</b>'), "the word before a list's line is tinted, or its line does not end");
  assert.equal(view.stopSays(item.r, item.r.steps, 2, stops.typesOf(item.r), itemHeld).join(""), "“Dr.” ends a line of a list, or the line before one: no list of abbreviations holds a full stop there.");
  // an end of the text's own that falls inside a piece is one no list can find: it is lost at every step, and said
  const within = await stopsOn("One two three. Four five. Six.", {}, ["One two", "three.", "Four five.", "Six."]), wStory = storyOf(within.r);
  assert.deepEqual([within.r.n, Array.from(within.r.truth), within.r.beyond, wStory.map((st) => [st.sentences, st.wrong, st.lost]), check(within.W, within.r)], [3, [1, 1, 1], 1, Array(4).fill([3, 0, 1]), STOPS_HOLDS], "an end of the text's own inside a piece is not counted lost");
  assert.ok(view.answerHtml(within.r, wStory, undefined).includes("With no list: none and 1. 1 end of the text's own no list could find: no full stop that could end a sentence stands there.") && view.sumSays(within.r, wStory.at(-1)) === "0 abbreviations · 3 sentences · 0 false ends, 1 lost", "an end no list could find is not said");
  // sentences given that are not the text's are refused
  await assert.rejects(stopsOn("One. Two.", {}, ["One.", "Three."]), /are not this text/);
  // A text's own marks are its words, never markup. Two hostile texts: one with tags among its words, in a word that
  // is counted and in the words about it; and one whose abbreviation is itself half a tag, so a tag stands in a word
  // before a full stop, in a type, in the list's changes and in the answer.
  const evil = await stopsOn(`Dr. <b>Lee</b> & "Capt." O'Neil came. Dr. <script>x</script> went. Dr. Lee sang & Dr. <i>Lee</i> ran. Then <dr came> home. See p. <u>9</u>.`), eDr = evil.r.words.indexOf("dr");
  const tagged = await stopsOn("We met D<i. Lee at noon. D<i. Lee came by boat. D<i. Lee went home again. D<i. Lee sang a song."), tType = tagged.r.words.indexOf("d<i");
  const written = (x, t) => { const st = storyOf(x.r), order = orderOf(x.r), end = x.r.steps; return { text: view.textHtml(x.r, end)[0], types: view.typesHtml(x.r, order, end, t), make: view.makeHtml(x.r, end, t), unmet: view.makeHtml(x.r, 0, t), sights: view.sightsHtml(x.r, t, end), changes: view.changesHtml(x.r, st, end), answer: view.answerHtml(x.r, st, { ok: true, ...STOPS_HOLDS }) }; };
  const eOut = written(evil, eDr), tOut = written(tagged, tType);
  assert.deepEqual([check(evil.W, evil.r), check(tagged.W, tagged.r), learntAt(tagged.r, tagged.r.steps).map((t) => tagged.r.words[t])], [STOPS_HOLDS, STOPS_HOLDS, ["d<i"]]);
  for (const [name, outs] of [["the text of tags", eOut], ["the text whose abbreviation is a tag", tOut]]) for (const [part, out] of Object.entries(outs))
    for (const [tag] of out.matchAll(/<\/?([a-z]+)[^>]*>/g)) assert.match(tag, /^<\/?(?:span|p|b|tr|td|button|li|svg|rect|line)(?=[\s>\/])/, `${name}: the play writes a ${tag} in its ${part}`);
  for (const x of [evil, tagged]) assert.equal(decode(view.textHtml(x.r, x.r.steps)[0].replace(/<[^>]+>/g, "")), x.r.pieces.flatMap((p) => tokensOf(p)).join(" "), "a text's own marks are not kept as its words");
  // and the two texts do put a tag wherever a word is written: were one of these gone, the loop above would hold nothing of that place
  assert.ok(eOut.text.includes("&lt;script&gt;x&lt;/script&gt;") && eOut.text.includes(`<span class="ws-t" data-t="${eDr}">&lt;dr</span>`) && eOut.sights.includes("&lt;i&gt;Lee&lt;/i&gt; ran. Then <b>&lt;dr</b> came&gt; home. See")
    && tOut.text.includes('<b class="ws-e on" data-x="0">D&lt;i.</b>') && tOut.types.includes('aria-pressed="true">d&lt;i</button>') && tOut.unmet.includes("d&lt;i has not stood before a full stop") && tOut.changes.includes("<td>d&lt;i joins</td>") && tOut.answer.includes("make <b>1 abbreviation</b>: d&lt;i. Cut with it") && tOut.sights.includes("We met <b>D&lt;i.</b> Lee at noon."), "the hostile texts no longer put a tag where each kind of word is written");
  // a long text: read in as many steps as the play takes, drawn as far as the page draws one
  const many = Array.from({ length: 900 }, (_, s) => `Capt. Reed met Dr. Hale at berth No. ${s % 7} near St. Anne${s % 15 === 14 ? ".\n\n" : "."}`).join(" ");
  const big = await stopsOn(many), [, bigNote, bigDrawn] = view.textHtml(big.r, big.r.steps);
  assert.deepEqual([big.r.n, big.r.steps, big.r.at[1], check(big.W, big.r), bigDrawn, bigNote], [4500, STEPS, 71, STOPS_HOLDS, SHOWN.sentences, "The first 400 of the text's 4,500 pieces are drawn; the play counts them all."]);
  // very many types: fewer steps, so no more scores than the play keeps, and the table draws its first and the one in view
  const wide = await stopsOn(Array.from({ length: 3000 }, (_, s) => `Item w${s}. Next q${s}x.`).join(" ")), wOrder = orderOf(wide.r), rows = (html) => (html.match(/<tr data-t=/g) || []).length;
  assert.deepEqual([wide.r.words.length, wide.r.steps, wide.r.steps * wide.r.words.length <= CELLS, rows(view.typesHtml(wide.r, wOrder, wide.r.steps)), rows(view.typesHtml(wide.r, wOrder, wide.r.steps, wOrder.at(-1))), view.typesNote(wide.r, wOrder).includes("6,000 types stand before a single full stop somewhere in the text: the 60 that end with the highest scores are drawn"), check(wide.W, wide.r)], [6000, 16, true, view.TYPES_MOST, view.TYPES_MOST + 1, true, STOPS_HOLDS], "a text of thousands of types is not read in fewer steps, or more rows are drawn than the table draws");
});

test("every play names the others twice: in a row of one line with its own name first, and under the play with a line on what each does", () => {
  const PLAYS = [["/play/", "What lights up"], ["/play/find/", "Find and score"], ["/play/guess/", "Ask to guess"], ["/play/turns/", "Where it turns"], ["/play/weigh/", "Weigh the words"], ["/play/learn/", "Learn by mistakes"], ["/play/rules/", "Write the rules"], ["/play/squeeze/", "Squeeze the words"], ["/play/stops/", "Where it stops"]];
  const lines = {};
  for (const [path, name] of PLAYS) {
    const h = html[path];
    // the row and its button: hidden until the script finds more, and no stop for the Tab key
    const row = h.match(/<div class="pg-plays"><nav class="pg-play" aria-label="The plays"><span class="pg-k">The play<\/span>([\s\S]*?)<\/nav><button type="button" class="pg-on" id="pg-on" tabindex="-1" aria-hidden="true" title="More plays" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="[^"]+"\/><\/svg><\/button><\/div>/);
    assert.ok(row, `${path}: the plays' row and its button are not as the frame has them`);
    assert.deepEqual([...row[1].matchAll(/<(?:a href="([^"]+)"|strong aria-current="page")>([^<]+)</g)].map((m) => [m[1] ?? path, m[2]]), PLAYS, `${path}: the row does not name the plays in their order, with ${name} marked`);
    // the list: the others in their order, a link and a line each, and the last of the page's sections
    const sec = h.match(/<section class="sec play-sec" aria-labelledby="pl-plays">\s*<h2 id="pl-plays">The other plays<\/h2>\s*<p>([^<]+)<\/p>\s*<ul class="play-others">([\s\S]*?)<\/ul>\s*<\/section>/);
    assert.ok(sec, `${path}: no list of the other plays`);
    assert.equal(sec[1], "The playground has nine plays, each on a page of its own. A text you load in one is there in the others.");
    const items = [...sec[2].matchAll(/<li><a href="([^"]+)">([^<]+)<\/a> ([^<]+)<\/li>/g)].map((m) => [m[1], m[2], m[3]]);
    assert.deepEqual(items.map(([p, n]) => [p, n]), PLAYS.filter(([p]) => p !== path), `${path}: the list is not the other plays in their order`);
    assert.equal((sec[2].match(/<li>/g) || []).length, items.length, `${path}: an entry of the list is not a link and a line`);
    for (const [p, n, line] of items) {
      assert.ok(line.length >= 60 && line.length <= 160 && line.endsWith("."), `${path}: the line on ${n} is ${line.length} characters: ${line}`);
      assert.equal((lines[p] ??= line), line, `${path}: ${n} is said otherwise on another page`);
    }
    assert.ok(h.indexOf('<h2 id="pl-own"') > 0 && h.indexOf('<h2 id="pl-own"') < h.indexOf('<h2 id="pl-plays"') && h.lastIndexOf('<h2 id="pl-') === h.indexOf('<h2 id="pl-plays"'), `${path}: the list does not close the page, after the text of one's own`);
  }
  assert.deepEqual(Object.keys(lines).sort(), PLAYS.map(([p]) => p).sort(), "a play has no line said of it");
  assert.equal(new Set(Object.values(lines)).size, PLAYS.length, "two plays are said in the same words");
  // the style sheet: one line that scrolls and fades at its end, the play's own name first, and on a narrow screen the
  // row and the full-screen button alone on the bar's first line
  const css = read("src/play/play.css");
  for (const rule of [
    ".pg-play strong { order: -1; }", ".pg-play .pg-k { order: -2; }", ".pg-play > * { flex: none; }", ".pg-play::-webkit-scrollbar { display: none; }",
    "overflow: auto hidden; scroll-padding-inline-end: 22px; scrollbar-width: none;", " mask-image: linear-gradient(to right, #000 calc(100% - 22px), transparent);",
    '.pg-play::after { content: ""; flex: none; width: 15px; }', ".pg-plays { order: -2; flex: 1 1 calc(100% - 48px); margin-right: 0; }", ".pg-play a:focus-visible { outline-offset: -2px; }",
  ]) assert.ok(css.includes(rule), `the playground's style sheet has lost: ${rule}`);
  assert.ok(!/\.pg-play \{[^}]*flex-wrap/.test(css), "the plays' row may break over lines again");
  // the script: the button shown where the row has more, and a name given the focus brought whole into the row
  const js = read("src/play/frame.js");
  assert.ok(js.includes("on.hidden = row.scrollWidth <= row.parentElement.clientWidth + 1;") && js.includes('row.addEventListener("focusin", (e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" }));'), "the frame no longer shows the row's button where it has more, or no longer brings a focused name in");
});

// a control character in a page is a parse error in HTML, and once was a TeX command eaten by an escape: \rfloor
// written through a string that read \r as a carriage return
test("no page carries a control character", () => {
  for (const u of pages) {
    const m = html[u].match(/[\x00-\x08\x0b\x0e-\x1f\x7f]/);
    assert.ok(!m, `${u} carries the control character U+${m && m[0].charCodeAt(0).toString(16).padStart(4, "0")} near "${m && html[u].slice(Math.max(0, m.index - 40), m.index + 20)}"`);
  }
});

// a tab is no control character to HTML, but inside a formula it is one: \theta written through a string that read \t
// as a tab once set "heta"
test("no formula's TeX holds a tab or a line's end", () => {
  let n = 0;
  for (const u of pages) {
    for (const [, t] of html[u].matchAll(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/g)) {
      n++;
      assert.doesNotMatch(t, /[\t\n\r\f\v]/, `${u}: the formula ${JSON.stringify(t.slice(0, 80))} holds a tab or a line's end`);
    }
  }
  assert.ok(n > 100, `only ${n} formulas were read`);
});

// each a fault a page once showed: a browser sets MathML by its own rules, which are not TeX's
test("a formula is spaced as TeX spaces it: signs, the names of functions, a list's dots, max before its bracket, \\big's sizes", () => {
  const body = (t) => tex(t).replace(/<annotation[\s\S]*$/, "");
  // a minus after an operator or an opening bracket is a sign, set close: −z, not − z
  for (const t of ["\\tanh(-z)", "y = -x", "b = [-g]"]) assert.match(body(t), /<mo form="prefix">−<\/mo>/, `${t}: its minus is set as an operator between two terms`);
  assert.doesNotMatch(body("a - b"), /form="prefix"/, "a - b: the minus between two terms is set as a sign");
  // an accented letter is an operand: the minus after s̄ is between two terms
  assert.doesNotMatch(body("\\bar{s} - c"), /form="prefix"/, "s̄ − c: the minus after an accented letter is set as a sign");
  // a closing ceiling, floor or angle ends an operand: ⌈jn/64⌉ + 3 is a sum, and its plus no sign of the 3
  for (const t of ["\\lceil n/64 \\rceil + 3", "\\lfloor t \\rfloor + 1", "\\langle a \\rangle - b"]) assert.doesNotMatch(body(t), /form="prefix"/, `${t}: the sign after the closing bracket is set as a sign`);
  // a function's name takes a thin space from an operand before it and after it, but none before its own bracket
  assert.match(body("2\\ln k"), /<mn>2<\/mn><mspace width="0.1667em"\/><mi mathvariant="normal">ln<\/mi><mspace width="0.1667em"\/><mi>k<\/mi>/, "2 ln k is set as 2lnk");
  assert.doesNotMatch(body("\\ln(x)"), /mspace/, "ln(x) has a space before its bracket");
  // a name of one's own, \operatorname{relu}, is spaced as a function's name is: c relu(z), not crelu(z)
  assert.match(body("c \\operatorname{relu}(z)"), /<mi>c<\/mi><mspace width="0.1667em"\/><mi mathvariant="normal">relu<\/mi><mo/, "c relu(z) is set as crelu(z)");
  // and none after it where TeX puts none: before a relation, a comma or a closing bracket, nor at the end of a group
  // (\operatorname{memory} \le 13 and a fraction's \operatorname{avdl} had a space TeX does not give them); a sign after
  // it is one between two terms, and a sum or a letter after it keeps the space
  const past = (t) => body(t).split('<mi mathvariant="normal">cost</mi>')[1];
  for (const t of ["\\operatorname{cost} \\le b", "\\operatorname{cost} = b", "f(\\operatorname{cost}, b)", "(a + \\operatorname{cost})", "\\frac{\\operatorname{cost}}{n}", "x_{\\operatorname{cost}}", "a = \\operatorname{cost}"]) {
    assert.doesNotMatch(past(t), /^<mspace/, `${t}: a thin space after the name, where TeX puts none`);
  }
  assert.match(past("\\operatorname{cost} + n"), /^<mo>\+<\/mo><mi>n<\/mi>/, "cost + n: the plus after the name is not set as one between two terms");
  assert.match(past("\\operatorname{cost} \\sum_i x_i"), /^<mspace width="0.1667em"\/><munder><mo largeop/, "cost ∑ x: the thin space between the name and the sum is gone");
  assert.match(past("2\\operatorname{cost} k"), /^<mspace width="0.1667em"\/><mi>k<\/mi>/, "2 cost k: the thin space between the name and a letter is gone");
  // ± after an operator is a sign, as − is: c = ±1, not c = ± 1
  assert.match(body("c = \\pm 1"), /<mo form="prefix">±<\/mo>/, "the ± of c = ±1 is set as an operator between two terms");
  // an exchange, an assignment, a conjunction, an order, a relation and an equivalence are symbols, not a command's name
  // in text; arrows keep their size
  for (const [t, sym] of [["a \\leftrightarrow b", "↔"], ["a \\leftarrow b", "←"], ["a \\wedge b", "∧"], ["a \\succ b", "≻"], ["u \\sim v", "∼"], ["a \\Leftrightarrow b", "⇔"]]) {
    assert.match(body(t), new RegExp(`<mo${/arrow/.test(t) ? ' stretchy="false"' : ""}>${sym}</mo>`), `${t} is not set as ${sym}`);
    assert.doesNotMatch(body(t), /<mtext>\\/, `${t} is set as the name of a command`);
  }
  // a capital Greek letter is a letter, as a small one is: Π(S), not the name \Pi in text
  for (const [t, sym] of [["\\Pi(S)", "Π"], ["\\Delta x", "Δ"], ["\\Sigma", "Σ"]]) {
    assert.match(body(t), new RegExp(`<mi>${sym}</mi>`), `${t} is not set as the letter ${sym}`);
    assert.doesNotMatch(body(t), /<mtext>\\/, `${t} is set as the name of a command`);
  }
  // the dots of a list are a symbol, spaced by its commas: 1, …, r
  assert.match(body("1, \\ldots, r"), /<mi>…<\/mi>/, "the dots of a list are set as an operator");
  // max takes no space before its own bracket, and a thin one, not a browser's thick one, otherwise
  assert.match(body("\\max\\bigl(a\\bigr)"), /lspace="0.1667em" rspace="0">max</, "max is spaced before its bracket");
  assert.match(body("\\max_j x_j"), /lspace="0.1667em" rspace="0.1667em">max</, "max has a browser's space for a name it does not know");
  // \big and \Big are TeX's fixed sizes, never stretched to a sum or a fraction beside them; \left and \right grow
  for (const [t, size] of [["\\bigl( a \\bigr)", "1.2em"], ["\\Bigl\\lfloor \\frac{a}{b} \\Bigr\\rfloor", "1.8em"], ["\\Bigl[ \\sum_i x_i \\Bigr]", "1.8em"]]) {
    const fences = body(t).match(/<mo fence="true"[^>]*>/g);
    assert.equal(fences.length, 2, `${t}: not two fences`);
    for (const m of fences) assert.ok(m.includes(` minsize="${size}" maxsize="${size}"`), `${t}: a fence not held at ${size}: ${m}`);
  }
  assert.doesNotMatch(body("\\left( \\frac{a}{b} \\right)"), /minsize|maxsize/, "\\left( and \\right) do not grow with what they hold");
  // a power or an index on a closing fence is the whole group's, from the fence that opened it, as {\Bigl(…\Bigr)}^2 is:
  // a browser leaves a fence that is a script's base at its smallest size (ARM-TRAINED's ‖f(xᵢ) − yᵢ‖², seen in Chrome)
  const NORM = String.raw`\bigl\lVert f(x_i) - y_i \bigr\rVert^2`;
  assert.match(body(NORM), /<msup><mrow><mo fence="true" form="prefix"[^>]*>‖<\/mo>[\s\S]*<mo fence="true" form="postfix"[^>]*>‖<\/mo><\/mrow><mn>2<\/mn><\/msup>/, `${NORM}: the power is not the whole group's`);
  const nested = body(String.raw`a \bigl( b \Bigl( c \Bigr)^2 \bigr)_k + 1`);
  assert.match(nested, /<mi>a<\/mi><msub><mrow><mo fence[^>]*>\(<\/mo><mi>b<\/mi><msup><mrow><mo fence[^>]*>\(<\/mo><mi>c<\/mi><mo fence[^>]*>\)<\/mo><\/mrow><mn>2<\/mn><\/msup><mo fence[^>]*>\)<\/mo><\/mrow><mi>k<\/mi><\/msub><mo>\+<\/mo>/, "a(b(c)²)ₖ + 1: a script on a fence inside another does not take its own group, or the sum after it is no sum");
  assert.match(body(String.raw`\Bigl( \sum_i x_i \Bigr)^2`), /<msup><mrow><mo fence[^>]*>\(<\/mo><munder><mo largeop/, "(∑ᵢ xᵢ)²: the sum inside the group lost its limits under it, or the power went under the group");
  // a space at either end of a text is kept, and a wrapped term's + is spaced as an operator
  assert.match(body("\\text{for } c"), /<mtext>for\u00a0<\/mtext>/, "the space after \\text{for } is dropped");
  assert.match(texTerms("e = a + b"), /<mo form="infix" lspace="0">\+<\/mo>/, "a wrapped term's + is set as a sign");
  // two formulas in one, a comma between them, wrap after the comma, and the space written after it is the space
  // between the two <math>: a line never begins with a blank
  const two = texTerms(String.raw`x = f(a, b), \qquad y = 2`).split("</math>").slice(0, -1);
  assert.equal(two.length, 2, "x = f(a, b), y = 2 is not two pieces that wrap");
  assert.match(two[0], /<mo>,<\/mo><\/mrow>/, "the comma stays at the end of the first piece");
  assert.match(two[1], /<semantics><mrow><mi>y<\/mi>/, "the second piece begins with a space");
  // nothing splits inside a bracket of any kind: a set, a floor, a function's arguments
  for (const t of [String.raw`G \in \{0, 1\}`, String.raw`y = \lfloor a + b \rfloor`, String.raw`y = f(a, b)`]) assert.equal(texTerms(t).split("</math>").length, 2, `${t} is split inside its brackets`);
});

test("a prime stands where TeX's does: at the size of what it marks, lowered by a superscript's rise, an index under it", () => {
  const body = (t) => tex(t).replace(/<annotation[\s\S]*$/, "");
  // U+2032 is drawn high already: as a superscript at a script's size it was a small tick above the letter (W′ₙ of
  // GROW-NET2WIDER, seen in Chrome); "+0" keeps the size of what it marks, where "0" would set it full size in an index
  const PRIMED = '<mpadded voffset="-0.36em" scriptlevel="+0"><mo>′</mo></mpadded>';
  assert.equal(body("W'_n"), `<math display="block"><semantics><msubsup><mi>W</mi><mi>n</mi>${PRIMED}</msubsup>`, "W′ₙ: the prime is not over the index, at the letter's size and lowered");
  assert.equal(body("h'"), `<math display="block"><semantics><msup><mi>h</mi>${PRIMED}</msup>`, "h′: the prime is not at the letter's size and lowered");
  assert.equal(body("W_\\ell'"), `<math display="block"><semantics><msubsup><mi>W</mi><mi>ℓ</mi>${PRIMED}</msubsup>`, "W_ℓ′: a prime after the index is not over it");
  assert.ok(body("D_{i',j'}").includes(`<msub><mi>D</mi><mrow><msup><mi>i</mi>${PRIMED}</msup><mo>,</mo><msup><mi>j</mi>${PRIMED}</msup></mrow></msub>`), "D_{i′,j′}: a prime in an index is not set as one at the top");
  assert.ok(body("\\operatorname{net}'(x)").includes(`<msup><mi mathvariant="normal">net</mi>${PRIMED}</msup><mo`), "net′(x): a name's prime is not set as a letter's");
  // and in every rule: no prime is left a script's small tick
  let primes = 0;
  for (const [code, f] of Object.entries(json("src/data/formulas.json").formulas)) for (const m of f.math || []) {
    const set = tex(m.tex);
    primes += set.split(PRIMED).length - 1;
    assert.ok(!set.split(PRIMED).join("").includes("<mo>′</mo>"), `${code}: ${m.tex} has a prime left a script's small tick`);
  }
  assert.ok(primes >= 61, `the rules hold ${primes} primes, fewer than the 61 they held at fastwsp 0.9.19`);
});

test("a subscript letter the type has no glyph for is set as a subscript of the plain letter, in the words beside a rule and in a credit's note", () => {
  // phonetics' ᵢ ᵣ ᵤ ᵥ ᵦ ᵧ ᵨ ᵩ ᵪ, ⱼ, and the subscript letters ₔ to ₜ (U+2094 to U+209C) neither the site's type nor the
  // system's after it draws: a stray font set them small and low (STAT-INFORMATION-GAIN's cⱼ, LP-STRICT's aᵣ,
  // SPAN-COVER's sₖ, SAMPLE-QUANTILE's xₙ, seen in Chrome on a Mac, where the digits and ₐ ₑ ₒ ₓ are the system's)
  const RARE = /[\u2094-\u209C\u1D62-\u1D6A\u2C7C]/u;
  const bad = [];
  for (const u of content) for (const m of html[u].matchAll(/<(span|p) class="(f-is|ac-is|credit-note)">([\s\S]*?)<\/\1>/g)) {
    if (RARE.test(m[3].replace(/<[^>]*>/g, ""))) bad.push(`${u}: ${m[2]} "${m[3].replace(/<[^>]*>/g, "").slice(0, 70)}"`);
  }
  assert.deepEqual(bad, [], "a subscript letter the type has no glyph for is left to a stray font");
  for (const [u, said] of [["/algorithms/stat-information-gain/", "c<sub>j</sub> items of class j"], ["/algorithms/stat-information-gain/", "n<sub>i</sub> items have value i, H<sub>i</sub> the entropy"], ["/algorithms/lp-strict/", "a<sub>r</sub> · x ≤ β<sub>r</sub>"], ["/algorithms/graph-propagate/", "T<sub>u</sub> the row"], ["/people/claude-shannon/", "Σ p<sub>i</sub> log p<sub>i</sub>"], ["/algorithms/span-cover/", "[s<sub>k</sub>, e<sub>k</sub>)"], ["/algorithms/span-cover/", "its label ℓ<sub>k</sub>"], ["/algorithms/", "its label ℓ<sub>k</sub>"]]) {
    assert.ok(html[u].includes(said), `${u} does not read "${said}"`);
  }
  // a text holding such a letter writes every run in it so, and x₁ beside xₙ stays alike; a text without one keeps the
  // glyphs the system draws
  assert.ok(html["/algorithms/sample-quantile/"].includes("x<sub>1</sub> ≤ … ≤ x<sub>n</sub>"), "SAMPLE-QUANTILE's x₁ ≤ … ≤ xₙ is not written alike, both as subscripts");
  assert.ok(html["/algorithms/measure/"].includes("x<sub>1</sub> ≤ … ≤ x<sub>n</sub>"), "SAMPLE-QUANTILE's card does not write x₁ ≤ … ≤ xₙ alike");
  assert.ok(html["/algorithms/lex-dunning/"].includes("k₁ successes of n₁ trials against k₂ of n₂"), "LEX-DUNNING's k₁ of n₁ lost the glyphs the system draws");
  // and a subscript leaves its line as tall as the others: a line holding one grew taller, so a caption's lines stood
  // unevenly apart (seen in Chrome)
  assert.ok(read("src/site/site.css").includes("\nsub, sup { line-height: 0; }\n"), "a subscript or a superscript makes its line taller");
});

// ------------------------------------------------------------------------------------------- the people, a page each
const LICENCES = /^(CC BY(-SA)? [1-4]\.0|CC0 1\.0|Public domain|No known copyright restrictions)$/;

test("every person a credited work names has a page, linked from the timeline and from everyone they worked with", () => {
  const credited = L.works.filter((w) => w.credited.length);
  const ids = new Set([...credited, ...(L.earlier || [])].flatMap((w) => w.people.map(personId)));
  assert.deepEqual(Object.keys(PEOPLE).filter((id) => !ids.has(id)), [], "src/data/people.json has people no work credited now or before names");
  const slugs = Object.values(PEOPLE).map((q) => q.slug);
  assert.equal(new Set(slugs).size, slugs.length, "two people share a page");
  // two people written differently, whose ids would be one, are two: the one the site held first keeps the plain id and
  // the other is numbered (tools/library.mjs), so A. Dasgupta of 2009 and A. DasGupta of 2001 each have a page
  assert.deepEqual(["dasgupta-a", "dasgupta-a-2"].map((id) => PEOPLE[id]?.credited), ["A. Dasgupta", "A. DasGupta"], "the two Dasguptas are not two people");
  const sitemap = read("dist/sitemap.xml"), llms = read("dist/llms.txt");
  for (const w of credited.filter((x) => !UNREAD[workId(x)])) for (const p of w.people) {
    const q = PEOPLE[personId(p)], u = `/people/${q.slug}/`, h = html[u];
    assert.ok(q, `${p.given} ${p.family} has no entry in src/data/people.json`);
    assert.equal(q.credited, `${p.given} ${p.family}`, `${u} is the page of ${q.credited}, and ${w.title} writes ${p.given} ${p.family}`);
    // a name no source gives in full is the attributions' own, an initial never expanded
    if (!q.source) assert.equal(q.name, q.credited, `${u}: ${q.name} is read from no source, so it is named ${q.credited}, as the attributions write it`);
    assert.ok(h, `${q.name} has no page at ${u}`);
    assert.ok(html["/people/"].includes(`<li id="${personId(p)}-${w.year}-${w.people.indexOf(p)}"><a class="pchip" href="${u}">`), `the timeline does not link ${q.name} in ${w.title}`);
    assert.ok(h.includes(`<h1>${esc(q.name)}</h1>`), `${u} is not headed with ${q.name}`);
    assert.ok(h.includes(esc(w.title)), `${u} does not name ${w.title}`);
    for (const code of w.credited) assert.ok(h.includes(`href="/algorithms/${code.toLowerCase()}/"`), `${u} does not link ${code}, which ${w.title} is credited for`);
    for (const o of w.people.filter((x) => x !== p)) assert.ok(h.includes(`href="/people/${PEOPLE[personId(o)].slug}/"`), `${u} does not link ${o.given} ${o.family}, who wrote ${w.title} with them`);
    assert.ok(sitemap.includes(`<loc>${SITE.url}${u}</loc>`), `the sitemap does not list ${u}`);
    assert.ok(llms.includes(`(${SITE.url}${u})`), `llms.txt does not list ${u}`);
    const ld = ldOf(h).find((b) => b["@type"] === "ProfilePage");
    assert.ok(ld && ld.mainEntity["@type"] === "Person" && ld.mainEntity.name === q.name && ld.url === SITE.url + u, `${u}: its structured data is not a profile of ${q.name}`);
    if (q.bio) assert.ok(h.includes(`<p class="lede">${esc(q.bio)}</p>`), `${u} does not show the bio`);
    // the article is kept as data, the person's sameAs for machines, and not linked out (the user, 2026-12-20)
    if (q.wikipedia) { assert.match(q.wikipedia, /^https:\/\/en\.wikipedia\.org\/wiki\/[^\s]+$/, `${q.name}: not a Wikipedia article`); assert.ok(!h.includes(`href="${esc(q.wikipedia)}"`), `${u} links ${q.name}'s Wikipedia article out`); assert.deepEqual(ld.mainEntity.sameAs, [q.wikipedia], `${u}: its structured data does not name the article`); }
  }
});

// a work the attributions say is not yet read here gives its people no page: Knuth (1998), credited in WIDE-INTEGER at
// 0.9.9, whose book "has not yet been read here", and Owens, Reppy & Turon (2009), credited in PATTERN-DERIVATIVE, of
// which only the abstract was read. Each is named as the attributions write it, on /people/ under its own anchor with a
// line that says why, and on its algorithm's page with no link to a person; the cases are written here from the tag
test("a work the attributions call not yet read names its people with no page, on /people/ and on its algorithm's page", () => {
  const cases = [
    { id: "knuth-de-1998", names: "D. E. Knuth", code: "WIDE-INTEGER", words: "The book has not yet been read here", ids: ["knuth-de"], line: "The book has not yet been read here, so its author has no page." },
    { id: "owens-s-2009", names: "S. Owens, J. Reppy &amp; A. Turon", code: "PATTERN-DERIVATIVE", words: "the paper itself has not been read here", ids: ["owens-s", "reppy-j", "turon-a"], line: "The paper itself has not been read here, so its people have no page." },
  ];
  const people = html["/people/"], sitemap = read("dist/sitemap.xml"), llms = read("dist/llms.txt");
  for (const k of cases) {
    const w = L.works.find((x) => workId(x) === k.id);
    assert.ok(w && w.credited.includes(k.code), `${k.id} is not credited in ${k.code}`);
    assert.ok(w.note.replace(/\s+/g, " ").includes(k.words), `${k.id}: its note does not say "${k.words}"`);
    assert.equal(UNREAD[k.id], k.words, `src/data/people.json does not call ${k.id} not yet read in the attributions' words`);
    const at = people.indexOf(`<li class="credit" id="${k.id}">`), next = people.indexOf('<li class="credit"', at + 1);
    assert.ok(at >= 0, `/people/ has no anchor ${k.id}`);
    const item = people.slice(at, next < 0 ? undefined : next);
    assert.ok(item.includes(`<p class="credit-org">${k.names}</p>`) && item.includes(`<p class="credit-unread">${k.line}</p>`), `/people/ does not name ${k.names} as not yet read`);
    assert.ok(!item.includes('class="pchip"'), `/people/ links a person of ${k.id}`);
    for (const id of k.ids) {
      assert.ok(!PEOPLE[id], `src/data/people.json has ${id}, whose work is not yet read`);
      const page = `/people/${w.people[k.ids.indexOf(id)].given.replace(/[^A-Za-z]+/g, "-").toLowerCase()}${w.people[k.ids.indexOf(id)].family.toLowerCase()}/`;
      assert.ok(!html[page] && !sitemap.includes(`${SITE.url}${page}<`) && !llms.includes(`(${SITE.url}${page})`), `${page} is built or listed`);
    }
    const a = html[`/algorithms/${k.code.toLowerCase()}/`];
    assert.ok(a.includes(`<p class="credit-who">${k.names} <span class="yr">${w.year}</span></p>`), `/algorithms/${k.code.toLowerCase()}/ does not name ${k.names} without a link`);
  }
  // a work read by page beside them keeps its person: Brzozowski (1964), credited in PATTERN-DERIVATIVE
  const b = html["/people/j-a-brzozowski/"];
  assert.ok(b && b.includes("<h1>J. A. Brzozowski</h1>") && html["/algorithms/pattern-derivative/"].includes('href="/people/j-a-brzozowski/"'), "J. A. Brzozowski, whose paper was read by page, has no page, or PATTERN-DERIVATIVE does not link it");
});

// a work an earlier release credited and the pin does not keeps its anchors, under its own heading, and its people keep
// their pages, which say that it was credited and up to which release, never that it is credited now
test("a work credited before and not now keeps its anchors and its people's pages, each saying up to which release it was credited and what its algorithm credits now", () => {
  const E = L.earlier || [];
  // the one such work so far, read from the two tags: Black's dictionary entry was credited in SCAN-TRIE at v0.9.5, and
  // v0.9.6 credits Fredkin (1960) there
  const black = E.find((w) => w.people[0]?.family === "Black" && w.year === 2019);
  assert.ok(black && black.until === "0.9.5" && JSON.stringify(black.credited) === '["SCAN-TRIE"]', "Black (2019), credited in SCAN-TRIE up to 0.9.5, is not among the works credited before");
  const people = html["/people/"], sitemap = read("dist/sitemap.xml"), llms = read("dist/llms.txt");
  // its anchors as /people/ published them at 0.9.5, and what SCAN-TRIE credits at 0.9.6, written here from the two tags
  assert.ok(people.includes('<li class="credit" id="black-pe-2019">') && people.includes('<li id="black-pe-2019-0">') && html["/people/p-e-black/"].includes('<li class="credit" id="black-pe-2019">'), "the anchors of Black (2019) are lost");
  assert.ok(people.includes("SCAN-TRIE now credits Fredkin (1960)."), "/people/ does not say that SCAN-TRIE credits Fredkin (1960) now");
  assert.ok(!html["/people/p-e-black/"].includes("as fastwsp credits"), "/people/p-e-black/ says fastwsp credits the work now");
  // the page says that not every name on it is in the pin's attributions, and quotes each work credited before as the
  // release that last credited it wrote it
  assert.ok(people.includes("except under Credited before, where each work is quoted from the attributions of the last release that credited it"), "/people/ says every name on it is in the attributions of the pin");
  const timeline = people.slice(0, people.indexOf('id="everyone"')), before = people.slice(people.indexOf('id="credited-before"'));
  assert.ok(people.includes('id="credited-before"'), "/people/ has no section of the works credited before");
  const key = (w) => `${w.people[0] ? `${w.people[0].family}, ${w.people[0].given}` : w.org} ${w.year}`;
  const releases = W.releases.map((r) => r.version);
  for (const w of E) {
    assert.ok(releases.includes(w.until) && releases.indexOf(w.until) < releases.indexOf(pin), `${w.title}: ${w.until} is not a release before the pin`);
    assert.ok(!L.works.some((x) => x.credited.length && key(x) === key(w)), `${w.title} is credited now and listed as credited before`);
    assert.ok(!timeline.includes(`id="${workId(w)}"`) && before.includes(`<li class="credit" id="${workId(w)}">`), `/people/: ${w.title} is not under the works credited before, or stands on the timeline`);
    assert.ok(before.includes(`<a href="${SITE.repo}/blob/v${w.until}/ATTRIBUTIONS.md" rel="noopener">The attributions of ${w.until}</a> wrote:</p>`), `/people/: ${w.title} is not quoted as the attributions of ${w.until} wrote it`);
    // what each algorithm it was credited in credits now, by its first authors' names and years, read from the library
    for (const code of w.credited) {
      const c = caps.find((x) => x.code === code), now = c.works.map((i) => L.works[i]);
      const listed = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
      const names = (x) => (x.people.length > 3 ? `${x.people[0].family} et al.` : x.people.map((p) => p.family).join(x.people.length > 2 ? ", " : " & "));
      const said = `${code} now ${now.length ? `credits ${listed(now.map((x) => `${esc(names(x))} (${x.year})`))}` : "credits no work: it is written for fastwsp"}`;
      assert.ok(before.includes(said), `/people/: ${w.title} does not say "${said}"`);
    }
    for (const [i, p] of w.people.entries()) {
      const q = PEOPLE[personId(p)], u = `/people/${q.slug}/`, h = html[u];
      assert.ok(h, `${q.name}, credited before, has no page at ${u}`);
      assert.ok(before.includes(`<li id="${personId(p)}-${w.year}-${i}"><a class="pchip" href="${u}">`), `/people/ does not link ${q.name} in ${w.title}`);
      assert.ok(h.includes(`<li class="credit" id="${workId(w)}">`) && h.includes(`Credited up to ${w.until}.`), `${u} does not show ${w.title} as credited up to ${w.until}`);
      assert.ok(sitemap.includes(`<loc>${SITE.url}${u}</loc>`) && llms.includes(`(${SITE.url}${u})`), `the sitemap or llms.txt does not list ${u}`);
      // a person no work credits now is not said to be credited, and is not among everyone credited
      if (!L.works.some((x) => x.credited.length && x.people.some((o) => personId(o) === personId(p)))) {
        assert.ok(!h.includes("is credited in fastwsp") && h.includes(`was credited in fastwsp's attributions`) && h.includes(`up to ${w.until}`), `${u} says ${q.name} is credited now`);
        const az = people.slice(people.indexOf('id="everyone"'), people.indexOf('id="credited-before"'));
        assert.ok(!az.includes(`href="${u}"`), `/people/: ${q.name} is among everyone credited`);
      }
    }
  }
});

test("every portrait is a photo Wikimedia Commons allows, cropped, credited on its page, and drawn at the sizes the pages ask", () => {
  const files = new Set();
  for (const q of Object.values(PEOPLE)) {
    const u = `/people/${q.slug}/`, h = html[u], d = DRAWN.people[q.slug];
    if (!q.photo) { assert.ok(!d, `${q.name} has a portrait and no photo: npm run portraits`); assert.doesNotMatch(h, /<img class="face big"/, `${u} shows a picture of no photo`); assert.doesNotMatch(h, /class="face mono big"/, `${u} stands initials in for a photo it does not have`); assert.match(h, /<header class="page-head person-head no-photo">/, `${u}: the header keeps a photo's column with no photo`); continue; }
    const ph = q.photo;
    assert.match(ph.license, LICENCES, `${q.name}: ${ph.license} is not a licence the site uses`);
    assert.match(ph.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:[^\s]+$/, `${q.name}: the photo's page is not on Commons`);
    assert.ok(ph.author && ph.author.length > 2, `${q.name}: the photo has no author`);
    if (/^CC /.test(ph.license)) assert.match(ph.licenseUrl || "", /^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/[1-4]\.0|publicdomain\/zero\/1\.0)\/$/, `${q.name}: the licence is not linked`);
    assert.ok(d && d.file === ph.file && JSON.stringify(d.focus) === JSON.stringify(ph.focus), `${q.name}'s portrait was drawn from another photo or focus: npm run portraits`);
    // the credit the licences ask for: who, which licence (linked), from where, and that it was changed
    const cap_ = `<figcaption>Photo: ${esc(ph.author)}, ${ph.licenseUrl ? `<a href="${esc(ph.licenseUrl)}" rel="noopener license">${esc(ph.license)}</a>` : esc(ph.license)}, cropped, via <a href="${esc(ph.page)}" rel="noopener">Wikimedia Commons</a></figcaption>`;
    assert.ok(h.includes(cap_), `${u} does not credit the photo as ${cap_}`);
    assert.ok(h.includes(`<img class="face big" src="${portraitOf(q.slug)}" width="160" height="160" alt="${esc(q.name)}"`), `${u} does not show the portrait`);
    for (const [small, size] of [[false, PORTRAIT.sizes[0]], [true, PORTRAIT.sizes[1]]]) {
      const f = portraitOf(q.slug, small); files.add(f);
      const b = readFileSync(join(dist, f));
      assert.deepEqual(webpSize(b), [size, size], `${f} is not a ${size} px square WebP`);
      assert.ok(b.length < 40 * 1024, `${f} is ${b.length} bytes`);
      assert.ok(readFileSync(join(root, "public", f)).equals(b), `the built ${f} is not public${f}`);
    }
  }
  const there = readdirSync(join(dist, PORTRAIT.dir)).filter((n) => n.endsWith(".webp")).map((n) => `/${PORTRAIT.dir}/${n}`);
  assert.deepEqual(there.filter((f) => !files.has(f)), [], "a portrait is served for nobody");
});

test("every figure beside a work is one Wikimedia Commons allows, shown and credited on each page of an algorithm credited with the work and on no person's page, and drawn at the size the pages ask", () => {
  const F = json("src/data/figures.json").figures, drawn = json("src/data/figures.drawn.json").figures;
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  const files = new Set();
  for (const [key, f] of Object.entries(F)) {
    const w = L.works.find((x) => x.title === f.work);
    assert.ok(w && w.credited.length, `${key}: "${f.work}" is not a credited work`);
    assert.match(f.license, LICENCES, `${key}: ${f.license} is not a licence the site uses`);
    assert.match(f.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:[^\s]+$/, `${key}: its page is not on Commons`);
    if (/^CC /.test(f.license)) assert.match(f.licenseUrl || "", /^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/[1-4]\.0|publicdomain\/zero\/1\.0)\/$/, `${key}: the licence is not linked`);
    assert.ok(f.author && f.caption && !/[.]$/.test(f.caption), `${key}: no author or caption, or a caption ending in a full stop`);
    assert.ok(drawn[key] && drawn[key].file === f.file, `${key} was drawn from another file: npm run figures`);
    const shown = `<img src="${figureOf(key)}" width="${FIGURE.w / 2}" height="${FIGURE.h / 2}" alt="${esc(f.caption)}"`;
    const credit = `<span class="fig-credit">${esc(f.author)}, ${f.licenseUrl ? `<a href="${esc(f.licenseUrl)}" rel="noopener license">${esc(f.license)}</a>` : esc(f.license)}, via <a href="${esc(f.page)}" rel="noopener">Wikimedia Commons</a></span>`;
    const caption = `<p class="fig-cap"><span class="fig-k">Pictured</span> ${esc(f.caption)}. ${credit}</p>`;
    for (const u of w.credited.map((code) => `/algorithms/${slug(byCode[code])}/`)) {
      // the picture and its caption inside the credit of this work, the caption after the work's own words
      const block = (html[u].match(new RegExp(`<div class="credit has-fig">(?:(?!<div class="credit)[\\s\\S])*?${esc(f.work).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?</div>`)) || [""])[0];
      assert.ok(block.includes(shown), `${u} does not show ${key} beside ${f.work}`);
      assert.ok(block.includes(caption), `${u} does not caption and credit ${key} as ${caption}`);
      assert.ok(block.indexOf(caption) > block.indexOf('class="credit-title"'), `${u}: ${key}'s caption comes before the work's own words`);
    }
    for (const p of w.people) assert.ok(!html[`/people/${PEOPLE[personId(p)].slug}/`].includes(figureOf(key)), `/people/${PEOPLE[personId(p)].slug}/ shows ${key}: figures are for the algorithms' pages`);
    const b = readFileSync(join(dist, figureOf(key)));
    assert.deepEqual(webpSize(b), [FIGURE.w, FIGURE.h], `${figureOf(key)} is not a ${FIGURE.w} × ${FIGURE.h} WebP`);
    assert.ok(b.length < 40 * 1024, `${figureOf(key)} is ${b.length} bytes`);
    assert.ok(readFileSync(join(root, "public", figureOf(key))).equals(b), `the built ${figureOf(key)} is not public${figureOf(key)}`);
    files.add(figureOf(key));
  }
  const there = readdirSync(join(dist, FIGURE.dir)).map((n) => `/${FIGURE.dir}/${n}`);
  assert.deepEqual(there.filter((x) => !files.has(x)), [], "a figure is served for no work");
});

test("nothing private is served, and a work no algorithm is credited with appears only on the people page", () => {
  const files = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : /\.(html|js|css|txt|xml|json|csv|svg)$/.test(n) && files.push(p); } };
  walk(dist);
  // local work kept in a folder starting with _ or . never becomes a page (vite.config.js skips such folders)
  const hidden = [];
  const look = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (/^[_.]/.test(n)) hidden.push(p.slice(dist.length)); else if (statSync(p).isDirectory()) look(p); } };
  look(dist);
  assert.deepEqual(hidden, [], `the build holds what no page should: ${hidden.join(", ")}`);
  // the names of the works the attributions list that no algorithm is credited with (not the datasets named in
  // passing): the title and its people, read from the attributions, so none is typed here. A work listed twice, once
  // with an algorithm and once without (Tarjan's of 1972, credited with GRAPH-STRONG since 0.9.17 and cited for the
  // index's structure), is credited, and its title and people are named wherever its algorithm is
  const credited = new Set(L.works.filter((w) => w.credited.length).flatMap((w) => [w.title, ...w.people.map((p) => p.family)]));
  const quiet = L.works.filter((w) => !w.credited.length && !w.label).flatMap((w) => [w.title, ...w.people.map((p) => p.family)]).filter((s) => s.length > 3 && !credited.has(s));
  const esc_ = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const named = quiet.length ? new RegExp(quiet.map(esc_).join("|"), "i") : null;
  for (const f of files) {
    const t = readFileSync(f, "utf8"), at = f.slice(dist.length);
    assert.doesNotMatch(t, /\/Users\/|\/home\/[a-z]|\/Volumes\/|\/private\/tmp|file:\/\/|127\.0\.0\.1|localhost:\d|build_fastwsp|export_fastwsp|\.spec\.js|_W[I]P/, `${at} carries a private path or tool`);
    // the library's second notebook cites the works its structure rests on, as a credit is cited (people, year,
    // venue, no link): its page may name them, only where the stored notebook does
    if (named && at === "/notebook/scaffold/index.html") {
      const said = SC.cells.filter((c) => c.type === "markdown").map((c) => c.source).join("\n");
      for (const m of t.matchAll(new RegExp(named.source, "gi"))) assert.ok(said.toLowerCase().includes(m[0].toLowerCase()), `${at} names ${m[0]}, which the notebook does not`);
    } else if (named && /^\/lld\//.test(at)) {
      // the library's design is shown word for word, and it cites the works its structure rests on as the notebook does
      for (const m of t.matchAll(new RegExp(named.source, "gi"))) assert.ok(LLD.text.toLowerCase().includes(m[0].toLowerCase()), `${at} names ${m[0]}, which the design does not`);
    } else if (named && at !== "/people/index.html") assert.doesNotMatch(t, named, `${at} names a work outside its attribution`);
  }
});

// ------------------------------------------------------------------------------------------- the second notebook
test("the second notebook is shown as it was stored at the pin: every cell, what it printed word for word, and each law's test a link to it at the tag", () => {
  const at = `${SITE.repo}/blob/v${pin}/`;
  assert.equal(SC.version, pin, "src/data/scaffold.json is not of the pinned release: npm run scaffold");
  assert.equal(SC.source, `${at}FASTWSP-SCAFFOLD.ipynb`);
  const h = html["/notebook/scaffold/"];
  assert.ok(h, "/notebook/scaffold/ is not built");
  assert.equal(titleOf(headOf(h)), "How fastwsp's mathematics rests on itself: fastwsp's second notebook | FastWSP");
  // every cell, in order: prose as prose, code as code, and what each code cell printed, as it printed it
  const md = SC.cells.filter((c) => c.type === "markdown").length, code = SC.cells.filter((c) => c.type === "code");
  assert.equal((h.match(/<div class="nb-md">/g) || []).length, md, "a markdown cell is missing");
  assert.deepEqual([...h.matchAll(/<div class="nb-cell" data-cell="(\d+)">/g)].map((m) => +m[1]), SC.cells.flatMap((c, i) => (c.type === "code" ? [i] : [])), "a code cell is missing, or not named by its place");
  const outs = [...h.matchAll(/<pre class="nb-out">([\s\S]*?)<\/pre>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, "")));
  assert.deepEqual(outs, code.filter((c) => c.output).map((c) => c.output.replace(/\n$/, "")), "what a cell printed is not shown as it was stored");
  const codes = [...h.matchAll(/<div class="snip" data-lang="python">[\s\S]*?<pre><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) => decode(m[1].replace(/<[^>]+>/g, "")));
  assert.deepEqual(codes, code.map((c) => c.source.replace(/\s+$/, "")), "a code cell is not shown as it is stored");
  // each law: an anchor, its state, its codes each a link to its page, and the test that holds it, a link to the line
  // it starts on in its file at the tag
  assert.equal(SC.laws.length, 22);
  for (const l of SC.laws) {
    const m = new RegExp(`<span class="nb-law" id="law-${l.n}">([\\s\\S]*?)</span></span>`).exec(h);
    assert.ok(m, `law ${l.n} has no anchor`);
    assert.match(m[1], new RegExp(`<span class="nb-held">held by <a href="${(at + l.path).replace(/[.]/g, "\\.")}#L${l.line}" rel="noopener">`), `law ${l.n}'s test is not a link to its line at the tag`);
    for (const c of l.codes) assert.ok(m[1].includes(`<a href="/algorithms/${c.toLowerCase()}/">${c}</a>`), `law ${l.n} does not link ${c}`);
    assert.ok(caps.some((c) => l.codes.includes(c.code)) || !l.codes.length, `law ${l.n} names no algorithm the library holds`);
  }
  // said on the page: stored, not run here, and run again in the library's gate
  assert.match(h, /<button type="button" class="btn">Run the 22 laws here<\/button>/);
  assert.match(h, /<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>/, "the page has no script to run its laws");
  assert.match(h, /<code>tests\/test_notebook\.py<\/code> runs them again in the library's gate/);
  // a link the notebook makes into its own repository goes to the tag, never to main
  for (const page of pages) assert.doesNotMatch(html[page], /github\.com\/FastWSP\/fastwsp\/(?:blob|tree)\/main\//, `${page} links the library's main branch, which moves`);
  // each algorithm a law names lists the law, linked to it, with its test
  for (const c of caps) {
    const named = SC.laws.filter((l) => l.codes.includes(c.code)), p = html[`/algorithms/${slug(c)}/`];
    for (const l of named) assert.ok(p.includes(`<a href="/notebook/scaffold/#law-${l.n}">Law ${l.n}</a>: `) && p.includes(`<code>${l.path}::${l.test}</code>`), `${c.code}'s page does not list law ${l.n}`);
    assert.ok(p.includes('href="/notebook/scaffold/"'), `${c.code}'s page does not link the second notebook`);
  }
  // beside the first notebook on the notebook page, both at the tag
  assert.ok(html["/notebook/"].includes(`href="${at}FASTWSP-NOTEBOOK.ipynb"`) && html["/notebook/"].includes('href="/notebook/scaffold/"'), "the notebook page does not name both notebooks");
  // every page's footer links the library's changes at the tag; the release that changed no score says what it added
  const footed = content.filter((page) => html[page].includes('<footer class="site-foot">'));
  assert.ok(footed.length > 250, "the site's footer is on too few pages");
  for (const page of footed) assert.ok(html[page].includes(`href="${at}CHANGELOG.md"`) && html[page].includes(`href="${at}ATTRIBUTIONS.md"`), `${page}'s footer does not link the changes beside the attributions`);
  assert.match(html["/wspds/"], /0\.8\.8<\/a><\/th>[\s\S]*?<td>no score change; adds FASTWSP-SCAFFOLD\.ipynb<\/td>/);
  // and the release that added algorithms names them, as its notice did, after the count
  assert.match(html["/wspds/"], /0\.8\.10<\/a><\/th>[\s\S]*?<td><a href="\/algorithms\/\?order=release#release-0\.8\.10">2 added<\/a> \(<a href="\/algorithms\/stat-pk\/">STAT-PK<\/a>, <a href="\/algorithms\/stat-windowdiff\/">STAT-WINDOWDIFF<\/a>\); STAT-PK and STAT-WINDOWDIFF, each E, 40·25·20·15 = 100 \(Law\); mean CDS 87\.1 → 87\.3<\/td>/);
  // a credit the library qualifies keeps its qualification wherever it is shown: Pk is credited to Pevzner & Hearst as
  // the earliest record of it read, the paper they attribute it to not yet read, the one before it read
  for (const page of ["/algorithms/stat-pk/", "/algorithms/stat-windowdiff/", "/people/lev-pevzner/", "/people/marti-a-hearst/"]) {
    const t = html[page].replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
    assert.ok(t.includes("Credited in STAT-PK as the earliest record of Pk as computed here that has been read."), `${page} drops how Pk is credited`);
    assert.ok(t.includes("which has not yet been read here") && t.includes("which has been read"), `${page} drops what has and has not been read`);
  }
});


test("the second notebook's laws, written again in JavaScript, print through the npm package what each cell printed when stored", async () => {
  const fw = await import("@fastwsp/fastwsp");
  const { cells, sha256 } = await import("../src/notebook/scaffold-laws.js");
  const seen = [];
  for await (const { cell, printed } of cells(fw, SC.laws, sha256)) {
    assert.equal(printed, SC.cells[cell].output.replace(/\n$/, ""), `cell ${cell} prints in JavaScript what it did not print when stored`);
    seen.push(cell);
  }
  assert.deepEqual(seen, SC.cells.flatMap((c, i) => (c.type === "code" ? [i] : [])), "a code cell is not run again");
});

test("the home page's claim that it stacks links the second notebook's laws, counted from the notebook, and the notebook page links the library's live example at the tag", () => {
  assert.ok(html["/"].includes(`<a href="/notebook/scaffold/">${SC.laws.length} laws your browser can run again</a>`), "the home page does not link the laws by their count");
  assert.ok(html["/notebook/scaffold/"].includes('id="run-laws"'), "the laws the home page promises cannot be run again");
  assert.ok(html["/notebook/"].includes(`<a href="${SITE.repo}/tree/v${pin}/examples/live" rel="noopener">its live example</a>`), "the notebook page does not link the library's live example at the tag");
});

// all the algorithms on one map: every one, over those it rests on directly, the map checked as every map is; each box
// with an id a link can land on, and each algorithm's page links its own; under it the same as text, level by level,
// for a reader, a search engine or an agent; the page in the sitemap and in llms.txt, and the index's levels lead to it
test("one map holds all the algorithms as they stack, each box a place to land on, and the same as a list, level by level", () => {
  const byCode = Object.fromEntries(caps.map((c) => [c.code, c])), path = "/algorithms/stack/", h = html[path];
  assert.ok(h, "there is no page of all the algorithms as they stack");
  const reach = (c, acc = new Set()) => { for (const r of byCode[c].rests_on) if (!acc.has(r)) { acc.add(r); reach(r, acc); } return acc; };
  const direct = (c) => byCode[c].rests_on.filter((b) => !byCode[c].rests_on.some((o) => o !== b && reach(o).has(b)));
  const tree = caps.flatMap((c) => direct(c.code).map((b) => [c.code, b]));
  const svg = h.match(/<svg class="sm-svg scaf sa-svg"[\s\S]*?<\/svg>/);
  assert.ok(svg, "the page draws no map");
  const { boxes } = checkMap(svg[0], byCode, tree, "the map of all", { wrap: 7 });
  assert.deepEqual(boxes.map((b) => b.code).sort(), caps.map((c) => c.code).sort(), "the map of all does not hold every algorithm once");
  for (const b of boxes) assert.equal(b.id, b.slug, `${b.code}'s box has no id to land on`);
  // every level of more than seven is set on several rows, its rows shaded together
  assert.ok((svg[0].match(/<rect class="sx-lv"/g) || []).length >= 3, "the levels are not shaded");
  // the floor, and the lede's count of what rests on it
  const floor = boxes.find((b) => b.cls.includes("floor"));
  assert.equal(floor?.code, "NUM-RATIONAL", "exact rationals is not the floor across the foot");
  const on = caps.filter((c) => direct(c.code).includes(floor.code)).length, thru = caps.filter((c) => c.code !== floor.code && reach(c.code).has(floor.code)).length - on;
  assert.ok(h.includes(`Across the foot runs exact rationals: ${on} rest on it directly, and ${thru} more through them.`), "the lede does not count what rests on the floor");
  // the same as a list: each level, the highest first, each algorithm in it with all it rests on directly
  const levels = [...h.matchAll(/<h3 id="level-(\d)">Level \d <span class="q">[^<]*<\/span><\/h3>\s*<ul class="sa-level">([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(levels.map((m) => +m[1]), [...new Set(caps.map((c) => c.level))].sort((a, b) => b - a), "the list does not give every level, the highest first");
  for (const [, k, list] of levels) {
    const items = [...list.matchAll(/<li><a href="\/algorithms\/([a-z0-9-]+)\/">[^<]*<\/a> <a href="\/algorithms\/[a-z0-9-]+\/"><code>([A-Z0-9-]+)<\/code><\/a> <span class="sa-on">(rests on nothing|rests on ([\s\S]*?))(?:; (\d+) rests? on it directly)?<\/span><\/li>/g)];
    assert.deepEqual(items.map((m) => m[2]).sort(), caps.filter((c) => c.level === +k).map((c) => c.code).sort(), `level ${k} of the list does not hold its algorithms`);
    for (const m of items) {
      assert.equal(m[1], m[2].toLowerCase(), `${m[2]} links elsewhere`);
      assert.deepEqual([...(m[4] || "").matchAll(/<code>([A-Z0-9-]+)<\/code>/g)].map((x) => x[1]).sort(), direct(m[2]).sort(), `the list says ${m[2]} rests on other than it does`);
      assert.equal(+(m[5] || 0), caps.filter((c) => direct(c.code).includes(m[2])).length, `the list miscounts what rests on ${m[2]}`);
    }
  }
  // the way in: the index's levels, each algorithm's stack, the sitemap, llms.txt
  assert.ok(html["/algorithms/"].includes(`<a href="${path}">See all ${caps.length} on one map, each over those it rests on</a>`), "the index's levels do not lead to the map of all");
  for (const c of caps) assert.ok(html[`/algorithms/${slug(c)}/`].includes(`<a href="${path}#${slug(c)}">where it stands on the map of all ${caps.length}</a>`), `${c.code}'s page does not link its place on the map of all`);
  assert.ok(read("public/sitemap.xml").includes(`<loc>${SITE.url}${path}</loc>`), "the map of all is not in the sitemap");
  assert.ok(read("public/llms.txt").includes(`(${SITE.url}${path})`), "llms.txt does not give the map of all");
  const js = h.match(/<script type="module" crossorigin src="(\/assets\/[\w/-]+\.js)">/);
  assert.ok(js && readFileSync(join(dist, js[1]), "utf8").includes(".sa-fig"), "the map of all does not load its script");
  assert.match(h, /<body class="wide-page">/, "the map of all is set as narrow as the other pages");
});

// the chains a map lights: the rules are written by tools/chains.mjs, one a code, and stay as the library has them; the
// stylesheet served carries each, and the faint rest under them
test("the stylesheet lights each algorithm's chain on a map of how they stack: a rule a code, written as the library has them", async () => {
  const { chainsCurrent, chainRules } = await import("../tools/chains.mjs");
  assert.ok(chainsCurrent(), "the chains in src/site/site.css are not the library's: run npm run chains");
  assert.equal(chainRules(caps.map((c) => c.code)).split("\n").filter(Boolean).length, caps.length);
  const css = readdirSync(join(dist, "assets")).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(dist, "assets", f), "utf8")).join("\n");
  for (const c of caps) assert.ok(css.includes(`.scaf:has(.n-${c.code}:hover,.n-${c.code}:focus-visible) .c-${c.code}{opacity:1;--on:var(--accent);--on-w:2}`), `the stylesheet served does not light ${c.code}'s chain`);
  assert.ok(css.includes(".scaf:has(.sx-node:hover,.sx-node:focus-visible) :where(.sx-node,.sx-net){opacity:.3}"), "the stylesheet served does not set the rest faint");
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[^}]*\.sx-net[^}]*\{transition:none\}/, "the maps move for a reader who asks for no motion");
});

test("under each cell of the second notebook whose laws name algorithms, a map of how they stack: those named edged in colour, and everything they rest on", () => {
  const h = html["/notebook/scaffold/"], by = Object.fromEntries(caps.map((c) => [c.code, c]));
  const parts = h.split(/(?=<div class="nb-cell" data-cell=")/).slice(1).map((p) => p.split(/<div class="nb-md">|<\/article>/)[0]);
  let maps = 0;
  for (const part of parts) {
    const i = +/^<div class="nb-cell" data-cell="(\d+)">/.exec(part)[1];
    const named = [...new Set(SC.laws.filter((l) => new RegExp(`^law ${l.n} `, "m").test(SC.cells[i].output || "")).flatMap((l) => l.codes))];
    const nodes = [...part.matchAll(/<a href="\/algorithms\/[a-z0-9-]+\/#stack" class="[^"]*\bsm-node( called)?" data-code="([A-Z0-9-]+)"/g)];
    if (!named.length) { assert.equal(nodes.length, 0, `cell ${i} names no algorithm, yet draws a map`); continue; }
    maps += 1;
    const all = new Set(), go = (c) => { if (all.has(c)) return; all.add(c); by[c].rests_on.forEach(go); };
    named.forEach(go);
    assert.deepEqual(nodes.map((m) => m[2]).sort(), [...all].sort(), `cell ${i}'s map is not what its laws name and all they rest on`);
    assert.deepEqual(nodes.filter((m) => m[1]).map((m) => m[2]).sort(), [...named].sort(), `cell ${i}'s map edges other than what its laws name`);
  }
  assert.equal(maps, 6, "a cell whose laws name algorithms draws no map");
});

test("the green that marks what holds reads as text: at least 4.5 to 1 against each background of its theme, in the site and the lab, light and dark", () => {
  const lum = (h) => { const c = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  let themes = 0;
  for (const file of ["src/site/site.css", "src/lab/lab.css"]) {
    for (const [, block] of read(file).matchAll(/\{([^{}]*--good:[^{}]*)\}/g)) {
      const v = (name) => (new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(block) || [])[1];
      const good = v("good"), backs = ["bg", "bg2", "card"].map(v).filter(Boolean);
      assert.ok(good && backs.length, `${file}: a theme names its green without its backgrounds`);
      for (const b of backs) assert.ok(ratio(good, b) >= 4.5, `${file}: the green ${good} on ${b} is ${ratio(good, b).toFixed(2)} to 1`);
      themes += 1;
    }
  }
  assert.equal(themes, 4, "a theme of the site or the lab was not found");
});

test("each algorithm a law of the second notebook names links the run of all its laws, and llms.txt names the laws", () => {
  for (const c of caps.filter((x) => SC.laws.some((l) => l.codes.includes(x.code)))) assert.ok(html[`/algorithms/${slug(c)}/`].includes('<a href="/notebook/scaffold/#run-laws">your browser can run them all again</a>'), `${c.code}'s page does not link the run of its laws`);
  const llms = readFileSync(join(dist, "llms.txt"), "utf8");
  assert.ok(llms.includes(`the ${SC.laws.length} laws that hold the algorithms' stack together`) && llms.includes(`${SITE.url}/notebook/scaffold/`), "llms.txt does not name the laws");
});

// ------------------------------------------------------------------------------------------- the design (LLD)
test("the design is read at the pin and taken apart into pages: every heading on one page with its GitHub anchor, in the menu, the sitemap and llms.txt", () => {
  assert.equal(LLD.version, pin, "src/data/lld.json is not of the pinned release: npm run lld");
  assert.equal(LLD.source, `${SITE.repo}/blob/v${pin}/FASTWSP-SPEC-LLD.md`);
  const lld = pages.filter((u) => u.startsWith("/lld/"));
  const chapters = LLD.headings.filter((h) => h.level === 2), parts = LLD.headings.filter((h) => h.level === 3 && /^6\.\d+ /.test(h.title));
  assert.equal(chapters.length, 12);
  assert.deepEqual(lld.sort(), ["/lld/", ...chapters.map((h, k) => `/lld/${k}/`), ...parts.map((h) => `/lld/${h.title.split(" ")[0].replace(".", "-")}/`)].sort(), "a chapter or a part of §6 has no page, or a page no chapter");
  // every heading, the document's title too, is an id on exactly one page: a link to it on GitHub has its place here
  for (const h of LLD.headings) {
    const on = lld.filter((u) => html[u].includes(` id="${h.anchor}"`));
    assert.equal(on.length, 1, `the heading "${h.title}" is on ${on.length} pages`);
  }
  // GitHub's anchors as GitHub makes them, which the site's own links already used
  for (const a of ["4-the-core-determinism-score-cds", "59-how-the-capabilities-rest-on-one-another", "74-published-methods"]) assert.ok(LLD.headings.some((h) => h.anchor === a), `no heading has GitHub's anchor ${a}`);
  for (const u of lld) {
    assert.match(html[u], /<nav class="site-nav"[\s\S]*?<a href="\/lld\/" aria-current="page">LLD<\/a>/, `${u}: LLD is not marked in the menu`);
    assert.ok(html[u].includes(`href="${LLD.source}`), `${u} does not say where its words are from, at the tag`);
  }
  for (const u of pages.filter((x) => !x.startsWith("/lld/") && /<nav class="site-nav"/.test(html[x]))) assert.match(html[u], /<nav class="site-nav"[\s\S]*?<a href="\/lld\/">LLD<\/a>/, `${u}: the menu has no LLD`);
  const map = readFileSync(join(dist, "sitemap.xml"), "utf8"), llms = readFileSync(join(dist, "llms.txt"), "utf8");
  for (const u of lld) assert.ok(map.includes(`<loc>${SITE.url}${u}</loc>`), `the sitemap misses ${u}`);
  assert.ok(llms.includes(`[LLD: the design of fastwsp](${SITE.url}/lld/)`), "llms.txt does not name the design");
});

test("the design's links stay in the site: its sections, its algorithms and the library's files at the tag; a cited work is named, not linked; the notebook's sections are not the design's", () => {
  const lld = pages.filter((u) => u.startsWith("/lld/"));
  const at = [`${SITE.repo}/blob/v${pin}/`, `${SITE.repo}/tree/v${pin}/`];
  let refs = 0, codes = 0;
  for (const u of lld) {
    const main = (html[u].match(/<main id="main">([\s\S]*)<\/main>/) || [, ""])[1];
    for (const [, h] of main.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const to = decode(h);
      if (/^https?:/.test(to)) assert.ok(at.some((a) => to.startsWith(a)) || to === SITE.author.url, `${u} links out of the site, not to the library at its tag: ${to}`);
    }
    refs += (main.match(/class="lld-ref"/g) || []).length;
    codes += (main.match(/class="lld-code"/g) || []).length;
    // a section of the notebook (NB §11.3 and §8.1) or of a paper (their §5) is words, not a link to the design's
    assert.doesNotMatch(main, /NB <a class="lld-ref"|NB §[\d.]+(?:,| and| or| to|–) ?<a class="lld-ref"|\b[Tt]heir <a class="lld-ref"|\d{4}, <a class="lld-ref"/, `${u} links a section of another work to the design's`);
    for (const t of main.matchAll(/<table class="lld-table"><thead><tr>([\s\S]*?)<\/tr><\/thead><tbody>([\s\S]*?)<\/tbody>/g)) {
      const k = [...t[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].findIndex((m) => m[1] === "NB");
      if (k < 0) continue;
      for (const r of t[2].matchAll(/<tr>([\s\S]*?)<\/tr>/g)) assert.doesNotMatch([...r[1].matchAll(/<td>([\s\S]*?)<\/td>/g)][k][1], /lld-ref/, `${u}: a section in a column headed NB is linked to the design's`);
    }
    assert.doesNotMatch(main, /<mtext>[^<]*\\[^<]*<\/mtext>/, `${u}: a formula carries a TeX command the build does not know`);
    assert.doesNotMatch(main.replace(/<pre[\s\S]*?<\/pre>|<math[\s\S]*?<\/math>|<code>[\s\S]*?<\/code>/g, ""), /\*\*|\]\(|(?<![\w&])\$[^\s]/, `${u} shows Markdown or TeX as it stands`);
  }
  assert.ok(refs > 150 && codes > 1000, `the design links too few of its sections (${refs}) or algorithms (${codes})`);
  // a section of another work, named in words the renderer cannot tell by what stands just before the §, is listed with
  // those words (tools/lld-outside.mjs): every page that draws them keeps its § as words, not a link to the design's
  const mains = lld.map((u) => [u, (html[u].match(/<main id="main">([\s\S]*)<\/main>/) || [, ""])[1]]), mainAt = Object.fromEntries(mains);
  const bare = (m) => decode(m.replace(/<[^>]+>/g, ""));
  const marked = (m) => decode(m.replace(/<a class="lld-ref"[^>]*>/g, "\u0002").replace(/<[^>]+>/g, ""));
  assert.ok(OUTSIDE.length >= 3, "the list of other works' sections is empty");
  for (const [words, whose] of OUTSIDE) {
    const said = words.replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1").replace(/\*\*|`/g, ""); // as a page shows it
    const on = mains.filter(([, m]) => bare(m).includes(said));
    assert.ok(on.length > 0, `no page of the design draws "${said}", a section of ${whose}`);
    for (const [u, m] of on) assert.ok(marked(m).includes(said), `${u} links the section of ${whose} in "${said}" to the design's`);
  }
  // what the review of 0.9.2 found linked to the design's sections and is another work's, held here apart from the
  // list: each page draws these words, with the § as words
  const FOUND = [
    ["/lld/6-18/", "P4 asks that a reading be the network's (§5)"],
    ["/lld/6-20/", "merge of two Misra–Gries summaries, §2, Theorem 1"],
    ["/lld/6-25/", "Smoothing (§5.4)"], ["/lld/6-25/", "Depth (§5.3)"], ["/lld/6-25/", "The cutoff (§5.5)"], ["/lld/6-25/", "Spacing (§5.3)"],
    ["/lld/6-34/", "a single page for a personalised PageRank (§6)"],
    ["/lld/6-35/", "gain(A) = I(p, n) − E(A) (§4)"], ["/lld/6-35/", "H = −Σ p log p (§6, Theorem 2)"],
    ["/lld/6-35/", "Quinlan's split information IV(A) (§7)"], ["/lld/6-35/", "Quinlan's Table 1 (§4)"],
    ["/lld/6-40/", "the paper's Figure 1, §4.2 and §4.3"], ["/lld/6-40/", "(its §4.3 and §6.4.6)"], ["/lld/6-40/", "A third follows from §4.2 as it stands"],
    ["/lld/6-42/", "RFC 3629 (§3)"], ["/lld/6-42/", "RFC 3629's four examples (§7)"], ["/lld/6-42/", "RFC 2781's (§5)"],
    ["/lld/7/", "where Quinlan's §4 takes two"],
  ];
  for (const [u, said] of FOUND) assert.ok(marked(mainAt[u] || "").includes(said), `${u} links a section of another work to the design's, or no longer says it: "${said}"`);
  // a link's address may hold a pair of parentheses, as a DOI does: read here character by character, apart from the
  // renderer, each such link of the design is drawn as its words and what follows them, and no part of its address is
  // left on a page of the design or in its find
  const find = readFileSync(join(dist, "lld", "search.json"), "utf8"), doc = LLD.text, paren = [];
  for (let i = doc.indexOf("]("); i >= 0; i = doc.indexOf("](", i + 2)) {
    let j = i + 2, depth = 0;
    for (; j < doc.length && !/\s/.test(doc[j]); j++) {
      if (doc[j] === "(") depth++;
      else if (doc[j] === ")") { if (depth === 0) break; depth--; }
    }
    const h = doc.slice(i + 2, j);
    if (h.includes("(")) paren.push([doc.slice(doc.lastIndexOf("[", i) + 1, i), h, doc.slice(j + 1, j + 13).replace(/`/g, "")]);
  }
  assert.ok(paren.length >= 2, "the design has no link whose address holds parentheses, so this checks nothing");
  for (const [words, h, after] of paren) {
    const tail = h.slice(h.indexOf(")") + 1);
    assert.ok(mains.some(([, m]) => bare(m).includes(words + after)), `no page of the design draws "${words + after}"`);
    for (const [u, m] of mains) assert.ok(!bare(m).includes(tail), `${u} shows a piece of the address ${h}`);
    assert.ok(!find.includes(tail), `the design's find holds a piece of the address ${h}`);
  }
  // and the list keeps no section of the design's own from its link: beside them, §9.6 and §6.32 are still links
  const link = (u, ref, to) => assert.ok(html[u].includes(`<a class="lld-ref" href="${to}">${ref}</a>`), `${u} no longer links the design's ${ref}`);
  link("/lld/6-42/", "§9.6", "/lld/9/#96-the-memory-run");
  link("/lld/6-43/", "§6.32", "/lld/6-32/");
  // a work the design cites is named with its year and venue, never linked: no DOI, no arXiv, no publisher
  for (const u of lld) assert.doesNotMatch(html[u], /href="https?:\/\/(?:doi\.org|arxiv\.org|aclanthology|www\.rand|psychclassics|dl\.acm|link\.springer)/, `${u} links a cited work out of the site`);
});

test("the design's renderer keeps a § as words where it is another work's: after NB, their, his, her, paper's or a year, and in a listed passage, in a paragraph, a list, a table and a quotation", () => {
  const section = (n) => `/lld/${n}/`, to = (n) => `<a class="lld-ref" href="/lld/${n}/">§${n}</a>`, outside = ["Hearst's (§5.4)"];
  // by rule, from the words just before it
  assert.equal(markdown("NB §6.2, their §5, his §7, her §2, the paper's §4.1, 1972, §4; the design's §6.9.", { section }), `<p>NB §6.2, their §5, his §7, her §2, the paper's §4.1, 1972, §4; the design's ${to("6.9")}.</p>`);
  // by the list, wherever the passage is drawn; the design's own § beside it still links
  assert.equal(markdown("Hearst's (§5.4) and the design's (§6.9).", { section, outside }), `<p>Hearst's (§5.4) and the design's (${to("6.9")}).</p>`);
  for (const [text, where] of [["- Hearst's (§5.4) and (§6.9).", "a list"], ["> Hearst's (§5.4) and (§6.9).", "a quotation"], ["| a |\n| --- |\n| Hearst's (§5.4) and (§6.9). |", "a table"]]) {
    assert.ok(markdown(text, { section, outside }).includes(`Hearst's (§5.4) and (${to("6.9")}).`), `a listed passage in ${where} is linked, or the design's § beside it is not`);
  }
  // and without the list the same passage links, so the list is what keeps it
  assert.equal(markdown("Hearst's (§5.4).", { section }), `<p>Hearst's (${to("5.4")}).</p>`);
});

test("an address in Markdown may hold a pair of parentheses, as a DOI does: every reader of Markdown here keeps it whole", async () => {
  const doi = "https://doi.org/10.1016/S0169-7552(98)00110-X";
  // the design's renderer: a cited work kept as its words where the link goes nowhere here, and linked where it does
  assert.equal(markdown(`[Brin & Page (1998)](${doi}) take d.`, { href: () => null }), "<p>Brin &amp; Page (1998) take d.</p>");
  assert.equal(markdown(`See [the paper](${doi}).`), `<p>See <a href="${doi}" rel="noopener">the paper</a>.</p>`);
  // the library's documentation and attributions, and the plain words of a heading or a description
  assert.equal(docMarkdown(`See [the paper](${doi}).`, { inline: true }), `See <a href="${doi}" rel="noopener">the paper</a>.`);
  assert.equal(plainWords("[Brin & Page (1998)](" + doi + ") take `d`."), "Brin & Page (1998) take d.");
  // and rustdoc's link of an item, its address holding a pair of parentheses
  assert.equal(docMarkdown("See [`pagerank`](" + doi + ").", { inline: true }), "See <code>pagerank</code>.");
  assert.equal(plainWords("See [`pagerank`](" + doi + ")."), "See pagerank.");
  // a notebook's Markdown
  const nb = notebookHtml({ version: pin, laws: [], cells: [{ type: "markdown", source: "# A title" }, { type: "markdown", source: `See [the paper](${doi}).` }] }, { repo: SITE.repo, codes: new Set() });
  assert.ok(nb.includes(`See <a href="${doi}" rel="noopener">the paper</a>.`), `a notebook's link loses its address: ${nb}`);
  // a text file put into the playground: its words, and no piece of an address
  const { plainText } = await import("../src/play/words.js");
  assert.equal(plainText("notes.md", "See [the tide (sea)](https://en.wikipedia.org/wiki/Tide_(sea)) and ![a wave](https://example.org/wave_(1).png)."), "See the tide (sea) and a wave.");
});

test("the site links the design where it is drawn here, on GitHub only for where its words are from; each algorithm's page links the sections that build it and name it", () => {
  const P = lldPlan({ root, L, V: pin });
  for (const u of pages) {
    const out = [...html[u].matchAll(/href="([^"]*FASTWSP-SPEC-LLD\.md[^"]*)"/g)].map((m) => decode(m[1])).filter((h) => !(u.startsWith("/lld/") && h.startsWith(LLD.source)));
    assert.deepEqual(out, [], `${u} links the design on GitHub, not where it is drawn here`);
  }
  // the second notebook's links into the design, the method's on /wspds/, §5.9 and §7.4 from the algorithms
  assert.ok(html["/notebook/scaffold/"].includes('href="/lld/4/"'), "the second notebook's link to §4 of the design is not to /lld/4/");
  assert.ok(html["/wspds/"].includes('the method in <a href="/lld/4/">§4 of its design</a>'), "/wspds/ does not link §4 here");
  assert.ok(html["/algorithms/"].includes('<a href="/lld/5/#59-how-the-capabilities-rest-on-one-another">§5.9 of its design</a>'), "the levels do not link §5.9 here");
  // a part of §6 builds an algorithm its title names, or one a heading run into its text names
  assert.deepEqual(P.designedIn("NET-SCALED").map((h) => h.num), ["6.2"]);
  assert.deepEqual(P.designedIn("LP-SIMPLEX").map((h) => h.num), ["6.32"]);
  for (const c of caps) {
    const h = html[`/algorithms/${slug(c)}/`], sec = (h.match(/<section id="design"[\s\S]*?<\/section>/) || [""])[0];
    assert.ok(sec, `${c.code}'s page has no section on its design`);
    assert.match(h, /<nav class="algo-tabs"[^>]*>[\s\S]*?<a href="#design">Design<\/a>/, `${c.code}'s page has no tab to its design`);
    const built = P.designedIn(c.code), named = P.namedIn(c.code);
    assert.ok(named.length, `the design never names ${c.code}`);
    for (const x of [...built, ...named]) assert.ok(sec.includes(`href="${P.at.get(x.anchor)}"`), `${c.code}'s page does not link §${x.num} of the design`);
    if (!built.length) assert.ok(sec.includes("Its equation settles how it is built"), `${c.code}: no part of §6 builds it, and its page does not say so`);
  }
  for (const u of ["/", "/algorithms/", "/people/"]) assert.ok(html[u].includes('<a href="/lld/">its design</a>'), `${u}: the footer does not link the design`);
  assert.ok(html["/"].includes('<a class="btn ghost" href="/lld/">'), "the home page does not lead to the design");
});

test("each chapter of the design, and each of §6's parts, opens with this site's guide to it, set apart from the design's words, and the contents ask each chapter's question", () => {
  const chapters = LLD.headings.filter((h) => h.level === 2);
  // a guide's words as set: a part of §6 it names links to that part's page, another work's section stays words
  const said = (g) => esc(g.why).replace(/(?<!(?:'s|\b[Tt]heir|\b[Ii]ts|\b[Hh]is|\b[Hh]er|\bNB) )§(6\.\d+)\b/g, (m, n) => `<a class="lld-ref" href="/lld/${n.replace(".", "-")}/">${m}</a>`);
  assert.deepEqual(Object.keys(GUIDE).filter((k) => !k.includes(".")).sort((a, b) => a - b), chapters.map((h, k) => String(k)), "the guide is not to the design's chapters");
  for (const [k] of chapters.entries()) {
    const h = html[`/lld/${k}/`], g = GUIDE[k], box = (h.match(/<aside class="lld-guide"[\s\S]*?<\/aside>/) || [""])[0];
    assert.ok(box.includes(`<p class="lld-asks">${esc(g.asks)}</p>`) && box.includes(`<p>${said(g)}</p>`), `/lld/${k}/ does not open with its guide`);
    assert.ok(box.includes("This guide is this site's own; the design's words follow, unchanged."), `/lld/${k}/: the guide is not set apart from the design's words`);
    assert.ok(h.indexOf('class="lld-guide"') < h.indexOf('<div class="lld-doc">'), `/lld/${k}/: the guide does not come first`);
    for (const [to] of g.see) assert.ok(box.includes(`href="${esc(to)}"`), `/lld/${k}/: the guide does not link ${to}`);
  }
  assert.equal((html["/lld/"].match(/<span class="lld-q">/g) || []).length, 12, "the contents do not ask each chapter's question");
  // and each of §6's parts, 33 at 0.8.10, which only ever grow, since no page of the design is taken away
  const parts = LLD.headings.filter((h) => h.level === 3 && /^6\.\d+ /.test(h.title)).map((h) => h.title.split(" ")[0]);
  assert.ok(parts.length >= 33, `§6 has ${parts.length} parts`);
  assert.equal(GUIDE["6"].title, `The design of fastwsp's ${parts.length} hard parts`);
  assert.deepEqual(Object.keys(GUIDE).filter((k) => k.startsWith("6.")), parts, "the guide is not to §6's parts, in order");
  for (const n of parts) {
    const u = `/lld/${n.replace(".", "-")}/`, h = html[u], g = GUIDE[n], box = (h.match(/<aside class="lld-guide"[\s\S]*?<\/aside>/) || [""])[0];
    assert.ok(box.includes(`<p class="lld-asks">${esc(g.asks)}</p>`) && box.includes(`<p>${said(g)}</p>`), `${u} does not open with its guide`);
    assert.ok(h.indexOf('class="lld-guide"') < h.indexOf('<div class="lld-doc">'), `${u}: the guide does not come before the design's words`);
    assert.ok(g.see.length, `${u}: the guide shows nowhere to see it at work`);
    for (const [to] of g.see) assert.ok(box.includes(`href="${esc(to)}"`), `${u}: the guide does not link ${to}`);
  }
  // 6.43's guide names the simplex method of §6.32 and the wide whole numbers of §6.48, each a link to its part, and
  // Dantzig's §6-4, a section of his book, as words
  const lp = (html["/lld/6-43/"].match(/<aside class="lld-guide"[\s\S]*?<\/aside>/) || [""])[0];
  for (const n of ["6.32", "6.48"]) assert.ok(lp.includes(`<a class="lld-ref" href="/lld/${n.replace(".", "-")}/">§${n}</a>`), `/lld/6-43/: the guide does not link §${n}`);
  assert.ok(lp.includes("Dantzig's §6-4 states") && !/lld-ref[^>]*>§6-4/.test(lp), "/lld/6-43/: the guide links Dantzig's §6-4 as the design's");
});

test("the design is found: its side list finds through every section, its text indexed, and each page tells search engines, link previews and agents what it answers", () => {
  const plan = lldPlan({ root, L, V: pin });
  const lld = pages.filter((u) => u.startsWith("/lld/") && u !== "/lld/");
  const index = JSON.parse(readFileSync(join(dist, "lld/search.json"), "utf8"));
  const subs = (ch) => plan.H.filter((x) => x.level === 3 && x.line > ch.line && x.line <= plan.end(ch));
  const hrefs = plan.H.filter((h) => h.level >= 2).map((h) => plan.at.get(h.anchor));
  for (const u of lld) {
    const h = html[u], side = (h.match(/<aside class="switcher lld-side"[\s\S]*?<\/aside>/) || [""])[0];
    assert.ok(side.includes('<input type="search" class="sw-q"') && side.includes('<p class="sw-n" id="sw-n" aria-live="polite"></p>'), `${u}: the side list has no find`);
    assert.match(h, /<script type="module" crossorigin src="\/assets\/lld-search-[\w-]+\.js">/, `${u}: the find's script is not loaded`);
    // every chapter and every section under it is in the side list, each once, with what a find matches
    const links = [...side.matchAll(/<a href="([^"]+)" data-find="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(links, hrefs, `${u}: the side list is not every chapter and section, in order`);
    // §6's parts always open, the chapter read showing its own sections, every other chapter's folded
    for (const ch of plan.chapters) {
      if (!subs(ch).length) continue;
      const list = side.match(new RegExp(`<a href="${plan.pathOf(ch.num)}" data-find="[^"]*"[^>]*>[\\s\\S]*?</a><ul class="lld-parts"( hidden)?>`));
      assert.ok(list, `${u}: §${ch.num}'s sections are not under it`);
      const open = ch.num === "6" || u === plan.pathOf(ch.num);
      assert.equal(!list[1], open, `${u}: §${ch.num}'s sections are ${list[1] ? "folded" : "open"}`);
    }
  }
  // what a find reads: the words of each section, plain, keyed by the address the side list links it at
  assert.ok(index.length >= 60, "the design's text index is short");
  for (const e of index) {
    assert.ok(hrefs.includes(e.h), `the index holds ${e.h}, which the side list does not link`);
    // (the design's own text writes x<i>, Result<Task> and Python's 2**64, so a tag here is one the site makes, or an
    // attribute, and ** between two digits is a power, not a bold left behind)
    assert.doesNotMatch(e.x, /<\/?(?:a|span|code|em|strong|div|sub|sup|table|tr|td|th|ul|ol|li|math|mrow|mi|mo|mn|annotation|semantics)\b[^<]*>|class="|href="|&(?:amp|lt|gt|quot|#\d+);|\$\$|\\[a-z]+\{|(?<!\d)\*\*|\*\*(?!\d)|\]\(/, `${e.h}: the index holds markup`);
  }
  const textOf = (n) => index.find((e) => e.h === plan.section(n))?.x || "";
  assert.match(textOf("6.32"), /simplex/, "§6.32's indexed text does not say simplex");
  assert.match(textOf("6.26"), /BM25/, "§6.26's indexed text does not say BM25");
  // a page is called by the guide's title for a chapter, its own for a part, and described by its question first
  const titles = new Set();
  for (const u of lld) {
    const head = headOf(html[u]), num = u.slice(5, -1).replace("-", "."), g = GUIDE[num], t = titleOf(head), d = meta1(head, "name", "description");
    assert.equal(t, `${g.title || plan.short(plan.byNum.get(num)).replace(/[`*]/g, "")} · design §${num} | ${SITE.name}`, `${u}: its title`);
    assert.ok(t.length <= 90, `${u}: a title of ${t.length} characters, longer than a search shows`);
    assert.ok(d.startsWith(g.asks + " ") && d.length <= 240, `${u}: its description does not ask its question first, or runs past 240 characters`);
    titles.add(t);
    // and its structured data: a TechArticle at its address, from the design at the tag, about what it designs
    const art = ldOf(html[u]).find((b) => b["@type"] === "TechArticle");
    assert.ok(art, `${u}: no TechArticle`);
    assert.equal(art.url, SITE.url + u, `${u}: the TechArticle is of another address`);
    assert.equal(art.description, d, `${u}: the TechArticle describes it otherwise`);
    assert.equal(art.isBasedOn.url, `${plan.D.source}#${plan.byNum.get(num).anchor}`, `${u}: not based on its section of the design at the tag`);
    assert.equal(art.license, "https://www.apache.org/licenses/LICENSE-2.0");
    assert.deepEqual((art.about || []).map((x) => x.termCode), plan.designs(plan.byNum.get(num)), `${u}: the TechArticle is about other algorithms than it designs`);
    for (const x of [...(art.about || []), ...(art.mentions || [])]) assert.equal(x.url, `${SITE.url}/algorithms/${x.termCode.toLowerCase()}/`, `${u}: ${x.termCode} at another address`);
  }
  assert.equal(titles.size, lld.length, "two pages of the design have one title");
  const front = ldOf(html["/lld/"]).find((b) => b["@type"] === "TechArticle");
  assert.deepEqual(front.hasPart.map((p) => p.url), plan.chapters.map((ch) => SITE.url + plan.pathOf(ch.num)), "the front's structured data does not hold the chapters");
  assert.deepEqual(front.hasPart[6].hasPart.map((p) => p.url), plan.pages.filter((p) => p.chapter).map((p) => SITE.url + p.path), "the front's structured data does not hold §6's parts");
  // a heading whose words changed keeps each anchor it had, drawn inside it, before its words, and a link into the
  // design at an old anchor goes where one at its new anchor goes: 5.5's counts moved at 0.8.10 (21 capabilities, 23)
  const kept = plan.H.filter((h) => h.was);
  assert.ok(kept.some((h) => h.was.includes("55-measure-21-capabilities-mean-cds-912")), "5.5's anchor before 0.8.10 is not kept");
  for (const h of kept) {
    const to = plan.at.get(h.anchor), [u] = to.split("#");
    const head = (html[u].match(new RegExp(`<h[1-6] id="${h.anchor}">((?:<span class="was" id="[^"]+"></span>)*)`)) || [])[1];
    assert.ok(head !== undefined, `${u}: no heading ${h.anchor}`);
    assert.deepEqual([...head.matchAll(/id="([^"]+)"/g)].map((m) => m[1]), h.was, `${u}#${h.anchor} does not hold the anchors it had`);
    for (const w of h.was) assert.equal(plan.at.get(w), to.includes("#") ? `${u}#${w}` : u, `a link to ${w} goes elsewhere`);
  }
  // llms.txt lists every page of the design once, with the question it answers
  const llms = read("dist/llms.txt"), sec = llms.slice(llms.indexOf("## The design (LLD)"), llms.indexOf("## People"));
  assert.ok(sec.length > 100, "llms.txt has no section for the design");
  for (const u of lld) {
    const num = u.slice(5, -1).replace("-", ".");
    assert.equal(sec.split(`](${SITE.url}${u})`).length, 2, `llms.txt's design section does not list ${u} once`);
    assert.ok(sec.includes(`](${SITE.url}${u}): ${GUIDE[num].asks}`), `llms.txt does not say what ${u} answers`);
  }
});

test("each algorithm, each stratum and the second notebook tell search engines what a reader finds there: the maths, the code in three languages, the algorithms listed", () => {
  const WITH = " Its maths, how it is built, and its code in Python, Rust and JavaScript.";
  for (const c of caps) {
    const u = `/algorithms/${c.code.toLowerCase()}/`, h = html[u], d = meta1(headOf(h), "name", "description");
    assert.ok(d.endsWith(WITH) && d.length <= 240, `${u}: its description does not say what the page holds, or runs past 240 characters`);
    assert.doesNotMatch(d, /\((?:NB|see) /, `${u}: its description sends the reader elsewhere`);
    const art = ldOf(h).find((b) => b["@type"] === "TechArticle");
    assert.equal(art.description, d, `${u}: its structured data describes it otherwise`);
    assert.equal(art.about.termCode, c.code);
    assert.deepEqual(art.hasPart.map((p) => [p["@type"], p.programmingLanguage, p.url]), ["Python", "Rust", "JavaScript"].map((l) => ["SoftwareSourceCode", l, `${SITE.url}${u}#code`]), `${u}: its structured data does not hold its code in the three languages`);
    assert.ok(h.includes('id="code"'), `${u}: no code section for the structured data to point at`);
    assert.equal(art.mentions.version, pin, `${u}: its structured data names another fastwsp`);
  }
  // a stratum's collection lists its algorithms as the page shows them
  for (const t of L.strata) {
    const u = `/algorithms/${t.name}/`, h = html[u];
    const shown = [...h.matchAll(/<li class="acard ix"[^>]*>\s*<a href="(\/algorithms\/[a-z0-9-]+\/)"/g)].map((m) => SITE.url + m[1]);
    const col = ldOf(h).find((b) => b["@type"] === "CollectionPage");
    assert.ok(col, `${u}: no CollectionPage`);
    assert.equal(shown.length, caps.filter((c) => c.stratum === t.name).length, `${u}: the cards are not read`);
    assert.deepEqual(col.mainEntity.itemListElement.map((i) => i.url), shown, `${u}: the collection is not the algorithms shown, in order`);
    assert.equal(col.mainEntity.numberOfItems, shown.length);
  }
  const sc = ldOf(html["/notebook/scaffold/"]).find((b) => b["@type"] === "TechArticle");
  assert.ok(sc && sc.isBasedOn.url === SC.source && sc.isBasedOn.url.includes(`/blob/v${pin}/`), "the second notebook's structured data is not of the notebook at the tag");
  assert.deepEqual(sc.about.map((a) => a.termCode).sort(), [...new Set(SC.laws.flatMap((l) => l.codes))].sort(), "the second notebook's structured data is not about the algorithms its laws name");
  // no page says more than a search result or a link preview could show of it
  for (const u of content) { const d = meta1(headOf(html[u]), "name", "description"); assert.ok(d.length <= 300, `${u}: a description of ${d.length} characters`); }
});
