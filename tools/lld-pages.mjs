// fastwsp.com: the LLD, fastwsp's design (FASTWSP-SPEC-LLD.md at the pinned tag, src/data/lld.json), taken apart into
// pages to read through: /lld/, its front, with the ways to read it and all it holds; a page for each chapter, §0 to
// §11, at /lld/<n>/; and for §6, the design of the hard parts, a page for each part, at /lld/6-<k>/. Each heading keeps
// the anchor GitHub gives it, so a link into the design on GitHub has a place here with the same anchor. A "§6.9"
// goes to its section, a capability's code to its page, a file of the library's to the file at the tag; a published
// work is named as the design names it, and not linked out, as the rest of the site does.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE, esc, slug, cap, plain } from "./site.mjs";
import { markdown } from "./markdown.mjs";
import { GUIDE } from "./lld-guide.mjs";

// where the design's every part is drawn, and what each names: asked by the pages of the algorithms, which link the
// sections that design them and name them, and by the design's own pages
export function lldPlan({ root, L, V }) {
  const D = JSON.parse(readFileSync(join(root, "src/data/lld.json"), "utf8"));
  if (D.version !== V) throw new Error(`src/data/lld.json is of ${D.version}, the library data of ${V}: run npm run lld`);
  const caps = L.capabilities, byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
  const lines = D.text.split("\n");
  const H = D.headings.map((h) => ({ ...h, num: (/^(\d+(?:\.\d+)*)\.?\s/.exec(h.title) || [])[1] || null, name: h.title.replace(/^\d+(?:\.\d+)*\.?\s+/, "") }));
  const chapters = H.filter((h) => h.level === 2);
  if (chapters.length !== 12 || chapters.some((h, k) => h.num !== String(k))) throw new Error("the design's chapters are no longer §0 to §11");
  const pathOf = (num) => `/lld/${num.replace(/\./g, "-")}/`;
  // a part of §6 names the algorithms it designs in brackets at the end of its title: those, and the title without them
  const CODES = /\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g;
  const bracket = (h) => { const m = /\s*\(([^()]*)\)\s*$/.exec(h.name); return m && m[1].replace(CODES, "").replace(/[\s,;]/g, "") === "" ? m : null; };
  const designs = (h) => { const m = bracket(h); return m ? [...new Set(m[1].match(CODES))].filter((c) => byCode[c]) : []; };
  const short = (h) => { const m = bracket(h); return m ? h.name.slice(0, m.index) : h.name; };
  const end = (h) => { const next = H.find((x) => x.line > h.line && x.level <= h.level); return next ? next.line - 1 : lines.length; };
  // the pages, in reading order: each chapter, and §6's parts each on its own
  const pages = [];
  for (const ch of chapters) {
    const parts = ch.num === "6" ? H.filter((h) => h.level === 3 && h.line > ch.line && h.line <= end(ch)) : [];
    pages.push({ top: ch, from: ch.line, to: parts.length ? parts[0].line - 1 : end(ch), path: pathOf(ch.num), parts });
    for (const p of parts) pages.push({ top: p, from: p.line, to: end(p), path: pathOf(p.num), chapter: ch, parts: [] });
  }
  // where each heading is drawn: its page, and its anchor there unless it is the page's own
  const at = new Map();
  for (const p of pages) for (const h of H.filter((x) => x.line >= p.from && x.line <= p.to)) at.set(h.anchor, h === p.top ? p.path : `${p.path}#${h.anchor}`);
  const byNum = new Map(H.filter((h) => h.num).map((h) => [h.num, h]));
  const section = (n) => { const h = byNum.get(n); return h ? at.get(h.anchor) : null; };
  const code = (c) => (byCode[c] ? `/algorithms/${slug(c)}/` : null);
  const repo = `${SITE.repo}/blob/v${V}/`;
  const href = (h) => {
    if (h.startsWith("#")) return at.get(h.slice(1)) || null;
    if (/^https?:/.test(h)) {
      if (h.startsWith(SITE.repo)) return h.replace(`${SITE.repo}/blob/main/`, repo).replace(`${SITE.repo}/tree/main/`, `${SITE.repo}/tree/v${V}/`);
      return h === SITE.author.url || h === `${SITE.author.url}/` ? h : null;   // a published work: named, not linked out
    }
    const [file, anchor] = h.split("#");
    if (file === D.file) return anchor ? at.get(anchor) || null : "/lld/";
    if (file === "FASTWSP-SCAFFOLD.ipynb") return "/notebook/scaffold/";
    return repo + h;
  };
  // the codes each section names in its own words (to the next heading, of any level), its title's included
  const own = new Map(H.map((h, k) => [h, new Set(lines.slice(h.line - 1, H[k + 1] ? H[k + 1].line - 1 : lines.length).join("\n").match(CODES) || [])]));
  // a part of §6 designs an algorithm its title names, or one a heading run into its text names: **Exact fractions at
  // integer speed (NET-SCALED).**
  const runIn = new Map(H.filter((h) => h.level === 3 && /^6\./.test(h.num || "")).map((h) => [h, new Set([...lines.slice(h.line, end(h)).join("\n").matchAll(/\*\*[^*\n]*?\(([^()*]*)\)[.:]?\*\*/g)].flatMap((m) => m[1].match(CODES) || []))]));
  const designedIn = (c) => [...runIn.keys()].filter((h) => designs(h).includes(c) || runIn.get(h).has(c));
  const namedIn = (c) => H.filter((h) => h.num && own.get(h).has(c));
  return { D, H, lines, caps, byCode, chapters, pathOf, CODES, designs, short, end, pages, at, byNum, section, code, href, designedIn, namedIn };
}

