#!/usr/bin/env node
// Writes the pages made from the library (src/data/library.json) before Vite builds the site: the index of the
// algorithms, a page for each stratum and for each of the 91 algorithms, the people, a 404, and for search engines
// and agents public/sitemap.xml and public/llms.txt. Each page gets the frame (head, header, footer) from vite.config.js
// through tools/site.mjs. The pages are not committed: `npm run build` writes them each time.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, esc, slug, cap, md, plain, named, personId, crumbs, crumbsLd, meta } from "./site.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const L = JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8"));
const PG = existsSync(join(root, "src/data/playgrounds.json")) ? JSON.parse(readFileSync(join(root, "src/data/playgrounds.json"), "utf8")) : { places: [], scenes: [], tools: [] };
const api = await import("@fastwsp/fastwsp");
const V = L.version;
const NB = `${SITE.repo}/blob/v${V}/FASTWSP-NOTEBOOK.ipynb`;
const COLAB = `https://colab.research.google.com/github/FastWSP/fastwsp/blob/v${V}/FASTWSP-NOTEBOOK.ipynb`;
const caps = L.capabilities;
const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
const stratum = Object.fromEntries(L.strata.map((t) => [t.name, t]));
const MEANS = {   // what each band means (the library's design, §4.2), and each part's levels (§4.1)
  Law: "exact, cheap and general: a failure is a bug", Proof: "exact or certified, but costlier or narrower", Bound: "guaranteed within a declared error or class",
  Trial: "judged across seeds and repeats", Frontier: "an interface: the content belongs to whoever plugs in",
};
const PART = {
  g: ["Guarantee", "what its output promises", { exact: "exact", certified: "certified", bounded: "bounded", seeded: "seeded", open: "open" }],
  k: ["Check", "how a second party confirms one output", { independent: "an independent check", exhaustive: "exhaustive", statistical: "statistical", unchecked: "no check" }],
  c: ["Cost", "its cost law", { linear: "linear", polynomial: "polynomial", exponential: "exponential in one small parameter", none: "no cost law", unbounded: "no cost law" }],
  s: ["Scope", "what it covers", { core: "every feed-forward network", subclass: "a declared subclass", family: "one construction family", convention: "one convention" }],
};
const MAX = { g: 40, k: 25, c: 20, s: 15 };

// ---------------------------------------------------------------- what is known of each algorithm
const name = (c) => cap(c.name);
const worksOf = (c) => c.works.map((i) => L.works[i]);
const yearOf = (c) => (c.works.length ? Math.min(...worksOf(c).map((w) => w.year)) : null);
const short = (c) => c.credit || "written for fastwsp";
const lede = (c) => { const d = c.docs.find((x) => x.doc); return d ? d.doc.split(/\n\s*\n/)[0] : ""; };
const describe = (c) => {
  const s = plain(lede(c)).replace(/\s*\(NB [^)]*\)/, "");
  const one = s.length > 150 ? `${s.slice(0, 147).replace(/\s+\S*$/, "")}…` : s;
  return c.credit ? `${one} After ${c.credit}.` : one;
};
// its playground: a place of its own in the lab, a scene that shows it, or a tool on the lab's bench
const playOf = (c) => {
  const p = PG.places.find((x) => x.codes.includes(c.code));
  if (p) return { kind: "place", href: `/lab/?sys=${c.code}`, title: cap(p.name), what: p.lede, who: p.who };
  const s = PG.scenes.find((x) => x.id !== "bench" && x.caps.includes(c.code));
  if (s) return { kind: "scene", href: `/lab/?scene=${s.id}&block=${c.code}`, title: s.title, what: s.lede };
  if (PG.tools.includes(c.code) || (PG.scenes.find((x) => x.id === "bench") || { caps: [] }).caps.includes(c.code))
    return { kind: "tool", href: `/lab/?block=${c.code}`, title: "On the bench", what: "The library poses a problem and hands you a network. Use this algorithm on it as a tool, turn the network's numbers with the knobs, and the library scores your answer exactly." };
  return null;
};
// how to call it: Rust from the crate's source, Python as PyPI's package has it, JavaScript when the npm package has it
const camel = (s) => s.replace(/_([a-z0-9])/g, (_, x) => x.toUpperCase());
const jsOf = (c, entry) => {
  const [mod, ...path] = entry.split("::");
  let o = api[c.stratum]?.[mod];
  if (!o) return null;
  const names = [];
  for (const p of path) { const n = /^[A-Z]/.test(p) ? p : camel(p); if (!(n in o)) return names.length ? `${c.stratum}.${mod}.${names.join(".")}` : null; o = o[n]; names.push(n); }
  return `${c.stratum}.${mod}.${names.join(".")}`;
};
const anchorText = (a) => a.split(", ").map((x) => x.replace(/^ext (.*)$/, "an extension of §$1").replace(/^(\d[\d.]*)$/, "§$1").replace(/^P(\d)$/, "problem P$1")).join(", ");
const chapterOf = (a) => { const m = a.match(/(?:^|\s)(\d+)(?:\.|$|,)/); return m ? +m[1] : null; };

