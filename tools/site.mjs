// fastwsp.com's frame and its helpers, shared by tools/pages.mjs (which writes the pages made from the library) and
// vite.config.js (which puts the same head, header and footer round every page, written or made).
import { tex, texTerms } from "./tex.mjs";
import { TILE, tileOf } from "./tiles.mjs";
import { SAMPLE, QUESTION, SLOTS, programs } from "../src/text/text.js";
import * as agree from "../src/text/agree.js";
import { LIVE } from "./live.mjs";
import { scaffold, verify, markup, reacher, direct } from "../src/site/stack-layout.js";
import { digests } from "./run.mjs";
import { examples as docExamples } from "./docs.mjs";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { personId } from "./person.mjs";
export { personId };

export const SITE = {
  name: "FastWSP",
  long: "Fast Weight-Space Programming",
  url: "https://fastwsp.com",
  tagline: "Weight-space programming without a training loop.",
  lede: "Small networks written, read, grown, repaired and measured directly in their weights, in exact arithmetic. Every algorithm of the library, with the people who first worked it out, to play with in your browser.",
  repo: "https://github.com/FastWSP/fastwsp",
  site: "https://github.com/FastWSP/io",
  crate: "https://crates.io/crates/fastwsp",
  pypi: "https://pypi.org/project/fastwsp/",
  npm: "https://www.npmjs.com/package/@fastwsp/fastwsp",
  author: { name: "Peter Styk", url: "https://styk.tv", linkedin: "https://www.linkedin.com/in/peterstyk", discord: "https://discord.gg/sTbfxV9xyU" },
  // whose the site is, and on what terms (the owner's ruling, 2026-12-22): its content is Peter Styk's, free to use under
  // CC BY 4.0 if Peter Styk, fastwsp.com and the FastWSP project are credited; its code, like fastwsp's, under Apache-2.0
  rights: {
    holder: "Peter Styk", year: 2026,
    licence: "CC BY 4.0", licenceName: "Creative Commons Attribution 4.0 International",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    code: "Apache-2.0", codeUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    credit: "© 2026 Peter Styk · fastwsp.com · the FastWSP project · CC BY 4.0",
  },
};

// the line to credit the site by, to copy (site.js gives it a copy button)
export const creditLine = (id = "") => `<figure class="credit-line"${id ? ` id="${id}"` : ""}><figcaption>Credit it like this</figcaption><pre><code>${esc(SITE.rights.credit)}</code></pre></figure>`;

// the policy every page carries: nothing from another origin, ever. fonts and the lab's frame come from this site
export const CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'";

export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const slug = (code) => code.toLowerCase();
// a mean to one place, as the library's design prints its means: its tools format the quotient with Python's :.1f, the
// nearest tenth to the number as a double holds it, a tie to the even tenth. A double is a tie only where it is a whole
// number of quarters, .25 or .75 past a whole number; at .75 the even tenth is the one above, as toFixed takes it, and at
// .25 the one below, where toFixed takes the one above (a mean of 89.25 is printed 89.2). Multiplying by 10 first and
// rounding would round twice: 0.35 as a double is below the tie, 0.3, and times 10 it is 3.5. It is for x ≥ 0, as a
// mean of scores is
export const tenth = (x) => (Number.isInteger(x * 4) && (x * 4) % 4 === 1 ? Math.floor(x) + 0.2 : Number(x.toFixed(1)));
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// a count as prose writes it (seven, and past twelve in figures), and a list as a sentence names it (a, b and c)
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const words = (n) => WORDS[n] ?? String(n);
export const said = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);

