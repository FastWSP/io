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
import { SITE, CSP, esc, cap } from "../tools/site.mjs";
import { playgrounds } from "../tools/playgrounds.mjs";
import { says } from "../tools/og.mjs";
import { TILE, tileOf, drawnFrom } from "../tools/tiles.mjs";
import { crc32 } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const read = (p) => readFileSync(join(root, p), "utf8");
const json = (p) => JSON.parse(read(p));
const L = json("src/data/library.json");
const W = json("src/data/wspds.json");
const pin = json("package.json").dependencies["@fastwsp/fastwsp"];
const caps = L.capabilities;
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
    check(["website", "article"].includes(meta1(h, "property", "og:type")), at("og:type"));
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
});

test("what the pages say in prose still holds for the library they are built from", () => {
  const home = html["/"];
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  assert.ok(home.includes(`>${words[L.strata.length].replace(/^./, (x) => x.toUpperCase())} questions<`), "the home page counts the strata wrongly");
  const credited = L.works.filter((w) => w.credited.length);
  const years = credited.map((w) => w.year);
  const first = credited.find((w) => w.year === Math.min(...years));
  assert.ok(home.includes(`from an arithmetic of intervals in ${first.year} to the papers of ${Math.max(...years)}`) && /interval/i.test(first.title + first.note), "the home page's span of years is not the credited works'");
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

test("every work's link is whole as the attributions wrote it, and each page that shows the work links it there", () => {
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
    const href = `href="${esc(w.link)}"`;
    assert.ok(html["/people/"].includes(href), `/people/ does not link ${w.title} at ${w.link}`);
    for (const code of w.credited) assert.ok(html[`/algorithms/${slug(byCode[code])}/`].includes(href), `${code}'s page does not link ${w.title} at ${w.link}`);
  }
});

test("each algorithm's page says the published method it computes and how, in the registry's words", () => {
  // since 0.4.0 each registry entry names its method and its relation: as published, extended with the departure
  // named, or fastwsp's own; the build refuses a relation it does not know, and this holds what the pages then say
  const RELATIONS = { "as published": "as published", extended: "extended", own: "fastwsp's own" };
  const llms = read("dist/llms.txt").split("\n");
  for (const c of caps) {
    const h = html[`/algorithms/${slug(c)}/`];
    assert.ok(c.relation in RELATIONS, `${c.code}: a relation the site does not know: "${c.relation}"`);
    assert.equal(!c.method, c.relation === "own", `${c.code}: ${c.relation}, method "${c.method}"`);
    assert.equal(!c.departure, c.relation !== "extended", `${c.code}: ${c.relation}, departure "${c.departure}"`);
    // the page says it has no attributable origin only of what computes no published method
    if (!c.works.length) assert.equal(c.relation, "own", `${c.code} credits no one and computes ${c.method}`);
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
  }
  const n = (r) => caps.filter((c) => c.relation === r).length;
  assert.ok(html["/algorithms/"].includes(`${caps.filter((c) => c.works.length).length} rest on the credit of people named with them, and ${n("as published") + n("extended")} of those compute a published method, ${n("as published")} as published and ${n("extended")} with a departure;`), "the index counts the published methods wrongly");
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
  // passing): the title and its people, read from the attributions, so none is typed here
  const quiet = L.works.filter((w) => !w.credited.length && !w.label).flatMap((w) => [w.title, ...w.people.map((p) => p.family)]).filter((s) => s.length > 3);
  const esc_ = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const named = quiet.length ? new RegExp(quiet.map(esc_).join("|"), "i") : null;
  for (const f of files) {
    const t = readFileSync(f, "utf8"), at = f.slice(dist.length);
    assert.doesNotMatch(t, /\/Users\/|\/home\/[a-z]|\/Volumes\/|\/private\/tmp|file:\/\/|127\.0\.0\.1|localhost:\d|build_fastwsp|export_fastwsp|\.spec\.js|_W[I]P/, `${at} carries a private path or tool`);
    if (named && at !== "/people/index.html") assert.doesNotMatch(t, named, `${at} names a work outside its attribution`);
  }
});