// ---------------------------------------------------------------- the page around a body
const page = ({ path, title, description, type, ld = [], trail, section, body, bodyClass = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta({ title, description, path, type, ld: trail ? [...ld, crumbsLd(trail)] : ld })}
<!--frame:head-->
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
<!--frame:header:${section}-->
${trail ? crumbs(trail) : ""}
<main id="main">
${body}
</main>
<!--frame:footer-->
</body>
</html>
`;
const out = [];
const write = (path, html) => {
  const file = join(root, path.replace(/^\//, ""), path.endsWith("/") ? "index.html" : "");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  out.push(path);
};

// a person's name, linked to the people page
const peopleLine = (c, { big = false } = {}) => {
  if (!c.works.length) return `<span class="own">written for fastwsp</span>`;
  return worksOf(c).map((w) => `<a class="who" href="/people/#${personId(w.people[0])}-${w.year}">${esc(named(w.people.length > 4 ? [w.people[0]] : w.people))}${w.people.length > 4 ? " et al." : ""}</a> <span class="yr">${w.year}</span>`).join(big ? '<span class="sep">·</span>' : "; ");
};
const badge = (c) => `<span class="band band-${c.band.toLowerCase()}" title="${esc(c.band)}: ${esc(MEANS[c.band])}">${esc(c.band)} <b>${c.cds}</b></span>`;
const PLAYMARK = { place: "a place of its own", scene: "a scene in the lab", tool: "a tool on the bench" };

// the switcher: every algorithm, by stratum, one tap away; the current one marked
const switcher = (current) => `<aside class="switcher" aria-label="All algorithms">
  <details class="sw" open>
    <summary>All ${caps.length} algorithms</summary>
    <input type="search" class="sw-q" placeholder="Find: a name, a person, a year" aria-label="Find an algorithm" autocomplete="off" spellcheck="false">
    ${L.strata.map((t) => `<div class="sw-group"><p class="sw-h"><a href="/algorithms/${t.name}/">${t.name}</a></p><ul>${caps.filter((c) => c.stratum === t.name).map((c) => `<li><a href="/algorithms/${slug(c.code)}/" data-find="${esc(`${c.name} ${c.code} ${c.credit}`.toLowerCase())}"${c === current ? ' aria-current="page"' : ""}>${esc(c.name)}${playOf(c) ? '<span class="pg" title="has a playground"></span>' : ""}</a></li>`).join("")}</ul></div>`).join("\n    ")}
  </details>
</aside>`;

// ---------------------------------------------------------------- an algorithm's own page
function algorithmPage(c, i) {
  const t = stratum[c.stratum], play = playOf(c), works = worksOf(c), prev = caps[(i + caps.length - 1) % caps.length], next = caps[(i + 1) % caps.length];
  const path = `/algorithms/${slug(c.code)}/`;
  const trail = [["FastWSP", "/"], ["Algorithms", "/algorithms/"], [cap(c.stratum), `/algorithms/${c.stratum}/`], [name(c), path]];
  const title = `${name(c)}${play ? " — playground" : ""} · ${short(c)} | ${SITE.name}`;
  const siblings = caps.filter((x) => x.module === c.module && x !== c);
  const chapter = chapterOf(c.anchor), group = L.notebook.groups.find((g) => g.chapter === chapter);
  const moduleDoc = (L.modules[c.module]?.doc || "").split(/\n\s*\n/).filter((p) => !/^Capabilities, indexed/.test(p) && !/^- [A-Z]+-/.test(p) && !/^`[a-z]+`:/.test(p)).join("\n\n");
  const tabs = [play && ["playground", "Playground"], ["how", "How it works"], ["promise", "Its promise"], ["people", c.works.length ? "The people" : "Its origin"], ["code", "Code"], ["notebook", "Notebook"]].filter(Boolean);
  const ld = [{
    "@context": "https://schema.org", "@type": "TechArticle", headline: `${name(c)} (${c.code})`, description: describe(c), url: SITE.url + path,
    about: { "@type": "DefinedTerm", name: name(c), termCode: c.code, inDefinedTermSet: SITE.url + "/algorithms/" },
    author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url, sameAs: [SITE.author.linkedin] },
    isPartOf: { "@type": "WebSite", name: `${SITE.name}, ${SITE.long}`, url: SITE.url + "/" },
    citation: works.map((w) => ({ "@type": w.section === "Articles & Inspiration" ? "Article" : "ScholarlyArticle", name: w.title, datePublished: String(w.year), ...(w.link ? { url: w.link } : {}), author: w.people.map((p) => ({ "@type": "Person", familyName: p.family, givenName: p.given })) })),
  }];
  const code = c.docs.map((d) => {
    const [mod, ...rest] = d.entry.split("::");
    const js = jsOf(c, d.entry);
    const rust = `use fastwsp::${c.stratum}::${mod}::${rest[0]};${d.sig ? `\n\n${d.sig}` : ""}`;
    const py = `from fastwsp.${c.stratum}.${mod} import ${rest[0]}${rest.length > 1 ? `\n# ${rest.join(".")}` : ""}`;
    return `<div class="entry">
      <h3><code>${esc(d.entry)}</code></h3>
      ${d.doc ? `<div class="doc">${md(d.doc)}</div>` : ""}
      <div class="langs" role="group" aria-label="${esc(d.entry)} in three languages">
        <figure class="lang"><figcaption>Rust <span>crate ${esc(V)}</span></figcaption><pre><code>${esc(rust)}</code></pre></figure>
        <figure class="lang"><figcaption>Python <span>${d.python ? esc(L.sources.python.replace(/ \(PyPI\)/, "")) + " from PyPI" : "not in the Python package yet"}</span></figcaption>${d.python ? `<pre><code>${esc(py)}</code></pre>` : ""}</figure>
        <figure class="lang"><figcaption>JavaScript <span>${js ? `npm ${esc(V)}` : "not in the npm package yet"}</span></figcaption>${js ? `<pre><code>${esc(`import { ${c.stratum} } from "@fastwsp/fastwsp";\n\n${js}`)}</code></pre>` : ""}</figure>
      </div>
    </div>`;
  }).join("\n");
  const body = `<div class="algo-layout">
${switcher(c)}
<article class="algo" data-code="${c.code}">
  <header class="algo-head">
    <p class="kicker"><a href="/algorithms/${c.stratum}/">${esc(c.stratum)}</a> · <code>${esc(c.module)}</code> · <code>${esc(c.code)}</code> ${badge(c)}</p>
    <h1>${esc(name(c))}</h1>
    <p class="algo-people">${peopleLine(c, { big: true })}</p>
    <div class="algo-lede">${md(lede(c), { inline: true }) ? `<p>${md(lede(c), { inline: true })}</p>` : ""}</div>
    <nav class="algo-tabs" aria-label="On this page">${tabs.map(([id, text]) => `<a href="#${id}">${text}</a>`).join("")}</nav>
  </header>
  ${play ? `<section id="playground" class="sec play" aria-labelledby="playground-h">
    <h2 id="playground-h">Playground <span class="sub">${esc(PLAYMARK[play.kind])}</span></h2>
    <div class="play-stage" data-embed="${esc(play.href)}&amp;embed=1">
      <button type="button" class="play-go"><span class="go-k">Play</span><span class="go-t">${esc(play.title)}</span><span class="go-w">${esc(play.who || short(c))}</span></button>
    </div>
    <p class="play-foot"><a class="full" href="${esc(play.href)}">Open it full screen</a> ${esc(play.what || "")}</p>
  </section>` : ""}
  <section id="how" class="sec" aria-labelledby="how-h">
    <h2 id="how-h">How it works</h2>
    ${code.replace(/<div class="langs"[\s\S]*?<\/div>\s*<\/div>/g, "</div>")}
    ${moduleDoc ? `<details class="context"><summary>Its module, <code>${esc(c.stratum)}::${esc(c.module)}</code></summary>${md(moduleDoc)}</details>` : ""}
  </section>
  <section id="promise" class="sec" aria-labelledby="promise-h">
    <h2 id="promise-h">Its promise <span class="sub">Core Determinism Score ${c.cds} of 100</span></h2>
    <p>How much of its result is fixed by mathematics inside the library, and how much is decided by something outside it. ${badge(c)} means ${esc(MEANS[c.band])}.</p>
    <dl class="cds">${["g", "k", "c", "s"].map((k) => `<div class="part"><dt>${PART[k][0]} <span>${PART[k][1]}</span></dt><dd><span class="bar"><span class="fill w${Math.round((c[k].points / MAX[k]) * 20) * 5}"></span></span><b>${c[k].points}</b><span class="of">/ ${MAX[k]}</span> ${esc(PART[k][2][c[k].word] || c[k].word)}</dd></div>`).join("")}</dl>
  </section>
  <section id="people" class="sec" aria-labelledby="people-h">
    <h2 id="people-h">${c.works.length ? "The people" : "Its origin"}</h2>
    ${works.length ? works.map((w) => `<div class="credit">
      <p class="credit-who">${esc(named(w.people))} <span class="yr">${w.year}</span></p>
      <p class="credit-title">${w.link ? `<a href="${esc(w.link)}" rel="noopener">${esc(w.title)}</a>` : esc(w.title)}</p>
      ${w.note ? `<p class="credit-note">${md(w.note, { inline: true })}</p>` : ""}
    </div>`).join("\n") : `<p>This method has no attributable origin: it was written for fastwsp, by ${esc(SITE.author.name)}, from the library's notebook. The credit for the field it serves goes to the people on <a href="/people/">the people page</a>.</p>`}
    ${c.credit && c.credit.includes("run backwards") ? `<p class="note">The library credits it as ${esc(c.credit)}.</p>` : ""}
  </section>
  <section id="code" class="sec" aria-labelledby="code-h">
    <h2 id="code-h">Code <span class="sub">the same call in three languages</span></h2>
    ${code.replace(/<div class="doc">[\s\S]*?<\/div>\s*(?=<div class="langs")/g, "")}
    <p class="install"><code>cargo add fastwsp@${esc(V)}</code> <code>pip install fastwsp</code> <code>npm install @fastwsp/fastwsp@${esc(V)}</code></p>
  </section>
  <section id="notebook" class="sec" aria-labelledby="notebook-h">
    <h2 id="notebook-h">In the notebook <span class="sub">${esc(anchorText(c.anchor))}</span></h2>
    <p>fastwsp's notebook states ${c.extension ? "the section this algorithm extends" : "this algorithm"} at ${esc(anchorText(c.anchor))}${group ? `, and checks its chapter, ${esc(group.name)}, with ${group.checks} checks` : ""}: ${L.notebook.checks} checks in all, each ported to the library's tests.</p>
    <p class="nb-links"><a class="btn" href="${COLAB}" rel="noopener">Open the notebook in Colab</a><a class="btn ghost" href="${NB}" rel="noopener">Read it on GitHub</a><a class="btn ghost" href="/notebook/">Its checks, run here</a></p>
  </section>
  ${siblings.length ? `<section class="sec related" aria-labelledby="rel-h"><h2 id="rel-h">In the same module</h2><ul class="cards">${siblings.map(acard).join("")}</ul></section>` : ""}
  <nav class="prevnext" aria-label="Previous and next">
    <a rel="prev" href="/algorithms/${slug(prev.code)}/"><span>Previous</span>${esc(name(prev))}</a>
    <a rel="next" href="/algorithms/${slug(next.code)}/"><span>Next</span>${esc(name(next))}</a>
  </nav>
</article>
</div>`;
  write(path, page({ path, title, description: describe(c), type: "article", ld, trail, section: "algorithms", body, bodyClass: "with-switcher" }));
}

// a acard in a list of algorithms
function acard(c) {
  const play = playOf(c);
  return `<li class="acard" data-band="${c.band}" data-stratum="${c.stratum}" data-year="${yearOf(c) || 9999}" data-cds="${c.cds}" data-play="${play ? 1 : 0}" data-find="${esc(`${c.name} ${c.code} ${c.credit} ${c.module}`.toLowerCase())}">
    <a href="/algorithms/${slug(c.code)}/">
      <span class="acard-name">${esc(name(c))}</span>
      <span class="acard-who">${c.works.length ? esc(c.credit) : "written for fastwsp"}</span>
      <span class="acard-meta">${badge(c)}<code>${esc(c.code)}</code>${play ? `<span class="acard-play">${esc(PLAYMARK[play.kind])}</span>` : ""}</span>
    </a>
  </li>`;
}

// ---------------------------------------------------------------- the index, the strata, the people
function indexPage() {
  const path = "/algorithms/";
  const trail = [["FastWSP", "/"], ["Algorithms", path]];
  const playable = caps.filter(playOf).length;
  const body = `<header class="page-head">
  <h1>All ${caps.length} algorithms</h1>
  <p class="lede">Everything fastwsp can do, from exact numbers to a programmer's answer judged, in seven strata, each answering one question. ${caps.filter((c) => c.works.length).length} rest on the credit of people named with them; the rest were written for fastwsp. ${playable} have a playground.</p>
  <div class="filters" role="search">
    <input type="search" id="q" placeholder="Find: a name, a person, a year, a code" aria-label="Find an algorithm" autocomplete="off" spellcheck="false">
    <div class="chips" role="group" aria-label="Band">${L.bands.map((b) => `<button type="button" class="chip" data-band="${b.name}" aria-pressed="false" title="${esc(MEANS[b.name])}">${b.name}</button>`).join("")}</div>
    <div class="chips" role="group" aria-label="Show"><button type="button" class="chip" id="only-play" aria-pressed="false">with a playground</button><button type="button" class="chip" id="only-people" aria-pressed="false">with their people</button></div>
    <label class="sort">Order <select id="sort"><option value="stratum">by stratum</option><option value="year">by year</option><option value="cds">by score</option><option value="name">by name</option></select></label>
    <p class="count" id="count" aria-live="polite"></p>
  </div>
</header>
<div id="groups">
${L.strata.map((t) => `<section class="group" data-stratum="${t.name}" aria-labelledby="g-${t.name}">
  <h2 id="g-${t.name}"><a href="/algorithms/${t.name}/">${t.name}</a> <span class="q">${esc(t.question)}</span></h2>
  <ul class="cards">${caps.filter((c) => c.stratum === t.name).map(acard).join("")}</ul>
</section>`).join("\n")}
</div>
<ul class="cards" id="flat" hidden></ul>`;
  write(path, page({ path, title: `All ${caps.length} algorithms of weight-space programming, with their people | ${SITE.name}`, description: `The ${caps.length} algorithms of fastwsp, from exact rationals and Net2Net to branch and bound and the optimizer's curse, each with the people who first worked it out, its guarantee and its playground.`, trail, section: "algorithms", body,
    ld: [{ "@context": "https://schema.org", "@type": "DefinedTermSet", name: "The algorithms of fastwsp", url: SITE.url + path, hasDefinedTerm: caps.map((c) => ({ "@type": "DefinedTerm", name: name(c), termCode: c.code, url: `${SITE.url}/algorithms/${slug(c.code)}/` })) }] }));
}
function stratumPage(t) {
  const path = `/algorithms/${t.name}/`;
  const trail = [["FastWSP", "/"], ["Algorithms", "/algorithms/"], [cap(t.name), path]];
  const list = caps.filter((c) => c.stratum === t.name);
  const i = L.strata.indexOf(t), before = L.strata[i - 1], after = L.strata[i + 1];
  const body = `<header class="page-head">
  <p class="kicker">stratum ${t.rank} of 7 · modules ${t.modules.map((m) => `<code>${m}</code>`).join(" ")}</p>
  <h1>${esc(cap(t.name))}</h1>
  <p class="lede big">${esc(t.question)}</p>
  <p>${list.length} algorithms. A stratum may use only the strata before it${before ? `: ${L.strata.slice(0, i).map((x) => `<a href="/algorithms/${x.name}/">${x.name}</a>`).join(", ")}` : ", and this is the first"}.</p>
</header>
${t.modules.map((m) => { const mine = list.filter((c) => c.module === m); return mine.length ? `<section class="group" aria-labelledby="m-${m}"><h2 id="m-${m}"><code>${t.name}::${m}</code></h2><ul class="cards">${mine.map(acard).join("")}</ul></section>` : ""; }).join("\n")}
<nav class="prevnext" aria-label="Previous and next stratum">${before ? `<a rel="prev" href="/algorithms/${before.name}/"><span>Before</span>${before.name}</a>` : "<span></span>"}${after ? `<a rel="next" href="/algorithms/${after.name}/"><span>After</span>${after.name}</a>` : ""}</nav>`;
  write(path, page({ path, title: `${cap(t.name)}: ${t.question.replace(/\?$/, "")}? ${list.length} algorithms | ${SITE.name}`, description: `${t.question} The ${list.length} algorithms of fastwsp's ${t.name} stratum, with their people, guarantees and playgrounds.`, trail, section: "algorithms", body }));
}
function peoplePage() {
  const path = "/people/";
  const trail = [["FastWSP", "/"], ["People", path]];
  const credited = L.works.filter((w) => w.credited.length).sort((a, b) => a.year - b.year || a.people[0].family.localeCompare(b.people[0].family));
  const more = L.works.filter((w) => !w.credited.length && !w.label);
  const body = `<header class="page-head">
  <h1>The people</h1>
  <p class="lede">Weight-space programming rests on ninety years of other people's credit. Each algorithm of fastwsp names the credit it rests on; here is each of those works, from ${credited[0].year} to ${credited[credited.length - 1].year}, with what fastwsp takes from it and where you can play with it.</p>
</header>
<ol class="timeline">
${credited.map((w) => `<li class="credit" id="${personId(w.people[0])}-${w.year}">
  <p class="yr">${w.year}</p>
  <div>
    <p class="credit-who">${w.people.map((p) => `<span id="${personId(p)}-${w.year}-${w.people.indexOf(p)}">${esc(`${p.given} ${p.family}`)}</span>`).join(", ")}</p>
    <p class="credit-title">${w.link ? `<a href="${esc(w.link)}" rel="noopener">${esc(w.title)}</a>` : esc(w.title)}</p>
    ${w.note ? `<p class="credit-note">${md(w.note, { inline: true })}</p>` : ""}
    <ul class="credit-algos">${w.credited.map((code) => `<li><a href="/algorithms/${slug(code)}/">${esc(name(byCode[code]))}</a>${playOf(byCode[code]) ? '<span class="pg" title="has a playground"></span>' : ""}</li>`).join("")}</ul>
  </div>
</li>`).join("\n")}
</ol>
${more.length ? `<section class="sec"><h2>And who started it</h2>${more.map((w) => `<div class="credit"><p class="credit-who">${esc(named(w.people))} <span class="yr">${w.year}</span></p><p class="credit-title">${w.link ? `<a href="${esc(w.link)}" rel="noopener">${esc(w.title)}</a>` : esc(w.title)}</p>${w.note ? `<p class="credit-note">${md(w.note, { inline: true })}</p>` : ""}</div>`).join("")}</section>` : ""}
<p class="note">Every name here is credited in full in fastwsp's <a href="${SITE.repo}/blob/v${V}/ATTRIBUTIONS.md" rel="noopener">attributions</a>. If something of yours is used and not credited, or credited wrongly, <a href="${SITE.repo}/issues" rel="noopener">open an issue</a>.</p>`;
  write(path, page({ path, title: `The people behind weight-space programming, 1931 to 2026 | ${SITE.name}`, description: `The researchers whose credit fastwsp's algorithms rest on: McCulloch and Pitts, Land and Doig, Moore, Haber and Stornetta, Chen, Goodfellow and Shlens, and the weight-space programming papers of 2026.`, trail, section: "people", body,
    ld: [{ "@context": "https://schema.org", "@type": "ItemList", name: "Works fastwsp rests on", itemListElement: credited.map((w, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "ScholarlyArticle", name: w.title, datePublished: String(w.year), ...(w.link ? { url: w.link } : {}), author: w.people.map((p) => ({ "@type": "Person", familyName: p.family, givenName: p.given })) } })) }] }));
}
function notFound() {
  const body = `<header class="page-head"><h1>Not here</h1><p class="lede">This page does not exist, or not any more. The <a href="/algorithms/">algorithms</a> are all on one page, and each one is a tap away from the list on its left.</p></header>`;
  const html = page({ path: "/404.html", title: `Not found | ${SITE.name}`, description: "This page does not exist.", section: "", body }).replace("<meta charset=\"utf-8\">", '<meta charset="utf-8">\n<meta name="robots" content="noindex">');
  writeFileSync(join(root, "404.html"), html);
}