// a small highlighter of our own, the lab's: comments, strings, keywords and numbers, as spans of the lab's colours
const KEYWORDS = {
  python: /\b(?:from|import|print|as|def|return|for|while|in|if|elif|else|try|except|raise|assert|pass|with|lambda|not|and|or|is|None|True|False)\b/,
  javascript: /\b(?:import|from|const|let|for|of|if|else|try|catch|new|return|function|console|null|true|false)\b/,
  rust: /\b(?:use|fn|let|mut|for|in|while|if|else|match|matches|Ok|Err|Some|None|Option|Result|Vec|String|self|println|assert_eq|assert_ne|assert|panic|unreachable|impl|struct|enum|pub|return|as|true|false)\b/,
  text: /\b(?:arch|relu|linear|tanh|if|elif|else|and)\b/,
};
export function highlight(code, lang = "text") {
  const comment = lang === "python" || lang === "text" ? /#.*$/m : /\/\/.*$/m;
  const string = lang === "python" ? /"""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'/ : lang === "rust" ? /r#"[\s\S]*?"#|"(?:[^"\\\n]|\\.)*"/ : /`[\s\S]*?`|"[^"\n]*"|'[^'\n]*'/;
  const parts = new RegExp(`(${comment.source})|(${string.source})|(${(KEYWORDS[lang] || KEYWORDS.text).source})|(\\b\\d+\\b)`, "gm");
  let at = 0, m, out = "";
  while ((m = parts.exec(code))) {
    out += esc(code.slice(at, m.index));
    out += `<span class="${m[1] ? "tk-c" : m[2] ? "tk-s" : m[3] ? "tk-k" : "tk-n"}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}
const FENCE_LANG = { rust: "rust", rs: "rust", python: "python", py: "python", js: "javascript", javascript: "javascript", text: "text", "": "rust" };

// the library's doc comments and the attributions are Markdown: paragraphs, headings, lists, `code`, **bold**, [text](link)
// and rustdoc's [`item`]; fenced code (rustdoc's examples, Rust unless named) and $$ formulas $$, drawn as MathML. A
// link's address may hold a pair of parentheses, as a DOI does. Nothing is trusted as HTML
const SNIP_NAME = { rust: "Rust", python: "Python", javascript: "JavaScript", text: "text" };

export function md(text, { inline = false, code = null } = {}) {
  const span = (t) => esc(t)
    .replace(/\[`([^`\]]+)`\](?:\((?:[^()]|\([^()]*\))*\))?/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))+)\)/g, (m, a, h) => `<a href="${h}" rel="noopener">${a}</a>`)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  if (inline) return span(text.replace(/\s*\n\s*/g, " "));
  // fenced code and display formulas first: they may hold blank lines, and their text is not Markdown
  const held = [];
  text = text.replace(/^```([a-z]*)[^\n]*\n([\s\S]*?)^```\s*$/gm, (m, lang, body) => {
    const l = FENCE_LANG[lang] || "text", raw = body.replace(/\s+$/, "");
    // rustdoc runs the lines that start with "# " but never shows them; neither does this page
    if (l === "rust") body = body.split("\n").filter((x) => !/^\s*#(?: |$)/.test(x)).join("\n");
    // a block the caller draws itself, given its language, what it shows and the whole of it: an example of the
    // library's in three languages (tools/pages.mjs)
    const own = code && code(l, body.replace(/\s+$/, ""), raw);
    if (own) { held.push(own); return `\n\n\u0000${held.length - 1}\u0000\n\n`; }
    held.push(`<div class="snip" data-lang="${l}"><div class="snip-bar"><span>${SNIP_NAME[l] || l}</span></div><pre><code>${highlight(body.replace(/\s+$/, ""), l)}</code></pre></div>`);
    return `\n\n\u0000${held.length - 1}\u0000\n\n`;
  }).replace(/\$\$([\s\S]+?)\$\$/g, (m, f) => { held.push(`<div class="tex">${texTerms(f)}</div>`); return `\n\n\u0000${held.length - 1}\u0000\n\n`; });
  const out = [];
  for (const block of text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const h = /^\u0000(\d+)\u0000$/.exec(block);
    if (h) { out.push(held[+h[1]]); continue; }
    const lines = block.split("\n");
    // a heading in the docs, rustdoc's "# Example" since 0.8.9: under the entry's own h3, a level down
    const head = lines.length === 1 && /^#{1,6}\s+(\S.*)$/.exec(block);
    if (head) { out.push(`<h4 class="doc-h">${span(head[1])}</h4>`); continue; }
    if (lines.every((l) => /^\s*- /.test(l) || /^\s{2,}\S/.test(l))) {
      const items = block.split(/\n(?=\s*- )/).map((l) => `<li>${span(l.replace(/^\s*- /, "").replace(/\s*\n\s*/g, " "))}</li>`);
      out.push(`<ul>${items.join("")}</ul>`);
    } else out.push(`<p>${span(block.replace(/\s*\n\s*/g, " "))}</p>`);
  }
  return out.join("\n");
}

// a subscript letter neither the site's type nor the system's after it draws is left to a stray font, which sets it small
// and low: phonetics' ᵢ ᵣ ᵤ ᵥ ᵦ ᵧ ᵨ ᵩ ᵪ, ⱼ, and ₔ to ₜ (U+2094 to U+209C, the subscript letters Unicode came to last;
// seen in Chrome on a Mac, ₖ and ₙ fall past every family on the page, where the digits and ₐ ₑ ₒ ₓ are the system's).
// A text holding one has every run of subscripts in it written as a subscript of the plain letters, so x₁ beside xₙ
// stays alike; text only, never inside a tag, and a text without one keeps its glyphs (k₁ of n₁)
const SUBS = { ᵢ: "i", ᵣ: "r", ᵤ: "u", ᵥ: "v", ᵦ: "β", ᵧ: "γ", ᵨ: "ρ", ᵩ: "φ", ᵪ: "χ", ⱼ: "j", ...Object.fromEntries([..."₀₁₂₃₄₅₆₇₈₉"].map((c, k) => [c, String(k)])), "₊": "+", "₋": "−", "₌": "=", "₍": "(", "₎": ")", ₐ: "a", ₑ: "e", ₒ: "o", ₓ: "x", ₔ: "ə", ₕ: "h", ₖ: "k", ₗ: "l", ₘ: "m", ₙ: "n", ₚ: "p", ₛ: "s", ₜ: "t" };
const STRAY = /[\u2094-\u209C\u1D62-\u1D6A\u2C7C]/u;
export const subs = (html) => {
  const parts = html.split(/(<[^>]*>)/);
  if (!parts.some((part, k) => !(k % 2) && STRAY.test(part))) return html;
  return parts.map((part, k) => (k % 2 ? part : part.replace(/[\u2080-\u209C\u1D62-\u1D6A\u2C7C]+/gu, (run) => `<sub>${[...run].map((c) => SUBS[c] ?? c).join("")}</sub>`))).join("");
};

// a code span named by the word beside it ("a layer after `after`", "`steps` steps") keeps a mark, in quotes, where the
// backticks go: it would read as one word written twice
const twin = (t) => t.replace(/`(\w+)`/g, (m, w, at) => {
  const beside = [/(\w+)\s+$/.exec(t.slice(0, at))?.[1], /^\s+(\w+)/.exec(t.slice(at + m.length))?.[1]];
  return beside.some((x) => x && x.toLowerCase() === w.toLowerCase()) ? `“${w}”` : m;
});
export const plain = (text) => twin(text).replace(/\[`([^`\]]+)`\](?:\((?:[^()]|\([^()]*\))*\))?/g, "$1").replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))+\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ").trim();

// a credit's authors, as people are named on a page: "T. Chen, I. Goodfellow & J. Shlens"
export const named = (people) => {
  const n = people.map((p) => `${p.given} ${p.family}`);
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} & ${n[n.length - 1]}`;
};
// a credited work's anchor on /people/: its first author and its year; a work whose author is a body, not people
// (NIST, 2007), the body's name and its year
// a work's anchor: its first author's, or its body's, and its year, and its title where an earlier work holds those two
export const workId = (w) => `${w.people.length ? personId(w.people[0]) : w.org.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${w.year}${w.also ? `-${w.also}` : ""}`;
// the name a work is sorted and found by: its first author's family name, or the body's
export const firstName = (w) => (w.people.length ? w.people[0].family : w.org);

const NAV = [
  ["algorithms", "/algorithms/", "Algorithms"],
  ["wspds", "/wspds/", "WSPDS"],
  ["people", "/people/", "People"],
  ["notebook", "/notebook/", "Notebook"],
  ["play", "/play/", "Play"],
  ["lld", "/lld/", "LLD"],
  ["lab", "/lab/", "Lab"],
];
const icon = {
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  theme: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
};

// the head every page shares; a page's own title, description, canonical and cards come before it
export const head = () => `<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/space-grotesk-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="/theme.js"></script>
<link rel="stylesheet" href="/src/site/site.css">
<script type="module" src="/src/site/site.js"></script>`;

export const header = (active) => `<a class="skip" href="#main">Skip to the content</a>
<header class="site-head">
  <a class="brand" href="/" aria-label="${SITE.name}, home"><span class="brand-name">Fast<b>WSP</b></span><span class="brand-long">${SITE.long}</span></a>
  <nav class="site-nav" aria-label="Site">
    ${NAV.map(([id, href, text]) => `<a href="${href}"${id === active ? ' aria-current="page"' : ""}>${text}</a>`).join("\n    ")}
  </nav>
  <div class="head-end">
    <a class="ico" href="${SITE.repo}" rel="noopener" aria-label="fastwsp on GitHub" title="fastwsp on GitHub">${icon.github}</a>
    <button type="button" class="ico" id="theme" aria-label="Light or dark" title="Light or dark">${icon.theme}</button>
  </div>
</header>`;

export const crumbs = (trail) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail
  .map(([text, href], i) => (i === trail.length - 1 ? `<li><span aria-current="page">${esc(text)}</span></li>` : `<li><a href="${href}">${esc(text)}</a></li>`))
  .join("")}</ol></nav>`;
export const crumbsLd = (trail) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE.url + href })),
});

export const footer = (version) => `<footer class="site-foot">
  <div class="foot-author">
    <p class="foot-k">Made by</p>
    <p class="foot-name"><a href="${SITE.author.url}" rel="author">${SITE.author.name}</a></p>
    <p class="foot-what">fastwsp, its notebook and this site. Talk about weight-space programming, or follow what comes next.</p>
    <p class="foot-small foot-rights">© ${SITE.rights.year} ${SITE.rights.holder}. What this site writes and draws is free to use under <a href="${SITE.rights.licenceUrl}" rel="noopener">${SITE.rights.licence}</a>, crediting ${SITE.rights.holder}, fastwsp.com and the FastWSP project: <a href="/#credit">how</a>. The code is under ${SITE.rights.code}.</p>
    <p class="foot-links"><a href="${SITE.author.url}" rel="me">styk.tv</a><a href="${SITE.author.linkedin}" rel="me noopener">LinkedIn</a><a href="${SITE.author.discord}" rel="noopener">Discord</a><a href="https://github.com/FastWSP" rel="noopener">GitHub</a></p>
  </div>
  <div class="foot-lib">
    <p class="foot-k">The library</p>
    <p class="foot-links"><a href="${SITE.repo}" rel="noopener">Source</a><a href="${SITE.crate}" rel="noopener">crates.io</a><a href="${SITE.pypi}" rel="noopener">PyPI</a><a href="${SITE.npm}" rel="noopener">npm</a></p>
    <p class="foot-small">fastwsp ${esc(version)} · Apache-2.0 · every score and every program's output on this site is the library's, at this version; the playgrounds run in your browser with its WebAssembly build. Everything is served from this site, nothing from another · <a href="/lld/">its design</a> · <a href="${SITE.repo}/blob/v${esc(version)}/ATTRIBUTIONS.md" rel="noopener">attributions</a> · <a href="${SITE.repo}/blob/v${esc(version)}/CHANGELOG.md" rel="noopener">changes</a> · <a href="/licenses/">licences</a> · <a href="${SITE.site}" rel="noopener">this site's source</a></p>
  </div>
</footer>`;

// what a page says about itself to search engines, link previews and agents
// what each link preview's picture shows (tools/og.mjs draws them, one for the site and one for each of four
// sections), for a reader who cannot see it
export const CARD_ALT = {
  fastwsp: "McCulloch and Pitts' AND, written by hand as a network on a chalkboard, right on all four inputs",
  lld: "The contents of fastwsp's design on a chalkboard, its hard parts open under §6",
  people: "The works fastwsp credits, on a chalkboard by year, from the first to the latest",
  wspds: "Every algorithm's determinism score on a chalkboard, counted by band",
  notebook: "The second notebook's laws on a chalkboard, each held, with a button to run them",
};
export function meta({ title, description, path, type = "website", image = "/og/fastwsp.png", ld = [] }) {
  const url = SITE.url + path, alt = CARD_ALT[/\/og\/(\w+)\.png$/.exec(image)[1]];
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.url}${image}">
<meta name="twitter:image:alt" content="${esc(alt)}">
<meta name="author" content="${SITE.author.name}">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("\n")}`;
}

// the head of a page in its own chrome (the lab): the policy and the icon only
export const headBare = () => `<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">`;

// a place's tile (tools/tiles.mjs draws them): the device it builds, in the light theme and the dark, the theme's shown;
// the name beside it says what it is, so the picture has no words of its own
const tile = (id) => `<span class="place-tile">${TILE.themes.map((t) => `<img class="tile-${t}" src="${tileOf(id, t)}" width="${TILE.w / 2}" height="${TILE.h / 2}" alt="" loading="lazy" decoding="async">`).join("")}</span>`;

// the home page's parts, made from the library and the lab's list of playgrounds
// a program in three languages, as an editor like an algorithm's, its tab ids under `id`
const editor = (p, label, id) => {
  const langs = [["python", "Python"], ["javascript", "JavaScript"], ["rust", "Rust"]];
  return `<div class="editor" data-first="python">
      <div class="ed-tabs" role="tablist" aria-label="${esc(label)}">${langs.map(([l, text], i) => `<button type="button" role="tab" id="${id}-${l}" aria-controls="${id}-p-${l}" aria-selected="${i === 0}" data-lang="${l}">${text}</button>`).join("")}</div>
      ${langs.map(([l], i) => `<div class="ed-panel${i === 0 ? " on" : ""}" role="tabpanel" id="${id}-p-${l}" aria-labelledby="${id}-${l}" data-lang="${l}"><pre class="ed-code"><code>${highlight(p[l], l)}</code></pre></div>`).join("\n      ")}
    </div>`;
};
// every runnable example, for the home page that runs them all (src/site/three.js), named as its algorithm is
const RAN = (L) => digests(fileURLToPath(new URL("..", import.meta.url)), Object.fromEntries(L.capabilities.map((c) => [c.code.toLowerCase(), `${cap(c.name)} (${c.code})`])));
// the library's own examples, the ones its docs give, which the home page runs after the programs: each with the
// number of asserts it made in Node as a page runs it (examples/docs/ran.json, written by tools/docs.mjs), named as its
// algorithm is, and by its entry where it is not the algorithm's own, each leading to its editor on its algorithm's
// page; none when ran.json is for another version
const DOCRAN = (L) => {
  const f = fileURLToPath(new URL("../examples/docs/ran.json", import.meta.url));
  let r;
  try { r = JSON.parse(readFileSync(f, "utf8")); } catch { return []; }
  if (r.version !== L.version) return [];
  const names = Object.fromEntries(L.capabilities.map((c) => [c.code.toLowerCase(), `${cap(c.name)} (${c.code})`]));
  const ex = new Map(docExamples(L).map((e) => [e.slug, e]));
  return Object.entries(r.asserts || {}).map(([s, a]) => {
    const e = ex.get(s), page = e ? e.cap : s;
    return { s, a, page, n: e && !e.own ? `${names[page] || page}, ${e.entry}` : names[page] || s };
  });
};
const home = {
  count: (L) => String(L.capabilities.length),
  // whose the site is and how to credit it (SITE.rights)
  credit: () => creditLine("credit-line"),
  licence: () => `<a href="${SITE.rights.licenceUrl}" rel="license noopener">${SITE.rights.licence}</a>`,
  // the library's own examples the home page runs: how many, their asserts in all, and a square for each
  docCount: (L) => String(DOCRAN(L).length),
  docAsserts: (L) => String(DOCRAN(L).reduce((n, d) => n + d.a, 0)),
  runAll: (L) => String(RAN(L).length + DOCRAN(L).length),
  docGrid: (L) => `<ol class="th-grid th-docs" aria-label="One square for each of the library's own examples">${DOCRAN(L).map((d) => `<li><a href="/algorithms/${d.page}/#dx-${d.s}-javascript" data-d="${d.s}" data-a="${d.a}" aria-label="${esc(d.n)}, the library's own example"></a></li>`).join("")}</ol>`,
  // the programs the home page runs: how many, and a square for each, its digest and how Python and Rust compare
  runCount: (L) => String(RAN(L).length),
  threeGrid: (L) => `<ol class="th-grid" aria-label="One square for each program">${RAN(L).map((d) => `<li><a href="/algorithms/${d.s}/#code" data-s="${d.s}" data-j="${d.j}" data-py="${d.py}" data-rs="${d.rs}" aria-label="${esc(d.n)}"></a></li>`).join("")}</ol>`,
  questions: (L) => words(L.strata.length),
  // the levels the algorithms stack in (Parnas's, from what each rests on: tools/library.mjs)
  levels: (L) => words(1 + Math.max(...L.capabilities.map((c) => c.level))),
  // the home page's tool (src/text/text.js): its sample text and question, the slots it offers, and its program in each
  // language as an editor like an algorithm's, which the page redraws for the visitor's own question
  sample: () => esc(SAMPLE),
  question: () => esc(QUESTION),
  slots: () => SLOTS.map((n) => `<option value="${n}"${n === 256 ? " selected" : ""}>${n}</option>`).join(""),
  tryCode: () => editor(programs({ question: QUESTION, slots: 256 }), "Your text through fastwsp, in three languages", "ed"),
  // the agreement tool (src/text/agree.js): its sample, and its program, the same for any labels
  agreeSample: () => esc(agree.SAMPLE),
  agreeCode: () => editor(agree.programs(), "Two coders' agreement through fastwsp, in three languages", "ag"),
  Questions: (L) => cap(words(L.strata.length)),
  version: (L) => esc(L.version),
  // the laws of the library's second notebook (src/data/scaffold.json, read at the pinned tag), and its live example
  laws: () => String(JSON.parse(readFileSync(fileURLToPath(new URL("../src/data/scaffold.json", import.meta.url)), "utf8")).laws.length),
  liveExample: (L) => `<a href="${SITE.repo}/tree/v${esc(L.version)}/examples/live" rel="noopener">its live example</a>`,
  // the two notebooks: the library's first, at the pinned tag, whose checks the notebook page runs, and its second,
  // shown here as it was stored
  notebooks: (L) => `<p class="to-lab to-notebooks">fastwsp has two notebooks. <a href="${SITE.repo}/blob/v${esc(L.version)}/FASTWSP-NOTEBOOK.ipynb" rel="noopener">The first</a> states what each algorithm does and checks it: its checks run below. <a href="/notebook/scaffold/">The second, How fastwsp's mathematics rests on itself →</a> states how the algorithms rest on one another, each law with the test that holds it in the library's gate.</p>`,
  places: (L, PG) => PG.places.map((p) => {
    const c = L.capabilities.find((x) => x.code === p.codes[0]);
    return `<li class="acard place"><a href="/algorithms/${slug(c.code)}/">${tile(p.id)}<span class="acard-name">${esc(cap(p.name))}</span><span class="acard-who">${esc(p.who)}</span><span class="acard-text">${esc(p.lede)}</span></a></li>`;
  }).join(""),
  strata: (L) => L.strata.map((t) => `<li><a href="/algorithms/${t.name}/"><span class="st-name">${t.name}</span><span class="st-q">${esc(t.question)}</span><span class="st-n">${L.capabilities.filter((c) => c.stratum === t.name).length}</span></a></li>`).join(""),
  // the score in brief: each band's share of the algorithms, and the mean
  wspds: (L) => {
    const C = L.capabilities, n = C.length, mean = Math.round((C.reduce((a, c) => a + c.cds, 0) / n) * 10) / 10;
    return `<p class="wspds-mean"><b>${mean}</b> the mean of ${n} algorithms, out of 100</p><ul class="hbars">${L.bands.map((b) => { const k = C.filter((c) => c.band === b.name).length; return `<li><span class="hb-name"><span class="band"><i class="bd bd-${b.name.toLowerCase()}"></i>${b.name}</span></span><svg class="hb-bar" width="100%" height="14" role="img" aria-label="${b.name}: ${k} of ${n}"><rect class="bd-${b.name.toLowerCase()}" x="0" y="1" width="${Math.max(0.6, Math.round((k / n) * 1000) / 10)}%" height="12" rx="3"><title>${b.name}: ${k} of ${n}</title></rect></svg><span class="hb-n">${k}</span></li>`; }).join("")}</ul>`;
  },
  people: (L) => L.works.filter((w) => w.credited.length).sort((a, b) => a.year - b.year).map((w) => `<li><a href="/people/#${workId(w)}"><span class="yr">${w.year}</span> ${esc(w.people.length > 3 ? `${w.people[0].family} et al.` : w.people.map((p) => p.family).join(w.people.length > 2 ? ", " : " & "))}</a></li>`).join(""),
};

// How a run's algorithms stack (<!--stack:CODE CODE-->): those it calls, edged in colour, and all they rest on, a row a
// level, the highest at the top; a line from each down to what it rests on directly, the edges a longer path implies
// left out (as on each algorithm's page), drawn at right angles and ending in a dot where it lands. Laid out at build by
// src/site/stack-layout.js, which the map on each algorithm's page draws with too; the build checks what the drawing says
// against what the library declares, and stops if the two differ.
// `named` says what the edged boxes are to the page: those a run calls, by default, or those a notebook's laws name
export function stackMap(L, codes, { named = "called by this run", caption = "Edged in colour, what it calls; the rest, what those rest on, a row a level." } = {}) {
  const by = Object.fromEntries(L.capabilities.map((c) => [c.code, c]));
  for (const c of codes) if (!by[c]) throw new Error(`<!--stack:${codes.join(" ")}-->: the library has no ${c}`);
  const seen = [], go = (c) => { if (seen.includes(c)) return; seen.push(c); for (const r of by[c].rests_on || []) go(r); };
  codes.forEach(go);
  const reachOf = reacher(by);
  const edges = seen.flatMap((a) => direct(by, reachOf, a).map((b) => [a, b]));
  const s = scaffold(by, seen, edges);
  verify(by, seen, s);
  const m = markup(by, seen, s, { cls: (c) => `sm-node${codes.includes(c) ? " called" : ""}`, note: (c) => (codes.includes(c) ? named : "") });
  const floor = [...s.place.values()].some((p) => p.floor);
  return `<figure class="stack-map"><div class="sm-scroll"><svg class="sm-svg scaf${s.W > 520 ? " wide" : ""}" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}" role="group" aria-label="How these algorithms stack: ${esc(codes.join(", "))}, and what they rest on, level by level">${m.back}${m.boxes}</svg></div><figcaption>${caption} A line runs from each down to what it rests on directly and ends in a dot where it lands${floor ? "; a bar across the foot is one that three or more rest on" : ""}. Point at a box to light its paths. <a href="/algorithms/?order=level">Every algorithm by level</a>.</figcaption></figure>`;
}

// a page in the frame: <!--frame:head-->, <!--frame:head:bare-->, <!--frame:header:SECTION-->, <!--frame:footer-->,
// and <!--home:PART--> filled in (the home page's parts; count also in the lab's page). A part not known stops the build
export const frame = (html, L, PG) => html
  .replace("<!--frame:head:bare-->", headBare())
  .replace("<!--frame:head-->", head())
  .replace(/<!--frame:header:([a-z]*)-->/, (_, a) => header(a))
  .replace("<!--frame:footer-->", footer(L.version))
  .replace(/<!--home:([A-Za-z]+)-->/g, (_, k) => { if (!home[k]) throw new Error(`<!--home:${k}-->: no such part`); return home[k](L, PG); })
  // <!--live:NAME--> a live run (tools/live.mjs), set wherever it is shown, before its law, chips and map are set
  .replace(/<!--live:([a-z0-9]+)-->/g, (_, k) => { if (!LIVE[k]) throw new Error(`<!--live:${k}-->: no such run`); return `<div class="live-run" id="run-${k}">\n${LIVE[k].html}\n</div>`; })
  // <!--uses:CODE CODE--> the algorithms a run calls, each a link to how it stacks, with its level; a code the library
  // does not hold stops the build
  .replace(/<!--uses:([A-Z0-9 -]+)-->/g, (_, codes) => codes.trim().split(/\s+/).map((code) => {
    const c = L.capabilities.find((x) => x.code === code);
    if (!c) throw new Error(`<!--uses:${codes}-->: the library has no ${code}`);
    return `<a class="st plain" href="/algorithms/${slug(code)}/#stack">${esc(cap(c.name))} <small>level ${c.level}</small></a>`;
  }).join(""))
  .replace(/<!--stack:([A-Z0-9 -]+)-->/g, (_, codes) => stackMap(L, codes.trim().split(/\s+/)))
  // <!--tex:SOURCE--> a law set as maths (MathML, at build): what a run checks, written above it, each part between
  // \qquad set on its own so that a narrow screen takes them one under another
  .replace(/<!--tex:([\s\S]+?)-->/g, (_, src) => `<div class="tex live-tex">${src.split("\\qquad").map((part) => `<span class="live-part">${tex(part.trim())}</span>`).join("")}</div>`);