export function lldPages({ root, L, V, page, write, stackMap, plan = lldPlan({ root, L, V }) }) {
  const { D, H, lines, caps, byCode, chapters, pathOf, designs, short, end, pages, at, byNum, section, code, href } = plan;
  for (const p of pages) if (!GUIDE[p.top.num]) throw new Error(`tools/lld-guide.mjs has no guide to §${p.top.num}`);
  // a chapter, and each part of §6, opens with this site's guide to it: the question it answers, why it is built so,
  // and where to see it at work
  const guide = (ch) => { const g = GUIDE[ch.num]; return `<aside class="lld-guide" aria-label="A guide to §${esc(ch.num)}">
    <p class="lld-asks">${esc(g.asks)}</p>
    <p>${esc(g.why)}</p>
    ${g.see.length ? `<p class="lld-see">See it at work: ${g.see.map(([h, t]) => `<a href="${esc(h)}">${esc(t)}</a>`).join("; ")}.</p>` : ""}
    <p class="lld-mark">This guide is this site's own; the design's words follow, unchanged.</p>
  </aside>`; };
  // a page's text below its title, its headings a level up: the page's own title is its h1, the next level its h2
  const render = (from, to, level) => {
    const ids = H.filter((h) => h.line >= from && h.line <= to).map((h) => h.anchor);
    return markdown(lines.slice(from - 1, to).join("\n"), { ids, shift: level - 1, href, section, code });
  };
  const words = (text) => markdown(text, { href: () => null, section: () => null, code: () => null }).replace(/^<p>|<\/p>$/g, "");
  // the side: every chapter, §6's parts under it, the page read marked
  const side = (current) => `<aside class="switcher lld-side" aria-label="The design, chapter by chapter">
  <details class="sw" open>
    <summary>The design, §0 to §11</summary>
    <div class="sw-group"><p class="sw-h"><a href="/lld/">Its front</a></p><ul>${chapters.map((ch) => {
      const p = pages.find((x) => x.top === ch), here = current === p;
      const parts = p.parts.length && (here || current.chapter === ch) ? `<ul class="lld-parts">${p.parts.map((x) => `<li><a href="${pathOf(x.num)}"${current.top === x ? ' aria-current="page"' : ""}><span class="lld-n">${x.num}</span> ${esc(plain(short(x)))}</a></li>`).join("")}</ul>` : "";
      return `<li><a href="${p.path}"${here ? ' aria-current="page"' : ""}><span class="lld-n">§${ch.num}</span> ${esc(plain(ch.name))}</a>${parts}</li>`;
    }).join("")}</ul></div>
  </details>
</aside>`;
  const codesIn = (from, to) => [...new Set(lines.slice(from - 1, to).join("\n").match(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g) || [])].filter((c) => byCode[c]);
  const written = [];
  pages.forEach((p, k) => {
    const prev = pages[k - 1], next = pages[k + 1], h = p.top;
    const named = designs(h);
    const mentioned = codesIn(p.from, p.to);
    const trail = [["FastWSP", "/"], ["LLD", "/lld/"], ...(p.chapter ? [[`§${p.chapter.num}`, pathOf(p.chapter.num)]] : []), [`§${h.num} ${plain(short(h))}`, p.path]];
    const title = `§${h.num} ${plain(short(h))}: the design of fastwsp | ${SITE.name}`;
    // for a search result: the page's first paragraph, if it is words alone; else what the page is, in a line
    const block = lines.slice(h.line, p.to).join("\n").split(/\n\s*\n/).map((b) => b.trim()).find((b) => b && !/^[#|`>]/.test(b) && !b.startsWith("$$") && !/^-{3,}$/.test(b));
    // a paragraph up to a list it opens, or a list's first item
    const item = /^\s*(?:[-*]|\d+\.)\s/, bl = (block || "").split("\n");
    const first = item.test(bl[0]) ? bl[0].replace(item, "") : bl.slice(0, (bl.findIndex((l) => item.test(l)) + 1 || bl.length + 1) - 1).join(" ");
    const said = first && !/[$\\]/.test(first) ? plain(first).replace(/^\*\*|\*\*/g, "").replace(/\s+/g, " ") : "";
    const description = said.length > 60 ? (said.length > 200 ? said.slice(0, 200).replace(/\s\S*$/, "") + "…" : said)
      : `§${h.num}, ${plain(short(h))}: from fastwsp's design, how it is built and why${named.length ? `, for ${named.length > 3 ? `${named.slice(0, 3).join(", ")} and ${named.length - 3} more` : named.join(", ")}` : ""}.`;
    const body = `<div class="algo-layout lld-layout">
${side(p)}
<article class="lld-page">
  <header class="page-head">
    <p class="kicker">The design · §${esc(h.num)}${p.chapter ? ` of §${esc(p.chapter.num)}, ${esc(plain(p.chapter.name))}` : ""}</p>
    <h1 id="${esc(h.anchor)}">${words(short(h))}</h1>
    ${named.length ? `<p class="lld-designs">It designs ${named.map((c) => `<a class="lld-code" href="/algorithms/${slug(c)}/" title="${esc(cap(byCode[c].name))}">${c}</a>`).join(", ")}.</p>` : ""}
    <p class="lld-from">From fastwsp's design, <a href="${esc(D.source)}#${esc(h.anchor)}" rel="noopener">FASTWSP-SPEC-LLD.md at v${esc(V)}</a>, word for word: its design authority, by ${esc(SITE.author.name)}, under the Apache License 2.0.</p>
  </header>
  ${guide(h)}
  ${named.length ? `<div class="lld-map"><p class="nb-map-h">How the algorithms this part designs stack</p>${stackMap(L, named, { named: "designed in this part", caption: "Filled, what this part designs; outlined, what those rest on, a row a level." })}</div>` : ""}
  <div class="lld-doc">
${render(h.line + 1, p.to, h.level)}
  </div>
  ${p.parts.length ? `<nav class="lld-toc" aria-labelledby="parts-h"><h2 id="parts-h">The ${p.parts.length} parts</h2><ol>${p.parts.map((x) => `<li><a href="${pathOf(x.num)}"><span class="lld-n">§${x.num}</span> ${words(short(x))}</a></li>`).join("")}</ol></nav>` : ""}
  ${mentioned.length && mentioned.length <= 40 ? `<section class="lld-algos" aria-labelledby="algos-h"><h2 id="algos-h">The algorithms this ${p.chapter ? "part" : "chapter"} names</h2><p class="st-chips">${mentioned.map((c) => `<a class="st plain" href="/algorithms/${slug(c)}/">${esc(cap(byCode[c].name))} <small>level ${byCode[c].level}</small></a>`).join("")}</p></section>` : ""}
  <nav class="prevnext" aria-label="Previous and next">
    ${prev ? `<a rel="prev" href="${prev.path}"><span>Previous</span>§${esc(prev.top.num)} ${esc(plain(short(prev.top)))}</a>` : `<a rel="prev" href="/lld/"><span>Previous</span>The design: its front</a>`}
    ${next ? `<a rel="next" href="${next.path}"><span>Next</span>§${esc(next.top.num)} ${esc(plain(short(next.top)))}</a>` : `<a rel="next" href="/lld/"><span>Next</span>The design: its front</a>`}
  </nav>
</article>
</div>`;
    write(p.path, page({ path: p.path, title, description, type: "article", trail, section: "lld", body, bodyClass: "with-switcher" }));
    written.push(p.path);
  });
  // the front: what the design is, the ways to read it, all it holds, and the document's own word on itself
  const pre = lines.slice(1, chapters[0].line - 1).join("\n");
  const toc = chapters.map((ch) => {
    const p = pages.find((x) => x.top === ch), subs = H.filter((x) => x.level === 3 && x.line > ch.line && x.line <= end(ch));
    return `<li><a href="${p.path}"><span class="lld-n">§${ch.num}</span> ${esc(plain(ch.name))}</a><span class="lld-q">${esc(GUIDE[ch.num].asks)}</span>${subs.length ? `<ol>${subs.map((x) => `<li><a href="${at.get(x.anchor)}"><span class="lld-n">${x.num}</span> ${esc(plain(short(x)))}</a></li>`).join("")}</ol>` : ""}</li>`;
  }).join("");
  const go = (n) => `<a href="${section(n)}">§${n} ${esc(plain(short(byNum.get(n))))}</a>`;
  const body = `<header class="page-head">
  <p class="kicker">LLD · fastwsp ${esc(V)} · FASTWSP-SPEC-LLD.md</p>
  <h1 id="${esc(H[0].anchor)}">The design of fastwsp</h1>
  <p class="lede">How fastwsp is built and why: its laws, its names, how each algorithm is scored, how the ${caps.length} rest on one another, and the design of the hard parts, one by one. This is the library's low-level design, its design authority, read at v${esc(V)} and taken apart into pages to read through, each section linked to the algorithms it names.</p>
  <p class="lld-from">Word for word from <a href="${esc(D.source)}" rel="noopener">FASTWSP-SPEC-LLD.md at v${esc(V)}</a>, by ${esc(SITE.author.name)}, under the Apache License 2.0. The figures and tables it quotes from the index are computed from the library's registry, and a test in the library fails if they drift.</p>
</header>
<section class="sec lld-paths" aria-labelledby="paths-h">
  <h2 id="paths-h">Ways to read it</h2>
  <ul class="lld-path-list">
    <li><b>In ten minutes.</b> ${go("0")}, then ${go("1")} and ${go("2")}: what it is, what it refuses to be, and the laws every part of it keeps.</li>
    <li><b>How the algorithms are named and arranged.</b> ${go("3")}, then ${go("5")}, down to ${go("5.9")}, the levels they stand in, which <a href="/algorithms/?order=level">the algorithms by level</a> draws.</li>
    <li><b>How each one is scored.</b> ${go("4")}: four components and five bands, the score each algorithm's page shows and <a href="/wspds/">WSPDS</a> publishes.</li>
    <li><b>How the hard parts work.</b> ${go("6")}, in ${pages.filter((p) => p.chapter).length} parts, from ${go("6.1")} to ${go("6.32")}: each opens with a map of how the algorithms it designs stack.</li>
    <li><b>How it is checked.</b> ${go("7")} and ${go("9")}: where each part of the notebook went, and the tests inside each language and across all three.</li>
    <li><b>Where it is going.</b> ${go("8")}, ${go("10")} and ${go("11")}.</li>
  </ul>
</section>
<nav class="sec lld-contents" aria-labelledby="contents-h">
  <h2 id="contents-h">All it holds</h2>
  <ol class="lld-toc-all">${toc}</ol>
</nav>
<section class="sec lld-about" aria-labelledby="about-h">
  <h2 id="about-h">The document, on itself</h2>
  <div class="lld-doc">${markdown(pre, { href, section, code, shift: 0 })}</div>
</section>`;
  write("/lld/", page({ path: "/lld/", title: `LLD: the design of fastwsp, how it is built and why | ${SITE.name}`, description: `fastwsp's low-level design, read at ${V} and taken apart into pages: its laws, its names, how each of the ${caps.length} algorithms is scored and rests on the others, and the design of the hard parts, each section linked to the algorithms it names.`, type: "website", trail: [["FastWSP", "/"], ["LLD", "/lld/"]], section: "lld", body }));
  return { paths: ["/lld/", ...written], at, section, sourceOf: (anchor) => at.get(anchor) };
}