// ---------------------------------------------------------------- write them all
for (const d of ["algorithms", "people"]) rmSync(join(root, d), { recursive: true, force: true });
indexPage();
L.strata.forEach(stratumPage);
caps.forEach(algorithmPage);
peoplePage();
notFound();

// the lab's own index of the blocks, in the shape it reads (its parts as numbers), next to its modules
writeFileSync(join(root, "src/lab/registry.json"), JSON.stringify({ version: V, bands: L.bands, strata: L.strata, capabilities: caps.map((c) => ({
  code: c.code, name: c.name, module: c.module, stratum: c.stratum, anchor: c.anchor, band: c.band, cds: c.cds, g: c.g.points, k: c.k.points, c: c.c.points, s: c.s.points,
  credit: c.credit, guarantee: c.g.letter, entry: c.entry, extension: c.extension, status: c.status })) }));

// for search engines and agents: every page in a sitemap, and the whole site in a few lines (llms.txt)
const all = ["/", "/algorithms/", ...L.strata.map((t) => `/algorithms/${t.name}/`), ...caps.map((c) => `/algorithms/${slug(c.code)}/`), "/people/", "/notebook/", "/lab/"];
mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "public/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((p) => `  <url><loc>${SITE.url}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(root, "public/llms.txt"), `# ${SITE.name}: ${SITE.long}

> ${SITE.tagline} ${SITE.lede} The library is fastwsp ${V}: Rust (crates.io), Python (PyPI) and WebAssembly (npm), Apache-2.0, by ${SITE.author.name} (${SITE.author.url}).

Every algorithm has a page: what it does (from the library's own documentation), the people whose credit it rests on, its Core Determinism Score, the same call in Rust, Python and JavaScript, its place in the notebook, and a playground where it has one.

## Pages
- [All algorithms](${SITE.url}/algorithms/): the ${caps.length}, by stratum
- [The people](${SITE.url}/people/): the works the algorithms rest on, ${L.works.filter((w) => w.credited.length).map((w) => w.year).sort()[0]} to 2026
- [The notebook](${SITE.url}/notebook/): the notebook's checks and repair puzzles, run in the browser
- [The lab](${SITE.url}/lab/): a full-screen world with a place for each of several algorithms
- [Source of the library](${SITE.repo})

## Algorithms
${L.strata.map((t) => `### ${t.name}: ${t.question}\n${caps.filter((c) => c.stratum === t.name).map((c) => `- [${name(c)}](${SITE.url}/algorithms/${slug(c.code)}/) (${c.code}, ${c.band} ${c.cds}${c.credit ? `; ${c.credit}` : ""}): ${describe(c).replace(/\s*After .*$/, "")}`).join("\n")}`).join("\n\n")}
`);
console.log(`pages: ${out.length} written from fastwsp ${V} (${caps.filter(playOf).length} with a playground); sitemap ${all.length} urls`);
