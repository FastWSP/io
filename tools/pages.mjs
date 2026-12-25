#!/usr/bin/env node
// Writes the pages made from the library (src/data/library.json) before Vite builds the site: the index of the
// algorithms, a page for each stratum and for each algorithm, the people, the score (WSPDS) with its data for every
// release, the second notebook, the library's design (LLD, through tools/lld-pages.mjs), the licences, a 404, and for search engines and agents public/sitemap.xml and public/llms.txt. Each page gets the frame (head, header, footer) from vite.config.js
// through tools/site.mjs. The pages are not committed: `npm run build` writes them each time.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tex } from "./tex.mjs";
import { SITE, esc, slug, cap, md, plain, subs, named, personId, workId, firstName, crumbs, crumbsLd, meta, highlight, words, said, stackMap, creditLine, tenth } from "./site.mjs";
import { playgrounds } from "./playgrounds.mjs";
import { portraitOf } from "./portraits.mjs";
import { FIGURE, figureOf } from "./figures.mjs";
import { LIVE } from "./live.mjs";
import { notebook as notebookHtml } from "./ipynb.mjs";
import { chainsCurrent } from "./chains.mjs";
import { runs as runnable, docRuns } from "./run.mjs";
import { examples as docExamples } from "./docs.mjs";
import { lldPlan, lldPages } from "./lld-pages.mjs";
import { cardOf } from "./og.mjs";
import { scaffold, verify, markup, stackAround } from "../src/site/stack-layout.js";
import { PIECES } from "../src/notebook/tiling.js";
import { D as PLAY_D, WINDOWS as PLAY_WINDOWS, KS as PLAY_KS, DEFAULTS as PLAY_DEFAULTS } from "../src/play/lights.js";
import { MOST as PLAY_MOST } from "../src/play/store.js";
import { SHOWN as PLAY_SHOWN, RULES as PLAY_RULE_FILES, read as playRead } from "../src/play/words.js";
import * as find from "../src/play/find.js";
import { TOPICS as FIND_TOPICS, marksOf as findMarks } from "../src/play/topics.js";
import { termsHtml, rankedHtml, textHtml, answerHtml } from "../src/play/find-view.js";
import * as guess from "../src/play/guess.js";
import * as turns from "../src/play/turns.js";
import * as turnsView from "../src/play/turns-view.js";
import * as weigh from "../src/play/weigh.js";
import * as weighView from "../src/play/weigh-view.js";
import * as learn from "../src/play/learn.js";
import * as learnView from "../src/play/learn-view.js";
import * as write7 from "../src/play/rules.js";
import * as writeView from "../src/play/rules-view.js";
import * as squeeze from "../src/play/squeeze.js";
import * as squeezeView from "../src/play/squeeze-view.js";
import * as stops from "../src/play/stops.js";
import * as stopsView from "../src/play/stops-view.js";
import { NAME as STOPS_NAME, TEXT as STOPS_TEXT, KEY as STOPS_KEY } from "../src/play/stops-text.js";
import { askedHtml as guessAsked, textHtml as guessText, boardHtml as guessBoard, boardSize as guessBoardSize, boardSays as guessBoardSays, gameRowsHtml as guessRows, answerHtml as guessAnswer, leftSays as guessLeft } from "../src/play/guess-view.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const L = JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8"));
const PG = playgrounds();
const api = await import("@fastwsp/fastwsp");
const V = L.version;
// fastwsp's second notebook, read at the pinned tag (tools/scaffold.mjs): how the capabilities rest on one another,
// in laws, each naming the test that holds it in the library's gate
const SC = JSON.parse(readFileSync(join(root, "src/data/scaffold.json"), "utf8"));
if (SC.version !== V) throw new Error(`src/data/scaffold.json is of ${SC.version}, the library data of ${V}: run npm run scaffold`);
const SC_TITLE = "How fastwsp's mathematics rests on itself";
// fastwsp's design (FASTWSP-SPEC-LLD.md), read at the pinned tag (tools/lld.mjs): where each of its sections is drawn
// here, at /lld/, and which sections design and name each algorithm
const LP = lldPlan({ root, L, V });
const lawsOf = (code) => SC.laws.filter((l) => l.codes.includes(code));
const NB = `${SITE.repo}/blob/v${V}/FASTWSP-NOTEBOOK.ipynb`;
const COLAB = `https://colab.research.google.com/github/FastWSP/fastwsp/blob/v${V}/FASTWSP-NOTEBOOK.ipynb`;
const caps = L.capabilities;
const byCode = Object.fromEntries(caps.map((c) => [c.code, c]));
// the rules that light each algorithm's chain on a map, one a code: written by tools/chains.mjs, or the build stops
if (!chainsCurrent()) throw new Error("the chains in src/site/site.css are not the library's: run npm run chains");
const stratum = Object.fromEntries(L.strata.map((t) => [t.name, t]));
const MEANS = {   // what each band means (the library's design, §4.2), and each part's levels (§4.1)
  Law: "exact, cheap and general: a failure is a bug", Proof: "exact or certified, but costlier or narrower", Bound: "guaranteed within a declared error or class",
  Trial: "judged across seeds and repeats", Frontier: "an interface: the content belongs to whoever plugs in",
};
// each part: its name, what it asks, its levels in a phrase, and in a word or two (the score's box)
const PART = {
  g: ["Guarantee", "what its output promises", { exact: "exact", certified: "certified", bounded: "bounded", seeded: "seeded", open: "open" }, { exact: "exact", certified: "certified", bounded: "bounded", seeded: "seeded", open: "open" }],
  k: ["Check", "how a second party confirms one output", { independent: "an independent check", exhaustive: "exhaustive", statistical: "statistical", unchecked: "no check" }, { independent: "independent check", exhaustive: "exhaustive", statistical: "statistical", unchecked: "no check" }],
  c: ["Cost", "its cost law", { linear: "linear", polynomial: "polynomial", exponential: "exponential in one small parameter", open: "no cost law" }, { linear: "linear", polynomial: "polynomial", exponential: "exponential", open: "no cost law" }],
  s: ["Scope", "what it covers", { core: "every feed-forward network", subclass: "a declared subclass", family: "one construction family", convention: "one convention" }, { core: "every network", subclass: "a subclass", family: "one family", convention: "one convention" }],
};
const MAX = { g: 40, k: 25, c: 20, s: 15 };
const KEYS = ["g", "k", "c", "s"];

// ---------------------------------------------------------------- WSPDS, the Weight-Space Programming Determinism Score
// as fastwsp publishes it at each release (tools/wspds.mjs). At the pinned release the published index must be the
// registry's own, number for number, or nothing is built: the site never shows a score the library does not give.
const W = JSON.parse(readFileSync(join(root, "src/data/wspds.json"), "utf8"));
const REL = W.releases.find((r) => r.version === V);
if (W.version !== V || !REL) throw new Error(`src/data/wspds.json is for fastwsp ${W.version}, the pin is ${V}: run npm run wspds`);
for (const c of caps) {
  const s = REL.scores.find((x) => x.code === c.code);
  if (!s || KEYS.some((k) => s[k] !== c[k].points) || s.score !== c.cds || s.band !== c.band) throw new Error(`WSPDS: ${c.code} in the published index differs from the registry`);
  if (c.g.points + c.k.points + c.c.points + c.s.points !== c.cds) throw new Error(`WSPDS: ${c.code}'s parts do not add up to its score`);
}
if (REL.scores.length !== caps.length) throw new Error("WSPDS: the published index and the registry list different algorithms");
const METHOD = W.methods[W.methods.length - 1];                    // { n, fingerprint, since }
const partOf = (k) => W.method.parts.find((p) => p.key === k);
const levelOf = (c, k) => partOf(k).rows.find((r) => r.points === c[k].points);
const bandOf = (name) => W.method.bands.find((b) => b.band === name);
const CSV_HEAD = "code,name,stratum,module,class,G,K,C,S,WSPDS,band,url";   // the columns of every release's CSV, never changed
const csvOf = (v) => `/wspds/wspds-${v}.csv`;
const TESTED = { Law: "an equality", Proof: "an equality", Bound: "a declared error", Trial: "a spread across seeds", Frontier: "a protocol" };   // the design, §4.3
const mean = (list) => tenth(list.reduce((a, c) => a + c.cds, 0) / list.length);
// since which release an algorithm has had the score it has now, part for part
const sinceOf = (c) => {
  let v = V;
  for (const r of [...W.releases].reverse()) { const s = r.scores.find((x) => x.code === c.code); if (!s || KEYS.some((k) => s[k] !== c[k].points)) break; v = r.version; }
  return v;
};
// why an algorithm has each part of its score: the reason the second scoring gave for it from the code, word for word
// as the index at the tag carries it (the design's §4.5); the value that scoring gave, where it is not the published
// one; and how the difference was settled, wherever the first, the second and the published score do not all agree
const SECOND = W.second || {};
const G_POINTS = Object.fromEntries(partOf("g").rows.map((r) => [r.letter, r.points]));
const scoredBy = (x, who, k) => (k === "g" ? G_POINTS[x[who].class] : x[who][k]);
for (const c of caps) {
  const x = SECOND[c.code];
  if (!x || KEYS.some((k) => !x.why[k])) throw new Error(`${c.code} has no second scoring in src/data/wspds.json: npm run wspds`);
  for (const k of KEYS) if ((scoredBy(x, "first", k) === scoredBy(x, "second", k) && scoredBy(x, "second", k) === c[k].points) === !!x.settled[k]) throw new Error(`${c.code}: ${k.toUpperCase()} was scored ${scoredBy(x, "first", k)}, then ${scoredBy(x, "second", k)}, and is ${c[k].points}, which does not fit its ruling, "${x.settled[k]}"`);
}
const whyOf = (c, k) => {
  const x = SECOND[c.code], first = scoredBy(x, "first", k), second = scoredBy(x, "second", k), now = c[k].points, ruling = x.settled[k];
  return `<span class="sp-why"><b>${second === now ? "The second scoring's reason." : `The second scoring gave ${second}.`}</b> ${esc(x.why[k])}</span>${ruling ? `<span class="sp-why sp-set"><b>${first === now ? "" : `The first scoring gave ${first}. `}Settled:</b> ${esc(ruling)}</span>` : ""}`;
};
const SECOND_AT = "/lld/4/#45-the-second-scoring";
// a second scoring the library's index marks exposed was not blind to the first. The design's paragraph on what each
// scorer could see besides (§4.5) names, in one clause, those whose scorers had been shown the first scores; the others
// marked could see something of how the first read them. Only that clause is read, and a code the paragraph names
// anywhere else stops the build: this site would not know what to say of it
const SEC45 = LP.D.text.slice(LP.D.text.indexOf("### 4.5 "), LP.D.text.indexOf("\n## 5. "));
const BESIDES = (SEC45.match(/\*\*What it could see besides\.\*\*([^\n]*)/) || [])[1] || "";
const CODE = LP.CODES.source.replace(/^\\b|\\b$/g, "");
const CLAUSE = BESIDES.match(new RegExp(`so (?:are|is) ((?:${CODE}(?:, and |, | and ))*${CODE}), whose second scorers? had been shown the first scores`));
const SHOWN_FIRST = new Set(CLAUSE ? CLAUSE[1].match(LP.CODES) : []);
if (!BESIDES.includes("marked `exposed`") || (BESIDES.includes("had been shown the first scores") && !SHOWN_FIRST.size)) throw new Error("the design's §4.5 no longer says in the words this site reads which second scorings could see the first: read it again");
for (const code of BESIDES.match(LP.CODES) || []) if (!SHOWN_FIRST.has(code)) throw new Error(`the design's §4.5 names ${code} beside those whose second scorers had been shown the first scores: read it again`);
for (const code of SHOWN_FIRST) if (!SECOND[code]?.exposed) throw new Error(`the design says ${code}'s second scorer had been shown the first scores, and the library's index does not mark it exposed`);
// in which release each algorithm arrived: the first whose published index holds its code (the record on /wspds/ has a
// row for each, with what it added). The record is the library's own index at each tag, so an algorithm of the pinned
// release that no release's index holds means src/data/wspds.json is of another pin
const ARRIVED = {};
for (const r of W.releases) for (const s of r.scores) ARRIVED[s.code] ??= r.version;
for (const c of caps) if (!ARRIVED[c.code]) throw new Error(`${c.code} is in no release's published index: npm run wspds`);
const arrivedIn = (v) => caps.filter((c) => ARRIVED[c.code] === v).map((c) => c.code);
const releaseId = (v) => `fastwsp-${v}`;   // a release's row in the record
const BROUGHT = [...W.releases].reverse().filter((r) => arrivedIn(r.version).length);   // the releases an algorithm arrived in, the newest first
const groupOf = (v) => `/algorithms/?order=release#release-${v}`;   // a release's group on the index, ordered by release
// the record says what each release added to the index before it, and the index groups each algorithm under the release
// it arrived in: the two are the same lists while no code has ever left the index, and each leads to the other
for (const r of W.releases) {
  const came = arrivedIn(r.version), added = r.changes ? r.changes.added : r.scores.map((s) => s.code);
  if (came.length !== added.length || came.some((x) => !added.includes(x))) throw new Error(`fastwsp ${r.version}: its index added ${added.length} codes and ${came.length} of today's arrived in it`);
}
// all an algorithm rests on, directly and through others, down to level 0
const belowOf = (code, seen = new Set()) => { for (const b of byCode[code].rests_on) if (!seen.has(b)) { seen.add(b); belowOf(b, seen); } return [...seen]; };
// a level as the design words it; its name first, unless the design's own words already start with it
const levelText = (k, word, lv) => {
  const name = PART[k][2][word] || word;
  if (!lv) return `<strong>${esc(cap(name))}.</strong>`;
  if (/^\*\*/.test(lv.meaning) || lv.meaning.toLowerCase().startsWith(name.toLowerCase())) return md(lv.meaning, { inline: true });
  return `<strong>${esc(cap(name))}${lv.letter ? ` (${lv.letter})` : ""}.</strong> ${md(lv.meaning, { inline: true })}`;
};
// a band's tag: beside a score, the clock filled to it (as in the list of algorithms); a band alone (its legend, its
// bar) keeps the swatch, since there is no score to fill
const bandTag = (name, p = null) => `<span class="band">${p === null ? `<i class="bd bd-${name.toLowerCase()}"></i>` : pie(p)}${esc(name)}</span>`;
// the four parts as one bar of 100: a slot as wide as each part can score, filled as far as this algorithm scores
const SLOT = { g: 0, k: 40, c: 65, s: 85 };
const wspdsBar = (c) => `<svg class="wb-bar" width="100%" height="12" role="img" aria-label="${KEYS.map((k) => `${k.toUpperCase()} ${c[k].points} of ${MAX[k]}`).join(", ")}">${KEYS.map((k) => `<rect class="slot" x="${SLOT[k]}%" y="0" width="${MAX[k] - 0.8}%" height="12" rx="3"/>${c[k].points ? `<rect class="wb-fill bd-${c.band.toLowerCase()}" x="${SLOT[k]}%" y="0" width="${Math.max(0.8, c[k].points - 0.8)}%" height="12" rx="3"><title>${PART[k][0]} ${c[k].points} of ${MAX[k]}: ${PART[k][2][c[k].word] || c[k].word}</title></rect>` : ""}`).join("")}</svg>`;
// the score's box: the same on every algorithm's page and wherever an algorithm is shown with its score
const wspdsBox = (c, { how = true } = {}) => `<aside class="wspds" aria-label="WSPDS ${c.cds} of 100, ${esc(c.band)}">
    <p class="wb-top"><a href="/wspds/">WSPDS</a><span>method ${METHOD.n} · fastwsp ${esc(V)}</span></p>
    <p class="wb-score"><b>${c.cds}</b><span class="of">/ 100</span>${bandTag(c.band, c.cds)}</p>
    ${wspdsBar(c)}
    <ul class="wb-parts">${KEYS.map((k) => `<li><span class="wb-l" title="${esc(cap(partOf(k).name))}">${k.toUpperCase()}</span><span class="wb-n">${c[k].points}<small>/${MAX[k]}</small></span><span class="wb-w">${esc(PART[k][3][c[k].word] || c[k].word)}</span></li>`).join("")}</ul>
    <p class="wb-sum">${KEYS.map((k) => c[k].points).join(" + ")} = <b>${c.cds}</b></p>
    ${how ? `<a class="wb-how" href="/wspds/#method">How it is calculated</a>` : ""}
  </aside>`;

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
// what a search result and a link preview say of an algorithm's page: what it does, in the library's words, the
// published method it computes where its name does not already say it, and how (as published, or with a departure,
// as the page and llms.txt say), and what the page holds for working with it (its title names the people and years it
// rests on)
const WITH = " Its maths, how it is built, and its code in Python, Rust and JavaScript.";
const seo = (c) => {
  const s = plain(lede(c)).replace(/\s*\((?:NB|see) [^)]*\)/g, "");
  const one = s.length > 150 ? `${s.slice(0, 147).replace(/[\s,;:]+\S*$/, "")}…` : s;
  const said = `${one} ${name(c)}`.toLowerCase();
  const how = c.relation === "extended" ? ", with a departure" : ", as published";
  const m = c.method && !said.includes(c.method.replace(/^the /, "").toLowerCase()) ? ` It computes ${c.method}${how}.` : "";
  return `${one}${(one + m + WITH).length <= 240 ? m : ""}${WITH}`;
};
// the published method it computes and how fastwsp's relates to it, in the registry's words since 0.4.0 (the design's §7.4)
const RELATIONS = { "as published": "as published", extended: "extended", own: "fastwsp's own" };
for (const c of L.capabilities) {
  if (!(c.relation in RELATIONS)) throw new Error(`${c.code}: a relation this site does not know: "${c.relation}"`);
  if (!c.method !== (c.relation === "own")) throw new Error(`${c.code}: ${c.relation}, with ${c.method ? `the method "${c.method}"` : "no method"}`);
  if (!c.departure !== (c.relation !== "extended")) throw new Error(`${c.code}: ${c.relation}, with ${c.departure ? "a departure" : "no departure"}`);
}
const METHODS = LP.at.get("74-published-methods");
// a credited work is named here, with its people, year and venue, and never linked out (the user, 2026-12-20: "let
// people operate within our site instead of passing the links out"): its title is plain text, and a link in its note
// keeps its words and loses its address, the address's own parentheses included (a DOI may hold them)
const unlinked = (note) => {
  let out = "", i = 0;
  while (i < note.length) {
    const open = note.indexOf("[", i), close = open < 0 ? -1 : note.indexOf("](", open);
    if (open < 0 || close < 0 || !/^https?:\/\//.test(note.slice(close + 2))) { out += note.slice(i); break; }
    let j = close + 2, depth = 1;
    while (j < note.length && depth) { depth += (note[j] === "(") - (note[j] === ")"); j++; }
    out += note.slice(i, open) + note.slice(open + 1, close);
    i = j;
  }
  return out;
};
// where the design says what one of fastwsp's own methods was written from, its page says it in the design's words,
// each quote held here to the design word for word, and not that it came from the notebook (§6.42: the nesting's
// definition was read in a general reference whose origin the design did not trace)
const quoted = (s) => { if (!LP.D.text.includes(s)) throw new Error(`the design does not say, word for word: "${s}"`); return `“${esc(s)}”`; };
const WRITTEN_FROM = {
  "SPAN-NEST": () => `Its definition is one the design names: ${quoted("A family of sets in which any two are disjoint or one inside the other is called laminar; the definition was read in a general reference and its origin was not traced.")} The method ${quoted("was written here from that definition, with its proof; it is a sort and a stack, common means for which no work was read")} (<a href="${LP.section("6.42")}">§6.42 of the design</a>).`,
};
for (const code of Object.keys(WRITTEN_FROM)) if (!L.capabilities.some((c) => c.code === code && c.relation === "own" && !c.credit)) throw new Error(`${code} is not one of fastwsp's own with no credit`);
const workTitle = (w) => `<p class="credit-title">${esc(w.title)}</p>`;
// a note that points to another entry of the attributions ("below", "above") keeps its words, and the words that name
// that entry lead to it wherever the note is drawn, since a page of one person or one algorithm may not hold it: to the
// timeline, where the works stand in order of their years as the attributions list them, or, for the code the
// attributions list apart and this site does not show, to the attributions themselves at the tag
const workBy = (family, year) => { const w = L.works.filter((x) => x.year === year && x.people[0]?.family === family); if (w.length !== 1) throw new Error(`${w.length} works of ${family} ${year}`); return w[0]; };
const POINTERS = [
  ["the entry for RFC 3629", " below", () => `/people/#${workId(workBy("Yergeau", 2003))}`],
  ["Dunning's (1993)", ", credited above", () => `/people/#${workId(workBy("Dunning", 1993))}`],
  ["its code", " (above)", () => `${SITE.repo}/blob/v${V}/ATTRIBUTIONS.md#code--repositories`],
  ["his paper of 1965", " (Theorem 1, pp. 12–13), which has been read for what it states (above)", () => `/people/#${workId(workBy("Edmonds", 1965))}`],
];
for (const [words, then] of POINTERS) if (!L.works.some((w) => (w.note || "").includes(words + then))) throw new Error(`no note says "${words + then}" now`);
const pointed = (h) => POINTERS.reduce((s, [words, then, to]) => s.split(esc(words + then)).join(`<a href="${esc(to())}"${/^https?:/.test(to()) ? ' rel="noopener"' : ""}>${esc(words)}</a>${esc(then)}`), h);
const workNote = (w) => (w.note ? `<p class="credit-note">${subs(pointed(md(unlinked(w.note), { inline: true })))}</p>` : "");
const relationLine = (c) => {
  const pub = `a <a href="${METHODS}">published method</a>, <b>${esc(c.method)}</b>`;
  if (c.relation === "as published") return `It computes ${pub}, as its source publishes it.`;
  if (c.relation === "extended") return `It computes ${pub}, with a departure: ${esc(c.departure.replace(/\.$/, ""))}.`;
  return c.works.length ? `It computes no <a href="${METHODS}">published method</a>: it is fastwsp's own, and its credit names the practice, figure or fact it rests on.` : "";
};
// how the algorithms stack, as the library's design gives it (§5.9): what each rests on (its law cites theirs, Parnas's
// "uses"), carries (holds or passes on their values without relying on their laws) and is checked by, and the level
// it stands at (tools/library.mjs). The tree is rests-on less every edge a longer path implies, the transitive
// reduction (Aho, Garey and Ullman, 1972), as the design's table draws it: "rests on" is the tree, "through" the rest
const STACK = LP.at.get("59-how-the-capabilities-rest-on-one-another");
const STACK_WORKS = "/people/#the-methods-the-index-s-structure-rests-on";
const LEVELS = 1 + Math.max(...caps.map((c) => c.level));
const reachMemo = new Map();
const reachOf = (code) => {
  if (!reachMemo.has(code)) reachMemo.set(code, new Set(byCode[code].rests_on.flatMap((r) => [r, ...reachOf(r)])));
  return reachMemo.get(code);
};
const treeOf = (c) => c.rests_on.filter((b) => !c.rests_on.some((o) => o !== b && reachOf(o).has(b)));
const stackOf = (c) => {
  const under = treeOf(c), through = c.rests_on.filter((x) => !under.includes(x));
  const over = caps.filter((x) => treeOf(x).includes(c.code)).map((x) => x.code);
  return { under, through, over, by: caps.filter((x) => x.rests_on.includes(c.code)).map((x) => x.code), checks: caps.filter((x) => x.checked_by.includes(c.code)).map((x) => x.code) };
};
const levelLine = (k) => (k ? `rests on level ${k - 1} and nothing higher` : "rests on nothing");
const levelCount = (k) => { const n = caps.filter((c) => c.level === k).length; return `${cap(words(n))} algorithm${n === 1 ? "" : "s"}, ${n === 1 ? "resting" : "each resting"} ${k ? `on level ${k - 1} and nothing higher` : "on nothing"}`; };
const ST_SAYS = { under: "it rests on this directly", through: "through another", over: "rests on it directly" };
const stChip = (code, kind) => `<a class="st ${kind}" href="/algorithms/${slug(code)}/#stack"${ST_SAYS[kind] ? ` title="${ST_SAYS[kind]}"` : ""}>${esc(name(byCode[code]))}</a>`;
const stChips = (codes, kind) => codes.map((x) => stChip(x, kind)).join("");
// the map of how it stacks, to move through (src/site/stack-explore.js redraws it and moves it): drawn here first, so
// it is there before the script runs, and without it; its boxes link to their algorithms' pages
const SX = stackAround(byCode);
// what the map shows, said under it; src/site/stack-explore.js says it again as the map moves
const sxSay = (floor) => `This one, edged in colour; under it all it rests on, over it, dashed, those resting on it directly. A line runs from each down to what it rests on directly and ends in a dot where it lands${floor ? "; a bar across the foot is one that three or more rest on" : ""}. Point at a box to light its paths; choose one to move the map onto it.`;
const stackExplorer = (c) => {
  const v = SX.around(c.code), s = scaffold(byCode, v.all, v.edges), H = s.H;
  verify(byCode, v.all, s);
  const m = markup(byCode, v.all, s, { cls: (x) => (x === c.code ? "self" : v.over.includes(x) ? "over" : "under") });
  return `<figure class="sx" data-code="${c.code}">
      <p class="sx-bar" hidden>In the middle now: <b class="sx-at"></b> <a class="sx-open" href="/algorithms/${slug(c.code)}/#stack">Open its page</a> <button type="button" class="linkish sx-home">Back to ${c.code}</button></p>
      <div class="sm-scroll"><svg class="sm-svg sx-svg scaf${s.W > 520 ? " wide" : ""}" viewBox="0 0 ${s.W} ${H}" width="${s.W}" height="${H}" role="group" aria-label="How ${c.code} stacks: what it rests on below it, what rests on it directly above"><g class="sx-back">${m.back}</g>${m.boxes}</svg></div>
      <p class="sx-more"${v.more ? "" : " hidden"}>${v.more ? `And ${v.more} more rest on it directly: every one is in the list below.` : ""}</p>
      <figcaption class="sx-say" aria-live="polite">${sxSay([...s.place.values()].some((p) => p.floor))}</figcaption>
    </figure>`;
};
// since when the library has it, and every layer under it by the release that layer arrived in, the earliest first:
// the stack as it stands now, read as it was laid. An algorithm may rest today on one that arrived after it. A version
// that is not the pin is written after "since", as a score's is: a test holds every other version on the site to the pin
const arrivedRow = (c, s) => {
  const v = ARRIVED[c.code], below = belowOf(c.code);
  const said = `<span class="st-in"><a href="/wspds/#${releaseId(v)}">since fastwsp ${esc(v)}</a>${v === W.releases[0].version ? ", the first release published" : ""}</span>`;
  if (!below.length) return said;
  const laid = W.releases.map((r) => [r.version, [c.code, ...below].filter((x) => ARRIVED[x] === r.version).sort((a, b) => caps.indexOf(byCode[a]) - caps.indexOf(byCode[b]))]).filter(([, xs]) => xs.length);
  return `${said}<span class="st-why">all it rests on, down to level 0, by the release each arrived in</span><ol class="st-laid">${laid.map(([r, xs]) => `<li><a class="st-v" href="/wspds/#${releaseId(r)}">${esc(r)}</a><span class="st-chips">${xs.map((x) => (x === c.code ? `<span class="st self">this one</span>` : stChip(x, s.under.includes(x) ? "under" : "through"))).join("")}</span></li>`).join("")}</ol>`;
};
const stackSection = (c) => {
  const s = stackOf(c), here = { [c.code]: "self" };
  for (const x of s.through) here[x] = "through";
  for (const x of s.under) here[x] = "under";
  for (const x of s.over) here[x] = "over";
  const at = Object.keys(here).map((x) => byCode[x].level), lo = Math.min(...at), hi = Math.max(...at);
  const rows = [];
  for (let k = hi; k >= lo; k--) {
    const mine = Object.keys(here).filter((x) => byCode[x].level === k).sort((a, b) => caps.indexOf(byCode[a]) - caps.indexOf(byCode[b]));
    rows.push(`<li class="st-row${k === c.level ? " here" : ""}"><a class="st-l" href="/algorithms/?order=level#level-${k}" title="Level ${k}: ${levelLine(k)}">${k}</a><span class="st-chips">${mine.map((x) => (x === c.code ? `<span class="st self" aria-current="page">${esc(name(c))}</span>` : stChip(x, here[x]))).join("") || `<span class="st-none">none</span>`}</span></li>`);
  }
  const n = c.rests_on.length, alone = !n && !s.by.length;
  const lede = alone
    ? `Its law cites no other algorithm's, and no other's law cites its own: it stands alone, at level 0.`
    : `${n ? `Its law cites the law${n === 1 ? "" : "s"} of ${n === 1 ? "one other algorithm" : `${words(n)} others`}, so a wrong one could make it wrong. That puts it at level ${c.level}, one above the highest it rests on.` : "It rests on no other algorithm, so it stands at level 0."} ${s.by.length ? `${s.by.length === 1 ? "One algorithm rests" : `${cap(words(s.by.length))} algorithms rest`} on it in turn${s.over.length < s.by.length ? `, ${words(s.over.length)} of them directly` : ""}.` : "No algorithm rests on it."}`;
  const rel = [
    s.under.length && ["Rests on", `${stChips(s.under, "under")}${s.through.length ? `<span class="st-and">and through ${s.under.length === 1 ? "it" : "them"}</span>${stChips(s.through, "through")}` : ""}`],
    c.carries.length && ["Carries", `${stChips(c.carries, "plain")}<span class="st-why">holds or passes on their values, without relying on their laws</span>`],
    c.checked_by.length && ["Checked by", `${stChips(c.checked_by, "plain")}<span class="st-why">a second party confirms its output by running ${c.checked_by.length === 1 ? "it" : "them"}</span>`],
    s.checks.length && ["Checks", stChips(s.checks, "plain")],
    ["In the library", arrivedRow(c, s)],
    s.by.length > s.over.length && ["Rested on by", `<details class="st-more"><summary>${s.by.length} algorithms: ${words(s.over.length)} directly, drawn above, and ${words(s.by.length - s.over.length)} through ${s.over.length === 1 ? "it" : "them"}</summary>${stChips(s.over, "over")}${stChips(s.by.filter((x) => !s.over.includes(x)), "through")}</details>`],
  ].filter(Boolean);
  return `<section id="stack" class="sec" aria-labelledby="stack-h">
    <h2 id="stack-h">How it stacks <span class="sub">level ${c.level} of ${LEVELS}, 0 to ${LEVELS - 1}</span></h2>
    <p>${lede}</p>
    ${alone ? "" : `${stackExplorer(c)}
    <details class="st-list"><summary>The same levels, as a list</summary><ol class="stack" aria-label="The levels around it, the highest first">${rows.join("")}</ol>
    <p class="st-key" aria-hidden="true">${s.over.length ? `<span class="st over">rests on it</span>` : ""}<span class="st self">this one</span>${s.under.length ? `<span class="st under">it rests on</span>` : ""}${s.through.length ? `<span class="st through">and through them</span>` : ""}</p></details>`}
    ${rel.length ? `<dl class="stack-rel">${rel.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
    <p class="note">The library declares what each algorithm rests on, carries and is checked by, and keeps the three apart, each held by a test: <a href="${STACK}">§5.9 of its design</a>. The levels, and the tree drawn here, which leaves out each edge a longer path implies, come from <a href="${STACK_WORKS}">the methods its structure rests on</a>. <a href="/algorithms/?order=level#level-${c.level}">All ${caps.length} algorithms by level</a>, or <a href="${STACK_ALL}#${slug(c.code)}">where it stands on the map of all ${caps.length}</a>.</p>
  </section>`;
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
const anchorText = (a) => a.split(", ").map((x) => x.replace(/^ext (.*)$/, "an extension of §$1").replace(/^(\d[\d.]*)$/, "§$1").replace(/^P(\d)$/, "problem P$1")).join(", ");
const chapterOf = (a) => { const m = a.match(/(?:^|\s)(\d+)(?:\.|$|,)/); return m ? +m[1] : null; };

// ---------------------------------------------------------------- an algorithm's rule, typeset
// src/data/formulas.json: each line in TeX, rendered to MathML here (tools/tex.mjs, as the docs' own formulas are), so a
// page carries the mathematics itself and no script or style draws it; and beside it the documentation's own words,
// which must be the documentation's, word for word
const F = JSON.parse(readFileSync(join(root, "src/data/formulas.json"), "utf8")).formulas;
const flat = (s) => s.replace(/\s+/g, " ");
const mathml = (src) => {
  const h = tex(src);
  if (/<mtext>\\/.test(h)) throw new Error(`${src}: tools/tex.mjs does not read ${h.match(/<mtext>(\\[^<]*)/)[1]}`);
  return h;
};
for (const [code, f] of Object.entries(F)) {
  const c = byCode[code];
  if (!c) throw new Error(`src/data/formulas.json has ${code}, which fastwsp ${V} does not`);
  // the algorithm's own items, and its module's page, which sets out the method they share: both the pinned release's words
  const docs = flat([...c.docs.map((d) => d.doc || ""), (L.modules[c.module] || {}).doc || ""].join("\n\n"));
  for (const s of f.says) if (!docs.includes(flat(s))) throw new Error(`${code}: the documentation no longer says "${s.slice(0, 60)}"`);
}
const formulaOf = (c) => { const f = F[c.code]; return f ? `<figure class="formula-box" aria-labelledby="formula-${slug(c.code)}">
      <div class="f-math">${f.math.map((m) => `<div class="f-line"><div class="f-m">${mathml(m.tex)}</div><span class="f-is">${subs(esc(m.is))}</span></div>`).join("")}</div>
      <div class="f-plain"><p class="f-k">As the library's documentation writes it</p>${f.says.map((s) => (s.startsWith("```") ? `<pre class="f-pre"><code>${esc(s.replace(/^```[a-z]*\n|\n?```$/g, ""))}</code></pre>` : `<p>${md(s, { inline: true })}</p>`)).join("")}</div>
      <figcaption id="formula-${slug(c.code)}">The rule, typeset: read from the documentation and the library's source.</figcaption>
    </figure>` : ""; };

// ---------------------------------------------------------------- a figure beside a credited work
// src/data/figures.json: a picture from Wikimedia Commons that shows a work's own idea, drawn by tools/figures.mjs, shown
// beside the work on the page of each algorithm credited with it, with its author, licence and source
const FIG = JSON.parse(readFileSync(join(root, "src/data/figures.json"), "utf8")).figures;
const FIG_DRAWN = JSON.parse(readFileSync(join(root, "src/data/figures.drawn.json"), "utf8")).figures;
const figureByWork = new Map();
for (const [key, f] of Object.entries(FIG)) {
  const w = L.works.find((x) => x.title === f.work);
  if (!w || !w.credited.length) throw new Error(`src/data/figures.json: ${key} is for "${f.work}", which no algorithm is credited with`);
  if (figureByWork.has(w)) throw new Error(`src/data/figures.json: "${f.work}" has two figures`);
  if (!FIG_DRAWN[key] || FIG_DRAWN[key].file !== f.file) throw new Error(`${key} is not drawn from ${f.file}: npm run figures`);
  figureByWork.set(w, { key, ...f });
}
// the picture floats beside the work's credit, and its caption and credit close the credit's text as a line of its own,
// so the words run as tall as the picture rather than a narrow caption under it standing taller than the words
const figureImg = (w) => { const f = figureByWork.get(w); return f ? `<a class="work-fig" href="${esc(f.page)}" rel="noopener"><img src="${figureOf(f.key)}" width="${FIGURE.w / 2}" height="${FIGURE.h / 2}" alt="${esc(f.caption)}" loading="lazy" decoding="async"></a>` : ""; };
const figureCap = (w) => { const f = figureByWork.get(w); return f ? `<p class="fig-cap"><span class="fig-k">Pictured</span> ${esc(f.caption)}. <span class="fig-credit">${esc(f.author)}, ${f.licenseUrl ? `<a href="${esc(f.licenseUrl)}" rel="noopener license">${esc(f.license)}</a>` : esc(f.license)}, via <a href="${esc(f.page)}" rel="noopener">Wikimedia Commons</a></span></p>` : ""; };
// the names a work credits, each linked to the person's page
const namedLinks = (people) => { const n = people.map((p) => `<a href="/people/${PEOPLE[personId(p)].slug}/">${esc(`${p.given} ${p.family}`)}</a>`); return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} &amp; ${n[n.length - 1]}`; };

// ---------------------------------------------------------------- the page around a body
const page = ({ path, title, description, type, ld = [], trail, section, body, bodyClass = "", scripts = [] }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta({ title, description, path, type, image: cardOf(section), ld: trail ? [...ld, crumbsLd(trail)] : ld })}
<!--frame:head-->
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
<!--frame:header:${section}-->
${trail ? crumbs(trail) : ""}
<main id="main">
${body}
</main>
<!--frame:footer-->
${scripts.map((src) => `<script type="module" src="${src}"></script>`).join("\n")}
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
  return worksOf(c).map((w) => `<a class="who" href="/people/#${workId(w)}">${esc(w.people.length ? named(w.people.length > 4 ? [w.people[0]] : w.people) : w.org)}${w.people.length > 4 ? " et al." : ""}</a> <span class="yr">${w.year}</span>`).join(big ? '<span class="sep">·</span>' : "; ");
};
const badge = (c) => `<span class="band" title="WSPDS ${c.cds} of 100 · ${esc(c.band)}: ${esc(MEANS[c.band])}">${pie(c.cds)}${esc(c.band)} <b>${c.cds}</b></span>`;
const PLAYMARK = { place: "a place of its own", scene: "a scene in the lab", tool: "a tool on the bench" };

// its example, in three languages: a program each, read from examples/ and run by tools/examples.mjs, with what it printed
const EX = join(root, "examples");
const LANGS = [["python", "Python", (s) => join(EX, "python", `${s}.py`), "py"], ["javascript", "JavaScript", (s) => join(EX, "js", `${s}.mjs`), "js"], ["rust", "Rust", (s) => join(EX, "rust", "examples", `${s.replace(/-/g, "_")}.rs`), "rs"]];
const exampleOf = (c) => Object.fromEntries(LANGS.map(([id, , file, short]) => {
  const f = file(slug(c.code)), o = join(EX, "out", `${slug(c.code)}.${short}.txt`);
  return [id, existsSync(f) ? { code: readFileSync(f, "utf8").replace(/\s+$/, ""), out: existsSync(o) ? readFileSync(o, "utf8").replace(/\s+$/, "") : null } : null];
}));
// the library's own examples of a capability, each one its docs give under "# Example", the capability's own first and
// then one for each other entry that gives one: the Rust as the docs give it, and Python and JavaScript written here to
// take the same steps (examples/docs/, run by tools/docs.mjs), all in one editor. A language shows only where it ran to
// its end, every assert holding, against the version pinned; a language whose binding cannot take the steps says why in
// its tab (examples/docs/rust-only.json); with neither a copy nor a reason, the docs' Rust is drawn as it always was
const DOCS = join(EX, "docs"), RAN = existsSync(join(DOCS, "ran.json")) ? JSON.parse(readFileSync(join(DOCS, "ran.json"), "utf8")) : {};
// by capability, every example its entries' docs give (two capabilities may share an entry, and so its example:
// oracle-host and oracle-free-gates do)
const DOC_EX = new Map();
for (const e of docExamples(L)) DOC_EX.set(e.cap, [...(DOC_EX.get(e.cap) || []), e]);
const ONLY_RUST = existsSync(join(DOCS, "rust-only.json")) ? JSON.parse(readFileSync(join(DOCS, "rust-only.json"), "utf8")) : {};
const ran = (k, s) => RAN.version === V && (RAN[k] || []).includes(s);
// the doc examples a browser can run as they are: their JavaScript imports nothing but the package and node:assert
const DOC_HERE = docRuns(root);
const docEditor = (c) => (lang, shown, raw) => {
  const e = lang === "rust" && (DOC_EX.get(slug(c.code)) || []).find((x) => x.rust === raw);
  if (!e) return null;
  const read = (sub, ext, k) => { const f = join(DOCS, sub, `${e.slug}${ext}`); return existsSync(f) && ran(k, e.slug) ? readFileSync(f, "utf8").replace(/\s+$/, "") : null; };
  const code = { python: read("python", ".py", "py"), javascript: read("js", ".mjs", "js"), rust: shown };
  const why = ONLY_RUST[e.slug] || {};
  if (!code.python && !code.javascript && !why.python && !why.javascript) return null;
  const id = `dx-${e.slug}`, first = LANGS.find(([l]) => code[l])[0];
  const clean = [["python", "Python"], ["javascript", "JavaScript"], ["rust", "Rust"]].filter(([l]) => (l === "rust" ? ran("rs", e.slug) : code[l])).map(([, t]) => t);
  const takes = [["python", "the Python"], ["javascript", "the JavaScript"]].filter(([l]) => code[l]).map(([, t]) => t);
  const cannot = [["python", "Python"], ["javascript", "JavaScript"]].filter(([l]) => !code[l] && why[l]).map(([, t]) => t);
  const steps = [takes.length ? `${takes.join(" and ")} ${takes.length === 1 ? "takes" : "take"} the same steps` : "", cannot.length ? `${cannot.join(" and ")} cannot take ${takes.length ? "them" : "its steps"}, as ${cannot.length === 1 ? "its tab says" : "their tabs say"}` : ""].filter(Boolean).join("; ");
  return `<div class="editor dx" data-first="${first}">
        <div class="ed-tabs" role="tablist" aria-label="The library's example${e.own ? "" : ` of ${esc(e.entry)}`}, in ${clean.length === 3 ? "three languages" : clean.length === 2 ? "two languages" : "Rust alone"}">${LANGS.map(([l, text]) => `<button type="button" role="tab" id="${id}-${l}" aria-controls="${id}-p-${l}" aria-selected="${l === first}" data-lang="${l}"${code[l] ? "" : ' class="none"'}>${text}</button>`).join("")}</div>
        ${LANGS.map(([l, text]) => `<div class="ed-panel${l === first ? " on" : ""}" role="tabpanel" id="${id}-p-${l}" aria-labelledby="${id}-${l}" data-lang="${l}">${code[l] ? `<pre class="ed-code"><code>${highlight(code[l], l)}</code></pre>` : `<p class="ed-none">${why[l] ? esc(why[l]) : `Not written in ${text} here yet.`}</p>`}</div>`).join("\n        ")}
        <p class="dx-note">The Rust is the library's own, as its docs give it; ${steps}. ${said(clean)} ran to the end against fastwsp ${esc(V)} when this site was built, every assert holding.</p>${code.javascript && DOC_HERE.has(e.slug) ? `
        <div class="dx-run" data-doc="${e.slug}"><p class="ed-act"><button type="button" class="btn ghost dx-go">Run the JavaScript here</button><span class="dx-said" role="status">In a Web Worker in this browser, every assert checked again.</span></p></div>` : ""}
      </div>`;
};
// what the npm package has so far, read from the package itself: a stratum it has whole, else its modules
const JS_HAS = `the npm package has ${said(L.strata.flatMap((t) => { const o = api[t.name]; if (!o) return []; const m = t.modules.filter((x) => x in o); return m.length === t.modules.length ? [t.name] : m.map((x) => `${t.name}.${x}`); }))} so far`;
// the examples a browser can run as they are: every one that imports nothing but the package (tools/run.mjs)
const HERE = runnable(root);
const editor = (c) => {
  const ex = exampleOf(c), first = LANGS.find(([id]) => ex[id])?.[0] || "python";
  const here = HERE.has(slug(c.code)) && ex.javascript && ex.javascript.out;
  return `<div class="editor" data-first="${first}">
      <div class="ed-tabs" role="tablist" aria-label="${esc(name(c))} in three languages">${LANGS.map(([id, text]) => `<button type="button" role="tab" id="ed-${id}" aria-controls="ed-p-${id}" aria-selected="${id === first}" data-lang="${id}"${ex[id] ? "" : ' class="none"'}>${text}</button>`).join("")}</div>
      ${LANGS.map(([id, text]) => `<div class="ed-panel${id === first ? " on" : ""}" role="tabpanel" id="ed-p-${id}" aria-labelledby="ed-${id}" data-lang="${id}">
        ${ex[id] ? `<pre class="ed-code"><code>${highlight(ex[id].code, id)}</code></pre>${ex[id].out ? `<div class="ed-out"><p>prints</p><pre><code>${esc(ex[id].out)}</code></pre></div>` : ""}`
          : `<p class="ed-none">${id === "javascript" ? `Not in @fastwsp/fastwsp ${esc(V)} yet: ${JS_HAS}. The Python and Rust programs run it.` : `No ${text} example yet.`}</p>`}
      </div>`).join("\n      ")}
      ${here ? `<div class="ed-here" data-slug="${slug(c.code)}">
        <p class="ed-act"><button type="button" class="btn ghost ed-go">Run the JavaScript here</button><span class="ed-said" role="status">In a Web Worker in this browser, against the WebAssembly this site serves.</span></p>
        <ul class="ed-match" hidden>${LANGS.map(([id, text]) => `<li data-lang="${id}"><b>${id === "javascript" ? "Node" : text}</b> <span></span></li>`).join("")}</ul>
        <pre class="ed-live" hidden><code></code></pre>
      </div>` : ""}
    </div>`;
};

// a score as a little clock: the share of 100 filled from twelve o'clock round, so 25, 50, 75 read at a glance
// WSPDS as a clock: the wedge from twelve o'clock is the score
const pie = (p) => {
  const a = (Math.min(100, Math.max(0, p)) / 100) * 2 * Math.PI, x = (8 + 7 * Math.sin(a)).toFixed(2), y = (8 - 7 * Math.cos(a)).toFixed(2);
  const f = p >= 100 ? '<circle class="pie-f" cx="8" cy="8" r="7"/>' : p > 0 ? `<path class="pie-f" d="M8 8V1A7 7 0 ${p > 50 ? 1 : 0} 1 ${x} ${y}Z"/>` : "";
  return `<svg class="pie" viewBox="0 0 16 16" aria-hidden="true"><circle class="pie-t" cx="8" cy="8" r="7"/>${f}</svg>`;
};

// the switcher: every algorithm, by stratum, one tap away; the current one marked
const switcher = (current) => `<aside class="switcher" aria-label="All algorithms">
  <details class="sw" open>
    <summary>All ${caps.length} algorithms</summary>
    <input type="search" class="sw-q" placeholder="Find: a name, a person, a year" aria-label="Find an algorithm" aria-describedby="sw-n" autocomplete="off" spellcheck="false">
    <p class="sw-n" id="sw-n" aria-live="polite"></p>
    ${L.strata.map((t) => { const in_ = caps.filter((c) => c.stratum === t.name); return `<div class="sw-group"><p class="sw-h"><a href="/algorithms/${t.name}/">${t.name}</a><span class="sw-k">${in_.length}</span></p><ul>${in_.map((c) => `<li><a href="/algorithms/${slug(c.code)}/" data-find="${esc(`${c.name} ${c.code} ${c.credit} ${c.method || ""} ${t.name}`.toLowerCase())}"${c === current ? ' aria-current="page"' : ""}>${esc(c.name)}<span class="sr">, WSPDS ${c.cds}</span>${pie(c.cds)}</a></li>`).join("")}</ul></div>`; }).join("\n    ")}
  </details>
</aside>`;

// ---------------------------------------------------------------- an algorithm's own page
// where fastwsp's design builds an algorithm, and everywhere else it names it, each a link to its place at /lld/
const lldLink = (h) => `<a href="${LP.at.get(h.anchor)}"><span class="lld-n">§${h.num}</span> ${md(LP.short(h), { inline: true })}</a>`;
function designSection(c) {
  const built = LP.designedIn(c.code), named = LP.namedIn(c.code).filter((h) => !built.includes(h));
  return `<section id="design" class="sec" aria-labelledby="design-h">
    <h2 id="design-h">In the design <span class="sub">how it is built, and why</span></h2>
    <p>${built.length ? `fastwsp's design builds it in ${said(built.map((h) => `<a href="${LP.at.get(h.anchor)}">§${h.num}, ${md(LP.short(h), { inline: true })}</a>`))}${built.length > 1 ? "" : `, one of the hard parts its <a href="/lld/6/">§6</a> sets out`}.` : `Its equation settles how it is built: <a href="/lld/6/">§6</a> of fastwsp's design, which sets out the parts where the equation alone does not, has none for it.`} The design names it in ${words(named.length)} more section${named.length === 1 ? "" : "s"}:</p>
    <ul class="lld-named">${named.map((h) => `<li>${lldLink(h)}</li>`).join("")}</ul>
    <p class="note">The design is fastwsp's low-level design, <a href="/lld/">read here</a> at ${esc(V)}, word for word, every algorithm it names linked.</p>
  </section>`;
}

function algorithmPage(c, i) {
  const t = stratum[c.stratum], play = playOf(c), works = worksOf(c), prev = caps[(i + caps.length - 1) % caps.length], next = caps[(i + 1) % caps.length];
  const path = `/algorithms/${slug(c.code)}/`;
  const trail = [["FastWSP", "/"], ["Algorithms", "/algorithms/"], [cap(c.stratum), `/algorithms/${c.stratum}/`], [name(c), path]];
  const title = `${name(c)}${play ? " — playground" : ""} · ${short(c)} | ${SITE.name}`;
  const siblings = caps.filter((x) => x.module === c.module && x !== c);
  const chapter = chapterOf(c.anchor), group = L.notebook.groups.find((g) => g.chapter === chapter);
  const moduleDoc = (L.modules[c.module]?.doc || "").split(/\n\s*\n/).filter((p) => !/^Capabilities, indexed/.test(p) && !/^- [A-Z]+-/.test(p) && !/^`[a-z]+`:/.test(p)).join("\n\n");
  const runs = Object.entries(LIVE).filter(([, r]) => r.on.includes(c.code));
  const tabs = [play && ["playground", "Playground"], ["how", "How it works"], runs.length && ["run", "Watch it run"], ["stack", "How it stacks"], ["score", "Its score"], ["people", c.works.length ? "The people" : "Its origin"], ["code", "Code"], ["notebook", "Notebook"], ["design", "Design"]].filter(Boolean);
  const ld = [{
    "@context": "https://schema.org", "@type": "TechArticle", headline: `${name(c)} (${c.code})`, description: seo(c), url: SITE.url + path, inLanguage: "en", isAccessibleForFree: true,
    about: { "@type": "DefinedTerm", name: name(c), termCode: c.code, inDefinedTermSet: SITE.url + "/algorithms/", ...(c.relation === "as published" ? { alternateName: c.method } : {}) },
    // the page holds the same call in three languages, and the library it calls: for someone looking for code to
    // work with it, as much as for the mathematics
    hasPart: [["Python", "Python 3"], ["Rust", "Rust"], ["JavaScript", "Node.js and browsers, through WebAssembly"]].map(([lang, on]) => ({ "@type": "SoftwareSourceCode", name: `${name(c)} in ${lang}`, programmingLanguage: lang, runtimePlatform: on, codeSampleType: "code snippet", url: `${SITE.url}${path}#code`, codeRepository: SITE.site, license: "https://www.apache.org/licenses/LICENSE-2.0" })),
    mentions: { "@type": "SoftwareSourceCode", name: "fastwsp", version: V, codeRepository: SITE.repo, programmingLanguage: ["Rust", "Python", "JavaScript"], license: "https://www.apache.org/licenses/LICENSE-2.0" },
    author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url, sameAs: [SITE.author.linkedin] },
    isPartOf: { "@type": "WebSite", name: `${SITE.name}, ${SITE.long}`, url: SITE.url + "/" },
    citation: works.map((w) => ({ "@type": w.section === "Articles & Inspiration" ? "Article" : "ScholarlyArticle", name: w.title, datePublished: String(w.year), ...(w.link ? { url: w.link } : {}), author: w.people.map((p) => ({ "@type": "Person", familyName: p.family, givenName: p.given })) })),
  }];
  const docs = c.docs.map((d) => `<div class="entry">
      <h3><code>${esc(d.entry)}</code></h3>
      ${d.doc ? `<div class="doc">${md(d.doc, { code: docEditor(c) })}</div>` : ""}
    </div>`).join("\n");
  const body = `<div class="algo-layout">
${switcher(c)}
<article class="algo" data-code="${c.code}">
  <header class="algo-head">
    <div class="algo-id">
      <p class="kicker"><a href="/algorithms/${c.stratum}/">${esc(c.stratum)}</a> · <code>${esc(c.module)}</code> · <code>${esc(c.code)}</code></p>
      <h1>${esc(name(c))}</h1>
      <p class="algo-people">${peopleLine(c, { big: true })}</p>
      <div class="algo-lede">${md(lede(c), { inline: true }) ? `<p>${md(lede(c), { inline: true })}</p>` : ""}</div>
    </div>
    ${wspdsBox(c)}
  </header>
  <nav class="algo-tabs" aria-label="On this page">${tabs.map(([id, text]) => `<a href="#${id}">${text}</a>`).join("")}</nav>
  ${play ? `<section id="playground" class="sec play" aria-labelledby="playground-h">
    <h2 id="playground-h">Playground <span class="sub">${esc(PLAYMARK[play.kind])}</span></h2>
    <div class="play-stage" data-embed="${esc(play.href)}&amp;embed=1">
      <button type="button" class="play-go"><span class="go-k">Play</span><span class="go-t">${esc(play.title)}</span><span class="go-w">${esc(play.who || short(c))}</span></button>
    </div>
    <p class="play-foot"><a class="full" href="${esc(play.href)}">Open it full screen</a> ${esc(play.what || "")}</p>
  </section>` : ""}
  <section id="how" class="sec" aria-labelledby="how-h">
    <h2 id="how-h">How it works</h2>
    ${formulaOf(c)}
    ${docs}
    ${moduleDoc ? `<details class="context"><summary>Its module, <code>${esc(c.stratum)}::${esc(c.module)}</code></summary>${md(moduleDoc)}</details>` : ""}
  </section>
  ${runs.length ? `<section id="run" class="sec live" aria-labelledby="run-h">
    <h2 id="run-h">Watch it run <span class="sub">in a Web Worker, as it happens</span></h2>
    <p>Press the button: a Web Worker loads fastwsp's WebAssembly, runs ${runs.length > 1 ? "these" : "this"} on the npm package this site pins, and draws what it finds as it goes, every number from the run itself. The law above the run is what it checks. Nothing leaves your browser.</p>
    ${runs.map(([k]) => `<!--live:${k}-->`).join("\n    ")}
    <p class="note">${runs.length > 1 ? "These runs are" : "This run is"} also in <a href="/notebook/#live">the notebook</a>, beside the others.</p>
  </section>` : ""}
  ${stackSection(c)}
  <section id="score" class="sec" aria-labelledby="score-h">
    <h2 id="score-h">Its score <span class="sub">WSPDS ${c.cds} of 100 · ${esc(c.band)}</span></h2>
    <p>The <a href="/wspds/">Weight-Space Programming Determinism Score</a> measures ${esc((W.method.question || "how much of its result is fixed by mathematics inside the library, and how much is decided by something outside it?").replace(/\?$/, "."))} It is the sum of four parts.</p>
    <dl class="score-parts">${KEYS.map((k) => { const p = partOf(k), lv = levelOf(c, k), same = caps.filter((x) => x[k].points === c[k].points).length;
      return `<div class="sp"><dt><b>${k.toUpperCase()}</b> ${esc(cap(p.name))}${p.says ? `: <span>${esc(p.says)}</span>` : ""}</dt><dd><span class="sp-n">${c[k].points}<small> of ${MAX[k]}</small></span><span class="sp-m">${levelText(k, c[k].word, lv)} <a class="sp-same" href="/wspds/#${k}-${c[k].points}">${same} algorithm${same === 1 ? "" : "s"} score this</a>${whyOf(c, k)}</span></dd></div>`; }).join("")}</dl>
    <p class="band-line"><span class="sum">${KEYS.map((k) => c[k].points).join(" + ")} = <b>${c.cds}</b></span>, in the band ${bandTag(c.band, c.cds)} (${esc(bandOf(c.band).range)}). ${md(bandOf(c.band).meaning, { inline: true })} It is tested by ${TESTED[c.band]}.</p>
    <p class="note">${(() => { const n = caps.filter((x) => x.cds === c.cds).length - 1; return n ? `<a href="/wspds/#score-${c.cds}">${n} other algorithm${n === 1 ? "" : "s"}</a> score${n === 1 ? "s" : ""} ${c.cds}.` : `No other algorithm scores ${c.cds}.`; })()} Published at this score since fastwsp ${esc(sinceOf(c))}, by method ${METHOD.n}: <a href="/wspds/#releases">the record</a>. ${SECOND[c.code]?.exposed ? `Each part was scored a second time from the crate's source and tests, but not blind to the first: the library's index marks this second scoring <em>exposed</em>, for its scorer ${SHOWN_FIRST.has(c.code) ? "had been shown the first scores" : "could see something of how the first read it"}.` : `Each part was scored a second time, independently of the first, from the crate's source and tests.`} The reason under each part is that scoring's, word for word as the library's index carries it, and is of the code as it stood when it was read. <a href="${SECOND_AT}">§4.5 of the design</a> says how it was done${SECOND[c.code]?.exposed ? ", what its scorer could see" : ""} and how each difference was settled.</p>
  </section>
  <section id="people" class="sec" aria-labelledby="people-h">
    <h2 id="people-h">${c.works.length ? "The people" : "Its origin"} <span class="sub">${RELATIONS[c.relation]}</span></h2>
    ${relationLine(c) ? `<p class="relation">${relationLine(c)}</p>` : ""}
    ${works.length ? works.map((w) => `<div class="credit${figureByWork.has(w) ? " has-fig" : ""}">
      ${figureImg(w)}
      <p class="credit-who">${w.people.length ? (unread(w) ? esc(named(w.people)) : namedLinks(w.people)) : esc(w.org)} <span class="yr">${w.year}</span></p>
      ${workTitle(w)}
      ${workNote(w)}
      ${figureCap(w)}
    </div>`).join("\n") : `<p>This method has no attributable origin: it was written for fastwsp, by ${esc(SITE.author.name)}${WRITTEN_FROM[c.code] ? `. ${WRITTEN_FROM[c.code]()}` : ", from the library's notebook."} The credit for the field it serves goes to the people on <a href="/people/">the people page</a>.</p>`}
    ${c.credit && c.credit.includes("run backwards") ? `<p class="note">The library credits it as ${esc(c.credit)}.</p>` : ""}
  </section>
  <section id="code" class="sec" aria-labelledby="code-h">
    <h2 id="code-h">Code <span class="sub">run against fastwsp ${esc(V)}</span></h2>
    ${editor(c)}
    <p class="note">Each program ran against fastwsp ${esc(V)}, from PyPI, npm and crates.io; what it printed is under it.${HERE.has(slug(c.code)) ? " The JavaScript one runs here too, at the button, and is checked against what all three printed." : ""}</p>
  </section>
  <section id="notebook" class="sec" aria-labelledby="notebook-h">
    <h2 id="notebook-h">In the notebook <span class="sub">${esc(anchorText(c.anchor))}</span></h2>
    <p>fastwsp's notebook states ${c.extension ? "the section this algorithm extends" : "this algorithm"} at ${esc(anchorText(c.anchor))}${group ? `, and checks its chapter, ${esc(group.name)}, with ${group.checks} checks` : ""}: ${L.notebook.checks} checks in all, each ported to the library's tests.</p>
    <p class="nb-links"><a class="btn" href="${COLAB}" rel="noopener">Open the notebook in Colab</a><a class="btn ghost" href="${NB}" rel="noopener">Read it on GitHub</a><a class="btn ghost" href="/notebook/">Its checks, run here</a></p>
    ${lawsOf(c.code).length ? `<h3 class="nb-sc-h">How it rests on the others</h3>
    <p>fastwsp's second notebook, <a href="/notebook/scaffold/">${esc(SC_TITLE)}</a>, states ${words(lawsOf(c.code).length)} law${lawsOf(c.code).length === 1 ? "" : "s"} that name${lawsOf(c.code).length === 1 ? "s" : ""} this algorithm, each held in the library's gate by the test named; <a href="/notebook/scaffold/#run-laws">your browser can run them all again</a>:</p>
    <ul class="nb-sc-laws">${lawsOf(c.code).map((l) => `<li><a href="/notebook/scaffold/#law-${l.n}">Law ${l.n}</a>: ${esc(l.claim)}. <span class="nb-held">Held by <code>${esc(l.path)}::${esc(l.test)}</code></span></li>`).join("")}</ul>` : `<p>How the algorithms rest on one another is fastwsp's second notebook: <a href="/notebook/scaffold/">${esc(SC_TITLE)}</a>.</p>`}
  </section>
  ${designSection(c)}
  ${siblings.length ? `<section class="sec related" aria-labelledby="rel-h"><h2 id="rel-h">In the same module</h2><ul class="cards">${siblings.map((s) => acard(s, { rule: false })).join("")}</ul></section>` : ""}
  <nav class="prevnext" aria-label="Previous and next">
    <a rel="prev" href="/algorithms/${slug(prev.code)}/"><span>Previous</span>${esc(name(prev))}</a>
    <a rel="next" href="/algorithms/${slug(next.code)}/"><span>Next</span>${esc(name(next))}</a>
  </nav>
</article>
</div>`;
  write(path, page({ path, title, description: seo(c), type: "article", ld, trail, section: "algorithms", body, bodyClass: "with-switcher", scripts: [...(c.rests_on.length || SX.up.get(c.code).length ? ["/src/site/stack-explore.js"] : []), ...(runs.length ? ["/src/notebook/live.js"] : []), ...(HERE.has(slug(c.code)) ? ["/src/site/run-here.js"] : []), ...(body.includes('class="dx-run"') ? ["/src/site/run-doc.js"] : [])] }));
}

// an algorithm's card in the index, on its stratum's page and beside its own: its name, who made it and when, its rule
// typeset a line at a time (the reader steps through the lines; every line is in the page, for a search engine or an
// agent to read whole), what it is called in fastwsp, and its band, score, code and level. The whole card opens its
// page, while the people, the steps and the level answer on their own. Beside its own page a card leaves out its rule:
// the page's rule is the one to read there
const ENTRIES = 2;
// an algorithm's typed rule, a line showing and the rest a step away (src/site/site.js steps them): on its card, and
// beside each step of a play
const ruleOf = (c) => {
  const f = F[c.code];
  return f ? `<div class="ac-rule"><ol class="ac-lines" aria-label="Its rule, line by line">${f.math.map((m, i) => `<li${i ? " hidden" : ""}><div class="f-m">${mathml(m.tex)}</div><span class="ac-is">${subs(esc(m.is))}</span></li>`).join("")}</ol>${f.math.length > 1 ? `<p class="ac-step" hidden><button type="button" class="ac-prev" aria-label="The line before">‹</button><span class="ac-at" aria-live="polite">1 of ${f.math.length}</span><button type="button" class="ac-next" aria-label="The next line">›</button></p>` : ""}</div>` : "";
};
function acard(c, { rule: typed = true } = {}) {
  const play = playOf(c), more = c.entry.length - ENTRIES;
  const calls = c.entry.slice(0, ENTRIES).map((e) => `<code>${esc(e)}</code>`).join(", ") + (more > 0 ? ` <span class="ac-more" title="${esc(c.entry.slice(ENTRIES).join(", "))}">and ${more} more</span>` : "");
  const rule = typed ? ruleOf(c) : "";
  return `<li class="acard ix" data-band="${c.band}" data-stratum="${c.stratum}" data-year="${yearOf(c) || 9999}" data-cds="${c.cds}" data-level="${c.level}" data-play="${play ? 1 : 0}" data-release="${ARRIVED[c.code]}" data-find="${esc(`${c.name} ${c.code} ${c.credit} ${c.method} ${c.module} ${c.entry.join(" ")}`.toLowerCase())}">
    <a href="/algorithms/${slug(c.code)}/" class="acard-name">${esc(name(c))}</a>
    <span class="acard-who">${peopleLine(c)}</span>
    ${rule}
    <p class="ac-fw"><span class="ac-k">In fastwsp</span> ${calls}</p>
    <span class="acard-meta">${badge(c)}<code>${esc(c.code)}</code><a class="ac-lv" href="${STACK_ALL}#${slug(c.code)}" title="Where it stands on the map of all ${caps.length}">level ${c.level}</a>${play ? `<span class="acard-play">${esc(PLAYMARK[play.kind])}</span>` : ""}</span>
  </li>`;
}

// ---------------------------------------------------------------- the index, the strata, the people
function indexPage() {
  const path = "/algorithms/";
  const trail = [["FastWSP", "/"], ["Algorithms", path]];
  const playable = caps.filter(playOf).length;
  const body = `<header class="page-head">
  <h1>All ${caps.length} algorithms</h1>
  <p class="lede">Everything fastwsp can do, from exact numbers to a programmer's answer judged, in ${words(L.strata.length)} strata, each answering one question. ${caps.filter((c) => c.works.length).length} rest on the credit of people named with them, and ${caps.filter((c) => c.relation !== "own").length} of those compute a published method, ${caps.filter((c) => c.relation === "as published").length} as published and ${caps.filter((c) => c.relation === "extended").length} with a departure; the rest were written for fastwsp. ${playable} have a playground.</p>
  <div class="filters" role="search">
    <input type="search" id="q" placeholder="Find: a name, a method, a person, a year, a code" aria-label="Find an algorithm" autocomplete="off" spellcheck="false">
    <div class="chips" role="group" aria-label="Band">${L.bands.map((b) => `<button type="button" class="chip" data-band="${b.name}" aria-pressed="false" title="${esc(MEANS[b.name])}">${b.name}</button>`).join("")}</div>
    <div class="chips" role="group" aria-label="Show"><button type="button" class="chip" id="only-play" aria-pressed="false">with a playground</button><button type="button" class="chip" id="only-people" aria-pressed="false">with their people</button></div>
    <label class="sort">Order <select id="sort"><option value="stratum">by stratum</option><option value="year">by year</option><option value="level">by level</option><option value="release">by release</option><option value="cds">by WSPDS</option><option value="name">by name</option></select></label>
    <p class="count" id="count" aria-live="polite"></p>
  </div>
</header>
<div id="groups">
${L.strata.map((t) => `<section class="group" data-stratum="${t.name}" aria-labelledby="g-${t.name}">
  <h2 id="g-${t.name}"><a href="/algorithms/${t.name}/">${t.name}</a> <span class="q">${esc(t.question)}</span></h2>
  <ul class="cards">${caps.filter((c) => c.stratum === t.name).map((c) => acard(c)).join("")}</ul>
</section>`).join("\n")}
</div>
<div id="levels" hidden>
<p class="levels-lede">Each algorithm stands at a level: level 0 rests on nothing, and each level above rests on the one below it and nothing higher. To rest on another is for its law to cite the other's, so that a wrong one could make it wrong. The library declares it for every algorithm (<a href="${STACK}">§5.9 of its design</a>) and takes its levels from <a href="${STACK_WORKS}">the methods its structure rests on</a>. <a href="${STACK_ALL}">See all ${caps.length} on one map, each over those it rests on</a>.</p>
${Array.from({ length: LEVELS }, (_, k) => `<section class="group" data-level="${k}" aria-labelledby="level-${k}">
  <h2 id="level-${k}">Level ${k} <span class="q">${levelCount(k)}</span></h2>
  <ul class="cards"></ul>
</section>`).join("\n")}
</div>
<div id="releases" hidden>
<p class="levels-lede">Each algorithm under the release of the library it arrived in, the newest first: the first release whose published index holds it. A release that brought no algorithm has no group here; <a href="/wspds/#releases">the record</a> has a row for every release, with its scores.</p>
${BROUGHT.map((r) => { const n = arrivedIn(r.version).length, id = `release-${r.version}`; return `<section class="group" data-release="${r.version}" aria-labelledby="${id}">
  <h2 id="${id}"><a href="/wspds/#${releaseId(r.version)}">Release ${esc(r.version)}</a> <span class="q">${esc(r.date)} · ${n === 1 ? "one algorithm" : `${n} algorithms`}${r === W.releases[0] ? ", the first release published" : ""}</span></h2>
  ${RELEASE_NOTES[r.version] ? `<p class="group-note">${esc(RELEASE_NOTES[r.version])}</p>` : ""}
  <ul class="cards"></ul>
</section>`; }).join("\n")}
</div>
<ul class="cards" id="flat" hidden></ul>`;
  write(path, page({ path, title: `All ${caps.length} algorithms of weight-space programming, with their people | ${SITE.name}`, description: `The ${caps.length} algorithms of fastwsp, from exact rationals and Net2Net to branch and bound and the optimizer's curse, each with the people who first worked it out, its guarantee and its playground.`, trail, section: "algorithms", body,
    ld: [{ "@context": "https://schema.org", "@type": "DefinedTermSet", name: "The algorithms of fastwsp", url: SITE.url + path, hasDefinedTerm: caps.map((c) => ({ "@type": "DefinedTerm", name: name(c), termCode: c.code, url: `${SITE.url}/algorithms/${slug(c.code)}/` })) }] }));
}
// ---------------------------------------------------------------- all the algorithms on one map of how they stack
// every algorithm over those it rests on directly, the levels set seven boxes a row (src/site/stack-layout.js), checked
// against the library's record as each algorithm's own map is; a box found by its code or name, or reached by a link to
// its id, lights its chain (src/site/stack-all.js). Under it the same, level by level, as text and links
const STACK_ALL = "/algorithms/stack/";
function stackAllPage() {
  const path = STACK_ALL, trail = [["FastWSP", "/"], ["Algorithms", "/algorithms/"], ["How they stack", path]];
  const seen = caps.map((c) => c.code), edges = seen.flatMap((a) => SX.down.get(a).map((b) => [a, b]));
  const s = scaffold(byCode, seen, edges, { wrap: 7 });
  verify(byCode, seen, s);
  const m = markup(byCode, seen, s, { bands: true, ids: true, href: (c) => `/algorithms/${slug(c)}/` });
  const floor = [...s.place].find(([, p]) => p.floor)?.[0], onFloor = floor ? SX.up.get(floor).length : 0, through = floor ? caps.filter((c) => c.code !== floor && reachOf(c.code).has(floor)).length - onFloor : 0;
  const tie = (x) => `<a href="/algorithms/${slug(x)}/"><code>${x}</code></a>`;
  const body = `<header class="page-head">
  <p class="kicker">All ${caps.length} algorithms · ${LEVELS} levels · ${edges.length} lines · <a href="/algorithms/?order=level">as cards, by level</a></p>
  <h1>How all ${caps.length} algorithms stack</h1>
  <p class="lede">An algorithm rests on another when its law cites the other's, so that a wrong one could make it wrong. Here every one stands over those it rests on directly; a tie that a longer path already implies is left out. Level 0 rests on nothing, and each level above rests on the one below it and nothing higher.${floor ? ` Across the foot runs ${esc(byCode[floor].name)}: ${onFloor} rest on it directly, and ${through} more through them.` : ""}</p>
</header>
<section class="sa" aria-label="The map">
  <div class="sa-find" role="search" hidden><label for="sa-q">Find on the map</label><input type="search" id="sa-q" placeholder="A code or a name: pagerank, NUM-INTERVAL" autocomplete="off" spellcheck="false"><span class="sa-hits" aria-live="polite"></span></div>
  <figure class="sa-fig"><div class="sm-scroll sa-scroll"><svg class="sm-svg scaf sa-svg" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}" role="group" aria-label="How all ${caps.length} algorithms stack, level by level, the highest at the top">${m.back}${m.boxes}</svg></div>
  <figcaption class="sa-say" aria-live="polite">A line runs from each algorithm down to each it rests on directly and ends in a dot where it lands; boxes in a row that rest on the same share one line, a dot at each join. Point at a box, or find one, to light all it rests on and all resting on it; open it to read about it.</figcaption></figure>
</section>
<section class="sec sa-list" aria-labelledby="sa-list-h">
  <h2 id="sa-list-h">The same, level by level</h2>
  <p>Each algorithm with what it rests on directly, as the library declares it (<a href="${STACK}">§5.9 of its design</a>); the levels and the tree come from <a href="${STACK_WORKS}">the methods its structure rests on</a>.</p>
${Array.from({ length: LEVELS }, (_, i) => LEVELS - 1 - i).map((k) => `  <h3 id="level-${k}">Level ${k} <span class="q">${levelCount(k)}</span></h3>
  <ul class="sa-level">${caps.filter((c) => c.level === k).map((c) => { const d = SX.down.get(c.code), u = SX.up.get(c.code); return `<li><a href="/algorithms/${slug(c.code)}/">${esc(name(c))}</a> ${tie(c.code)} <span class="sa-on">${d.length ? `rests on ${d.map(tie).join(", ")}` : "rests on nothing"}${u.length ? `; ${u.length} rest${u.length === 1 ? "s" : ""} on it directly` : ""}</span></li>`; }).join("")}</ul>`).join("\n")}
</section>`;
  const description = `fastwsp's ${caps.length} algorithms on one map: each drawn over those its law rests on directly, in ${LEVELS} levels${floor ? ` from ${byCode[floor].name} up` : ""}, every line checked against the library's own record; find one to light all it rests on and all resting on it.`;
  const ld = [{ "@context": "https://schema.org", "@type": "CollectionPage", name: `How all ${caps.length} algorithms of fastwsp stack`, description, url: SITE.url + path, inLanguage: "en", isPartOf: { "@type": "WebSite", name: `${SITE.name}, ${SITE.long}`, url: SITE.url + "/" },
    mainEntity: { "@type": "ItemList", numberOfItems: caps.length, itemListElement: [...caps].sort((a, b) => b.level - a.level || caps.indexOf(a) - caps.indexOf(b)).map((c, k) => ({ "@type": "ListItem", position: k + 1, name: name(c), url: `${SITE.url}/algorithms/${slug(c.code)}/` })) } }];
  write(path, page({ path, title: `How all ${caps.length} algorithms stack, level by level | ${SITE.name}`, description, ld, trail, section: "algorithms", body, bodyClass: "wide-page", scripts: ["/src/site/stack-all.js"] }));
}
function stratumPage(t) {
  const path = `/algorithms/${t.name}/`;
  const trail = [["FastWSP", "/"], ["Algorithms", "/algorithms/"], [cap(t.name), path]];
  const list = caps.filter((c) => c.stratum === t.name);
  const i = L.strata.indexOf(t), before = L.strata[i - 1], after = L.strata[i + 1];
  const body = `<header class="page-head">
  <p class="kicker">stratum ${t.rank} of ${L.strata.length} · modules ${t.modules.map((m) => `<code>${m}</code>`).join(" ")} · <a href="/wspds/">mean WSPDS</a> ${mean(list)}</p>
  <h1>${esc(cap(t.name))}</h1>
  <p class="lede big">${esc(t.question)}</p>
  <p>${list.length} algorithms. A stratum may use only the strata before it${before ? `: ${L.strata.slice(0, i).map((x) => `<a href="/algorithms/${x.name}/">${x.name}</a>`).join(", ")}` : ", and this is the first"}.</p>
</header>
${t.modules.map((m) => { const mine = list.filter((c) => c.module === m); return mine.length ? `<section class="group" aria-labelledby="m-${m}"><h2 id="m-${m}"><code>${t.name}::${m}</code></h2><ul class="cards">${mine.map((c) => acard(c)).join("")}</ul></section>` : ""; }).join("\n")}
<nav class="prevnext" aria-label="Previous and next stratum">${before ? `<a rel="prev" href="/algorithms/${before.name}/"><span>Before</span>${before.name}</a>` : "<span></span>"}${after ? `<a rel="next" href="/algorithms/${after.name}/"><span>After</span>${after.name}</a>` : ""}</nav>`;
  const description = `${t.question} The ${list.length} algorithms of fastwsp's ${t.name} stratum, with their people, guarantees and playgrounds.`;
  // a collection, its algorithms in the order shown, each by its address
  const ld = [{ "@context": "https://schema.org", "@type": "CollectionPage", name: `${cap(t.name)}: the ${list.length} algorithms of fastwsp's ${t.name} stratum`, description, url: SITE.url + path, inLanguage: "en", isPartOf: { "@type": "WebSite", name: `${SITE.name}, ${SITE.long}`, url: SITE.url + "/" },
    mainEntity: { "@type": "ItemList", numberOfItems: list.length, itemListElement: t.modules.flatMap((m) => list.filter((c) => c.module === m)).map((c, k) => ({ "@type": "ListItem", position: k + 1, name: name(c), url: `${SITE.url}/algorithms/${slug(c.code)}/` })) } }];
  write(path, page({ path, title: `${cap(t.name)}: ${t.question.replace(/\?$/, "")}? ${list.length} algorithms | ${SITE.name}`, description, ld, trail, section: "algorithms", body }));
}
// ---------------------------------------------------------------- the people: an index of the credited works, and a page for each person
// who each credited person is beyond the initials the attributions give (src/data/people.json, edited by hand), with the
// portrait tools/portraits.mjs cropped for those who have a photo. Every person a credited work names has an entry, and
// every entry is named by a credited work, or nothing is built.
const PEOPLE = JSON.parse(readFileSync(join(root, "src/data/people.json"), "utf8")).people;
const DRAWN = JSON.parse(readFileSync(join(root, "src/data/portraits.json"), "utf8")).people;
// the works the attributions say are not yet read here (people.json's unread, by the work's anchor, each with the
// attributions' own words that say so): their people have no page and are named as the attributions write them. The
// work's note must still hold those words, so a release that reads it stops the build until the entry is taken out
const UNREAD = JSON.parse(readFileSync(join(root, "src/data/people.json"), "utf8")).unread || {};
const unread = (w) => Object.hasOwn(UNREAD, workId(w));
for (const [id, words] of Object.entries(UNREAD)) {
  const w = [...L.works, ...(L.earlier || [])].find((x) => workId(x) === id);
  if (!w || !w.people.length) throw new Error(`src/data/people.json calls ${id} not yet read, and no work of people has that anchor`);
  if (!(w.note || "").replace(/\s+/g, " ").includes(words)) throw new Error(`${id}: its note no longer says "${words}"`);
}
const CREDITED = L.works.filter((w) => w.credited.length).sort((a, b) => a.year - b.year || firstName(a).localeCompare(firstName(b)));
const who = new Map();   // personId -> the entry, with the credited works in the order of the timeline
for (const w of CREDITED) if (!unread(w)) for (const p of w.people) {
  const id = personId(p), e = PEOPLE[id];
  if (!e) throw new Error(`${p.given} ${p.family} (${w.title}) has no entry in src/data/people.json`);
  if (!who.has(id)) who.set(id, { ...e, id, family: e.name.includes(p.family) ? p.family : null, works: [] });
  if (!who.get(id).works.includes(w)) who.get(id).works.push(w);
}
// the works a release before this one credited and this one does not (library.json's earlier), with their people: a
// person credited by none now keeps a page, which says so, and is not counted among the people credited
const EARLIER = (L.earlier || []).slice().sort((a, b) => a.year - b.year || firstName(a).localeCompare(firstName(b)));
const gone = new Map();   // personId -> the entry of a person whom only such works name
for (const w of EARLIER) if (!unread(w)) for (const p of w.people) {
  const id = personId(p), e = PEOPLE[id];
  if (!e) throw new Error(`${p.given} ${p.family} (${w.title}, credited up to ${w.until}) has no entry in src/data/people.json`);
  if (!who.has(id) && !gone.has(id)) gone.set(id, { ...e, id, family: e.name.includes(p.family) ? p.family : null, works: [] });
  const q = who.get(id) || gone.get(id);
  if (!(q.before ||= []).includes(w)) q.before.push(w);
}
for (const id of Object.keys(PEOPLE)) if (!who.has(id) && !gone.has(id)) throw new Error(`src/data/people.json has ${id}, whom no work credited now or before names`);
const SLUGS = new Set();
for (const q of [...who.values(), ...gone.values()]) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.slug) || SLUGS.has(q.slug)) throw new Error(`${q.id}: the slug ${q.slug} is not one of its own`);
  SLUGS.add(q.slug);
  const d = DRAWN[q.slug];
  if (q.photo && (!d || d.file !== q.photo.file || JSON.stringify(d.focus) !== JSON.stringify(q.photo.focus))) throw new Error(`${q.name}'s portrait is not drawn from ${q.photo.file} at its focus: npm run portraits`);
  if (!q.photo && d) throw new Error(`${q.name} has a portrait and no photo: npm run portraits`);
}
const personOf = (p) => who.get(personId(p)) || gone.get(personId(p));
// the family name the work credits, where the name shown has it ("Dominguez Aleixo"), or else the last word of the name
const surname = (q) => q.family || q.name.replace(/,?\s+(Jr\.|Sr\.|II|III)$/, "").split(" ").pop();
const initials = (q) => `${q.name[0]}${surname(q)[0]}`.toUpperCase();
const face = (q, big = false) => q.photo
  ? `<img class="face${big ? " big" : ""}" src="${portraitOf(q.slug, !big)}" width="${big ? 160 : 28}" height="${big ? 160 : 28}" alt="${big ? esc(q.name) : ""}"${big ? "" : ' loading="lazy"'} decoding="async">`
  : `<span class="face mono${big ? " big" : ""}" aria-hidden="true">${esc(initials(q))}</span>`;
const chip = (q) => `<a class="pchip" href="/people/${q.slug}/">${face(q)}<span>${esc(q.name)}</span></a>`;
// a work's people on /people/: a chip each, linked to their page; for a work not yet read here, their names as the
// attributions write them, and the attributions' own words that it is not read, which say why they have no page; or
// the body's name
const whoOf = (w) => (!w.people.length ? `<p class="credit-org">${esc(w.org)}</p>`
  : unread(w) ? `<p class="credit-org">${esc(named(w.people))}</p>\n    <p class="credit-unread">${esc(cap(UNREAD[workId(w)]))}, so ${w.people.length > 1 ? "its people have" : "its author has"} no page.</p>`
  : `<ul class="credit-people">${w.people.map((p, i) => `<li id="${personId(p)}-${w.year}-${i}">${chip(personOf(p))}</li>`).join("")}</ul>`);
const algos = (w) => `<ul class="credit-algos">${w.credited.map((code) => `<li><a href="/algorithms/${slug(code)}/">${esc(name(byCode[code]))}</a><span class="sr">, WSPDS ${byCode[code].cds}</span>${pie(byCode[code].cds)}</li>`).join("")}</ul>`;
const plainAnd = (s) => s.replace(/ & /g, " and ");
const listed = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const credit = (ph) => `Photo: ${esc(ph.author)}, ${ph.licenseUrl ? `<a href="${esc(ph.licenseUrl)}" rel="noopener license">${esc(ph.license)}</a>` : esc(ph.license)}, cropped, via <a href="${esc(ph.page)}" rel="noopener">Wikimedia Commons</a>`;
// the timeline's order: by the year of the first credited work, then as the work names them; the people of works credited
// before come last, and are not in the A to Z of the people credited
const ORDER = [...who.values(), ...gone.values()];
const AZ = [...who.values()].sort((a, b) => surname(a).localeCompare(surname(b), "en") || a.name.localeCompare(b.name, "en"));

const byNames = (w) => (w.people.length ? (w.people.length > 3 ? `${w.people[0].family} et al.` : w.people.map((p) => p.family).join(w.people.length > 2 ? ", " : " & ")) : w.org);
const creditsNow = (code) => { const ws = worksOf(byCode[code]); return `${code} now ${ws.length ? `credits ${listed(ws.map((w) => `${esc(byNames(w))} (${w.year})`))}` : "credits no work: it is written for fastwsp"}`; };
// a work credited before: the release that last credited it, whose attributions are quoted, and what its algorithms credit now
const saidBy = (w) => `<p class="credit-until">Credited up to ${w.until}. <a href="${SITE.repo}/blob/v${w.until}/ATTRIBUTIONS.md" rel="noopener">The attributions of ${w.until}</a> wrote:</p>`;
const nowLine = (w) => `<p class="credit-until">${w.credited.map(creditsNow).join("; ")}.</p>`;
function peoplePage() {
  const path = "/people/";
  const trail = [["FastWSP", "/"], ["People", path]];
  const credited = CREDITED;
  const first = credited[0].year, last = credited[credited.length - 1].year;
  // the works the attributions list that no algorithm is credited with (and that are not a dataset named in passing),
  // under the attributions' own section names, word for word
  const more = L.works.filter((w) => !w.credited.length && !w.label);
  const sections = [...new Set(more.map((w) => w.section))];
  const faces = ORDER.filter((q) => q.photo).length;
  const body = `<header class="page-head">
  <p class="kicker">${new Set(credited.flatMap((w) => w.people.map(personId))).size} people · ${credited.length} works · ${first} to ${last}</p>
  <h1>The people</h1>
  <p class="lede">Weight-space programming rests on other people's work. Each algorithm of fastwsp names the credit it rests on; here is each of those works, from ${first} to ${last}, with what fastwsp takes from it and where you can play with it. Each person has a page of their own, with the work itself${Object.keys(UNREAD).length ? ", but for the people of a work not yet read here" : ""}.</p>
  <p class="note"><a href="#everyone">Everyone, A to Z</a> · ${faces} with a photo from Wikimedia Commons, credited on their page</p>
</header>
<ol class="timeline">
${credited.map((w) => `<li class="credit" id="${workId(w)}">
  <p class="yr">${w.year}</p>
  <div>
    ${whoOf(w)}
    <p class="credit-title">${esc(w.title)}</p>
    ${workNote(w)}
    ${algos(w)}
  </div>
</li>`).join("\n")}
</ol>
<section class="sec" id="everyone" aria-labelledby="everyone-h">
  <h2 id="everyone-h">Everyone, A to Z</h2>
  <ul class="az">${AZ.map((q) => `<li>${chip(q)}</li>`).join("")}</ul>
</section>
${EARLIER.length ? `<section class="sec" id="credited-before" aria-labelledby="credited-before-h">
  <h2 id="credited-before-h">Credited before</h2>
  <p class="note">Works a release before this one credited and this one does not, each as the last release that credited it wrote it, with what its algorithms credit now.</p>
  <ol class="timeline">
${EARLIER.map((w) => `<li class="credit" id="${workId(w)}">
  <p class="yr">${w.year}</p>
  <div>
    ${whoOf(w)}
    <p class="credit-title">${esc(w.title)}</p>
    ${saidBy(w)}
    ${workNote(w)}
    ${nowLine(w)}
    ${algos(w)}
  </div>
</li>`).join("\n")}
  </ol>
</section>` : ""}
${sections.map((s) => `<section class="sec" aria-labelledby="${slug(s).replace(/[^a-z0-9]+/g, "-")}"><h2 id="${slug(s).replace(/[^a-z0-9]+/g, "-")}">${esc(s)}</h2>${more.filter((w) => w.section === s).map((w) => `<div class="credit"><p class="credit-who">${esc(named(w.people))} <span class="yr">${w.year}</span></p>${workTitle(w)}${workNote(w)}</div>`).join("")}</section>`).join("\n")}
<p class="note">Every name here is credited in full in fastwsp's <a href="${SITE.repo}/blob/v${V}/ATTRIBUTIONS.md" rel="noopener">attributions</a>${EARLIER.length ? ", except under Credited before, where each work is quoted from the attributions of the last release that credited it" : ""}. If something of yours is used and not credited, or credited wrongly, <a href="${SITE.repo}/issues" rel="noopener">open an issue</a>.</p>`;
  write(path, page({ path, title: `The people behind weight-space programming, ${first} to ${last} | ${SITE.name}`, description: `The researchers whose credit fastwsp's algorithms rest on: McCulloch and Pitts, Land and Doig, Moore, Haber and Stornetta, Chen, Goodfellow and Shlens, and the weight-space programming papers of 2026.`, trail, section: "people", body,
    ld: [{ "@context": "https://schema.org", "@type": "ItemList", name: "Works fastwsp rests on", itemListElement: credited.map((w, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "ScholarlyArticle", name: w.title, datePublished: String(w.year), ...(w.link ? { url: w.link } : {}), author: w.people.map((p) => (unread(w) ? { "@type": "Person", name: `${p.given} ${p.family}` } : { "@type": "Person", name: personOf(p).name, url: `${SITE.url}/people/${personOf(p).slug}/` })) } })) }] }));
}

function personPage(q, i) {
  const path = `/people/${q.slug}/`;
  const trail = [["FastWSP", "/"], ["People", "/people/"], [q.name, path]];
  const before = ORDER[i - 1], after = ORDER[i + 1];
  const before_ = q.before || [], all = [...q.works, ...before_];
  const years = [...new Set(all.map((w) => w.year))];
  const codes = [...new Set(q.works.flatMap((w) => w.credited))];
  const alsoWith = [...new Map(all.flatMap((w) => w.people.map(personOf)).filter((x) => x !== q).map((x) => [x.id, x])).values()];
  const untils = [...new Set(before_.map((w) => w.until))];
  const onePhrase = (ws) => (ws.length === 1 ? `one work (${ws[0].year})` : `${ws.length} works (${listed([...new Set(ws.map((w) => String(w.year)))])})`);
  const fromWiki = q.source && /wikipedia\.org/.test(q.source);
  const as_ = q.credited !== q.name ? ` as ${esc(q.credited)}` : "";
  const said_ = q.works.length
    ? `${esc(q.name)} is credited in fastwsp's attributions${as_} for ${onePhrase(q.works)}; ${codes.length === 1 ? "one algorithm rests" : `${codes.length} algorithms rest`} on ${q.works.length === 1 ? "it" : "them"}.${before_.length ? ` ${onePhrase(before_).replace(/^./, (x) => x.toUpperCase())} more ${before_.length === 1 ? "was" : "were"} credited up to ${listed(untils)}.` : ""}`
    : `${esc(q.name)} was credited in fastwsp's attributions${as_} for ${onePhrase(before_)} up to ${listed(untils)}, and no release since credits ${before_.length === 1 ? "it" : "them"}.`;
  const workLi = (w) => { const others = w.people.map(personOf).filter((x) => x !== q); return `<li class="credit" id="${workId(w)}">
    <p class="yr">${w.year}</p>
    <div>
      ${workTitle(w)}
      ${others.length ? `<p class="credit-with">With</p><ul class="credit-people">${others.map((x) => `<li>${chip(x)}</li>`).join("")}</ul>` : ""}
      ${w.until ? saidBy(w) : ""}
      ${workNote(w)}
      ${w.until ? nowLine(w) : ""}
      ${algos(w)}
    </div>
  </li>`; };
  const body = `<header class="page-head person-head${q.photo ? "" : " no-photo"}">
  ${q.photo ? `<figure class="portrait">${face(q, true)}<figcaption>${credit(q.photo)}</figcaption></figure>` : ""}
  <div>
    <p class="kicker">${q.also ? `${esc(q.also)} · ` : q.credited !== q.name ? `Credited as ${esc(q.credited)} · ` : ""}${years.join(", ")}</p>
    <h1>${esc(q.name)}</h1>
    ${q.bio ? `<p class="lede">${esc(q.bio)}</p>` : ""}
    <p>${said_}</p>
  </div>
</header>
${q.works.length ? `<section class="sec" aria-labelledby="works-h">
  <h2 id="works-h">${q.works.length === 1 ? "The work" : "The works"} <span class="sub">as fastwsp credits ${q.works.length === 1 ? "it" : "them"}</span></h2>
  <ol class="timeline">
  ${q.works.map(workLi).join("\n  ")}
  </ol>
</section>` : ""}
${before_.length ? `<section class="sec" aria-labelledby="${q.works.length ? "before-h" : "works-h"}">
  <h2 id="${q.works.length ? "before-h" : "works-h"}">${q.works.length ? "Credited before" : before_.length === 1 ? "The work" : "The works"} <span class="sub">as fastwsp credited ${before_.length === 1 ? "it" : "them"} up to ${listed(untils)}</span></h2>
  <ol class="timeline">
  ${before_.map(workLi).join("\n  ")}
  </ol>
</section>` : ""}
<p class="note">${q.bio ? "The few words above are this site's own. " : ""}The name is read from ${q.source ? (fromWiki ? "Wikipedia" : "the work's own record") : "the attributions"}${q.credited !== q.name ? `; the attributions give it as ${esc(q.credited)}` : ""}. ${q.works.length ? `Each work is on the <a href="/people/#${personId(q.works[0].people[0])}-${q.works[0].year}">timeline of the people</a>.` : `Each work is among the people's works <a href="/people/#${workId(before_[0])}">credited before</a>.`} If something here is wrong, <a href="${SITE.repo}/issues" rel="noopener">open an issue</a>.</p>
<nav class="prevnext" aria-label="Previous and next person">${before ? `<a rel="prev" href="/people/${before.slug}/"><span>Before</span>${esc(before.name)}</a>` : "<span></span>"}${after ? `<a rel="next" href="/people/${after.slug}/"><span>After</span>${esc(after.name)}</a>` : ""}</nav>`;
  const w0 = q.works[0] || before_[0];
  const description = plainAnd(!q.works.length
    ? `${q.name}${q.credited !== q.name ? `, credited as ${q.credited},` : ""} in fastwsp's attributions up to ${listed(untils)}: ${w0.title} (${w0.year})${before_.length > 1 ? `, and ${before_.length - 1} more` : ""}.`
    : q.bio
    ? `${q.name}: ${q.bio} Credited in fastwsp for ${w0.title} (${w0.year})${q.works.length > 1 ? ` and ${q.works.length - 1} more` : ""}.`
    : `${q.name}${q.credited !== q.name ? `, credited as ${q.credited},` : ""} in fastwsp's attributions: ${w0.title} (${w0.year})${alsoWith.length ? `, with ${listed(alsoWith.slice(0, 3).map((x) => x.name))}${alsoWith.length > 3 ? " and others" : ""}` : ""}${q.works.length > 1 ? `, and ${q.works.length - 1} more` : ""}.`);
  const person = { "@type": "Person", name: q.name, url: SITE.url + path, ...(q.credited !== q.name ? { alternateName: q.credited } : {}), ...(q.bio ? { description: q.bio } : {}), ...(q.wikipedia ? { sameAs: [q.wikipedia] } : {}),
    ...(q.photo ? { image: { "@type": "ImageObject", contentUrl: SITE.url + portraitOf(q.slug), creditText: q.photo.author, ...(q.photo.licenseUrl ? { license: q.photo.licenseUrl } : {}), acquireLicensePage: q.photo.page } } : {}) };
  write(path, page({ path, title: `${q.name}, ${years.join(" and ")}: the people of weight-space programming | ${SITE.name}`, description, type: "profile", trail, section: "people", body,
    ld: [{ "@context": "https://schema.org", "@type": "ProfilePage", url: SITE.url + path, mainEntity: person }] }));
}
// ---------------------------------------------------------------- WSPDS: the public score, its method and its record
// what a release that changed no score added, as the library says it (its CHANGELOG's headline)
// what a release moved, in its notice's words: after "no score change" when it changed none, else after its changes
const RELEASE_NOTES = {
  "0.8.8": "adds FASTWSP-SCAFFOLD.ipynb",
  "0.8.9": "one CSV, CAPABILITIES.csv; an example on every capability; the docs.rs front page",
  "0.8.10": "STAT-PK and STAT-WINDOWDIFF, each E, 40·25·20·15 = 100 (Law); mean CDS 87.1 → 87.3",
  "0.8.11": "GRAPH-ROWS, GRAPH-PROPAGATE and RANK-PAGERANK: a weighted graph held by its rows, propagation in integers at 2^62 with every floor counted, and personalised PageRank's top k, its order proved",
  "0.8.12": "BITS-SET and STAT-INFORMATION-GAIN: sets as ⌈n/64⌉ words, and the attribute of the largest information gain chosen exactly, a tie given whole",
  "0.8.13": "an information gain built in about a quarter of the time, every bit of it the same",
  "0.8.14": "RANK-PRECISION-AT-K, RANK-AVERAGE-PRECISION, RANK-DCG and RANK-NDCG: exact where a fraction holds the value, enclosed in an interval where it cannot",
  "0.8.15": "every example under its heading; choose shows a question chosen",
  "0.8.16": "STAT-MCNEMAR and STAT-MCNEMAR-MID-P: the exact McNemar test of two methods compared item by item, and its mid-p, each an exact fraction where it fits and always enclosed",
  "0.8.17": "LEX-PUNKT: a text's abbreviations learnt from its own counts, the first stage of Punkt, each score enclosed and a verdict never guessed; and the two doubles that enclose an exact value now hold it at every size, the nearest pair there is",
  "0.8.18": "LEX-DUNNING: Dunning's log-likelihood ratio of two binomials, for counts too small for a test that assumes a normal distribution, as an interval that holds it; which proportion is the larger given exactly, and a threshold read only where the interval clears it",
  "0.8.19": "LEX-PUNKT-TOKEN: the second stage of Punkt, each full stop of a text decided from the token after it and marked with the heuristic that set it, a tie taken only where its enclosed ratio clears the threshold; and a reading now refuses a point that is not a whole number, where it could answer wrongly",
  "0.9.0": "nothing changes for code that uses the library: every function, value and result is as in 0.8.19, and the three packages carry the same names",
  "0.9.1": "ALIGN-EDIT and ALIGN-DIFF, the module ground::align: two token sequences set side by side by the script that turns one into the other, the fewest edits with a script that proves its cost is reached, the longest common subsequence's length with a shortest script of deletions and insertions only, and the error rate as an exact fraction",
  "0.9.2": "SPAN-UNITS, SPAN-COVER and SPAN-NEST, the module ground::span: an offset converted exactly between bytes of UTF-8, scalar values and UTF-16 units, labelled intervals as the one tiling of a sequence into runs, and intervals as a forest or two that cross, each answer checked apart; and LP-STRICT, rows of which some hold strictly, decided by a point with its gap or by multipliers that refute them",
  "0.9.3": "LEX-FOLD-BYTES, GRAPH-ROWS-BYTES and RANK-COLLECTION-BYTES: the two Punkt folds, weighted rows and a collection's counts written as ledger fields and read back by a reader that trusts none of the bytes, the folds and the counts gone on with elsewhere to the digest of the whole; and SCAN-TRIE and SCAN-AHO-CORASICK, the module ground::scan: a table of names as bytes, and every place its names stand in a text, read once or in chunks cut anywhere, each list of hits checked apart",
  "0.9.4": "PICK-DECIDE and PICK-APPORTION, the module ground::pick: a decision that can say nothing or name a tie and never picks among the tied, and whole seats from claims with a tie given as the set of fair answers; TALLY-PAIRS and TALLY-HEAVY, ground::tally: the ordered pairs of tokens within a reach, and the frequent tokens under a fixed number of counters, each a fold that merges; WIDE-INTEGER and WIDE-RATIONAL, ground::wide: whole numbers and fractions of any size under a stated budget of limbs; TOKEN-SPAN and TOKEN-NAMES, ground::token: words, sentences and the words of an identifier as offsets that tile the text; LOGIC-FORMULA, ground::logic: claims over statements and linear comparisons as one text and one normal form of rows and clauses; INFER-HORN, know::infer: what follows from if-then rules over atoms, each atom with its stage and its reason; and SCORE-CONFUSION, measure::score: the table of true against given classes, with precision, recall and F1 exact from its counts",
  "0.9.5": "GRAPH-COMPONENTS: the connected parts of weighted rows, each node with its part's least node, a parent edge and a depth, a witness the check reads beside the rows, and a fold that finds them online and merges; and SAMPLE-QUANTILE and SAMPLE-PROPORTION, the module measure::sample: a sample quantile by one of nine rules named by its number, none a default, and exact limits for a share of an endless pool, each enclosed between two points of a grid and never rounded",
  "0.9.6": "LP-STRICT's check sums exactly, in the wide whole numbers of WIDE-INTEGER, and passes every answer its method gives, the method taking the rows in one order of its own; the two scripts of ALIGN-EDIT and ALIGN-DIFF run their rows along the shorter sequence; ALIGN-EDIT and ALIGN-DIFF are credited again from Wagner & Fischer (1974), read by page, SCAN-TRIE to Fredkin (1960) in place of a dictionary entry, and SCAN-AHO-CORASICK to Aho & Corasick (1975), read by page",
  "0.9.7": "FACT-STORE and FACT-MERGE, the module ground::fact: statements over a table of names held as a set in one order, the same bytes for every order of arrival, and two sets joined with nothing overwritten, every agreement and clash named with both witnesses and each list checked apart; and RANK-MATCH: the best match for a query as one tie group or nothing, BM25's score with each term's part floored at 0 and the margin widened by how far a computed score may lie below the real one",
  "0.9.9": "DATA-BAYES-PREFIX: the fewest words of a document that prove naive Bayes's leading class ahead of every other by given odds, or that none do, each score held as an enclosure so that the odds are proved for the real posterior; and PATTERN-DERIVATIVE, the module ground::pattern: regular patterns with and and not beside or, in one normal form, taken by Brzozowski's derivatives into an automaton under a budget of states, with a second matcher that takes no derivative and checks every list of spans; WIDE-INTEGER's lowered estimate credited to Knuth (1998), not yet read, in place of a source file read only to find where the step comes from; and the refusals of the naive Bayes fold and of the two coders' fold say 2 classes and 2 categories, not classs and categorys",
  "0.9.10": "LEDGER-CLAIM, LEDGER-SUPERSEDE and LEDGER-EXPOSURE, in measure::ledger: the record of one check, its claim and certificate held by their digests and lengths beside one of four verdicts a named checker gave, handed in by whoever ran it; the ruling in force for a key, the same for any order of the list, a fork named and never resolved; and how many of a comparison's calls fell where two routes can differ, or that the set is blind there; and STAT-FLEISS and STAT-PERMUTATION-BLOCK, in measure::stat: how far any number of coders agree beyond chance, multi-pi as exact fractions from a fold that never holds the items, and a permutation test within blocks whose statistic is declared as data, its answer a value with its key that a checker replays",
  "0.9.11": "TALLY-ASSOCIATION, in ground::tally: the association ratio of two words, Church and Hanks's measure, held as its counts and the reach they were counted at, so that two associations are ordered by the ratio over the reach and a threshold in whole bits is decided exactly with no logarithm, and the logarithm given as two fractions with the value between them, the same on every platform; a pair never seen has none and is refused, and one checker counts the marks again and another holds the ends, each with code of its own",
  "0.9.12": "VEC-INT16 and VEC-SPACE, in ground::vec: vectors coded in 16 bits, one dyadic scale a vector as the int8 codes take it, the similarity of two exact and its bound never above the int8 one for the same values; and a space as a value, the declaration of how texts became vectors, named by its digest, under which two rows meet or are refused before either is read, a meeting telling rows that share no slot from a scored zero, and a checker that writes each space again and calls nothing that made the meeting",
  "0.9.13": "NUM-SHOWN, SEED-ROUND and SEED-CHOICE, in ground::num and ground::seed: a decimal as shown read as every value that rounds to it, its two ends and a verdict against a threshold that says only what the text decides; a fraction rounded onto a grid of exact fractions, up with the chance of its remainder, by one uniform draw on a named stream it never moves; and one option drawn in proportion to its weight, or to exp of it, by rejection with no float; each with canonical bytes and a checker of its own that calls nothing of the method",
  "0.9.14": "ASSIGN-MATCHING and ASSIGN-COST, in ground::assign: a largest pairing of a two-sided relation with a cover of its size, which proves it largest and is the same whichever largest pairing is found; and a cheapest one-to-one assignment of a square table of whole-number costs, some cells forbidden, with a price for every row and column that proves it cheapest, the least in order of the cheapest, and whether it is the only one, proved by an order of the rows or by a second; where the allowed cells cannot seat every row, a largest pairing of them with its cover; each with canonical bytes and a checker that reads the input and the answer alone",
  "0.9.15": "CONCEPT-CLOSURE and CONCEPT-IMPLICATIONS, in the new module make::concept: the closed sets of a table of objects and attributes, each the group of all the objects that share some attributes named by everything they share, listed one after another in one order from any point and as far as asked; and the canonical base, the fewest rules from which every rule that holds in the table follows, made by a walk with a stated budget that gives no part of a base; each with canonical bytes and a checker written apart that calls nothing of what made the answer",
  "0.9.16": "ALIGN-COMMON-RUN and ALIGN-RESEMBLANCE, in ground::align: every maximal run of at least a stated number of tokens that two token sequences share, each with its position in both and its length, strictly in order of the two positions, found by one walk along each diagonal with no table and no index, with a checker that proves each run listed; and the exact overlap of two sequences' sets of windows of a stated width, the different windows of each, those in both and the position pairs that hold equal windows, counted from the whole of both with no sketch, no fingerprint and no sample, the resemblance and the two containments exact fractions and a ratio over no window refused; and the refusal of a table of one cell now reads \"a table of 1 cell\"",
  "0.9.17": "GRAPH-STRONG, in ground::graph: the strongly connected parts of weighted rows, their weights not read, by Tarjan's depth-first search with a stack of its own in place of recursion, numbered so that every edge between two parts goes from a lower number to a higher, each part with a tree out of its least node and a tree into it by shortest paths inside it, and a cycle named where the rows have one; with canonical bytes and a checker that reads the rows and the parts alone and passes any true witness of the same parts; and edit_script and diff_script now reserve the room for a script's runs before the first cell, so that every refusal for want of memory comes before any two tokens are compared",
  "0.9.18": "SCORE-PAIRS-IN-ORDER, in measure::score: the pairs of one high item and one low item that a score puts in order, ties and puts the wrong way, counted exactly, and the share in order with a tied pair one half, which is Mann and Whitney's U over the number of pairs where no score is tied; a fold that holds each distinct score with its count on each side, merges in any order and gives its counts by one walk over the scores; canonical bytes, and a checker that compares every pair within a stated budget and calls nothing of the fold",
  "0.9.19": "no new capability: in ground::wide, WIDE-INTEGER gives the floor of a square root with its remainder, the one pair with s² + r = n and 0 ≤ r ≤ 2s, by Newton's iteration on whole numbers, and a check that multiplies once and never divides; WIDE-RATIONAL gives the nearest 64-bit float to a wide fraction, a tie going to the even one and the subnormal floats included, a fraction whose nearest float would pass the largest finite one refused, and a check against the midpoints to the float's two neighbours that refuses nothing",
  "0.9.20": "WIDE-FLOAT, in ground::wide: a wide fraction, or a Rational, as a 64-bit float in a chosen direction, to nearest with a tie to the even float, towards −∞, towards +∞ or towards zero, each first as if the exponent were unbounded, the subnormal floats kept and a zero result keeping the value's sign; past the largest finite float the chosen edge, a refusal, the directions read on the floats with the two infinities added, or the largest float with the value's sign; the largest float at or below a fraction and the smallest at or above it; every finite float as its exact fraction; and checkers that read a claim by its bits or by its value and call nothing of the methods they check. In Python, check_nearest takes an exact value of any size, and from_rational reads an int or a Fraction of any size and refuses a bool, which it read as 0 or 1",
};
function wspdsPage() {
  const path = "/wspds/";
  const trail = [["FastWSP", "/"], ["WSPDS", path]];
  const top = caps.filter((c) => c.cds === 100).length, low = Math.min(...caps.map((c) => c.cds));
  // every score a release has published keeps its place and its anchor, held by no algorithm now or not, since a link
  // may point at it: such a row says who last held it, and until which release
  const values = [...new Set([...caps.map((c) => c.cds), ...W.releases.flatMap((r) => r.scores.map((x) => x.score))])].sort((a, b) => b - a);
  const lastHeld = (v) => { const r = [...W.releases].reverse().find((r) => r.scores.some((x) => x.score === v)); return { r, at: r.scores.filter((x) => x.score === v) }; };
  const byScore = (a, b) => b.cds - a.cds || caps.indexOf(a) - caps.indexOf(b);
  const csv = csvOf(V), json = "/wspds/wspds.json";
  const pct = (n) => Math.round((n / caps.length) * 1000) / 10;
  const body = `<header class="page-head">
  <p class="kicker">A public score · method ${METHOD.n} · fastwsp ${esc(V)} · ${caps.length} algorithms</p>
  <h1>WSPDS</h1>
  <p class="lede big">The Weight-Space Programming Determinism Score: how much of an algorithm's result is fixed by mathematics inside the library, and how much is decided by something outside it. From 0 to 100, where 100 is deterministic.</p>
  <ul class="stats">
    <li><b>${mean(caps)}</b><span>the mean over ${caps.length} algorithms</span></li>
    <li><b>${top}</b><span>score 100</span></li>
    <li><b>${caps.filter((c) => c.cds >= 80).length}</b><span>are Law or Proof: a failure is a bug</span></li>
    <li><b>${low}</b><span>the lowest: an interface, open by design</span></li>
  </ul>
</header>

<section class="sec" aria-labelledby="bands-h">
  <h2 id="bands-h">The ${caps.length} algorithms by band</h2>
  <ul class="hbars">${W.method.bands.map((b) => { const n = caps.filter((c) => c.band === b.band).length; return `<li><span class="hb-name">${bandTag(b.band)} <span class="hb-range">${esc(b.range)}</span></span><svg class="hb-bar" width="100%" height="14" role="img" aria-label="${b.band}: ${n} of ${caps.length}"><rect class="bd-${b.band.toLowerCase()}" x="0" y="1" width="${Math.max(0.6, pct(n))}%" height="12" rx="3"><title>${b.band}: ${n} of ${caps.length}</title></rect></svg><span class="hb-n">${n}</span></li>`; }).join("")}</ul>
  <p class="note">Each band says what kind of test its algorithms need: an equality for Law and Proof, a declared error for Bound, a spread across seeds for Trial, a protocol for Frontier.</p>
</section>

<section class="sec" aria-labelledby="ladder-h">
  <h2 id="ladder-h">From deterministic to open</h2>
  <p>Every algorithm at its score. Each name opens its page, its playground and its score's box.</p>
  <ol class="ladder">${values.map((v) => { const at = caps.filter((c) => c.cds === v); if (!at.length) { const { r, at: was } = lastHeld(v); return `<li id="score-${v}" class="ld-past"><span class="ld-v"><b>${v}</b>${bandTag(was[0].band, v)}</span><span class="ld-list"><span class="ld-none">No algorithm at fastwsp ${esc(W.version)}. Last held until fastwsp ${esc(r.version)} by ${was.map((x) => caps.some((c) => c.code === x.code) ? `<a href="/algorithms/${slug(x.code)}/">${esc(x.name)}</a>` : esc(x.name)).join(", ")}.</span></span></li>`; } return `<li id="score-${v}"><span class="ld-v"><b>${v}</b>${bandTag(at[0].band, v)}</span><span class="ld-list">${at.map((c) => `<a href="/algorithms/${slug(c.code)}/" title="${esc(c.code)}: ${KEYS.map((k) => c[k].points).join(" + ")}">${esc(c.name)}</a>`).join("")}</span></li>`; }).join("")}</ol>
</section>

<section class="sec" id="method" aria-labelledby="method-h">
  <h2 id="method-h">The method <span class="sub">method ${METHOD.n}, unchanged since fastwsp ${esc(METHOD.since)}</span></h2>
  <p class="formula" aria-label="WSPDS equals G plus K plus C plus S"><b>WSPDS</b> = <b>G</b> + <b>K</b> + <b>C</b> + <b>S</b> <span>(0 … 100)</span></p>
  <p>Four parts, each scored on a fixed scale written into the library's design. G is how much its output promises; K how a second party can confirm one output; C the law its cost follows; S what it covers. The parts can score at most 40, 25, 20 and 15, so the guarantee weighs most.</p>
  <div class="parts-grid">${KEYS.map((k) => { const p = partOf(k); return `<section class="part-card" id="part-${k}" aria-labelledby="part-${k}-h">
    <h3 id="part-${k}-h"><b>${k.toUpperCase()}</b> ${esc(cap(p.name))}${p.says ? `<span>${esc(p.says)}</span>` : ""}</h3>
    <table class="levels"><tbody>${p.rows.map((r) => { const n = caps.filter((c) => c[k].points === r.points); return `<tr id="${k}-${r.points}"><th scope="row">${r.points}</th><td>${r.level ? `<strong>${esc(r.level)}</strong>. ` : ""}${md(r.meaning, { inline: true })}${n.length ? `<details class="who-here"><summary>${n.length} algorithm${n.length === 1 ? "" : "s"}</summary>${n.map((c) => `<a href="/algorithms/${slug(c.code)}/">${esc(c.name)}</a>`).join("")}</details>` : `<span class="none">none today</span>`}</td></tr>`; }).join("")}</tbody></table>
  </section>`; }).join("")}</div>
  <h3>Five bands</h3>
  <div class="table-wrap"><table class="bands-table"><thead><tr><th scope="col">Band</th><th scope="col">WSPDS</th><th scope="col">What it means</th><th scope="col">Tested by</th><th scope="col" class="num">Algorithms</th></tr></thead><tbody>${W.method.bands.map((b) => `<tr><th scope="row">${bandTag(b.band)}</th><td class="nowrap">${esc(b.range)}</td><td>${md(b.meaning, { inline: true })}</td><td>${TESTED[b.band]}</td><td class="num">${caps.filter((c) => c.band === b.band).length}</td></tr>`).join("")}</tbody></table></div>
  <h3>Five worked examples</h3>
  <p>As the library's design reads them. The same box stands on every algorithm's page.</p>
  <ul class="examples">${W.method.examples.map((e) => { const c = byCode[e.code]; return c ? `<li>${wspdsBox(c, { how: false })}<div><p class="ex-name"><a href="/algorithms/${slug(c.code)}/">${esc(name(c))}</a> <code>${esc(c.code)}</code></p><p>${md(e.reading, { inline: true })}</p></div></li>` : ""; }).join("")}</ul>
  <p class="callout"><strong>It scores determinism, not usefulness.</strong> The position reader scores ${caps.find((c) => c.code === "READ-POSITION").cds} and fails on every symmetric copy of a network; the programmer's interface scores ${caps.find((c) => c.code === "SOCKET-PROGRAMMER").cds} and is the reason the library exists. The score shows where proofs end and experiments begin, so that each algorithm is tested by the right kind of check.</p>
</section>

<section class="sec" aria-labelledby="strata-h">
  <h2 id="strata-h">By stratum</h2>
  <ul class="hbars strata-bars">${L.strata.map((t) => { const list = caps.filter((c) => c.stratum === t.name), m = mean(list); return `<li><span class="hb-name"><a href="/algorithms/${t.name}/">${t.name}</a> <span class="hb-range">${list.length}</span></span><svg class="hb-bar" width="100%" height="14" role="img" aria-label="${t.name}: mean ${m}"><rect class="mean" x="0" y="1" width="${m}%" height="12" rx="3"><title>${t.name}: mean WSPDS ${m} over ${list.length}</title></rect></svg><span class="hb-n">${m}</span></li>`; }).join("")}</ul>
  <p class="note">The mean WSPDS of each stratum's algorithms, on the scale of 0 to 100. Each stratum may use only those before it; determinism falls as the questions move from what a network is to what a programmer does with it.</p>
</section>

<section class="sec" aria-labelledby="table-h">
  <h2 id="table-h">Every score</h2>
  <div class="filters table-filters" role="search">
    <input type="search" id="wq" placeholder="Find: a name, a code, a stratum" aria-label="Find an algorithm" autocomplete="off" spellcheck="false">
    <div class="chips" role="group" aria-label="Band">${W.method.bands.map((b) => `<button type="button" class="chip" data-band="${b.band}" aria-pressed="false">${b.band}</button>`).join("")}</div>
    <p class="count" id="wcount" aria-live="polite"></p>
    <p class="downloads"><a href="${csv}" download>CSV</a><a href="${json}" download>JSON</a></p>
  </div>
  <div class="table-wrap"><table class="scores" id="scores">
    <thead><tr><th scope="col" data-sort="name">Algorithm</th><th scope="col" data-sort="stratum">Stratum</th>${KEYS.map((k) => `<th scope="col" class="num" data-sort="${k}" title="${esc(cap(partOf(k).name))}, of ${MAX[k]}">${k.toUpperCase()}</th>`).join("")}<th scope="col" class="num" data-sort="cds" aria-sort="descending">WSPDS</th><th scope="col" data-sort="band">Band</th></tr></thead>
    <tbody>${[...caps].sort(byScore).map((c) => `<tr data-band="${c.band}" data-find="${esc(`${c.name} ${c.code} ${c.stratum} ${c.module}`.toLowerCase())}" data-name="${esc(c.name)}" data-stratum="${L.strata.findIndex((t) => t.name === c.stratum)}" data-cds="${c.cds}" data-band-rank="${W.method.bands.findIndex((b) => b.band === c.band)}" ${KEYS.map((k) => `data-${k}="${c[k].points}"`).join(" ")}><th scope="row"><a href="/algorithms/${slug(c.code)}/">${esc(name(c))}</a><code>${esc(c.code)}</code></th><td>${esc(c.stratum)}</td>${KEYS.map((k) => `<td class="num" title="${esc(PART[k][2][c[k].word] || c[k].word)}">${c[k].points}</td>`).join("")}<td class="num"><b>${c.cds}</b></td><td>${bandTag(c.band, c.cds)}</td></tr>`).join("")}</tbody>
  </table></div>
</section>

<section class="sec" id="releases" aria-labelledby="releases-h">
  <h2 id="releases-h">The record</h2>
  <p>The score is published again with every release of the library, from its own index of itself. Each release is read at its tag: the scores, and the method's text, whose fingerprint shows when the method changes. Each release's scores stay here as data, as they were published.</p>
  <div class="table-wrap"><table class="record"><thead><tr><th scope="col">fastwsp</th><th scope="col">Date</th><th scope="col" class="num">Scored</th><th scope="col" class="num">Mean</th>${W.method.bands.map((b) => `<th scope="col" class="num">${b.band}</th>`).join("")}<th scope="col">What changed</th><th scope="col">Method</th><th scope="col">Data</th></tr></thead>
  <tbody>${[...W.releases].reverse().map((r) => `<tr id="${releaseId(r.version)}"${r.version === V ? ' class="now"' : ""}><th scope="row"><a href="${SITE.repo}/blob/v${esc(r.version)}/${esc(r.index)}" rel="noopener">${esc(r.version)}</a></th><td class="nowrap">${esc(r.date)}</td><td class="num">${r.n}</td><td class="num">${r.mean}</td>${W.method.bands.map((b) => `<td class="num">${r.bands[b.band] ?? 0}</td>`).join("")}<td>${!r.changes ? `<a href="${groupOf(r.version)}">the first published</a>` : r.changes.method ? "the method changed" : r.changes.changed.length || r.changes.added.length || r.changes.removed.length ? [r.changes.changed.length && esc(`${r.changes.changed.length} rescored (${r.changes.changed.map((x) => `${x.code} ${x.from} → ${x.to}`).join(", ")})`), r.changes.added.length && `<a href="${groupOf(r.version)}">${r.changes.added.length} added</a> (${r.changes.added.map((x) => (byCode[x] ? `<a href="/algorithms/${slug(x)}/">${esc(x)}</a>` : esc(x))).join(", ")})`, r.changes.removed.length && esc(`${r.changes.removed.length} removed`), RELEASE_NOTES[r.version] && esc(RELEASE_NOTES[r.version])].filter(Boolean).join("; ") : RELEASE_NOTES[r.version] ? esc(`no score change; ${RELEASE_NOTES[r.version]}`) : "nothing"}</td><td>${W.methods.find((m) => m.fingerprint === r.fingerprint).n} <code title="the method's fingerprint">${esc(r.fingerprint.slice(0, 8))}</code></td><td><a href="${csvOf(r.version)}" download>CSV</a></td></tr>`).join("")}</tbody></table></div>
</section>

<section class="sec" aria-labelledby="use-h">
  <h2 id="use-h">Use it</h2>
  <p>Cite it as <q>WSPDS (Weight-Space Programming Determinism Score), method ${METHOD.n}, fastwsp ${esc(V)}, ${SITE.url}/wspds/</q>. The scores are data: <a href="${csv}" download>CSV</a> and <a href="${json}" download>JSON</a>, under the library's licence, Apache-2.0.</p>
  <p>Where they come from: the library's registry, which its tests hold to the code; the <a href="${esc(W.sources.index)}" rel="noopener">score index</a> fastwsp publishes at the same release; and the method in <a href="${LP.at.get(W.sources.design.split("#")[1])}">§4 of its design</a>. This site is built only when the three agree. In the design and the registry the same score is named the Core Determinism Score (CDS).</p>
</section>`;
  const ld = [{
    "@context": "https://schema.org", "@type": "Dataset",
    name: "WSPDS: the Weight-Space Programming Determinism Score", alternateName: ["WSPDS", "Core Determinism Score (CDS)"],
    description: `How much of each of fastwsp's ${caps.length} algorithms' results is fixed by mathematics inside the library: WSPDS = G + K + C + S, from 0 to 100, where 100 is deterministic. Method ${METHOD.n}, fastwsp ${V}.`,
    url: SITE.url + path, version: `method ${METHOD.n}, fastwsp ${V}`, dateModified: REL.date, license: "https://www.apache.org/licenses/LICENSE-2.0",
    creator: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
    isBasedOn: [W.sources.index, W.sources.design],
    measurementTechnique: "WSPDS = G (guarantee, 0-40) + K (checkability, 0-25) + C (cost law, 0-20) + S (scope, 0-15), as fastwsp's design §4 defines them",
    variableMeasured: [...KEYS.map((k) => ({ "@type": "PropertyValue", name: `${k.toUpperCase()}, ${partOf(k).name}`, minValue: 0, maxValue: MAX[k] })), { "@type": "PropertyValue", name: "WSPDS", minValue: 0, maxValue: 100 }],
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: SITE.url + csv }, { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: SITE.url + json }],
  }];
  write(path, page({ path, title: `WSPDS: the Weight-Space Programming Determinism Score of ${caps.length} algorithms | ${SITE.name}`, description: `A public score for every algorithm of weight-space programming: how much of its result is fixed by mathematics, from 0 to 100. Mean ${mean(caps)}; the method, the record and the data.`, trail, section: "wspds", body, ld }));

  // the data, for anyone to take: one row per algorithm at every release (the pinned one from the registry, each one
  // before it as its own index had it, so that a file once published stays as it was), and the method with the record
  mkdirSync(join(root, "public/wspds"), { recursive: true });
  const q = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s ?? ""));
  const pageOf = (code) => (byCode[code] ? `${SITE.url}/algorithms/${slug(code)}/` : "");
  for (const r of W.releases) {
    const rows = r.version === V
      ? caps.map((c) => [c.code, c.name, c.stratum, c.module, c.g.letter, c.g.points, c.k.points, c.c.points, c.s.points, c.cds, c.band, pageOf(c.code)])
      : r.scores.map((s) => { if (!s.name || !s.stratum || !s.module || !s.class) throw new Error(`src/data/wspds.json: fastwsp ${r.version}'s rows have no name, stratum, module or class: run npm run wspds`);
        return [s.code, s.name, s.stratum, s.module, s.class, s.g, s.k, s.c, s.s, s.score, s.band, pageOf(s.code)]; });
    writeFileSync(join(root, "public", csvOf(r.version)), [CSV_HEAD, ...rows.map((x) => x.map(q).join(","))].join("\n") + "\n");
  }
  writeFileSync(join(root, "public", json), JSON.stringify({
    name: "WSPDS", long: "Weight-Space Programming Determinism Score", version: V, method: { n: METHOD.n, fingerprint: METHOD.fingerprint, since: METHOD.since, formula: "WSPDS = G + K + C + S", ...W.method },
    sources: W.sources, record: W.releases.map(({ scores, ...r }) => ({ ...r, csv: SITE.url + csvOf(r.version) })),
    scores: caps.map((c) => ({ code: c.code, name: c.name, stratum: c.stratum, g: c.g.points, k: c.k.points, c: c.c.points, s: c.s.points, wspds: c.cds, band: c.band, url: `${SITE.url}/algorithms/${slug(c.code)}/` })),
  }, null, 1) + "\n");
}

// ---------------------------------------------------------------- the second notebook, as it was stored
// its cells as the notebook holds them, its output as it printed it; nothing of it runs here: its laws run against
// the Python package, and the library's gate runs them again
function scaffoldPage() {
  const path = "/notebook/scaffold/";
  const trail = [["FastWSP", "/"], ["Notebook", "/notebook/"], [SC_TITLE, path]];
  const green = SC.laws.filter((l) => l.state === "green").length;
  const body = `<header class="page-head">
  <p class="kicker">fastwsp ${esc(V)} · ${esc(SC.file)} · its stored output</p>
  <h1>${esc(SC_TITLE)}</h1>
  <p class="lede">fastwsp's second notebook. <a href="${NB}" rel="noopener">The first</a> states what each algorithm does and checks it; this one states how the algorithms rest on one another, in ${words(SC.laws.length)} laws, and names for each the test that holds the same law in the library's gate.</p>
  <p class="note nb-stored">This is the notebook as it was stored at v${esc(V)}, with what it printed. Its laws run against fastwsp's Python package, and <code>tests/test_notebook.py</code> runs them again in the library's gate and holds this stored output to a fresh run. ${cap(words(green))} of the ${words(SC.laws.length)} laws are green.</p>
  <div class="nb-run" id="run-laws">
    <p>The same laws, written again in JavaScript, run here in your browser through fastwsp's WebAssembly build, in a Web Worker: what each cell prints is set under what it printed when the notebook was stored, and checked against it, character for character.</p>
    <p class="live-top"><button type="button" class="btn">Run the ${words(SC.laws.length)} laws here</button> <span class="live-status" role="status" aria-live="polite">Not run yet.</span></p>
  </div>
  <p class="nb-links"><a class="btn ghost" href="${esc(SC.source)}" rel="noopener">Read it on GitHub</a><a class="btn ghost" href="/notebook/">The first notebook's checks, run here</a></p>
</header>
<nav class="sec nb-index" aria-labelledby="laws-h">
  <h2 id="laws-h">The ${words(SC.laws.length)} laws, and the tests that hold them</h2>
  <ol>${SC.laws.map((l) => `<li><a href="#law-${l.n}">${esc(cap(l.claim))}</a> <span class="nb-held">${esc(l.path)}::${esc(l.test)}</span></li>`).join("")}</ol>
</nav>
<article class="sec nb-doc">
${notebookHtml(SC, { repo: SITE.repo, codes: new Set(caps.map((c) => c.code)), local: (h) => { const [f, a] = h.split("#"); return f === LP.D.file ? (a ? LP.at.get(a) ?? null : "/lld/") : null; }, mapOf: (codes) => `<div class="nb-map"><p class="nb-map-h">How the algorithms these laws name stack</p>${stackMap(L, codes, { named: "named by a law above", caption: "Edged in colour, what the laws above name; the rest, what those rest on, a row a level." })}</div>` })}
</article>`;
  const description = `fastwsp's second notebook, at ${V}: ${SC.laws.length} laws of how its algorithms rest on one another, from Parnas's levels and the transitive reduction to symmetry, intervals and folds, run again in your browser.`;
  // an article on the notebook at the tag, about the algorithms its laws name
  const named = [...new Set(SC.laws.flatMap((l) => l.codes))].filter((code) => caps.some((c) => c.code === code));
  const ld = [{ "@context": "https://schema.org", "@type": "TechArticle", headline: SC_TITLE, description, url: SITE.url + path, inLanguage: "en", isAccessibleForFree: true,
    author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url, sameAs: [SITE.author.linkedin] },
    isBasedOn: { "@type": "SoftwareSourceCode", name: SC.file, url: SC.source, version: V, programmingLanguage: "Python", license: "https://www.apache.org/licenses/LICENSE-2.0" },
    hasPart: { "@type": "SoftwareSourceCode", name: `The ${SC.laws.length} laws, in JavaScript`, programmingLanguage: "JavaScript", runtimePlatform: "browsers, through WebAssembly, in a Web Worker", url: `${SITE.url}${path}#run-laws` },
    about: named.map((code) => ({ "@type": "DefinedTerm", name: name(caps.find((c) => c.code === code)), termCode: code, url: `${SITE.url}/algorithms/${slug(code)}/`, inDefinedTermSet: `${SITE.url}/algorithms/` })) }];
  write(path, page({ path, title: `${SC_TITLE}: fastwsp's second notebook | ${SITE.name}`, description, type: "article", ld, trail, section: "notebook", body, scripts: ["/src/notebook/scaffold.js"] }));
}

// ---------------------------------------------------------------- the playground: plays in word space
// One frame (src/play/): the dials across its top, the text's words at its left, the picture in its middle and the
// play's steps at its right, each step an algorithm with its rule. Each play has a page of its own in that frame. The
// frame and the text built in are written here, so a page reads whole before any script runs; src/play/frame.js and
// the play's own page script bring it to life.
const PLAY = "/play/", PLAY_FIND = "/play/find/", PLAY_GUESS = "/play/guess/", PLAY_TURNS = "/play/turns/", PLAY_WEIGH = "/play/weigh/", PLAY_LEARN = "/play/learn/", PLAY_WRITE = "/play/rules/", PLAY_SQUEEZE = "/play/squeeze/", PLAY_STOPS = "/play/stops/";
// The plays: where each is, its name, and a line on what a reader does there (said under every other play).
const PLAYS = [
  [PLAY, "What lights up", "Pick a word of a text and watch which other words light up around it, step by step."],
  [PLAY_FIND, "Find and score", "Ask a text a question: its passages are ranked for your words, and the ranking is scored against the passages you mark as answering it."],
  [PLAY_GUESS, "Ask to guess", "One passage of a text is hidden. Find it by asking whether it holds a word, with what every question is worth told before you ask."],
  [PLAY_TURNS, "Where it turns", "See where a text moves from one subject to the next, and how the cuts made there score against the text's own paragraphs."],
  [PLAY_WEIGH, "Weigh the words", "Type a sentence and watch its words pull it towards one part of a text or another, each by a weight counted from the text."],
  [PLAY_LEARN, "Learn by mistakes", "A network that starts at nought learns which part of a text a sentence is from, moving its weights only when it is wrong."],
  [PLAY_WRITE, "Write the rules", "Write a list of rules, a word and a part each. It is compiled into a network, and read back out of the weights, shuffled or not."],
  [PLAY_SQUEEZE, "Squeeze the words", "A text's words are hashed into fewer and fewer slots, the words of a slot sharing one weight. Watch how long the network still tells the text's parts apart."],
  [PLAY_STOPS, "Where it stops", "A full stop ends a sentence, unless it closes an abbreviation. Watch a text's own counts find which words are which, and its sentences cut again as it is read."],
];
// each play's steps, in the order it takes them: the algorithm, and what it does here
const LIGHTS = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules."],
  ["LEX-PORTER", "Each word into its stem, by Porter's rules: tides and tide are one term."],
  ["GRAPH-ROWS", "Two terms within a few words of each other in a sentence are joined, as often as they stand so."],
  ["GRAPH-PROPAGATE", "The walk's first steps from the word picked, in whole numbers, every floor counted: the lights spreading."],
  ["RANK-PAGERANK", "Where the walk settles: its top k proved in order, or given as a group where two cannot be told apart."],
];
const FIND = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A passage is a sentence, a few of them, or a paragraph."],
  ["LEX-PORTER", "Each word of the text and of the question into its stem, so tides in the question finds tide in the text."],
  ["RANK-BM25", "Every passage scored for the question's terms, in whole numbers at 2³²: a rare term counts for more, each repeat for less, and a long passage is held to its length."],
  ["RANK-PRECISION-AT-K", "Of the first k passages, the share that are marked: an exact fraction."],
  ["RANK-DCG", "The marks' gain cumulated down the ranking, and the same with each rank's gain divided by the logarithm of its rank."],
  ["RANK-AVERAGE-PRECISION", "The precision at each marked passage, averaged over all that are marked: one number for the whole order."],
  ["RANK-NDCG", "Both gains over what the best order of the same marks would give: 1 is an order that could not be better."],
];
const GUESS = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A passage is a sentence, a few of them, or a paragraph."],
  ["LEX-PORTER", "Each word into its stem, so a question about tide is also one about tides."],
  ["SEED-STREAMS", "Which passage is hidden: a draw from a stream named for this play, fixed by the game's number alone."],
  ["BITS-SET", "The passages that hold a word and the passages still possible, each a set of bits: how many of the possible hold the word is counted on the two, and an answer narrows the possible in place."],
  ["STAT-INFORMATION-GAIN", "What each question is worth, in bits, enclosed between two doubles; the best chosen exactly, a tie given whole."],
];
const TURNS = [
  ["LEX-SPLIT", "The text into sentences and words, by the splitter's rules. Its paragraphs are set aside: they are what the cuts are held against."],
  ["LEX-PORTER", "Each word into its stem, so tides and tide are one term on either side of a gap."],
  ["LEX-TEXTTILING", "The text a sequence of words at a time, and each gap between two sequences scored by how alike the words before it and after it are: a cosine, as a whole number."],
  ["LEX-TEXTTILING-DEPTH", "The scores smoothed, each gap's depth below the peaks either side of it, and the valleys deep enough under each cutoff: the cuts. Every step is exact."],
  ["STAT-PK", "A probe slid along the text. Where the cuts put a boundary inside it and the turns none, or the turns one and the cuts none, the probe counts: the share of probes that count."],
  ["STAT-WINDOWDIFF", "The same probe held to more: it counts wherever the cuts and the turns do not put as many boundaries inside it. Read from the same pass as the measure before."],
];
const WEIGH = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A sentence is a document, and the parts are cut at paragraph breaks where the text has enough of them."],
  ["LEX-PORTER", "Each word into its stem, so tide in a sentence typed is tides in the text."],
  ["SEED-STREAMS", "How the sentences are dealt into five hands for the test: a draw for each sentence from a stream named for this play, fixed by the deal's number alone."],
  ["DATA-NAIVE-BAYES", "How often each word stands in each part, counted as a fold, and the counts compiled into a network of one layer: a weight a word a part, each a logarithm as a whole number."],
  ["TEXT-GRAMMAR", "The network's weights for the words of the sentence on the scale, written out in fastwsp's grammar for networks and read back."],
  ["NET-FORWARD", "The sentence through the network: each part's own share and the weights of the sentence's words, added. Exact."],
  ["NET-REJECT-OPTION", "The part with the largest sum is the answer, unless its lead over the next is within the margin: then no answer."],
  ["STAT-SELECTIVE", "Over every sentence weighed by a network that never read it: how many are answered, and what share of the answers are wrong."],
];
const LEARN = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A sentence is one thing to learn from, and the parts are cut at paragraph breaks where the text has enough of them."],
  ["LEX-PORTER", "Each word into its stem, so tides and tide are one input of the network."],
  ["SEED-STREAMS", "The order the sentences are read in, and the hands they are dealt into for the test: a draw for each sentence from a stream named for this play, fixed by the order's number alone."],
  ["TEXT-GRAMMAR", "The network the learning starts from, written in fastwsp's grammar for networks: one line, an input a term and an output a part, every weight nought."],
  ["REPAIR-PERCEPTRON", "The sentences read in order, pass after pass. Where the network gives one to the wrong part, its words are added to the right part's row and taken from the wrong one's. Every mistake is kept. The averaged weights are each weight's exact mean over every sentence of every pass."],
  ["NET-FORWARD", "Each sentence held out, through the two networks learned without its hand: the part with the largest sum, a tie to the lowest."],
  ["DATA-NAIVE-BAYES", "The same sentences answered by counting, as Weigh the words counts, without the same hand: something to hold the learning against."],
  ["STAT-MCNEMAR", "Whether learning and counting differ on the sentences neither read: the chance of a split as uneven as theirs, an exact fraction where it fits."],
];
const SQUEEZE = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A sentence is a document, and the parts are cut at paragraph breaks where the text has enough of them."],
  ["LEX-PORTER", "Each word into its stem, so tides and tide fall in one slot."],
  ["SEED-STREAMS", "How the sentences are dealt into five hands for the test: the deal Weigh the words opens with."],
  ["LEX-HASHING", "Each stem hashed by FNV-1a to a number of 64 bits. Its slot is the remainder of that number by the number of slots: no list of words is kept. Counted too: how many words fall in each slot."],
  ["DATA-NAIVE-BAYES", "How often each slot is met in each part, counted as a fold at every number of slots, and each count compiled into a network of one layer: a weight a slot a part. A sentence held out is answered by adding the weights of its slots."],
  ["STAT-SELECTIVE", "Over every sentence answered by a network that never read it: how many are right at each number of slots, and where the squeezed network does better or worse than every word its own."],
  ["STAT-MCNEMAR", "Whether the squeeze made a difference: the chance of a split as uneven as its losses and wins, an exact fraction where it fits."],
  ["TEXT-GRAMMAR", "The weights of the slots the sentence in view falls in, written out in fastwsp's grammar for networks and read back, at every number of slots."],
  ["NET-FORWARD", "The sentence in view through each network: each part's own share and the weights of the sentence's slots, added. Exact."],
  ["NET-REJECT-OPTION", "The part with the largest sum is the answer, unless its lead is one the rounding of the logarithms could have made: then no answer."],
];
const WRITE = [
  ["LEX-SPLIT", "The text into paragraphs, sentences and words, by the splitter's rules. A sentence is what a rule answers, and the parts are cut at paragraph breaks where the text has enough of them."],
  ["LEX-PORTER", "Each word into its stem, so a rule on tide is a rule on tides."],
  ["SEED-STREAMS", "The hands the sentences are dealt into for the test, and the orders and scales of a shuffle: draws from two streams named for this play."],
  ["STAT-INFORMATION-GAIN", "The next rule's word: of the sentences no rule has answered, the word that tells most of their parts, in bits, chosen exactly."],
  ["BUILD-DECISION-LIST", "The list compiled into a network: two units a word that make a step, a unit a rule, an output a part, the rules weighed by powers of two."],
  ["COUNT-PARAMS", "The weights the network has, counted."],
  ["COUNT-COMPILED", "The weights the size law says the compiler writes for so many rules and parts, said before it compiles."],
  ["TABLE-EXHAUSTIVE", "The network's outputs at every way the list's words can stand in a sentence."],
  ["TABLE-AGREEMENT", "The share of those ways at which the network decides as the list does: all of them."],
  ["READ-STRUCTURE", "The list read back from the weights alone, by what they do: whatever the order of the units and their scale."],
  ["READ-POSITION", "The reader that looks only where the compiler puts things: the control, which a shuffle leaves with nothing to read."],
  ["SYM-PERMUTE", "The units of a hidden layer put in another order, the weights into them and out of them moving with them."],
  ["SYM-RESCALE", "A unit scaled on its way in and by one over that on its way out: every weight about it another number, its work the same."],
  ["TABLE-SAME-FUNCTION", "Whether the shuffled network gives the compiled one's outputs at every point."],
  ["COUNT-EDIT", "How many weights the shuffle left other than they were, and how many differ once both are in one form."],
  ["SYM-CANONICAL", "Both networks brought to one form, each layer's units ordered and scaled the same way, to be held weight against weight."],
  ["DATA-NAIVE-BAYES", "The sentences of a hand answered by counting, as Weigh the words counts, without that hand: something to hold the lists against."],
  ["STAT-MCNEMAR", "Whether the lists suggested and counting differ on the sentences neither read: the chance of a split as uneven as theirs, an exact fraction where it fits."],
];
const STOPS = [
  ["LEX-SPLIT", "The text into sentences by the splitter's rules, more than once: with no list of abbreviations, which gives the pieces; with every type the counts ever make one; with the list as it ends; and with that list and the one delivered."],
  ["LEX-PORTER", "Each word into its stem, as every play reads a text. This play does not use the stems."],
  ["LEX-PUNKT", "Each word that stands before a full stop, counted with one and without as the pieces are read. At every step its score, enclosed between two doubles, and what the score makes of it: an abbreviation, an ordinary word, or undecided."],
];
const playSteps = (list) => list.map(([code, does]) => { const c = caps.find((x) => x.code === code); if (!c) throw new Error(`the playground names ${code}, which the library does not hold`); return { c, does }; });
// The frame, as every play's page has it. What is a play's own: its dials, what its list of words is for, the title
// over its picture, its views (the first one shown), the row under the title, the views' panes, the answer the page
// opens with, and its steps; and, where they are not every play's, the name of the text built in and what stands
// under the list until the page has read the text.
function playFrame({ path, dials, hint, title, views, row, panes, answer, steps, text = "Four passages, built in", note = "The text's terms, the commonest first, are listed here once the page has read it." }) {
  return `<div class="pg" id="pg" data-view="${views[0][0]}">
  <div class="pg-bar">
    <div class="pg-plays"><nav class="pg-play" aria-label="The plays"><span class="pg-k">The play</span> ${PLAYS.map(([p, n]) => (p === path ? `<strong aria-current="page">${esc(n)}</strong>` : `<a href="${p}">${esc(n)}</a>`)).join(" ")}</nav><button type="button" class="pg-on" id="pg-on" tabindex="-1" aria-hidden="true" title="More plays" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
    <label class="pg-ctl"><span>Text</span><select id="pg-text"><option value="">${esc(text)}</option></select></label>
    <button type="button" class="pg-btn" id="pg-load">Load a text…</button><input type="file" id="pg-file" class="pg-file" accept=".txt,.text,.md,.markdown,.html,.htm,text/plain,text/markdown,text/html" tabindex="-1" aria-hidden="true">
    <button type="button" class="pg-btn" id="pg-forget" hidden>Forget it</button>
    ${dials}
    <button type="button" class="pg-ico" id="pg-full" aria-label="Full screen" title="Full screen" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
  </div>
  <aside class="pg-words" aria-labelledby="pg-words-h">
    <p class="pg-h" id="pg-words-h">The words <span>${hint}</span></p>
    <input type="search" id="pg-find" class="pg-find" placeholder="Find a word" aria-label="Find a word of the text" autocomplete="off" spellcheck="false">
    <ol class="pg-list" id="pg-list"></ol>
    <p class="pg-note" id="pg-words-note">${esc(note)}</p>
  </aside>
  <section class="pg-stage" aria-labelledby="pg-title">
    <div class="pg-stage-head">
      <p class="pg-h pg-title" id="pg-title">${title}</p>
      <div class="pg-seg" role="radiogroup" aria-label="What is shown">
        ${views.map(([v, label], i) => `<button type="button" role="radio" data-view="${v}" aria-checked="${i === 0}">${label}</button>`).join("")}
      </div>
    </div>
${row}
${panes}
    <p class="pg-read" id="pg-read" aria-live="polite"></p>
  </section>
  <section class="pg-found" aria-labelledby="pg-found-h">
    <p class="pg-h" id="pg-found-h">What it found <span>and how far it is proved</span></p>
    <div class="pg-answer" id="pg-answer" aria-live="polite">${answer}</div>
  </section>
  <aside class="pg-maths" aria-labelledby="pg-maths-h">
    <p class="pg-h" id="pg-maths-h">The play, step by step <span>each an algorithm of fastwsp</span></p>
    <ol class="pg-steps">
${steps.map(({ c, does }) => `      <li data-code="${c.code}">
        <p class="pg-step-h"><a href="/algorithms/${slug(c.code)}/">${esc(name(c))}</a> <span class="pg-ms" data-ms="${c.code}"></span></p>
        <p class="pg-does">${esc(does)}</p>
        ${ruleOf(c)}
        <p class="pg-who"><code>${esc(c.code)}</code> ${peopleLine(c)}</p>
      </li>`).join("\n")}
    </ol>
  </aside>
  <p class="pg-foot"><span id="pg-status" role="status">Not run yet.</span><span class="pg-meta" id="pg-meta">fastwsp ${esc(V)}</span></p>
</div>`;
}
// what every play's page says of the rules it reads by, of its stack, and of a text of the reader's own
const PLAY_RULES = `The text is read by rules, not by a model. A splitter's rules cut it into sentences and words, Porter's rules of 1980 take each word to its stem, and a list of common words (the, of, and) says which words are left out. All three are plain files this page serves, and you can read them: <a href="/text/lex-splitter.txt">the splitter's rules</a>, <a href="/text/lex-porter-1980.txt">Porter's rules</a> and <a href="/text/stop-english.txt">the stop list</a>. fastwsp holds no language of its own.`;
const playStack = (codes) => `<section class="sec play-sec" aria-labelledby="pl-stack">
  <h2 id="pl-stack">How its algorithms stack</h2>
  <p>The play calls ${words(codes.length)} of fastwsp's ${caps.length} algorithms. Each rests on others, down to exact rationals.</p>
  ${stackMap(L, codes, { named: "called by this play", caption: "Edged in colour, what the play calls; the rest, what those rest on, a row a level." })}
</section>`;
// Under every play, the other plays by name, each with its line: the bar's row shows as many names as it has room for.
const playOthers = (path) => `<section class="sec play-sec" aria-labelledby="pl-plays">
  <h2 id="pl-plays">The other plays</h2>
  <p>The playground has ${words(PLAYS.length)} plays, each on a page of its own. A text you load in one is there in the others.</p>
  <ul class="play-others">
${PLAYS.filter(([p]) => p !== path).map(([p, n, does]) => `    <li><a href="${p}">${esc(n)}</a> ${esc(does)}</li>`).join("\n")}
  </ul>
</section>`;
const PLAY_KEPT = `Load a text file, a Markdown file or a saved web page, or drop one on the frame. The page takes its words as plain text and keeps them in your browser's private file system, and every play after reads them from there; the text is still there on your next visit, until you forget it. Where a browser offers no private file system, as some private windows do not, the text is kept for the visit. Nothing is sent anywhere, and a word of your text is never put in the page's address.`;
const playLd = ({ path, title, description, steps }) => [{ "@context": "https://schema.org", "@type": "WebApplication", name: title, url: SITE.url + path, description, inLanguage: "en", isAccessibleForFree: true,
  applicationCategory: "EducationalApplication", operatingSystem: "Any", browserRequirements: "JavaScript, WebAssembly and Web Workers", softwareVersion: V,
  author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url, sameAs: [SITE.author.linkedin] },
  about: steps.map(({ c }) => ({ "@type": "DefinedTerm", name: name(c), termCode: c.code, url: `${SITE.url}/algorithms/${slug(c.code)}/`, inDefinedTermSet: `${SITE.url}/algorithms/` })) }];

function playPage() {
  const path = PLAY, trail = [["FastWSP", "/"], ["Play", path]];
  const steps = playSteps(LIGHTS), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Play in word space</h1>
  <p class="lede">A text, taken apart into its words by rules you can read, and a play on those words that fastwsp runs in your browser and proves as far as it says. Pick a word and watch what lights up around it. Load a text of your own to play on: it stays in your browser.</p>
</header>
${playFrame({
    path, steps, hint: "pick one to start from",
    dials: `<label class="pg-ctl"><span>Joined within</span><select id="pg-window">${PLAY_WINDOWS.map((w) => `<option value="${w}"${w === PLAY_DEFAULTS.window ? " selected" : ""}>${w} words</option>`).join("")}</select></label>
    <label class="pg-ctl"><span>Walks on <i>d</i></span><input type="range" id="pg-d" min="0" max="${PLAY_D.length - 1}" step="1" value="${PLAY_D.indexOf(PLAY_DEFAULTS.d)}" list="pg-d-stops"><output id="pg-d-out" for="pg-d">${PLAY_DEFAULTS.d}</output></label>
    <datalist id="pg-d-stops">${PLAY_D.map((d, i) => `<option value="${i}" label="${d}"></option>`).join("")}</datalist>
    <label class="pg-ctl"><span>Top <i>k</i></span><select id="pg-k">${PLAY_KS.map((k) => `<option${k === PLAY_DEFAULTS.k ? " selected" : ""}>${k}</option>`).join("")}</select></label>`,
    title: `What lights up around <b id="pg-seed">a word</b>`,
    views: [["text", "the text"], ["steps", "the steps"], ["table", "the table"]],
    row: `    <div class="pg-time">
      <button type="button" class="pg-btn pg-replay" id="pg-replay" disabled>Play the steps</button>
      <label class="pg-ctl pg-ctl-t"><span>Step</span><input type="range" id="pg-t" min="0" max="32" step="1" value="32" disabled><output id="pg-t-out" for="pg-t">–</output></label>
    </div>`,
    panes: `    <div class="pg-view pg-text" id="pg-view-text" tabindex="0" role="group" aria-label="The text, each term lit by the share of the walk's time it holds">
${PIECES.map((p) => `      <p>${esc(p)}</p>`).join("\n")}
    </div>
    <div class="pg-view pg-steps" id="pg-view-steps" hidden><svg id="pg-chart" class="pg-chart" role="img" aria-labelledby="pg-chart-cap"></svg><p class="pg-cap" id="pg-chart-cap">Each term's share of the walk after each of its first steps, the top k named at the right; the word picked holds the rest and is not drawn.</p></div>
    <div class="pg-view pg-table" id="pg-view-table" hidden><table><thead><tr><th scope="col">Place</th><th scope="col">Term</th><th scope="col" class="n">Share of the walk</th><th scope="col" class="n pg-wide">In the text</th><th scope="col" class="n pg-wide">Joined to</th></tr></thead><tbody id="pg-rows"></tbody></table></div>`,
    answer: `<p>This page needs JavaScript, WebAssembly and Web Workers to run the play. The text it plays on is beside this, and the rules it follows are below.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>Two terms are joined when they stand within a few words of each other in one sentence, once for each time they do. From the word you pick, a walk follows a join with chance <i>d</i>, more often where two terms stand together more often, and otherwise goes back to the word. The share of its time the walk spends on a term is that term's personalised PageRank, and the terms it spends most on are what lights up.</p>
  <p>The walk's first steps are counted in whole numbers at a scale of 2<sup>62</sup>. Every rounding is a floor, and the floors are counted, so each value drawn is known to lie at the true one or just under it. Where the walk settles is iterated in doubles and comes with a proved distance from the true PageRank. The top <i>k</i> are given in order only where that distance cannot change the order: two terms it cannot tell apart are given as one group, never split by a rounding.</p>
  <p>With what it found, the page counts the whole play again in plain JavaScript numbers, with nothing of fastwsp's, and says whether the two agree. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>A text may be up to ${most} characters. The play counts all of it; the page draws its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and lists its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const description = `A playground for words, run by fastwsp ${V} in your browser: pick a word of a text and watch what lights up around it, by personalised PageRank with its order proved. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Play in word space: what lights up around a word | ${SITE.name}`, description, type: "website", ld: playLd({ path, title: "Play in word space", description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/lights-page.js"] }));
}

// The second play. The ranking the page opens with, for the first of the text's own questions, is counted here as
// the page's Worker counts it, and written by what the page writes it with (src/play/find-view.js): the page reads
// whole before any script runs, and a test holds what is written against a fresh count.
function findPage() {
  const path = PLAY_FIND, trail = [["FastWSP", "/"], ["Play", PLAY], ["Find and score", path]];
  const steps = playSteps(FIND), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const first = FIND_TOPICS[0];
  const W = playRead(api, rules, PIECES.join("\n\n"), undefined, find.asks({ question: first.q }));
  const r = find.run(api, W, find.settle(W, { ...find.DEFAULTS, question: first.q, marks: findMarks(first) }));
  const counted = find.check(W, r);
  if (!(counted.scores && counted.order && counted.measures)) throw new Error("Find and score: the ranking the page opens with is not what a second count gives");
  const n = Math.min(r.k, r.ndcg.lo.length), rank = new Uint32Array(r.N);
  r.order.forEach((p, i) => { rank[p] = i; });
  const [inorder, drawn] = textHtml(W, r, rank);
  // what the page says of the first question's marks is held here: one marked sentence shares no word with it
  if (Array.from(r.gains).filter((g, i) => g > 0 && r.scores[i] === "0").length !== 1) throw new Error("Find and score: the page says one marked sentence of its first question scores 0, and that is no longer so");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Find and score</h1>
  <p class="lede">Ask a text a question. fastwsp ranks the text's passages for the question's words, by BM25 in whole numbers, and scores the ranking against the passages you mark as answering it: how many of the first few are right, and how near the order is to the best one. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to ask with it",
    dials: `<label class="pg-ctl"><span>A passage is</span><select id="pg-size">${find.SIZES.map((s) => `<option value="${s}"${s === find.DEFAULTS.size ? " selected" : ""}>${s === 0 ? "a paragraph" : s === 1 ? "a sentence" : `${s} sentences`}</option>`).join("")}</select></label>
    <label class="pg-ctl"><span>Repeats count <i>k</i><sub>1</sub></span><input type="range" id="pg-k1" min="0" max="${find.K1.length - 1}" step="1" value="${find.K1.indexOf(find.DEFAULTS.k1)}"><output id="pg-k1-out" for="pg-k1">${find.DEFAULTS.k1}</output></label>
    <label class="pg-ctl"><span>Length counts <i>b</i></span><input type="range" id="pg-b" min="0" max="${find.B.length - 1}" step="1" value="${find.B.indexOf(find.DEFAULTS.b)}"><output id="pg-b-out" for="pg-b">${find.DEFAULTS.b}</output></label>
    <label class="pg-ctl"><span>Top <i>k</i></span><select id="pg-k">${find.KS.map((k) => `<option${k === find.DEFAULTS.k ? " selected" : ""}>${k}</option>`).join("")}</select></label>`,
    title: `Passages found for <span class="pg-terms" id="pg-terms">${termsHtml(W, r)}</span>`,
    views: [["ranking", "the ranking"], ["scores", "the scores"], ["text", "the text"]],
    row: `    <div class="pg-time pg-asking">
      <label class="pg-ctl pg-ctl-q"><span>Question</span><input type="search" id="pg-ask" class="pg-ask" value="${esc(first.q)}" placeholder="Ask the text a question" maxlength="300" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
      <button type="button" class="pg-btn" id="pg-go">Find</button>
      <label class="pg-ctl" id="pg-topic-ctl"><span>Ready-made</span><select id="pg-topic">${FIND_TOPICS.map((t, i) => `<option value="${i + 1}"${i ? "" : " selected"}>${esc(t.q)}</option>`).join("")}<option value="own">A question of your own</option></select></label>
      <span class="pg-marked" id="pg-marked">${r.relevant} passages marked</span>
      <button type="button" class="pg-btn" id="pg-clear" aria-label="Clear the marks">Clear</button>
    </div>`,
    panes: `    <div class="pg-view pg-ranking" id="pg-view-ranking" tabindex="0" role="group" aria-label="The text's passages, the highest score first, each with its mark">
      <ol class="pg-ranked" id="pg-ranked">
${rankedHtml(W, r)}
      </ol>
      <p class="pg-more" id="pg-more"></p>
    </div>
    <div class="pg-view pg-steps pg-scores" id="pg-view-scores" tabindex="0" role="group" aria-label="The ranking's measures after each rank; the arrow keys move along the ranks" hidden><svg id="pg-chart" class="pg-chart" role="img" aria-labelledby="pg-chart-cap"></svg><p class="pg-none" id="pg-chart-none" hidden>Nothing is marked yet. Tick the passages that answer the question, in the ranking or in the text, and the measures are drawn here.</p><p class="pg-cap" id="pg-chart-cap"><span class="pg-key pg-key1"></span>Precision after each rank, the share marked so far, and <span class="pg-key pg-key2"></span>nDCG, the gain so far over the best order's. A dot under the axis is a marked passage, a larger one a passage marked twice.</p></div>
    <div class="pg-view pg-ranking" id="pg-view-text" tabindex="0" role="group" aria-label="The text in its own order, a passage a row, each with its mark, its score and its rank" hidden>
      <ol class="pg-ranked pg-inorder" id="pg-inorder">
${inorder}
      </ol>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>`,
    answer: `${answerHtml(W, r, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on any question and on a text of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is cut into passages: a sentence each, two or three, or a whole paragraph. A passage's score for a question is BM25: for each of the question's terms the passage holds, a weight that is greater the fewer passages hold the term, times a count of the term in the passage that grows more slowly with each repeat (by <i>k</i><sub>1</sub>) and is held against the passage's length (by <i>b</i>). The passages are listed by score, the highest first; where two score the same, the one that comes first in the text stands first.</p>
  <p>fastwsp counts each score in whole numbers at a scale of 2<sup>32</sup>, and says how far under the real score it may lie: at most three units for each term of the question, and never over. So a lead of more than that between two passages is a proved order of their real scores, and the page says which leads are smaller. A term most passages hold can count against a passage: its weight is below zero, and so may a score be.</p>
  <p>With what it found, the page counts the whole play again in plain JavaScript numbers, with nothing of fastwsp's, and says whether the two agree: every score, the order, and every measure. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-marks">
  <h2 id="pl-marks">Marking what counts</h2>
  <p>A ranking is only as good as it is useful, and that takes a reader. Tick a passage that answers the question; tick it again where it answers it best, and once more to take the mark off. The text built in comes with four questions, and for each the sentences this site judged to answer it, by reading them. For the first, ${r.relevant} sentences are marked, and BM25 puts them at ranks ${said(Array.from(r.gains).flatMap((g, i) => (g > 0 ? [String(i + 1)] : [])))} of ${r.N}: one of them shares no word with the question, and no count of words can find it.</p>
  <p>The marks say what you want to know, not how you worded it. Reword the question, or move a dial, and the marks stay while the ranking changes: the measures then say whether the new ranking is better. Precision at <i>k</i> is the share of the first <i>k</i> passages that are marked, here ${esc(r.precision)}. Average precision takes the precision at each marked passage and averages over all that are marked, here ${esc(r.ap.exact ?? `about ${r.ap.lo.toFixed(4)}`)}. The cumulated gain adds a passage's marks down the ranking, and nDCG divides each rank's gain by the logarithm of its rank and sets the sum against the best order of the same marks: ${r.ndcg.lo[n - 1].toFixed(4)} at ${n}, where 1 could not be better.</p>
  <p>Changing a mark or <i>k</i> runs the measures alone again, on the ranking that stands; a new question, a passage's size, <i>k</i><sub>1</sub> or <i>b</i> runs the whole play.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>A text of your own has no questions with it, so the play begins with the two terms the text holds most, and with nothing marked: ask what you like, and mark what answers it. Your marks hold until you choose another text or leave the page. A text may be up to ${most} characters. The play ranks every passage of it; the page lists the first ${PLAY_SHOWN.passages} of the ranking, draws the text's first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and gives each measure at the first ${find.CURVE} ranks.</p>
</section>
${playOthers(path)}`;
  const title = "Find and score";
  const description = `Ask a text a question, in your browser: fastwsp ${V} ranks its passages by BM25 in whole numbers and scores the ranking against the passages you mark, by precision at k, average precision and nDCG. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Find and score: rank a text's passages for a question | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/find-page.js"] }));
}

// The third play. The game the page opens with, number 1 with nothing asked yet, is counted here as the page's
// Worker counts it, and written by what the page writes it with (src/play/guess-view.js): the page reads whole before
// any script runs, and a test holds what is written against a fresh count. Which passage the game hides is not
// written: the page says it once the game is over.
function guessPage() {
  const path = PLAY_GUESS, trail = [["FastWSP", "/"], ["Play", PLAY], ["Ask to guess", path]];
  const steps = playSteps(GUESS), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const W = playRead(api, rules, PIECES.join("\n\n"), undefined, guess.asks({}));
  const r = guess.run(api, W, guess.settle(W, { ...guess.DEFAULTS }));
  const counted = guess.check(W, r);
  if (!(counted.draw && counted.counts && counted.gains && counted.choice && counted.line)) throw new Error("Ask to guess: the game the page opens with is not what a second count gives");
  // what the page says of its first game is held here: it is found, by fastwsp's best question every time, in fewer than twenty
  const own = r.line.length, a = r.yes[r.pick], worth = r.splits.lo[r.splits.a.indexOf(a)];
  if (r.rounds.length || guess.ended(r) || !own || r.line[own - 1].left !== 1) throw new Error("Ask to guess: the page says fastwsp finds its first game's passage, with nothing asked yet, and that is no longer so");
  const [passages, drawn, tiles] = guessText(W, r);
  const sizes = guess.SIZES.map((s) => `<option value="${s}"${s === guess.DEFAULTS.size ? " selected" : ""}>${s === 0 ? "a paragraph" : s === 1 ? "a sentence" : `${s} sentences`}</option>`).join("");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Ask to guess</h1>
  <p class="lede">One passage of a text is hidden. Find it by asking one kind of question: does it hold this word? Each answer rules passages out. Before you ask, fastwsp says what every question is worth, in bits, and which is the best, chosen exactly. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to ask it",
    dials: `<label class="pg-ctl"><span>A passage is</span><select id="pg-size">${sizes}</select></label>`,
    title: `Asked of the hidden passage <span class="pg-terms" id="pg-asked">${guessAsked(W, r)}</span>`,
    views: [["text", "the text"], ["worth", "the questions"], ["game", "the game"]],
    row: `    <div class="pg-guessrow">
      <div class="pg-time pg-guessing">
        <button type="button" class="pg-btn" id="pg-best">Ask the best question</button>
        <button type="button" class="pg-btn" id="pg-out" aria-pressed="false">Play it out</button>
        <button type="button" class="pg-btn" id="pg-restart" disabled>Start again</button>
        <button type="button" class="pg-btn" id="pg-hide">Hide another</button>
        <span class="pg-marked" id="pg-left">${esc(guessLeft(r))}</span>
        <span class="pg-marked" id="pg-game">game ${r.seed}</span>
      </div>
      <ol class="gb" id="pg-board" role="img" data-n="${guessBoardSize(tiles)}" aria-label="${esc(guessBoardSays(r, tiles))}">${guessBoard(tiles)}</ol>
    </div>`,
    panes: `    <div class="pg-view pg-text pg-guess" id="pg-view-text" tabindex="0" role="group" aria-label="The text, each passage numbered: a passage ruled out is dimmed, and a word pressed is a question asked">
      <div id="pg-passages">
${passages}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-steps" id="pg-view-worth" tabindex="0" role="group" aria-label="What each question is worth now; the arrow keys move from one split to the next" hidden><svg id="pg-worth" class="pg-chart" role="img" aria-labelledby="pg-worth-cap"></svg><p class="pg-none" id="pg-worth-none" hidden>The game is over, and no question is left to ask. Start again, or hide another passage.</p><p class="pg-cap" id="pg-worth-cap">A dot is one way the text's words split the passages still possible: across, the share of them that hold the word; up, what asking it is worth, in bits. Every word lies on the one curve, the best the highest; a larger dot is more words that split them so.</p></div>
    <div class="pg-view pg-table pg-gameview" id="pg-view-game" tabindex="0" role="group" aria-label="The game, a question a row, and the bits still to find after each; the arrow keys move along the questions" hidden>
      <div class="gg-chart"><svg id="pg-chart" class="pg-chart" role="img" aria-labelledby="pg-chart-cap"></svg><p class="pg-cap" id="pg-chart-cap"><span class="pg-key pg-key1"></span>The bits still to find after each question as it was asked, and <span class="pg-key pg-key2 gg-key"></span>as fastwsp asks its best every time. The dotted line is a bit a question: the possible halved each time.</p></div>
      <table><thead><tr><th scope="col">No.</th><th scope="col">Asked</th><th scope="col">Answer</th><th scope="col" class="n">Possible</th><th scope="col" class="n pg-wide">Worth, bits</th><th scope="col" class="n pg-wide">Told, bits</th></tr></thead><tbody id="pg-rows">
${guessRows(W, r)}
      </tbody></table>
    </div>`,
    answer: `${guessAnswer(W, r, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the game itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is cut into passages: a sentence each, two or three, or a whole paragraph. One of them is hidden, and which one is a draw: fastwsp draws from a stream named for this play and seeded by the game's number, so the same number hides the same passage for anyone, in any of fastwsp's three languages. A link to a game on the text built in carries its number and the words asked.</p>
  <p>A question is a word: does the hidden passage hold it? The passages that hold a word are a set, and the passages still possible are another. fastwsp holds each as bits, 64 to a machine word, and counts how many of the possible hold the word on the two sets as they stand, without building a third. The answer keeps the passages on the hidden one's side and rules the others out, in place. In the text a passage ruled out falls back, and a word asked is marked wherever it stands.</p>
  <p>With what it found, the page counts the whole game again in plain JavaScript numbers, with nothing of fastwsp's: the draw by the rule the library states for it, every count, every worth, and the best question at every turn. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-ask">
  <h2 id="pl-ask">What a question is worth</h2>
  <p>Telling ${r.N} passages apart takes log<sub>2</sub> ${r.N} bits, ${r.bits[0].lo.toFixed(2)} here: a bit halves what is possible. The answer to a yes or no question tells one bit at most, and only when half of the possible passages hold the word. A word that <i>a</i> of the <i>n</i> possible hold is expected to tell the entropy of that split, −(<i>a</i>/<i>n</i>) log<sub>2</sub>(<i>a</i>/<i>n</i>) − (1 − <i>a</i>/<i>n</i>) log<sub>2</sub>(1 − <i>a</i>/<i>n</i>) bits: the information gain of a question when each passage is a class of its own. A word that all of them hold, or none, tells nothing, and is no question.</p>
  <p>fastwsp gives each worth enclosed between two doubles, and compares two of them exactly, in whole numbers, so no rounding puts the second best first. Where several words split the possible as evenly, it gives them all, as a tie, and the page asks the one that comes first in the text. Before any question on the text built in, the best word is <b>${esc(W.shown[r.pick])}</b>: ${a} of the ${r.N} sentences hold it, and asking is worth ${worth.toFixed(3)} bits.</p>
  <p>The best question is the best on average, not every time. A word few passages hold tells little when the answer is no and much when it is yes, so with luck a game is won in fewer questions than fastwsp takes. The game's chart draws both: the bits still to find after each question as you asked it, and as fastwsp asks its best every time, here ${words(own)} questions, against a line that halves the possible at every question. A game is ${guess.MOST} questions at most.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the game's number alone, never a word asked. Two passages that hold the same terms cannot be told apart by any word: where only such are left, the game ends and says so. A text may be up to ${most} characters. The play counts every passage of it; the page draws its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and lists its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const title = "Ask to guess";
  const description = `One passage of a text is hidden: find it by asking whether it holds a word. In your browser, fastwsp ${V} says what each question is worth, in bits, and picks the best exactly, by information gain. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Ask to guess: find a hidden passage by yes or no questions | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/guess-page.js"] }));
}

// The fourth play. The run the page opens with, on the text built in at the sizes the dials begin at, is counted
// here as the page's Worker counts it, and written by what the page writes it with (src/play/turns-view.js): the
// page reads whole before any script runs, and a test holds what is written against a fresh count.
function turnsPage() {
  const path = PLAY_TURNS, trail = [["FastWSP", "/"], ["Play", PLAY], ["Where it turns", path]];
  const steps = playSteps(TURNS), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const W = playRead(api, rules, PIECES.join("\n\n"), undefined, turns.asks({}));
  const D = turns.DEFAULTS, r = turns.run(api, W, turns.settle(W, { ...D }));
  const counted = turns.check(W, r);
  if (!(counted.scores && counted.depths && counted.cuts && counted.probes)) throw new Error("Where it turns: the run the page opens with is not what a second count gives");
  // what the page says of its first run is held here: the cuts are scored, they do better than cutting nowhere or
  // everywhere, the last of them lies within a block of the text's end, and smaller sequences with longer blocks
  // under the fixed cutoff do better still
  const row = (x, id) => x.rows.find((y) => y.id === id), val = (x, id, m = "pk") => turns.value(row(x, id)[m]);
  const cuts = turns.cutsOf(r, D.cut), [nearW, nearK, nearCut] = [turns.WS[0], turns.KS.at(-1), "quarter"];
  const near = turns.run(api, W, turns.settle(W, { w: nearW, k: nearK }));
  if (!r.rows || r.own || !(val(r, D.cut) < val(r, "none") && val(r, D.cut) < val(r, "every")) || !(cuts.at(-1) + r.k >= r.units - 1) || cuts.length <= r.seams.length || !(val(near, nearCut) < val(r, D.cut)) || !(val(r, "every", "windowDiff") > val(r, "every")))
    throw new Error("Where it turns: what the page says of its first run is no longer so");
  const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const at = (x, gs) => and(Array.from(gs, (g) => turnsView.num(turnsView.after(x, g))));
  const [text, drawn] = turnsView.textHtml(W, r, turnsView.marksOf(r, D.cut));
  const sizes = turns.WS.map((w) => `<option value="${w}"${w === D.w ? " selected" : ""}>${w} words</option>`).join("");
  const blocks = turns.KS.map((k) => `<option value="${k}"${k === D.k ? " selected" : ""}>${k} sequences</option>`).join("");
  const cutoffs = turns.CUTOFFS.map((c) => `<button type="button" role="radio" data-cut="${c.id}" aria-checked="${c.id === D.cut}" title="${esc(c.says)}">${esc(c.name)}</button>`).join("");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Where it turns</h1>
  <p class="lede">A text moves from one subject to the next, and its words show where. fastwsp reads it a few words at a time, scores every gap by how alike the words on its two sides are, and cuts where that falls into a valley. Then the cuts are scored against the text's own paragraphs. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to follow",
    dials: `<label class="pg-ctl"><span>A sequence is</span><select id="pg-w">${sizes}</select></label>
    <label class="pg-ctl"><span>A block is</span><select id="pg-k">${blocks}</select></label>`,
    title: `Followed along the text <span class="pg-terms" id="pg-picked"><span class="pt none">no word yet</span></span>`,
    views: [["text", "the text"], ["curve", "the curve"], ["score", "the score"]],
    row: `    <div class="pg-turnrow">
      <div class="pg-time pg-turning">
        <span class="pg-ctl"><span id="pg-cut-h">Cut a valley</span><span class="pg-seg pg-cuts" id="pg-cut" role="radiogroup" aria-labelledby="pg-cut-h">${cutoffs}</span></span>
        <button type="button" class="pg-btn" id="pg-mark" aria-pressed="false" disabled>Mark a turn here</button>
        <button type="button" class="pg-btn" id="pg-reset" disabled>The paragraphs' own</button>
        <span class="pg-marked" id="pg-sum">${esc(turnsView.sumSays(r, D.cut))}</span>
      </div>
      <div class="ts" id="pg-strip" role="img" aria-label="${esc(turnsView.stripSays(r, D.cut))}"><div class="ts-rows" id="pg-lanes">
${turnsView.stripHtml(W, r, D.cut)}
      </div><i class="ts-x" id="pg-strip-x" hidden></i></div>
    </div>`,
    panes: `    <div class="pg-view pg-text pg-turns" id="pg-view-text" tabindex="0" role="group" aria-label="The text in one run, a mark at each gap between two sequences: a line across where fastwsp cuts it, a flag where it turns. The arrow keys move from gap to gap, and Enter marks a turn at the gap picked">
      <div id="pg-passages">
${text}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-steps" id="pg-view-curve" tabindex="0" role="group" aria-label="Each gap's score along the text, and its depth; the arrow keys move from gap to gap, and Enter marks a turn at the gap picked" hidden><svg id="pg-curve" class="pg-chart" role="img" aria-labelledby="pg-curve-cap"></svg><p class="pg-none" id="pg-curve-none" hidden>The text is one sequence, so there is no gap to score. Take a shorter sequence, or load a longer text.</p><p class="pg-cap" id="pg-curve-cap">Above, how alike the words either side of each gap are: <span class="pg-key tk-dot"></span>each gap's score and <span class="pg-key pg-key1"></span>the scores smoothed. Below, each gap's depth, and <span class="pg-key tk-off"></span>the cutoff<span id="pg-curve-floor" hidden> (here under nought, so it lies on the floor and every valley is deep enough to cut)</span>. <span class="pg-key tk-cut"></span>A cut by fastwsp; <span class="pg-key tk-turn"></span>where the text turns.</p></div>
    <div class="pg-view pg-table pg-scoreview" id="pg-view-score" tabindex="0" role="group" aria-label="The probes of both measures along the text, and the cuts scored under each cutoff; the arrow keys move the probe" hidden>
      <div class="tt-chart"><svg id="pg-probes" class="pg-chart" role="img" aria-labelledby="pg-probes-cap"></svg><p class="pg-cap" id="pg-probes-cap">The probe at each place along the text, <span class="pg-key tk-miss"></span>dark where a measure counts it against the cuts. Above them, <span class="pg-key tk-turn"></span>where the text turns and <span class="pg-key tk-tick"></span>where fastwsp cuts it.</p></div>
      <table><thead><tr><th scope="col">The cuts</th><th scope="col" class="n">Cuts</th><th scope="col" class="n pg-wide">Pk</th><th scope="col" class="n pg-wide">WindowDiff</th></tr></thead><tbody id="pg-rows">
${turnsView.rowsHtml(r, D.cut)}
      </tbody></table>
    </div>`,
    answer: `${turnsView.answerHtml(W, r, D.cut, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is read as one run of words, its paragraph breaks set aside. fastwsp takes it a sequence at a time, ${r.w} words whatever sentence they fall in, and looks at each gap between two sequences: how alike are the words just before it and the words just after? Where the two sides share their words, the text is still on one subject. Where they share few, it has turned. A word that is no term (the, of, and) counts towards a sequence's length and towards nothing else.</p>
  <p>In the text, each gap is a small mark between two words. A line across the text is a cut fastwsp makes, and a flag is where the text turns by its own paragraphs, each taken at the nearest gap. Pick a gap and the two blocks it compares are tinted, with the words both sides hold and the words only one side does. Press a word in the list to follow it along the strip over the text: a word that stands in one stretch only is what a cut is made of, and the ring beside each word says in how many stretches it stands.</p>
  <p>With what it found, the page counts the whole run again in exact whole numbers, with nothing of fastwsp's: every gap's score against the floor it should be, the smoothing and every depth as fractions, the cuts under each cutoff, and every probe of both measures. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-cut">
  <h2 id="pl-cut">How a turn is found</h2>
  <p>A gap's score is the cosine of two blocks: the ${r.k} sequences before it and the ${r.k} after, each counted term by term. fastwsp gives it as a whole number, the cosine times 2<sup>${r.f}</sup> rounded down, so one text has one score in each of fastwsp's three languages. The scores are smoothed once, each with its neighbour either side, and every gap gets a depth: how far it lies below the nearest peak on its left, and how far below the nearest on its right, added. A gap at the floor of a valley is cut when its depth passes a cutoff.</p>
  <p>The play offers three cutoffs. Two come from the depths themselves: the liberal one cuts a valley deeper than the mean depth less one standard deviation, the conservative one deeper than the mean less half of one. The third is a depth fixed beforehand, a quarter of the scale. Cuts are taken deepest first and kept at least ${turns.APART} gaps apart. The stage is exact from end to end: a third of a whole number stays a third, and a depth is held against the mean and the deviation by squares, so no cut hangs on a rounding.</p>
  <p>On the text built in, at ${r.w} words a sequence and ${r.k} sequences a block, the ${esc(turnsView.cutoffOf(D.cut).name)} cutoff cuts after words ${at(r, cuts)}; its paragraphs begin nearest the gaps after words ${at(r, r.seams)}. The last cut is one to distrust: so near the text's end, the block after the gap is cut short. Sequences of ${nearW} words with blocks of ${nearK} find these turns more closely, cutting after words ${at(near, turns.cutsOf(near, nearCut))} under the fixed cutoff. Turn the dials and see.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-score">
  <h2 id="pl-score">How the cuts are scored</h2>
  <p>Counting only the cuts that land exactly on a turn is too strict: a cut one sequence early would be wrong twice, a turn missed and a cut where none belongs. Pk and WindowDiff slide a probe along the text instead, a window half as long as the mean stretch between two turns, here ${words(r.probe)} sequences. Pk counts a probe where one side puts a boundary between its two ends and the other puts none. WindowDiff counts a probe wherever the two sides do not put as many boundaries between its ends, so it also sees a cut too many beside a true turn, which Pk lets pass. Each measure is the share of probes counted, an exact fraction: 0 is every probe right.</p>
  <p>Neither number says much alone, so the table sets beside fastwsp's cuts two that need no reading: no cut at all, and a cut at every gap. Here the ${esc(turnsView.cutoffOf(D.cut).name)} cutoff scores Pk ${val(r, D.cut).toFixed(3)} and WindowDiff ${val(r, D.cut, "windowDiff").toFixed(3)}; cutting nowhere, ${val(r, "none").toFixed(3)} and ${val(r, "none", "windowDiff").toFixed(3)}; cutting everywhere, ${val(r, "every").toFixed(3)} and ${val(r, "every", "windowDiff").toFixed(3)}. Pk is nearly as kind to cutting everywhere as to cutting nowhere, and WindowDiff is not.</p>
  <p>The turns the cuts are held against are yours to move. Pick a gap, in the text or on the curve, and mark a turn there or take one away: only the scoring runs again, on the cuts as they stand. A link to the text built in carries the dials, the words followed and the turns marked.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the dials alone, never a word followed or a turn marked. A text with no paragraph breaks has nothing to hold the cuts against until you mark a turn. A text may be up to ${most} characters. The play cuts and scores all of it, and the strip and the curve cover all of it; the text itself is drawn as far as its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and the list holds its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const title = "Where it turns";
  const description = `Where does a text move from one subject to the next? In your browser, fastwsp ${V} scores every gap by the words on its two sides, cuts at the valleys, and scores the cuts against the text's paragraphs, exactly. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Where it turns: cut a text where its subject changes | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/turns-page.js"] }));
}

// The fifth play. The run the page opens with, on the text built in with the dials as they begin, is counted here as
// the page's Worker counts it, and written by what the page writes it with (src/play/weigh-view.js): the page reads
// whole before any script runs, and a test holds what is written against a fresh count.
function weighPage() {
  const path = PLAY_WEIGH, trail = [["FastWSP", "/"], ["Play", PLAY], ["Weigh the words", path]];
  const steps = playSteps(WEIGH), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const D = weigh.DEFAULTS, text = PIECES.join("\n\n");
  const played = (opts) => { const W = playRead(api, rules, text, undefined, weigh.asks(opts)), r = weigh.run(api, W, weigh.settle(W, opts)); return { W, r, c: weigh.check(W, r, W.phrases?.[0]) }; };
  const counts = (c) => c.parts && c.weights && c.held && c.score && c.view;
  const { W, r, c: counted } = played({ ...D });
  if (!counts(counted)) throw new Error("Weigh the words: the run the page opens with is not what a second count gives");
  // What the page says of its first run is held here. The text is cut at its four paragraphs. Any lead answers every
  // sentence and gets one at least wrong, and a lead of one bit answers fewer and gets none wrong. Eight parts, cut
  // inside the paragraphs, get more wrong. The most telling word stands in one part alone. And the sentence the page
  // offers is led by one part after its fifth word and given to another at its end, under any lead but not under two bits.
  const row = (x, id) => x.rows.find((y) => y.id === id), any = row(r, "any"), one = row(r, "one");
  const many = played({ ...D, parts: weigh.PARTS.at(-1) }).r, manyAny = row(many, "any");
  const top = weigh.telling(W, r, 1)[0], lean = weigh.leans(r), of = weigh.countsOf(W, r, [top])[0], to = lean.to[top];
  const next = Array.from({ length: r.k }, (_, c) => c).filter((c) => c !== to).sort((a, b) => r.weights[b * r.terms + top] - r.weights[a * r.terms + top])[0];
  const SAY = "The baker watched the tide rise over the old stone wall", said = played({ ...D, say: SAY });
  const sc = weighView.scaleOf(said.W, said.r, said.r.view), end = weighView.endOf(said.r, said.r.view, "any"), mid = weigh.lead(sc.steps[5], 0, said.r.k);
  if (r.k !== 4 || r.by !== "paragraphs" || W.paragraphs.length !== 4 || any.asked !== 0 || any.wrong < 1 || one.wrong !== 0 || !(one.right < any.right + any.wrong) || !(manyAny.wrong > any.wrong) || many.by !== "sentences"
    || of[to] !== W.count[top] || !counts(said.c) || sc.labels[5][0] !== "tide" || mid.best === end.best || !(mid.by > 0) || end.to !== end.best || said.r.view.decided[2] !== -1)
    throw new Error("Weigh the words: what the page says of its first run is no longer so");
  const bit = (units) => weighView.bits(r, units), wOf = (c) => r.weights[c * r.terms + top];
  const [textHtml, drawn] = weighView.textHtml(W, r, D.margin, r.view.s);
  const parts = weigh.PARTS.map((k) => `<option value="${k}"${k === D.parts ? " selected" : ""}>${k}</option>`).join("");
  const deals = Array.from({ length: weigh.DEALS }, (_, i) => `<option value="${i + 1}"${i + 1 === D.deal ? " selected" : ""}>${i + 1}</option>`).join("");
  const margins = weigh.MARGINS.map((m) => `<button type="button" role="radio" data-margin="${m.id}" aria-checked="${m.id === D.margin}" title="${esc(m.says)}">${esc(m.name)}</button>`).join("");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Weigh the words</h1>
  <p class="lede">A text divided into parts, and a network of one layer counted from it: a weight for each word towards each part. Type a sentence, or press one in the text, and watch its words pull it towards one part or another. Where the lead is thin, the network may give no answer. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to put it on the scale",
    dials: `<label class="pg-ctl"><span>Parts</span><select id="pg-parts">${parts}</select></label>
    <label class="pg-ctl"><span>The deal</span><select id="pg-deal">${deals}</select></label>`,
    title: `On the scale <b id="pg-what">${esc(weighView.whatOf(r.view))}</b>`,
    views: [["scale", "scale"], ["text", "text"], ["weights", "weights"], ["score", "score"]].map(([v, name]) => [v, `<span class="pg-the">the </span>${name}`]),
    row: `    <div class="pg-time pg-asking pg-weighing">
      <label class="pg-ctl pg-ctl-q"><span>Weigh</span><input type="search" id="pg-say" class="pg-ask" placeholder="Type a sentence, or press words" maxlength="${weigh.SAY_MOST}" autocomplete="off" spellcheck="false" enterkeyhint="go"></label>
      <button type="button" class="pg-btn" id="pg-go">Weigh it</button>
      <span class="pg-ctl pg-ctl-m"><span id="pg-margin-h">Answer on</span><span class="pg-seg pg-cuts" id="pg-margin" role="radiogroup" aria-labelledby="pg-margin-h">${margins}</span></span>
      <span class="pg-marked" id="pg-sum">${esc(weighView.sumSays(r, D.margin))}</span>
    </div>`,
    panes: `    <div class="pg-view pg-scale" id="pg-view-scale" tabindex="0" role="group" aria-label="The sentence on the scale, weighed word by word. The arrow keys move from word to word">
      <div id="pg-scale" role="group" aria-label="${esc(weighView.scaleSays(W, r, r.view, D.margin))}">
${weighView.scaleHtml(W, r, r.view, D.margin)}
      </div>
      <p class="pg-cap" id="pg-scale-cap">Read it downwards: a row a word, a line a part. A line moves right where the word is one its part uses more than the others do. <span class="pg-key wk-lead"></span>The part that leads at the end and <span class="pg-key wk-next"></span>the next. <span class="pg-key wk-own"></span>A dashed line is the part a sentence of the text is in. The line down the plot is the mean of the parts. <span class="pg-key wk-band"></span>The margin, at the foot: the next part inside it is no answer.</p>
    </div>
    <div class="pg-view pg-text pg-weighed" id="pg-view-text" tabindex="0" role="group" aria-label="The text, part by part. A sentence the test answers wrongly, or does not answer, is marked. The arrow keys move from sentence to sentence, and Enter puts the sentence on the scale" hidden>
      <div id="pg-passages">
${textHtml}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-table" id="pg-view-weights" hidden>
      <table><thead><tr><th scope="col">Word</th><th scope="col">Leans to</th><th scope="col" class="n">By, in bits</th><th scope="col" class="n pg-wide">In each part</th></tr></thead><tbody id="pg-weights">
${weighView.weightsHtml(W, r)}
      </tbody></table>
      <p class="pg-cap">The words that tell the parts apart best, in the network counted on the whole text: the part each weighs most towards, by how many bits over the next part, and how often it stands in each part. Press a word to add it to the sentence on the scale.</p>
    </div>
    <div class="pg-view pg-table pg-scoreview" id="pg-view-score" hidden>
      <table><thead><tr><th scope="col">Answer on</th><th scope="col" class="n">Answered</th><th scope="col" class="n pg-wide">Right</th><th scope="col" class="n pg-wide">Wrong</th><th scope="col" class="n pg-wide">Risk</th></tr></thead><tbody id="pg-rows">
${weighView.rowsHtml(r, D.margin)}
      </tbody></table>
      <p class="pg-cap" id="pg-grid-cap">${weighView.gridSays(r, D.margin)}</p>
      <table class="wc" id="pg-grid" aria-labelledby="pg-grid-cap">
${weighView.gridHtml(W, r, D.margin)}
      </table>
    </div>`,
    answer: `${weighView.answerHtml(W, r, D.margin, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is divided into parts: here its ${words(r.k)} paragraphs, on bread, the tides, a hive and a wall. Each sentence is a small document of its part. fastwsp counts how often each word stands in each part and turns the counts into weights: a word that one part uses and the others do not weighs towards that part. Laid out as a table, a row a part and a column a word, the weights are a network of one layer. To weigh a sentence is to add up the weights of its words, part by part, and see which part has the most.</p>
  <p>The scale shows that sum being made. Read it downwards: each row is a word of the sentence, each line a part, and a line moves to the right where a word is one its part uses more than the others do. A word the stop list holds is left out, and a word the text never uses has no weight at all. Press a row to read what its word adds to each part. Press a sentence in the text to put it on the scale, or type one that belongs to no part: <a href="${path}?say=${SAY.replace(/ /g, "+")}">${esc(SAY)}</a>. There the tide has part ${mid.best + 1} ahead by ${bit(mid.by)} bits, until the stone wall carries the sentence to part ${end.best + 1}. Press a word in the list to add it to the sentence.</p>
  <p>With what it found, the page counts the whole run again in whole numbers, with nothing of fastwsp's: the parts and the deal, every weight of every network as the logarithm its counts give, every sentence's scores, the answers under each margin, and the sentence on the scale. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-weight">
  <h2 id="pl-weight">How a word gets its weight</h2>
  <p>Naive Bayes asks of each part how likely it is to have written the sentence, taking each word as drawn on its own. A part's estimate for a word is how often the word stands in the part, plus one, over all the part's words plus the size of the vocabulary. The one is there so that a word a part never used is unlikely and not impossible. The weight is the base 2 logarithm of that estimate, so where the likelihoods of a sentence's words multiply, their weights add. Each part starts from the logarithm of its share of the sentences.</p>
  <p>fastwsp keeps every weight as a whole number of 2<sup>−${r.f}</sup> bits, a logarithm worked in whole numbers alone and rounded down, so one text gives one network in each of fastwsp's three languages. On the text built in, ${esc(W.shown[top])} stands ${words(of[to])} times in part ${to + 1} and nowhere else. Its weight towards part ${to + 1} is the logarithm of ${of[to] + 1} over ${r.terms + r.tokens[to]}, ${bit(wOf(to)).replace("-", "−")} bits; towards part ${next + 1}, of 1 over ${r.terms + r.tokens[next]}, ${bit(wOf(next)).replace("-", "−")} bits. The difference, ${bit(lean.by[top])} bits, is what the word is worth to part ${to + 1}: one reading of it makes part ${to + 1} about ${(2 ** weigh.inBits(r, lean.by[top])).toFixed(1)} times likelier against the next part than it was.</p>
  <p>The network for one sentence is small: only the sentence's own words have an input that is not nought. The page writes their weights out in fastwsp's grammar for networks, a few lines of text, reads them back as a network, and puts the sentence through it. The sums are exact.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-margin">
  <h2 id="pl-margin">When not to answer</h2>
  <p>The part with the largest sum is the answer. But a lead can be thin, and each logarithm was rounded down by a little, under two units of 2<sup>−${r.f}</sup>. So a lead is taken as real only where it is wider than the rounding could have made it: for a sentence of <i>n</i> words, more than 2<i>n</i> + 1 units. That is the margin called any lead. A wider margin asks for more: a lead of 1 bit says the leading part is twice as likely as the next, 2 bits four times, 4 bits sixteen. Under the margin, the network gives no answer.</p>
  <p>How good are the answers? A network cannot be tested on sentences it has counted. So the sentences are dealt into ${words(weigh.FOLDS)} hands, and each hand is weighed by a network counted on the other ${words(weigh.FOLDS - 1)}. Every sentence of the text is then answered by a network that never read it: that is the network a sentence of the text meets on the scale, and the text's view marks what it said. Two numbers sum the test up: how many sentences are answered, and the risk, the share of the answers that are wrong, an exact fraction.</p>
  <p>On the text built in, any lead answers all ${r.n} sentences and gets ${words(any.wrong)} wrong. Asking for 1 bit, ${words(r.n - one.right - one.wrong)} go unanswered and none of the answers is wrong: fewer wrong answers are paid for in fewer answers. Divide the text into ${words(many.k)} parts and the cuts fall inside its paragraphs. Two halves of one subject use the same words, and ${manyAny.wrong} of the ${r.n} answers are wrong.</p>
  <p>The deal is a draw for each sentence from a stream named for this play, fixed by the deal's number alone. Deal again and the hands change, and the score with them, a little: that much of any such score is owed to the deal.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the dials alone, never a sentence typed. A text is divided at its paragraph breaks where it has paragraphs enough, and sentence by sentence where it has not. Each part needs two sentences, so a very short text has fewer parts than asked for. A text may be up to ${most} characters. The play counts and weighs all of it; the text is drawn as far as its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and the list holds its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away. The scale draws a row for each of a sentence's first ${weighView.ROWS_MOST} words.</p>
</section>
${playOthers(path)}`;
  const title = "Weigh the words";
  const description = `A text divided into parts, and naive Bayes counted from it as a network of one layer: a weight for each word towards each part. In your browser, fastwsp ${V} weighs a sentence word by word and answers only where the lead is wide enough. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Weigh the words: watch a sentence's words pull it towards a part of a text | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/weigh-page.js"] }));
}

// The sixth play. The run the page opens with, on the text built in with the dials as they begin, is counted here as
// the page's Worker counts it, and written by what the page writes it with (src/play/learn-view.js): the page reads
// whole before any script runs, and a test holds what is written against a fresh count.
function learnPage() {
  const path = PLAY_LEARN, trail = [["FastWSP", "/"], ["Play", PLAY], ["Learn by mistakes", path]];
  const steps = playSteps(LEARN), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const D = learn.DEFAULTS, W = playRead(api, rules, PIECES.join("\n\n"), undefined, learn.asks({}));
  const played = (opts) => { const r = learn.run(api, W, learn.settle(W, opts)); return { r, c: learn.check(W, r) }; };
  const counts = (c) => c.parts && c.run && c.curve && c.held && c.score;
  const { r, c: counted } = played({ ...D });
  if (!counts(counted)) throw new Error("Learn by mistakes: the run the page opens with is not what a second count gives");
  // What the page says of its first run is held here. The text is cut at its four paragraphs and every sentence and
  // term is read. The first sentence read is a mistake, since every sum ties. The run settles in its second pass, all
  // its mistakes made in the first, and after one of them fewer sentences are right than before it. One pass alone
  // has every sentence right and cannot know it. On sentences never read, counting has more right than learning,
  // under every order offered, and under none does the exact test find a chance under one in twenty.
  const M = learnView.mistakesOf(r), N = r.taken.length, per = learnView.perPass(r), [last, mean] = r.tests, first = learn.mistakeAt(r, 0);
  const fall = Array.from({ length: M }, (_, m) => m).find((m) => r.right[m + 1] < r.right[m]);
  const one = played({ ...D, passes: learn.PASSES[0] }).r, many = played({ ...D, parts: learn.PARTS.at(-1) }).r;
  const orders = Array.from({ length: learn.ORDERS }, (_, i) => (i + 1 === D.order ? r : played({ ...D, order: i + 1 }).r));
  const span = (xs) => { const lo = Math.min(...xs), hi = Math.max(...xs); return lo === hi ? `${lo}` : `from ${lo} to ${hi}`; };
  const top = learn.moved(r, 1)[0], lean = learn.leans(r), wTop = Array.from({ length: r.k }, (_, c) => r.weights[c * r.terms + top]);
  if (r.k !== 4 || r.by !== "paragraphs" || W.paragraphs.length !== 4 || N !== r.n || r.terms !== r.all || !r.converged || r.ran !== 2 || per[0] !== M || r.right[M] !== N || r.right[0] !== r.starts[1]
    || first.pass !== 0 || first.place !== 0 || first.chosen !== 0 || first.own === 0 || fall === undefined || !(fall >= 1) || !(lean.by[top] > 0)
    || one.converged || one.ran !== 1 || one.right.at(-1) !== N || !(learnView.mistakesOf(many) > M) || many.by !== "sentences"
    || orders.some((x) => !x.converged || x.tests[0].right >= x.counted.right || learnView.apart(x.tests[0]) || learnView.apart(x.tests[1])) || new Set(orders.map((x) => learnView.mistakesOf(x))).size < 2)
    throw new Error("Learn by mistakes: what the page says of its first run is no longer so");
  const X = learn.sparse(W, r.cols, r.hand), st = learn.standAt(r, X, M), given = learn.givenAt(r, X, st);
  const [textHtml, drawn] = learnView.textHtml(W, r, given, learn.mistakeAt(r, M - 1).s);
  const parts = learn.PARTS.map((k) => `<option value="${k}"${k === D.parts ? " selected" : ""}>${k}</option>`).join("");
  const ordersOf = Array.from({ length: learn.ORDERS }, (_, i) => `<option value="${i + 1}"${i + 1 === D.order ? " selected" : ""}>${i + 1}</option>`).join("");
  const passes = learn.PASSES.map((p) => `<option value="${p}"${p === D.passes ? " selected" : ""}>${p}</option>`).join("");
  const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Learn by mistakes</h1>
  <p class="lede">A network of one layer that starts knowing nothing: every weight nought. It reads a text's sentences one at a time and says which part of the text each belongs to. Each time it is wrong, the sentence's words are added to the right part and taken from the wrong one, and nothing else ever moves a weight. Watch the weights fill in, one mistake at a time. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to follow",
    dials: `<label class="pg-ctl"><span>Parts</span><select id="pg-parts">${parts}</select></label>
    <label class="pg-ctl"><span>The order</span><select id="pg-order">${ordersOf}</select></label>
    <label class="pg-ctl"><span>Passes, at most</span><select id="pg-passes">${passes}</select></label>`,
    title: `Followed through the mistakes <span class="pg-terms" id="pg-picked"><span class="pt none">no word yet</span></span>`,
    views: [["weights", "weights"], ["text", "text"], ["curve", "curve"], ["score", "score"]].map(([v, name]) => [v, `<span class="pg-the">the </span>${name}`]),
    row: `    <div class="pg-turnrow">
      <div class="pg-time pg-learning">
        <button type="button" class="pg-btn" id="pg-replay" aria-pressed="false" disabled>Play the mistakes</button>
        <label class="pg-ctl pg-ctl-t"><span>After mistake</span><input type="range" id="pg-t" min="0" max="${M}" step="1" value="${M}" disabled><output id="pg-t-out" for="pg-t">${esc(learnView.stepSays(r, M))}</output></label>
        <span class="pg-marked" id="pg-sum">${esc(learnView.sumSays(r, M))}</span>
      </div>
      <div class="ts ts-read" id="pg-strip" role="img" aria-label="${esc(learnView.stripSays(r))}"><div class="ts-rows" id="pg-lanes">
${learnView.stripHtml(W, r)}
      </div><i class="ts-x" id="pg-strip-x" hidden></i></div>
    </div>`,
    panes: `    <div class="pg-view pg-table pg-learned" id="pg-view-weights" tabindex="0" role="group" aria-label="The weights as they stand after the mistake the play is at: a row a word, a column a part. The arrow keys move from mistake to mistake">
      <table><thead id="pg-weights-head">${learnView.weightsHead(r)}</thead><tbody id="pg-weights">
${learnView.weightsHtml(W, r, st)}
      </tbody></table>
      <p class="pg-cap"><span id="pg-weights-cap">${esc(learnView.weightsSays(r))}</span> <span class="pg-key lk-p"></span>Towards a part and <span class="pg-key lk-m"></span>away from it, deeper the further. <span class="pg-key lk-up"></span>Moved up by the last mistake, <span class="pg-key lk-dn"></span>moved down. Press a word to follow it.</p>
    </div>
    <div class="pg-view pg-text pg-weighed pg-learnt" id="pg-view-text" tabindex="0" role="group" aria-label="The text, part by part. A sentence the weights as they stand give to the wrong part is marked. The arrow keys move from sentence to sentence, and Enter goes to the next mistake made on the sentence" hidden>
      <div id="pg-passages">
${textHtml}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-steps" id="pg-view-curve" tabindex="0" role="group" aria-label="How many sentences the network has right after each mistake; the arrow keys move from mistake to mistake" hidden><svg id="pg-curve" class="pg-chart" role="img" aria-labelledby="pg-curve-cap"></svg><p class="pg-none" id="pg-curve-none" hidden>The text is too short to divide into parts.</p><p class="pg-cap" id="pg-curve-cap"><span class="pg-key pg-key1"></span>How many of the sentences read the network has right, after each mistake. The dashed line across is all of them. <span class="pg-key tk-cut"></span>A pass ends. A mistake moves the weights towards its own sentence and may undo another, so the line can fall.</p></div>
    <div class="pg-view pg-table pg-tested" id="pg-view-score" hidden>
      <table><thead><tr><th scope="col">On sentences never read</th><th scope="col" class="n">Right</th><th scope="col" class="n">Wrong</th><th scope="col" class="n pg-wide">Wins : losses</th><th scope="col" class="n">Chance</th></tr></thead><tbody id="pg-rows">
${learnView.rowsHtml(r)}
      </tbody></table>
      <p class="pg-cap" id="pg-test-cap">${esc(learnView.testSays(r))}</p>
    </div>`,
    answer: `${learnView.answerHtml(W, r, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is divided into parts: here its ${words(r.k)} paragraphs, on bread, the tides, a hive and a wall. The network is a table of whole numbers, a row for each part and a column for each term of the text, ${r.terms} of them here, and every number in it starts at nought. The sentences are read one at a time, in an order drawn for them, and for each the network says which part it belongs to. When it is wrong, the table changes. That is all the learning there is.</p>
  <p>The table on the page is the network turned on its side, a row a word and a column a part, as the weights stand after the mistake the play is at. Press Play the mistakes, or move the slider, and watch them fill in: a cell ringed is one the last mistake moved, and the line under the table says which sentence was mistaken, for which part, and which words moved. The strip over the table is the whole reading, a band a pass and a tick a mistake. The text's view marks every sentence the weights as they stand give to the wrong part, and the curve counts the sentences they have right.</p>
  <p>Press a word, in the list or in the table, to follow it: its weights are read out as they stand, and a lane under the strip shows the mistakes that moved it. With what it found, the page counts the whole run again in whole numbers, with nothing of fastwsp's: the parts, the order and the hands, every mistake and every weight, the sentences right after each mistake, every answer of the test, and the test's chance as an exact fraction. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held. Stepping through the mistakes costs no run: the page puts them on the weights itself.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-mistake">
  <h2 id="pl-mistake">How a mistake teaches</h2>
  <p>To read a sentence, the network adds up, for each part, the weights of the sentence's terms, once for each time a term stands in it, and the part's own share, a number each part has for itself. The part with the largest sum is its answer; where two tie, the lower part. At the start every weight is nought, so every sum ties and every sentence goes to part 1.</p>
  <p>A right answer changes nothing. A wrong one is a mistake, and it moves the weights: each of the sentence's terms is added to the row of the part the sentence belongs to and taken from the row of the part chosen, and one is added to the first part's own share and taken from the other's. Nothing else ever moves a weight. So a weight is a count: how often the mistakes pushed its word towards the part, less how often they pushed it away. This is the perceptron, and fastwsp keeps every one of its mistakes.</p>
  <p>The sentences are read in the same order pass after pass. A pass with no mistake ends the run, since the passes after it would change nothing. Where some weights exist that give every sentence its part with room to spare, the perceptron comes to weights that do after a bounded number of mistakes, however many passes it is given. Where none exist it never settles, and the passes run out.</p>
  <p>On the text built in, the first sentence read is sentence ${first.s + 1}, of part ${first.own + 1}, and it goes to part 1 with every other: mistake 1. After ${words(fall)} mistakes ${r.right[fall]} of the ${N} sentences are right, and <a href="${path}?view=curve&amp;at=${fall + 1}">mistake ${fall + 1} leaves ${r.right[fall + 1]}</a>: a mistake moves the weights towards its own sentence, and other sentences may fall out. ${M === 11 ? "Eleven" : M} mistakes are enough. The second pass reads all ${N} sentences without one, and the run stops there, having moved ${r.changed} of the network's ${r.k * r.terms + r.k} weights, none further than ${learnView.topOf(r)} from nought. Give it one pass only and it ends with every sentence right and no way of knowing it: only a pass without a mistake shows that.</p>
  <p>The word it ends leaning on furthest is ${esc(W.shown[r.cols[top]])}, at ${and(wTop.map((v) => learnView.signed(v)))} towards the ${words(r.k)} parts. It stands ${words(W.count[r.cols[top]])} times in the text. The weights are a record of the mistakes made, not a count of the text, and another order leaves another record: over the ${words(learn.ORDERS)} orders offered, the run takes ${span(orders.map((x) => learnView.mistakesOf(x)))} mistakes, and settles every time. Divide the text into ${words(many.k)} parts, cut inside its paragraphs, and it takes ${learnView.mistakesOf(many)}.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-test">
  <h2 id="pl-test">Learning against counting</h2>
  <p>The network ends with every sentence right. That says little: it has read them all, and moved its weights until they came out right. What it has learned shows on sentences it has not read. So the sentences are dealt into ${words(learn.FOLDS)} hands, and the whole run is made again ${words(learn.FOLDS)} times, each time without one hand; the hand held out is then answered by the network that never read it.</p>
  <p>Two networks come of each run. One is the last weights, as the last mistake left them. The other is the averaged weights: each weight's mean over every sentence of every pass, so that a weight which stood for most of the run counts for more than one the last mistake happened to leave. fastwsp gives the mean exactly, as a fraction. Beside the two stands counting: naive Bayes, as <a href="${PLAY_WEIGH}">Weigh the words</a> counts it, on the same sentences without the same hand.</p>
  <p>On the text built in, the last weights have ${last.right} of the ${N} sentences right, the averaged weights ${mean.right}, and counting ${r.counted.right}. Is counting better? The exact McNemar test looks only at the sentences the two disagree on: here the last weights have ${last.wins === 0 ? "none" : words(last.wins)} right that counting has wrong, and counting has ${words(last.losses)} the other way. Were the two as good as each other, a split as uneven would come up with chance ${learnView.chance(last)}. Over the ${words(learn.ORDERS)} orders offered, the last weights have ${span(orders.map((x) => x.tests[0].right))} right and counting ${span(orders.map((x) => x.counted.right))}, and the chance is never under one in twenty. On ${N} sentences counting looks a little better, and nothing here proves it. A longer text gives the test more to work on.</p>
  <p>The order is a draw for each sentence from a stream named for this play, fixed by the order's number alone, and the hands are dealt from the same draws. A link to this page carries the dials and the mistake the play stands at.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>The address holds the dials and the number of the mistake stood at, never a word followed. A text is divided at its paragraph breaks where it has paragraphs enough, and sentence by sentence where it has not. Each part needs two sentences, so a very short text has fewer parts than asked for. The perceptron takes a sentence as a number for every term, so a long text is learned from a part of itself: ${learn.MOST.sentences} of its sentences, each part keeping its share, and its ${learn.MOST.terms} commonest terms. A text may be up to ${most} characters. The text is drawn as far as its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner; the table shows the ${learnView.TOLD_MOST} words the run ends leaning furthest on, and the list holds the text's ${PLAY_SHOWN.terms} commonest terms, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const title = "Learn by mistakes";
  const description = `A network of one layer starts at nought and reads a text's sentences, saying which part each is from. In your browser, fastwsp ${V} moves its weights only when it is wrong: watch them fill in, one mistake at a time. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Learn by mistakes: watch a network's weights fill in, one mistake at a time | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/learn-page.js"] }));
}

// The eighth play. The run the page opens with, on the text built in with the dials as they begin, is counted here as
// the page's Worker counts it, and written by what the page writes it with (src/play/squeeze-view.js): the page reads
// whole before any script runs, and a test holds what is written against a fresh count.
function squeezePage() {
  const path = PLAY_SQUEEZE, trail = [["FastWSP", "/"], ["Play", PLAY], ["Squeeze the words", path]];
  const steps = playSteps(SQUEEZE), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB"), n = (x) => x.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const D = squeeze.DEFAULTS, W = playRead(api, rules, PIECES.join("\n\n"), undefined, squeeze.asks({}));
  const played = (opts) => { const r = squeeze.run(api, W, squeeze.settle(W, opts)); return { r, c: squeeze.check(W, r) }; };
  const counts = (c) => c.parts && c.hash && c.weights && c.answers && c.score && c.view;
  const { r, c: counted } = played({ ...D });
  if (!counts(counted)) throw new Error("Squeeze the words: the run the page opens with is not what a second count gives");
  // What the page says of its first run is held here. The text is cut at its four paragraphs. The slots the page
  // opens at get fewer sentences right than every word its own, and two slots fewer still. The most slots are no
  // fewer than the words, and words share a slot there all the same. Somewhere more slots do worse than fewer, and
  // another way gives another curve. The sentence in view comes right at some number of slots and stays right. And
  // the word the page follows shares its slot.
  const i = squeeze.levelOf(r, D.slots), R = squeeze.reading(W, r, i), x = r.at[i], few = r.at[0], top = r.at.at(-1);
  const Rtop = squeeze.reading(W, r, r.at.length - 1), sharing = Rtop.of.reduce((a, ts) => a + (ts.length > 1 ? ts.length : 0), 0);
  const dip = r.at.findIndex((lv, l) => l > 0 && lv.right < r.at[l - 1].right), second = played({ ...D, way: 2 });
  const v = r.view, own = squeezeView.partAt(r, v.s), first = v.at.findIndex((a) => a.to === own);
  const tide = W.terms.indexOf("tide"), slot = tide < 0 ? -1 : squeeze.slotIn(r.low[tide], x.slots), [, read] = tide < 0 ? [] : squeezeView.endOfHash(r, tide, x.slots);
  const mates = slot < 0 ? [] : R.of[slot].filter((t) => t !== tide), half = tide < 0 ? -1 : squeeze.slotIn(r.low[tide], x.slots / 2);
  if (r.k !== 4 || r.by !== "paragraphs" || W.paragraphs.length !== 4 || x.slots !== D.slots || !(x.right < r.own.right) || !(few.right < x.right) || !(x.losses > x.wins) || !(top.slots >= r.terms) || !(sharing > 0) || !(dip > 0)
    || !counts(second.c) || second.r.at.every((lv, l) => lv.right === r.at[l].right) || first < 1 || !v.at.slice(first).every((a) => a.to === own) || v.own.to !== own || tide < 0 || !mates.length || half === slot)
    throw new Error("Squeeze the words: what the page says of its first run is no longer so");
  const parts = squeeze.PARTS.map((k) => `<option value="${k}"${k === D.parts ? " selected" : ""}>${k}</option>`).join("");
  const ways = Array.from({ length: squeeze.WAYS }, (_, w) => `<option value="${w + 1}"${w + 1 === D.way ? " selected" : ""}>${w + 1}</option>`).join("");
  const [textHtml, drawn] = squeezeView.textHtml(W, r, i, v.s);
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Squeeze the words</h1>
  <p class="lede">A network that weighs a text's words, with fewer weights than the text has words. Each word is hashed into one of a few slots, and the words that land in one slot share its weight. Take the slots from hundreds down to two, and watch how long the network still knows which part of the text a sentence is from. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to find its slot",
    dials: `<label class="pg-ctl"><span>Parts</span><select id="pg-parts">${parts}</select></label>
    <label class="pg-ctl"><span>The way</span><select id="pg-way">${ways}</select></label>`,
    title: `Squeezed into <b id="pg-what">${esc(squeezeView.slotsSay(x.slots))}</b>`,
    views: [["slots", "slots"], ["text", "text"], ["curve", "curve"], ["sentence", "sentence"]].map(([view, name]) => [view, `<span class="pg-the">the </span>${name}`]),
    row: `    <div class="pg-time pg-asking pg-squeezing">
      <label class="pg-ctl pg-ctl-t"><span>Slots</span><input type="range" id="pg-slots" min="0" max="${r.levels.length - 1}" step="1" value="${i}"><output id="pg-slots-out" for="pg-slots">${n(x.slots)}</output></label>
      <span class="pg-marked" id="pg-sum">${esc(squeezeView.sumSays(r, i))}</span>
    </div>`,
    panes: `    <div class="pg-view pg-squeezed" id="pg-view-slots" tabindex="0" role="group" aria-label="The slots, a square each. The arrow keys move from slot to slot">
      <div id="pg-grid" role="group" aria-label="${esc(squeezeView.gridLabel(r, R))}">
${squeezeView.gridHtml(r, R)}
      </div>
      <p class="pg-cap" id="pg-grid-cap">${esc(squeezeView.gridSays(r, R))}</p>
      <p class="pg-cap">A square a slot, numbered from 0 along the rows. The number in it is how many of the text's words fall there, and it is tinted by how far the slot leans to one part over the next: <span class="pg-key sk-1"></span>under half a bit, <span class="pg-key sk-2"></span>half a bit or more, <span class="pg-key sk-3"></span>one bit, <span class="pg-key sk-4"></span>two. With half as many slots, the lower half of the squares folds onto the upper. In the line read out, the number after a word is the part the word leans to on its own.</p>
    </div>
    <div class="pg-view pg-text pg-weighed pg-squeezetext" id="pg-view-text" tabindex="0" role="group" aria-label="The text, part by part. A sentence the squeezed network loses or wins against every word its own is marked. The arrow keys move from sentence to sentence, and Enter shows the sentence slot by slot" hidden>
      <div id="pg-passages">
${textHtml}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-steps pg-table pg-squeezecurve" id="pg-view-curve" tabindex="0" role="group" aria-label="How many sentences are right at each number of slots. The arrow keys move the slots" hidden>
      <svg id="pg-curve" class="pg-chart" role="img" aria-label="${esc(squeezeView.curveSays(r))}"></svg><p class="pg-none" id="pg-curve-none" hidden>The text is too short to divide into parts.</p>
      <p class="pg-cap" id="pg-curve-cap"><span class="pg-key pg-key1"></span>How many sentences the network gives to their own part, at each number of slots. The dashed line across is every word its own weight. Press a point, or a number in the table, to move the slots there.</p>
      <table id="pg-levels"><thead><tr><th scope="col">Slots</th><th scope="col" class="n pg-wide">Weights</th><th scope="col" class="n">Right</th><th scope="col" class="n pg-wide">Lost</th><th scope="col" class="n pg-wide">Won</th><th scope="col" class="n pg-wide">Chance</th></tr></thead><tbody id="pg-rows">
${squeezeView.rowsHtml(r, i)}
      </tbody></table>
    </div>
    <div class="pg-view pg-table pg-walked" id="pg-view-sentence" tabindex="0" role="group" aria-label="The sentence in view, slot by slot. The arrow keys move the slots" hidden>
      <p class="pg-cap" id="pg-walk-cap">${esc(squeezeView.viewSays(r, v, i))}</p>
      <ol class="sq-ladder" id="pg-ladder" aria-label="The answer this sentence gets at each number of slots">${squeezeView.ladderHtml(r, v, i)}</ol>
      <table><thead><tr><th scope="col">Word</th><th scope="col" class="pg-wide">Its hash ends</th><th scope="col" class="n">Slot</th><th scope="col" class="pg-wide">Shares it with</th><th scope="col">The slot adds</th></tr></thead><tbody id="pg-walk">
${squeezeView.wordsHtml(W, r, R, v, i)}
      </tbody></table>
      <p class="pg-cap">Above, the part this sentence is given to at each number of slots, and with every word its own: press one to move the slots there. Below, a row for each word of the sentence that is counted: common words are left out. <span class="pg-wide">The last ${squeezeView.HASH_BITS} bits of each word's hash are shown, and those the slots read are in bold: read as a number, they are the slot. </span>What the slot adds is the part its weight favours most, in bits against the mean of the parts, in the network counted without this sentence.</p>
    </div>`,
    answer: `${squeezeView.answerHtml(W, r, R, i, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is divided into parts: here its ${words(r.k)} paragraphs, on bread, the tides, a hive and a wall. <a href="${PLAY_WEIGH}">Weigh the words</a> counts a network from such a text with a weight for each word towards each part: on this text, ${n(r.terms)} words and ${n(squeeze.weightsOf(r, r.terms))} weights. Here the same network is counted with fewer. Each word is put in one of a number of slots, and a slot has one weight towards each part, whatever words are in it. Words that share a slot can no longer be told apart: the network weighs the slot.</p>
  <p>The squares are the slots. The number in a square is how many of the text's words fall there, and the square is tinted by how far its weights lean to one part over the next. Move the slider and the page shows the network at another number of slots. With half as many, the lower half of the squares folds onto the upper: each slot takes in the one that lay under it, and their words now share. Nothing runs when you move it. The play has counted every number of slots already, from ${words(few.slots)} to ${n(top.slots)}.</p>
  <p>With what it found, the page counts the whole run again in whole numbers, with nothing of fastwsp's: every word's hash and every slot's words, every weight of every network as the logarithm its counts give, every sentence's answer at every number of slots, and how each stands against every word its own. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-slot">
  <h2 id="pl-slot">How a word finds its slot</h2>
  <p>No list says which word goes where. A word's slot is worked out from its letters, by a hash: a sum that turns any text into a number that looks drawn by chance, and is the same every time. fastwsp's is FNV-1a at 64 bits. It begins from one fixed number, and for each byte of the word it flips the number's bits where the byte's are set and multiplies by a fixed prime, keeping the last 64 bits. The slot is the remainder of that number by the number of slots.</p>
  <p>On the text built in, tides is counted as its stem, tide, and tide hashes to <code>${squeeze.hexOf(r, tide)}</code>. Every number of slots here is a power of two, so the remainder is the hash's last bits: at ${n(x.slots)} slots its last ${words(squeezeView.bitsOf(x.slots))}, ${read}, which is slot ${slot}. There it meets ${squeezeView.count(mates.length, "other word")}. <a href="${path}?word=tides">Follow tides</a> and move the slider: at ${n(x.slots / 2)} slots one bit fewer is read, and it is in slot ${half}, with every word of the slot that folded onto it.</p>
  <p>This is why the trick is used. A network's size is fixed before any text is read, and it never grows: a text of a million different words fits the same slots. A word never seen before has a slot too. What is given up is that the slots are not the words. Read out of the weights, slot ${slot} is not tide: it is whatever fell there.</p>
  <p>The way puts the words in the slots another way: the way's number and a colon are written before each stem, so tide is hashed as 2:tide, and falls somewhere else. Nothing about the text changes. What changes is which words must share.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-cost">
  <h2 id="pl-cost">What the squeeze costs</h2>
  <p>A network cannot be tested on sentences it has counted. So the sentences are dealt into ${words(squeeze.FOLDS)} hands, and each hand is answered by a network counted on the other ${words(squeeze.FOLDS - 1)}, at every number of slots. The part with the largest sum is the answer, unless its lead is one the rounding of the logarithms could have made: for a sentence of <i>n</i> counted words, no more than 2<i>n</i> + 1 units of 2<sup>−${r.f}</sup>. Then there is no answer, and no answer is not right.</p>
  <p>On the text built in, every word its own weight gives ${r.own.right} of the ${r.n} sentences to their own part. At ${n(x.slots)} slots, ${n(squeeze.weightsOf(r, x.slots))} weights in place of ${n(squeeze.weightsOf(r, r.terms))}, the network gives ${x.right}. At ${words(few.slots)} slots it gives ${words(few.right)}. And at ${n(top.slots)} slots, more than there are words, ${n(sharing)} words still share a slot: chance does not spread them evenly.</p>
  <p>The text's view marks each sentence the squeeze lost, right with every word its own and not right now, and each it won. The two are held against each other by the exact McNemar test: were the squeeze to make no difference, a sentence would be as likely won as lost, and the test gives the chance of a split as uneven as the one counted. At ${n(x.slots)} slots the squeeze loses ${words(x.losses)} and wins ${words(x.wins)}: a chance of ${squeezeView.testSays(x).replace(/^chance /, "")}.</p>
  <p>More slots are not always better. Here ${n(r.at[dip].slots)} slots get ${r.at[dip].right} right and ${n(r.at[dip - 1].slots)} get ${r.at[dip - 1].right}: which words meet matters as much as how many. <a href="${path}?way=2&amp;view=curve">Take another way</a> and the curve is another curve. That much of any one score is the luck of the hash.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the dials, the slots and a sentence's number alone, never a word. A text is divided at its paragraph breaks where it has paragraphs enough, and sentence by sentence where it has not. Each part needs two sentences, so a very short text has fewer parts than asked for. The slots go from two up to the first number no fewer than the text's words, and no further than ${n(squeeze.SLOTS.at(-1))}. A text may be up to ${most} characters. The play counts and answers all of it; the text is drawn as far as its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, the list holds its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away, and the first ${n(squeezeView.GRID_MOST)} slots are drawn a square each.</p>
</section>
${playOthers(path)}`;
  const title = "Squeeze the words";
  const description = `Naive Bayes counted from a text by the hashing trick: each word is hashed into one of a few slots, and the words of a slot share one weight. In your browser, fastwsp ${V} counts the network at every number of slots and tests each one. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Squeeze the words: how few weights can hold what a text's words tell | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/squeeze-page.js"] }));
}

// The ninth play. The run the page opens with, on its own text with the dial as it begins, is counted here as the
// page's Worker counts it, and written by what the page writes it with (src/play/stops-view.js): the page reads whole
// before any script runs, and a test holds what is written against a fresh count.
function stopsPage() {
  const path = PLAY_STOPS, trail = [["FastWSP", "/"], ["Play", PLAY], ["Where it stops", path]];
  const steps = playSteps(STOPS), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB"), n = (x) => x.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const D = stops.DEFAULTS, W = playRead(api, rules, STOPS_TEXT, undefined, stops.asks({}));
  const played = (opts) => { const r = stops.run(api, W, stops.settle(W, { ...opts, key: STOPS_KEY }), undefined, { text: STOPS_TEXT, rules }); return { r, c: stops.check(W, r), story: stops.storyOf(r) }; };
  const counts = (c) => c.tokens && c.counts && c.scores && c.lists && c.cuts && c.marks;
  const { r, c: counted, story } = played({ ...D });
  if (!counts(counted)) throw new Error("Where it stops: the run the page opens with is not what a second count gives");
  // What the page says of its first run is held here. The text is read a piece a step, and every end of its own
  // sentences is a place a full stop could end one. The list learnt has capt, which the list delivered has not, and
  // is, a mistake; it has neither no nor ebb, which each joined it and left, nor approx, which never did. Its false
  // ends all stand after no, its lost ends after etc and is; the list delivered's false ends stand after capt and no.
  // Nothing in this text could end a sentence after a.m or p.m. And the dial's two ends do what the page says of them.
  const T = r.words.length, last = r.steps, end = story[last], type = (w) => r.words.indexOf(w), learntOf = (x) => x.r.words.filter((w, t) => x.r.v[x.r.steps * T + t] === stops.ABBREVIATION);
  const learnt = learntOf({ r }), g = stops.marksOf(r, stops.cutGiven(r)), gm = stops.mistakesOf(r, stops.cutGiven(r)), m = stops.mistakesOf(r, stops.cutAt(r, last));
  const joined = (w) => story.find((s) => s.joined.includes(type(w))), left = (w) => story.find((s) => s.left.includes(type(w))), about = (w, i = last) => stops.aboutOf(r, i, type(w));
  const captOn = joined("capt"), noOn = joined("no"), noOff = left("no"), ebbOn = joined("ebb"), ebbOff = left("ebb"), isOn = joined("is");
  const strict = played({ threshold: "1" }), loose = played({ threshold: "1/20" }), strictEnd = strict.story.at(-1), looseEnd = loose.story.at(-1);
  const strictWrong = [...stops.mistakesOf(strict.r, stops.cutAt(strict.r, strict.r.steps)).wrong.keys()].sort(), keys = (map) => [...map.keys()].sort().join(" ");
  const said = (ws) => (ws.length < 2 ? ws.join("") : `${ws.slice(0, -1).join(", ")} and ${ws.at(-1)}`);
  if (last !== r.n || !r.truth || r.beyond || STOPS_KEY.length >= r.n || !["capt", "a.m", "p.m", "is", "etc"].every((w) => learnt.includes(w)) || ["no", "ebb", "approx"].some((w) => learnt.includes(w))
    || !captOn || !noOn || !noOff || !ebbOn || !ebbOff || !isOn || left("capt") || left("is") || joined("approx") || !(noOn.i < noOff.i) || !(ebbOn.i < ebbOff.i)
    || keys(m.wrong) !== "no" || keys(m.lost) !== "etc is" || keys(gm.wrong) !== "capt no" || keys(gm.lost) !== "etc" || !(g.wrong > end.wrong) || !(end.sentences > STOPS_KEY.length)
    || story[noOn.i].wrong !== 0 || about("no", noOff.i).c !== 2 || !(about("capt", captOn.i).k < 8) || about("capt", captOn.i - 1).k !== about("capt", captOn.i).k - 1 || story[noOff.i].wrong !== end.wrong || about("no").c !== 2 || about("no", noOn.i).c !== 1 || !(about("no", noOn.i).k > 2)
    || story[ebbOn.i].lost - story[ebbOn.i - 1].lost !== 2 || about("ebb", ebbOn.i).k !== 2 || about("ebb", ebbOn.i).c !== 0 || about("ebb").c !== 1
    || about("is").k !== 1 || about("is").c !== 0 || m.lost.get("is") !== 1 || about("approx").c !== 0 || !(about("approx").k > 2) || about("approx").len !== 6 || about("capt").len !== 4 || about("capt").c !== 0 || !(about("capt", captOn.i).k > 2)
    || r.stoppers.includes("a.m") || r.stoppers.includes("p.m") || r.given.includes("capt") || r.given.includes("no") || !r.given.includes("approx")
    || !counts(strict.c) || !counts(loose.c) || strictEnd.lost !== 0 || strictWrong.join(" ") !== "capt no" || !(learntOf(strict).length < learnt.length) || !(looseEnd.lost > end.lost) || !["tugs", "noon", "home"].every((w) => learntOf(loose).includes(w)))
    throw new Error("Where it stops: what the page says of its first run is no longer so");
  const thresholds = stops.THRESHOLDS.map((t) => `<option value="${t}"${t === D.threshold ? " selected" : ""}>${t}${t === "3/10" ? " · the paper's" : ""}</option>`).join("");
  const [textHtml, drawn] = stopsView.textHtml(r, last), order = stops.orderOf(r), first = order[0];
  const key = `<th scope="col" class="n pg-wide ws-key">False ends</th><th scope="col" class="n pg-wide ws-key">Ends lost</th>`;
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Where it stops</h1>
  <p class="lede">A full stop ends a sentence, unless it only closes an abbreviation: Dr., a.m., etc. Which words are abbreviations no program knows by itself. Here a text is asked: its words are counted as it is read, with a full stop after them and without, and the words its own counts give away are held together where the text is cut into sentences. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "before a full stop: press one", text: STOPS_NAME, note: "The words that stand before a full stop are listed here once the play has run.",
    dials: `<label class="pg-ctl"><span>Threshold</span><select id="pg-thr">${thresholds}</select></label>`,
    title: `Read as far as <b id="pg-what">${esc(stopsView.whatSays(r, last))}</b>`,
    views: [["text", `<span class="pg-the">the </span>text`], ["types", `<span class="pg-the">the </span>types`], ["type", "one type"], ["curve", `<span class="pg-the">the </span>curve`]],
    row: `    <div class="pg-time pg-asking pg-stopping">
      <button type="button" class="pg-btn" id="pg-replay" aria-pressed="false">Read it again</button>
      <label class="pg-ctl pg-ctl-t"><span>Read</span><input type="range" id="pg-so" min="0" max="${last}" step="1" value="${last}"><output id="pg-so-out" for="pg-so">${n(r.at[last])}</output></label>
      <span class="pg-marked" id="pg-sum">${esc(stopsView.sumSays(r, end))}</span>
    </div>`,
    panes: `    <div class="pg-view pg-text pg-stops" id="pg-view-text" tabindex="0" role="group" aria-label="The text, a line a sentence as the list cuts it. Left and right read less of the text or more, up and down move from one full stop that could end a sentence to the next, and Enter shows the word before it taken apart">
      <div id="pg-passages">
${textHtml}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
      <p class="pg-cap">A line is a sentence, as the list cuts the text at this step. A word in bold stands before a full stop that could end a sentence: <span class="pg-key ws-kheld"></span>tinted, the list holds it and the line runs on. Where the text's own sentences are known, a line's end where the sentence runs on is marked a false end, and a line that runs on over a sentence's end, an end lost. What is not read yet is in grey.</p>
    </div>
    <div class="pg-view pg-table pg-stoptypes" id="pg-view-types" tabindex="0" role="group" aria-label="The types that stand before a full stop, a row each. Left and right read less of the text or more, up and down move from type to type, and Enter shows a type taken apart" hidden>
      <table><thead><tr><th scope="col">Type</th><th scope="col" class="n">With a full stop</th><th scope="col" class="n pg-wide">Without</th><th scope="col" class="n">Score</th><th scope="col" class="pg-wide">Against the threshold</th><th scope="col" class="pg-wide">The counts make it</th></tr></thead><tbody id="pg-types">
${stopsView.typesHtml(r, order, last, first)}
      </tbody></table>
      <p class="pg-cap" id="pg-types-note">${esc(stopsView.typesNote(r, order))}</p>
      <p class="pg-cap pg-wide">Each bar runs from nought to the type's score, and the line across it is the threshold: a bar that reaches the line is an abbreviation's. A bar is cut off at four times the threshold, and a score under nought runs left of nought, no further than half a threshold.</p>
    </div>
    <div class="pg-view pg-table pg-stoptype" id="pg-view-type" tabindex="0" role="group" aria-label="One type: its score taken apart, its score at every step, and the places it stands. The arrow keys read less of the text or more" hidden>
      <p class="pg-cap" id="pg-type-cap"><b>${esc(r.words[first])}</b>${esc(stopsView.typeSays(r, last, first)[1])}</p>
      <svg id="pg-tchart" class="pg-chart" role="img" aria-label="${esc(stopsView.typeChartSays(r, first))}"></svg>
      <p class="pg-cap"><span class="pg-key pg-key1"></span>The type's score as the text is read, from the piece in which it first stands before a full stop. The dashed line is the threshold: at it or over it, the type is on the list. <span class="pg-key ws-kdot"></span>Read before a full stop. <span class="pg-key ws-ksq"></span>Read without one. Press the chart to read the text as far as there.</p>
      <table><thead><tr><th scope="col">Its score</th><th scope="col" class="n">About</th><th scope="col" class="pg-wide">Why</th></tr></thead><tbody id="pg-make">
${stopsView.makeHtml(r, last, first)}
      </tbody></table>
      <ol class="ws-sights" id="pg-sights" aria-label="Where it stands in the text">
${stopsView.sightsHtml(r, first, last)}
      </ol>
    </div>
    <div class="pg-view pg-steps pg-table pg-stopcurve" id="pg-view-curve" tabindex="0" role="group" aria-label="How many sentences the text is, cut with the list as it stands at each step. The arrow keys read less of the text or more" hidden>
      <svg id="pg-curve" class="pg-chart" role="img" aria-label="${esc(stopsView.curveSays(r, story))}"></svg>
      <p class="pg-cap"><span class="pg-key pg-key1"></span>How many sentences the whole text is, cut with the list as it stands after each piece read. A dot is a step at which the list changed. The dashed lines are the cuts to hold it against. Press the chart, or a number in the table, to read the text as far as there.</p>
      <table><thead><tr><th scope="col">Read</th><th scope="col">The list</th><th scope="col" class="n pg-wide">Types on it</th><th scope="col" class="n">Sentences</th>${key}</tr></thead><tbody id="pg-rows">
${stopsView.changesHtml(r, story, last)}
      </tbody></table>
    </div>`,
    answer: `${stopsView.answerHtml(r, story, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>A full stop does two jobs. It ends a sentence, and it closes an abbreviation. A program that cuts a text into sentences has to tell the two apart, and fastwsp holds no language of its own: it cannot know that Dr. is short for something. So its splitter is told. <a href="/text/lex-splitter.txt">The splitter's rules</a>, a plain file this page serves, carry a line of abbreviations, ${n(r.given.length)} of them, written by hand: a full stop after a listed word ends no sentence.</p>
  <p>This play takes that line out and asks the text instead. First it cuts the text with no list at all, at every full stop that could end a sentence. The text built in is a pilot's log of one day, written for this page: it has ${n(STOPS_KEY.length)} sentences, and cut that way it falls into ${n(r.n)} pieces. Then the pieces are read one by one. After each, the play says which words its counts now make abbreviations, and the whole text is cut again with that list.</p>
  <p>Each line of the picture is a sentence of that cut. Move the slider, or press Read it again, and the text is read from its start: lines join as the list grows. Nothing runs when you do, because the play kept the list as it stood after every piece. The page knows where the log's sentences truly end, so it can mark every cut: a false end where a line ends and the sentence runs on, an end lost where a line runs on over a sentence's end.</p>
  <p>Like every play here, the page first reads the text by three plain files it serves: <a href="/text/lex-splitter.txt">the splitter's rules</a>, <a href="/text/lex-porter-1980.txt">Porter's rules</a>, which take a word to its stem, and <a href="/text/stop-english.txt">the stop list</a> of common words. This play needs the first alone. It counts words as they are written, and leaves none out.</p>
  <p>With what it found, the page counts the whole run again in whole numbers, with nothing of fastwsp's: the tokens at every step, each word's two counts, every score to ${n(stops.PLACES)} binary places, held between the two doubles fastwsp gives, what each step makes of each word, and how each piece ends. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-score">
  <h2 id="pl-score">How a word earns its place</h2>
  <p>The method is the first stage of Punkt, which <a href="/people/tibor-kiss/">Tibor Kiss</a> and <a href="/people/jan-strunk/">Jan Strunk</a> published in 2006. It needs no list and no other text, only the text in hand. A run of characters between two spaces is a token. A token's type is its letters in lower case, with the marks around it left off, so Capt. and capt are one type. For each type that ever stands before a full stop, two numbers are kept: how often it stands before one, and how often without.</p>
  <p>An abbreviation nearly always has its full stop. So the method asks how much better a type's two counts fit a word followed by a full stop ${esc(stops.ALTERNATIVE.split("/")[0])} times in ${esc(stops.ALTERNATIVE.split("/")[1])} than a word followed by one as often as any token is: in the log, ${n(r.periods[last])} tokens in ${n(r.tokens[last])}. That ratio of two chances, as a logarithm, is where the score begins. It is then multiplied by three things an abbreviation tends to be. Short: by e to the minus the type's length. Dotted inside, as a.m is: by one more than the full stops inside it. Never seen without its full stop: it is divided by the type's length, once for each time it was.</p>
  <p>A type whose score is ${esc(D.threshold)} or more is an abbreviation. <a href="${path}?view=type&amp;type=capt">Take capt</a>. It is ${words(about("capt").len)} characters long, and e to the minus ${words(about("capt").len)} is about ${stopsView.scoreSays(about("capt").short)}, so its ratio has to climb high before the score passes. After ${words(about("capt", captOn.i - 1).k)} full stops it scores ${stopsView.scoreSays(about("capt", captOn.i - 1).score)}. The ${["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"][about("capt", captOn.i).k]} takes it to ${stopsView.scoreSays(about("capt", captOn.i).score)}, at piece ${n(captOn.read)}, and from there every Capt. Reed is one line.</p>
  <p>fastwsp gives each score enclosed between two doubles. It calls a type an abbreviation only where both ends reach the threshold, and an ordinary word only where both fall short. A score too near the threshold to tell is undecided, and stays off the list. <a href="/algorithms/lex-punkt/">The algorithm's own page</a> has its rule, and the same counts run in three languages.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-wrong">
  <h2 id="pl-wrong">What a text's own counts get wrong</h2>
  <p>Read to its end, the log gives away ${words(learnt.length)} abbreviations: ${said(learnt.map(esc))}. Cut with them it is ${n(end.sentences)} sentences, where it has ${n(STOPS_KEY.length)} of its own. The list the rules come with, written with no thought of this text, leaves it at ${n(g.sentences)}: it has no capt, and ${words(gm.wrong.get("capt"))} lines break after Capt. The counts found that one unaided.</p>
  <p>What the counts get wrong is as plain. No. stands before a berth's number ${words(about("no").k)} times, and at piece ${n(noOn.read)} the counts do make it an abbreviation: for a while the cut has no false end at all. Then the log says “no damage”. It is the second time no stands without a full stop, its score is divided by its length once more, and it falls back under the threshold. The ${words(end.wrong)} false ends return. <a href="${path}?view=type&amp;type=no">Watch no</a>.</p>
  <p>ebb goes the other way. Twice it ends a sentence, nothing yet says it is a word like any other, and from piece ${n(ebbOn.read)} the list holds it, at the cost of two ends lost. Only “the ebb had turned”, at piece ${n(ebbOff.read)}, takes it off. is ends one sentence, is two letters long, and never stands anywhere else in the log: it stays on the list, and that end stays lost. And approx never joins, though the list delivered has it. It is ${words(about("approx").len)} letters long, and ${words(about("approx").k)} full stops cannot lift a score multiplied by e to the minus ${words(about("approx").len)}.</p>
  <p>A short text is thin evidence, and the method was made for texts of many thousands of words. The threshold says how much evidence is asked for. <a href="${path}?thr=1">At a threshold of 1</a> only ${words(learntOf(strict).length)} types pass: no end is lost, and ${words(strictEnd.wrong)} false ends stand, after Capt. and No. <a href="${path}?thr=1%2F20">At 1/20</a>, ${n(learntOf(loose).length)} pass, tugs and noon and home among them, and ${n(looseEnd.lost)} of the log's ${n(STOPS_KEY.length)} ends are lost. Nothing in the log could end a sentence after a.m. or p.m., as it happens: each time, a small letter follows. They are learnt all the same.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the threshold, the view and the step alone, never a word. The page does not know where your text's sentences truly end, so it marks no cut right or wrong: the joins are there to read, and the curve shows how many sentences each list makes of the text. A long text is read in up to ${n(stops.STEPS)} steps, several pieces a step. The play keeps a score for every type at every step, so a text of very many types is read in fewer, to keep about ${n(stops.CELLS)} scores at most, and never in fewer than ${words(stops.LEAST)}. A text may be up to ${most} characters. The play counts all of it; the text is drawn as far as its first ${PLAY_SHOWN.sentences} pieces, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, the table draws the ${n(stopsView.TYPES_MOST)} types that end with the highest scores, and the list holds ${PLAY_SHOWN.terms}, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const title = "Where it stops";
  const description = `A full stop ends a sentence unless it closes an abbreviation. In your browser, fastwsp ${V} learns a text's abbreviations from its own counts, by the first stage of Punkt, and cuts its sentences again after every piece read. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Where it stops: a text's abbreviations learnt from its own full stops | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/stops-page.js"] }));
}

// The seventh play. The run the page opens with, on the text built in with the dials as they begin, is counted here as
// the page's Worker counts it, and written by what the page writes it with (src/play/rules-view.js): the page reads
// whole before any script runs, and a test holds what is written against a fresh count.
function rulesPage() {
  const path = PLAY_WRITE, trail = [["FastWSP", "/"], ["Play", PLAY], ["Write the rules", path]];
  const steps = playSteps(WRITE), codes = steps.map((s) => s.c.code);
  const most = PLAY_MOST.toLocaleString("en-GB");
  const rules = Object.fromEntries(Object.entries(PLAY_RULE_FILES).map(([k, url]) => [k, readFileSync(join(root, "public", url), "utf8")]));
  const D = write7.DEFAULTS, W = playRead(api, rules, PIECES.join("\n\n"), undefined, write7.asks({}));
  const counts = (c) => c.parts && c.suggested && c.answers && c.network && c.read && c.shuffle && c.held && c.score;
  const r = write7.run(api, W, write7.settle(W, { ...D })), counted = write7.check(W, r);
  if (!counts(counted)) throw new Error("Write the rules: the run the page opens with is not what a second count gives");
  // a part of the play run again, as the page's Worker runs it, and counted again
  const g = write7.kept(W, r);
  const again = (opts) => { const x = { ...r, ...write7.again(api, g, opts) }; if (!counts(write7.check(W, x))) throw new Error("Write the rules: a list of the page's own is not what a second count gives"); return x; };
  // What the page says of its first run is held here. The text is cut at its four paragraphs. The library suggests
  // as many rules as the page opens with, and they leave some sentences wrong. Their network has the weights the
  // size law gives, decides as the list at every point, and is read back by both readers. Every shuffle offered
  // leaves the outputs as they were and the list readable by structure, and by position nothing is read. Asked for
  // more rules, the library comes to a list that has every sentence right and then has no rule more. On sentences
  // never read the lists suggested have fewer right than counting, and the exact test tells the two apart.
  const L = r.list, R = L.rules.length, N = r.n, T = r.tests, word = (c) => esc(writeView.wordOf(W, r, c));
  const shuffles = Array.from({ length: write7.SHUFFLES }, (_, i) => again({ list: L, shuffle: i + 1 }));
  let full = r, asked = 0;
  while (!full.none && full.list.rules.length < write7.RULES_MOST) { full = again({ list: { rules: full.list.rules, def: null }, suggest: true }); asked++; }
  const ten = again({ list: { rules: Array.from({ length: write7.RULES_MOST }, (_, i) => [i, i % r.k]), def: null } });
  const added = full.list.rules.slice(R), weights = L.rules.map(([, to], i) => Number(r.net.layers[2][0][to][i])), sizes = r.net.layers.map(([rows, bias]) => rows.length * rows[0].length + bias.length);
  const span = (xs) => { const lo = Math.min(...xs), hi = Math.max(...xs); return lo === hi ? `${lo}` : `from ${lo} to ${hi}`; };
  if (r.k !== 4 || r.by !== "paragraphs" || W.paragraphs.length !== 4 || r.terms !== r.all || R !== write7.SUGGESTED || r.tally.right >= N || r.tally.rules.some(([n, ok]) => !n || ok !== n)
    || r.net.params !== r.net.law || r.net.params !== write7.sizeOf(R, r.k) || r.agrees !== "1" || !r.read.structure?.same || !r.read.position?.same
    || weights.some((w, i) => w !== 2 ** (R - i)) || r.net.layers[2][1][L.def] !== "1" || sizes.reduce((a, b) => a + b, 0) !== r.net.params
    || shuffles.some((x) => !x.shuffled.same || !x.shuffled.structure?.same || x.shuffled.position !== null || x.shuffled.canonical !== 0 || !(x.shuffled.moved > 0))
    || !full.none || added.length < 1 || full.tally.right !== N || full.tally.rest[0] !== full.tally.rest[1] || ten.net.params !== write7.sizeOf(write7.RULES_MOST, r.k)
    || !(T.rules.right < T.counted.right) || T.wins !== 0 || !writeView.apart(T) || T.exact === null)
    throw new Error("Write the rules: what the page says of its first run is no longer so");
  const p0 = write7.pointOf(g, L, 0);
  const [textHtml, drawn] = writeView.textHtml(W, r, 0);
  const parts = write7.PARTS.map((k) => `<option value="${k}"${k === D.parts ? " selected" : ""}>${k}</option>`).join("");
  const units = `<option value="0" selected>as compiled</option>${Array.from({ length: write7.SHUFFLES }, (_, i) => `<option value="${i + 1}">shuffle ${i + 1}</option>`).join("")}`;
  const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const points = (n) => (2 ** n).toLocaleString("en-GB");
  const body = `<header class="page-head play-head">
  <p class="kicker">fastwsp ${esc(V)} · the playground</p>
  <h1>Write the rules</h1>
  <p class="lede">Write a list of rules about a text: a sentence that holds this word goes to that part. fastwsp compiles the list into a network, weight for weight, and then reads the list back out of the weights alone. Shuffle the network's units and scale them: the weights change, no answer does, and the list is still read back. It runs in your browser, on the text built in or on one of your own.</p>
</header>
${playFrame({
    path, steps, hint: "press one to make a rule",
    dials: `<label class="pg-ctl"><span>Parts</span><select id="pg-parts">${parts}</select></label>
    <label class="pg-ctl"><span>The units</span><select id="pg-shuffle">${units}</select></label>`,
    title: "Rules, read from the top",
    views: [["rules", "rules"], ["network", "network"], ["text", "text"], ["score", "score"]].map(([v, name]) => [v, `<span class="pg-the">the </span>${name}`]),
    row: `    <div class="pg-turnrow">
      <div class="pg-time pg-writing">
        <button type="button" class="pg-btn" id="pg-suggest" disabled>Suggest a rule</button>
        <button type="button" class="pg-btn" id="pg-anew" disabled>The list suggested</button>
        <button type="button" class="pg-btn" id="pg-clear" disabled>Clear the list</button>
        <span class="pg-marked" id="pg-sum">${esc(writeView.sumSays(r))}</span>
      </div>
    </div>`,
    panes: `    <div class="pg-view pg-ruling" id="pg-view-rules">
      <ol class="rl" id="pg-rules" aria-label="The list of rules, the first at the top">
${writeView.listHtml(W, r, -2, false)}
      </ol>
      <p class="pg-cap" id="pg-rules-cap">${esc(writeView.listCap(r))}</p>
    </div>
    <div class="pg-view pg-net" id="pg-view-network" hidden>
      <p class="rn-held"><span class="pg-k">In the sentence</span> <span class="rn-ts" id="pg-point" role="group" aria-label="The words of the list the sentence holds">${writeView.pointHtml(W, r, p0, false)}</span></p>
      <div class="rn-box" id="pg-netbox">${writeView.netHtml(W, r, p0)}</div>
      <p class="pg-none" id="pg-net-none" hidden></p>
      <p class="pg-cap"><span id="pg-net-cap">${esc(writeView.netCap(r))}</span> <span class="pg-key rk-pos"></span>A weight above nought, <span class="pg-key rk-neg"></span>one under it, <span class="pg-key rk-on"></span>one that carries something as the words stand.</p>
    </div>
    <div class="pg-view pg-text pg-weighed pg-ruled" id="pg-view-text" tabindex="0" role="group" aria-label="The text, part by part. Before a sentence stands the number of the rule that answers it, and a sentence the list gives to the wrong part is marked. The arrow keys move from sentence to sentence, and Enter puts a sentence's words in the network" hidden>
      <div id="pg-passages">
${textHtml}
      </div>
      <p class="pg-more" id="pg-drawn">${esc(drawn)}</p>
    </div>
    <div class="pg-view pg-table pg-tested pg-handed" id="pg-view-score" hidden>
      <table><thead><tr><th scope="col">On sentences never read</th><th scope="col" class="n">Right</th><th scope="col" class="n">Wrong</th><th scope="col" class="n pg-wide">Wins : losses</th><th scope="col" class="n">Chance</th></tr></thead><tbody id="pg-rows">
${writeView.rowsHtml(r)}
      </tbody></table>
      <p class="pg-cap" id="pg-test-cap">${esc(writeView.testSays(r))}</p>
      <ol class="rl-hands" id="pg-hands" aria-label="The list suggested without each hand">
${writeView.handsHtml(W, r)}
      </ol>
    </div>`,
    answer: `${writeView.answerHtml(W, r, { ok: true, ...counted })}
<p class="pg-proof pg-built">Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.</p>`,
  })}
<section class="sec play-sec" aria-labelledby="pl-what">
  <h2 id="pl-what">What you are looking at</h2>
  <p>${PLAY_RULES}</p>
  <p>The text is divided into parts: here its ${words(r.k)} paragraphs, on bread, the tides, a hive and a wall. A rule is one word and one part: a sentence that holds the word goes to the part. A list is rules in order. It is read from the top, and the first rule whose word a sentence holds answers it; a sentence that holds none of the list's words goes to the part named last. Nobody wrote the list the page opens with. The library suggested it, rule by rule, and you can change every line of it.</p>
  <p>The rules' view is the list, with what each rule does beside it: how many sentences it answers that no rule above it answered, and how many of those rightly. Give a rule another part, move it up or down, or take it out. Press a word in the list of words and it becomes the last rule; beside a word stands the part most of the sentences it would answer are of. Suggest a rule asks the library for the next one.</p>
  <p>The network's view is the list as fastwsp compiled it: a column of words, a column of units that step, a column with a unit for each rule, and a column of parts. The words of one sentence are switched on, and every unit that holds more than nought is lit, with the number it holds. Switch a word on or off and the numbers follow; the page counts them itself, in exact fractions. The text's view puts before each sentence the number of the rule that answers it, and marks the sentences the list gives to the wrong part. Press a sentence twice and its words go into the network.</p>
  <p>With what it found, the page counts everything again with nothing of fastwsp's: the parts and the hands, the rules suggested, the rule that answers every sentence, the network run weight by weight at every way its words can stand, the list read back, the shuffle, and the test. Each run happens in a Web Worker of its own, closed when it is done, and the line at the foot of the frame says how much memory fastwsp's module held. A change to the list compiles it again and reads no text.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-compile">
  <h2 id="pl-compile">From a list to weights</h2>
  <p>The compiler gives each word of the list two units. The first holds how often the word stands. The second starts one later, and holds nothing until the word stands twice. Their difference is a step: nought without the word and one with it, however often it comes. On this page a sentence holds a word or does not, so the first unit of a pair is lit and the second stays dark.</p>
  <p>Each rule has one unit, which takes the step of its word. Each part has one output, and a rule's unit sends its part a weight that halves down the list: with ${words(R)} rules, ${and(weights.map(String))}. The part named last starts at 1. So the first rule that holds outweighs everything after it together, ${weights[0]} against ${weights[0] - 1} at the most, and the largest output is always the part of the first rule that holds. That is how an order becomes arithmetic.</p>
  <p>The network for the ${words(R)} rules has ${r.net.params} weights: ${and(sizes.map(String))} into its three layers. fastwsp has a law for the size of what its compiler writes, and the law says ${r.net.law} before anything is compiled. The network is then run at every way the list's words can stand in a sentence, ${points(R)} of them for ${words(R)} words, and each answer is held against the list's. They agree at every one. A list of ${words(write7.RULES_MOST)} rules compiles to ${ten.net.params} weights and has ${points(write7.RULES_MOST)} points to answer at, which is why the list stops at ${words(write7.RULES_MOST)}.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-read">
  <h2 id="pl-read">Reading the list back</h2>
  <p>A network is a pile of numbers, and nothing in it says rule. fastwsp has two readers that take a network and give back a list, or nothing. The first looks where the compiler puts things: this unit should be the first word's, that weight should be ${weights[0]}. The second goes by what the weights do: which two units make a step together, which unit takes the step, what it sends to which output, and how those sizes are ordered. On the network as compiled both read the list back, rule for rule.</p>
  <p>Now set the units to a shuffle. The units of a hidden layer can stand in any order, as long as the weights into them and out of them move with them. And a unit that lets nothing under nought through can be scaled: multiply all that goes into it by a number, divide all that goes out by the same, and what reaches the next layer is what reached it before. Each shuffle puts both hidden layers in an order drawn for them and scales every unit by ${write7.SCALES.slice(0, -1).join(", ")} or ${write7.SCALES.at(-1)}. On the list the page opens with, <a href="${path}?shuffle=1&amp;view=network">shuffle 1</a> leaves ${shuffles[0].shuffled.moved} of the ${r.net.params} weights other numbers than they were. The outputs are the same at all ${points(R)} points, and not nearly the same: the weights are fractions, and the page runs both networks itself to see it.</p>
  <p>The reader that goes by position reads nothing from a shuffled network, under any of the ${words(write7.SHUFFLES)} shuffles: nothing is where it looks. The reader that goes by structure reads the same list every time. The list was never in the places. It is in what the weights do. fastwsp can also bring two networks to one form, each layer's units ordered and scaled the same way, and in that form the shuffled network and the compiled one are weight for weight the same.</p>
</section>
<section class="sec play-sec" aria-labelledby="pl-test">
  <h2 id="pl-test">Rules against counting</h2>
  <p>How is a rule suggested? Of the sentences no rule has answered yet, the library takes each word and asks how much it tells of a sentence's part to know whether the sentence holds the word: its information gain, in bits. The word that tells most becomes the next rule, for the part most of its sentences are of. Each gain is enclosed between two numbers, and where two words stand too close for that to settle, the choice is made exactly. On the text built in the ${words(R)} rules are on ${and(L.rules.map(([c]) => word(c)))}, and they give ${r.tally.right} of the ${N} sentences their part. Ask for more and the library adds ${and(added.map(([c]) => word(c)))}, has all ${N} right with ${words(full.list.rules.length)} rules, and then has no rule more to suggest: the sentences left are all of one part, and no word tells anything of them.</p>
  <p>A list that has every sentence right has read every sentence. What it is worth shows on sentences it has not read. So the sentences are dealt into ${words(write7.FOLDS)} hands, and for each hand the library suggests a list of ${words(write7.SUGGESTED)} rules from the other ${words(write7.FOLDS - 1)}; the hand held out is answered by the list that never read it. Beside the lists stands counting: naive Bayes, as <a href="${PLAY_WEIGH}">Weigh the words</a> counts it, on the same sentences without the same hand.</p>
  <p>On the text built in the lists have ${T.rules.right} of the ${N} sentences right, and counting ${T.counted.right}. The exact McNemar test looks only at the sentences the two disagree on: the lists have none right that counting has wrong, and counting has ${words(T.losses)} the other way. Were the two as good as each other, a split as uneven would come up with chance ${writeView.chance(T)}. That is under one in twenty: on this text ${words(write7.SUGGESTED)} rules do worse than counting, by more than a deal's luck. A rule looks at one word and stops, and counting weighs every word of the sentence. What a list has that a count has not is that you can read it, and that the network it compiles to can be read back.</p>
  <p>The hands are a draw for each sentence from a stream named for this play, and a shuffle's orders and scales are draws from another, fixed by the shuffle's number alone. A link to this page carries the dials and, on the text built in, the list itself: <a href="${path}?rules=${L.rules.slice(0, 2).map(([c, to]) => `${encodeURIComponent(writeView.wordOf(W, r, c))}-${to + 1}`).join("+")}">the first ${words(2)} rules alone</a>, for one.</p>
</section>
${playStack(codes)}
<section class="sec play-sec" aria-labelledby="pl-own">
  <h2 id="pl-own">A text of your own</h2>
  <p>${PLAY_KEPT}</p>
  <p>On a text of your own the address holds the dials and a sentence's number alone, never a word of a rule. A text is divided at its paragraph breaks where it has paragraphs enough, and sentence by sentence where it has not. Each part needs two sentences, so a very short text has fewer parts than asked for. A rule may be made of any of a text's ${learn.MOST.terms} commonest terms, and a list holds ${words(write7.RULES_MOST)} rules at the most. A text may be up to ${most} characters. The list answers every sentence of it; the text is drawn as far as its first ${PLAY_SHOWN.sentences} sentences, or its first ${PLAY_SHOWN.words.toLocaleString("en-GB")} words where those come sooner, and the list of words holds its ${PLAY_SHOWN.terms} commonest terms, with the rest a search away.</p>
</section>
${playOthers(path)}`;
  const title = "Write the rules";
  const description = `A list of rules about a text, a word and a part each. In your browser, fastwsp ${V} compiles the list into a network, weight for weight, and reads it back out of the weights alone, even with the units shuffled. Load a text of your own; it stays in your browser.`;
  write(path, page({ path, title: `Write the rules: compile a list of rules into a network, and read it back from the weights | ${SITE.name}`, description, type: "website", ld: playLd({ path, title, description, steps }), trail, section: "play", body, bodyClass: "wide-page play-page", scripts: ["/src/play/rules-page.js"] }));
}

// ---------------------------------------------------------------- the licences of what this site serves
// read from the packages it is built from, at the versions it is built with, and word for word
function licensesPage() {
  const path = "/licenses/";
  const trail = [["FastWSP", "/"], ["Licences", path]];
  const mod = (name, ...file) => join(root, "node_modules", name, ...file);
  const pkg = (name) => JSON.parse(readFileSync(mod(name, "package.json"), "utf8"));
  const text = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n").replace(/\s+$/, "");
  const fw = pkg("@fastwsp/fastwsp"), by = pkg("babylonjs"), vi = pkg("vite");
  if (fw.version !== V) throw new Error(`node_modules has @fastwsp/fastwsp ${fw.version}, the library data is of ${V}: run npm ci`);
  const apache = text(mod("@fastwsp/fastwsp", "LICENSE"));
  if (!/Apache License\s+Version 2\.0, January 2004/.test(apache)) throw new Error("@fastwsp/fastwsp's LICENSE is not the Apache License 2.0");
  // Vite's own licence: the head of its LICENSE.md, before the licences of what Vite itself bundles (none of it is served)
  const mit = text(mod("vite", "LICENSE.md")).split(/^# Licenses of bundled dependencies/m)[0].replace(/^# Vite core license\s*\nVite is released under the MIT license:\s*/, "").trim();
  if (!/^MIT License/.test(mit)) throw new Error("vite's LICENSE.md no longer starts with its MIT licence");
  const fonts = [["Inter", "LICENSE-Inter.txt"], ["Space Grotesk", "LICENSE-SpaceGrotesk.txt"]];
  for (const [, f] of fonts) if (!existsSync(join(root, "public", "fonts", f))) throw new Error(`public/fonts/${f} is missing`);
  const legal = (s) => `<pre class="legal" tabindex="0"><code>${esc(s)}</code></pre>`;
  const body = `<header class="page-head">
  <h1>Licences and notices</h1>
  <p class="lede">This site's own licence, and what it serves that others wrote, each under the licence it was published with and with its notice word for word.</p>
</header>
<section class="sec" id="this-site" aria-labelledby="this-site-h">
  <h2 id="this-site-h">This site</h2>
  <p>fastwsp.com is © ${SITE.rights.year} ${SITE.rights.holder}. What it writes and draws, its pages on the algorithms and the people, its guide notes, its diagrams, charts, cards and runs, is licensed under the ${SITE.rights.licenceName} licence, <a href="${SITE.rights.licenceUrl}" rel="license noopener">${SITE.rights.licence}</a>. Share it and adapt it, for any purpose, commercial too, on one condition: credit ${SITE.rights.holder}, fastwsp.com and the FastWSP project, with the copyright and the licence, and say if you changed it.</p>
  ${creditLine("credit-line")}
  <p>Its code, <a href="${SITE.site}" rel="noopener">FastWSP/io</a>, is under the Apache License 2.0 (<a href="#apache-2-0">below</a>), with its own notice, as is fastwsp itself. What the site shows of fastwsp word for word, its design, its docs and examples, its notebooks and the scores it publishes as data, is the library's, under the library's licence. A portrait or figure credited to its author keeps the licence it is credited with. The works each algorithm rests on are credited on <a href="/people/">the people page</a> and in fastwsp's <a href="${SITE.repo}/blob/v${esc(V)}/ATTRIBUTIONS.md" rel="noopener">attributions</a>.</p>
</section>
<section class="sec" id="fastwsp" aria-labelledby="fastwsp-h">
  <h2 id="fastwsp-h">fastwsp ${esc(fw.version)}</h2>
  <p>The npm package <code>${esc(fw.name)}</code> ${esc(fw.version)}: the library's WebAssembly build and the JavaScript round it, served from this site to the pages that run the library. Under the Apache License 2.0 (<a href="#apache-2-0">below</a>). Its notice:</p>
  ${legal(text(mod("@fastwsp/fastwsp", "NOTICE")))}
</section>
<section class="sec" id="babylonjs" aria-labelledby="babylonjs-h">
  <h2 id="babylonjs-h">Babylon.js ${esc(by.version)}</h2>
  <p>The npm package <code>${esc(by.name)}</code> ${esc(by.version)}, which draws the lab and the notebook, served from this site with them. Under the Apache License 2.0 (<a href="#apache-2-0">below</a>). Its notice:</p>
  ${legal(text(mod("babylonjs", "NOTICE.md")))}
</section>
<section class="sec" id="vite" aria-labelledby="vite-h">
  <h2 id="vite-h">Vite ${esc(vi.version)}</h2>
  <p>Vite builds this site, and two small helpers of its own, which load a page's scripts ahead of need, are part of the scripts it serves. Under the MIT License:</p>
  ${legal(mit)}
</section>
<section class="sec" id="fonts" aria-labelledby="fonts-h">
  <h2 id="fonts-h">Fonts</h2>
  <p>${fonts.map(([n]) => n).join(" and ")}, served from this site, under the SIL Open Font License 1.1: ${fonts.map(([n, f]) => `<a href="/fonts/${f}">${esc(n)}'s licence</a>`).join(" and ")}.</p>
</section>
<section class="sec" id="apache-2-0" aria-labelledby="apache-2-0-h">
  <h2 id="apache-2-0-h">The Apache License 2.0</h2>
  <p>As fastwsp ${esc(fw.version)} ships it.</p>
  ${legal(apache)}
</section>`;
  write(path, page({ path, title: `Licences and notices: fastwsp, Babylon.js, Vite and the fonts | ${SITE.name}`, description: `fastwsp.com's own licence, its content ${SITE.rights.licence} and its code ${SITE.rights.code}, and the licences and notices of what it serves: fastwsp ${fw.version} and Babylon.js ${by.version} under the Apache License 2.0, Vite's helpers under the MIT License, and the fonts under the SIL Open Font License.`, trail, section: "", body }));
}

function notFound() {
  const body = `<header class="page-head"><h1>Not here</h1><p class="lede">This page does not exist, or not any more. The <a href="/algorithms/">algorithms</a> are all on one page, and each one is a tap away from the list on its left.</p></header>`;
  const html = page({ path: "/404.html", title: `Not found | ${SITE.name}`, description: "This page does not exist.", section: "", body }).replace("<meta charset=\"utf-8\">", '<meta charset="utf-8">\n<meta name="robots" content="noindex">');
  writeFileSync(join(root, "404.html"), html);
}

// ---------------------------------------------------------------- write them all
for (const d of ["algorithms", "people", "wspds", "licenses", "public/wspds", "notebook/scaffold", "play", "lld", "public/lld"]) rmSync(join(root, d), { recursive: true, force: true });
indexPage();
L.strata.forEach(stratumPage);
stackAllPage();
caps.forEach(algorithmPage);
peoplePage();
ORDER.forEach(personPage);
wspdsPage();
scaffoldPage();
playPage();
findPage();
guessPage();
turnsPage();
weighPage();
learnPage();
rulesPage();
squeezePage();
stopsPage();
// fastwsp's design, read at the pinned tag (tools/lld.mjs) and taken apart into pages (tools/lld-pages.mjs)
const LLD = lldPages({ root, L, V, page, write, stackMap, plan: LP });
licensesPage();
notFound();

// the lab's own index of the blocks, in the shape it reads (its parts as numbers, js when it runs in JavaScript, as its
// JavaScript example shows), and the version it shows, next to its modules
writeFileSync(join(root, "src/lab/registry.json"), JSON.stringify({ version: V, bands: L.bands, strata: L.strata, capabilities: caps.map((c) => ({
  code: c.code, name: c.name, module: c.module, stratum: c.stratum, anchor: c.anchor, band: c.band, cds: c.cds, g: c.g.points, k: c.k.points, c: c.c.points, s: c.s.points,
  credit: c.credit, guarantee: c.g.letter, entry: c.entry.join(", "), extension: c.extension, status: c.status, js: !!exampleOf(c).javascript, level: c.level, rests_on: c.rests_on })) }));
writeFileSync(join(root, "src/lab/version.js"), `// written by tools/pages.mjs: the release of fastwsp this site pins\nexport const VERSION = ${JSON.stringify(V)};\n`);

// for search engines and agents: every page in a sitemap, and the whole site in a few lines (llms.txt)
const all = ["/", "/algorithms/", STACK_ALL, ...L.strata.map((t) => `/algorithms/${t.name}/`), ...caps.map((c) => `/algorithms/${slug(c.code)}/`), "/wspds/", "/people/", ...ORDER.map((q) => `/people/${q.slug}/`), "/notebook/", "/notebook/scaffold/", PLAY, PLAY_FIND, PLAY_GUESS, PLAY_TURNS, PLAY_WEIGH, PLAY_LEARN, PLAY_WRITE, PLAY_SQUEEZE, PLAY_STOPS, ...LLD.paths, "/lab/", "/licenses/"];
mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "public/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((p) => `  <url><loc>${SITE.url}${p}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(root, "public/llms.txt"), `# ${SITE.name}: ${SITE.long}

> ${SITE.tagline} ${SITE.lede} The library is fastwsp ${V}: Rust (crates.io), Python (PyPI) and WebAssembly (npm), Apache-2.0, by ${SITE.author.name} (${SITE.author.url}). This site's content is © ${SITE.rights.year} ${SITE.rights.holder}, free to use under ${SITE.rights.licence} (${SITE.rights.licenceUrl}) if you credit ${SITE.rights.holder}, fastwsp.com and the FastWSP project, for example "${SITE.rights.credit}"; its code, like fastwsp's, is under ${SITE.rights.code}.

Every algorithm has a page: what it does (from the library's own documentation), which published method it computes, if any, and how fastwsp's relates to it, the people whose credit it rests on, its WSPDS (the Weight-Space Programming Determinism Score, 0 to 100, where 100 is deterministic; ${SITE.url}/wspds/), the same call in Rust, Python and JavaScript; on ${DOC_HERE.size} of them the library's own example from its documentation as well, in all three, its JavaScript to run again in the reader's browser with every assert checked; its place in the notebook, and a playground where it has one.

## Pages
- [Home](${SITE.url}/): what fastwsp is good for; every algorithm's JavaScript example run again in the reader's browser in one Web Worker, each checked byte for byte against what Node printed, and marked by how Python and Rust compare, then the library's own ${DOC_HERE.size} examples from its documentation, each to hold every assert as it held in Node; and a tool that runs your own text through it in a Web Worker (split, stemmed by Porter's rules, hashed, held as int8 vectors, ranked by BM25), its vectors kept in the browser's private file system, with the same program in Python, JavaScript and Rust; and a second that reads a text file of any size a megabyte at a time, in flat memory, and ranks every sentence; and a third that counts two people's labels for the same items and gives their agreement beyond chance, Cohen's kappa and Scott's pi, as exact fractions, with its program in the three languages; and a fourth that cuts a text where its subject changes, by TextTiling, live in a Web Worker, every score and cut counted again on the page; and a fifth that compiles a rule list of the reader's own into a network two ways, both held to the list at every point; and a sixth that breaks a network one of five ways and mends it nine ways, three that read its rule and six of the host's arms, every result scored by the host on situations it held back and counted again on the page; and the ${SC.laws.length} laws that hold the algorithms' stack together, from the library's second notebook, which the reader's browser can run again (${SITE.url}/notebook/scaffold/)
- [All algorithms](${SITE.url}/algorithms/): the ${caps.length}, by stratum, by the ${LEVELS} levels they stack in (${SITE.url}/algorithms/?order=level), or by the release each arrived in, the newest first (${SITE.url}/algorithms/?order=release), and all of them on one map of how they stack, each over those it rests on directly, with the same as a list level by level (${SITE.url}${STACK_ALL}); on each algorithm's page a map of how it stacks, to move through from one algorithm to the next, and where a notebook run is about it, that run, live in a Web Worker; and its JavaScript example, which the reader can run in the browser at a button, its output compared byte for byte with what Node, Python and Rust printed
- [WSPDS](${SITE.url}/wspds/): the Weight-Space Programming Determinism Score of every algorithm, its method (WSPDS = G + K + C + S) and its record by release; data as [CSV](${SITE.url}/wspds/wspds-${V}.csv) and [JSON](${SITE.url}/wspds/wspds.json)
- [The people](${SITE.url}/people/): the works the algorithms rest on, ${Math.min(...L.works.filter((w) => w.credited.length).map((w) => w.year))} to ${Math.max(...L.works.filter((w) => w.credited.length).map((w) => w.year))}, and a page for each of the ${who.size} people of the works read here
- [The notebook](${SITE.url}/notebook/): fastwsp measured live in Web Workers (forward passes exact, in floats and scaled; a fold of a million points through the private file system; observed tables growing; int8 vectors, every similarity within its bound; a linear program turned once round its polygon, every answer certified; a permutation test, every arrangement dealt; a text cut where its subject changes, by TextTiling, the cuts scored against where its passages really join by Pk and WindowDiff, or a text of the reader's own; a network bounded on a growing box three ways, by intervals, linear relaxation and branch and bound, the three ranges nested and every certificate checked; a network grown three ways and shrunk back, the same function at every step and the same network at the end; a network moved by its symmetries, by hand and at random, the same function at every step and one canonical form at the end; a rule list of the reader's own compiled two ways, both networks held to the list at every point; a network broken five ways and mended nine ways each, by three repairs that read its rule and six of the host's arms that never do, every held-out score and recovery counted again), each law set as maths with a map of how its algorithms stack, then the notebook's checks and repair puzzles, run in the browser
- [${SC_TITLE}](${SITE.url}/notebook/scaffold/): fastwsp's second notebook, as stored at ${V}: ${SC.laws.length} laws of how its algorithms rest on one another, each naming the test that holds it in the library's gate; shown with its stored output, and run again in the reader's browser at a button, through fastwsp's WebAssembly build, each cell checked character for character against what Python printed
- [Play in word space](${SITE.url}${PLAY}): a playground for words, run in the reader's browser in a Web Worker: a text (four passages built in, or a text, Markdown or HTML file of the reader's own, kept in the browser's private file system) is split and stemmed by rules served as plain files, its terms joined where they stand near each other, and from a word the reader picks, personalised PageRank's top k is proved in order or given as tie groups, the walk's first steps drawn as they spread; counted again on the page in plain numbers
- [Find and score](${SITE.url}${PLAY_FIND}): the playground's second play, run in the reader's browser in a Web Worker: a question ranks the passages of a text (a sentence each, a few, or a paragraph) by BM25 in whole numbers at 2^32, each score at most three units a question term under the real one, so a lead of more is a proved order; the reader marks the passages that answer the question (the text built in comes with four questions and this site's own judgments), and the ranking is scored against the marks by precision at k, average precision, cumulated gain and nDCG, each drawn after every rank; counted again on the page in plain numbers; the page ships with its first ranking already counted
- [Ask to guess](${SITE.url}${PLAY_GUESS}): the playground's third play, run in the reader's browser in a Web Worker: one passage of a text is hidden by a draw from a named stream seeded by the game's number, and found by questions of one kind, does it hold this word; the passages that hold a word and the passages still possible are sets of bits, counted on as they stand, and each question's worth is its information gain in bits, enclosed between two doubles, the best chosen exactly and a tie given whole; the game is drawn against fastwsp's own, its best question every time; counted again on the page in plain numbers; the page ships with its first game already counted
- [Where it turns](${SITE.url}${PLAY_TURNS}): the playground's fourth play, run in the reader's browser in a Web Worker: a text is read a sequence of words at a time, each gap between two sequences scored by the cosine of the term counts of the blocks before it and after it, a whole number at a fixed point; the scores are smoothed, each gap given a depth, and the valleys deep enough under a liberal, a conservative or a fixed cutoff are the cuts, every step exact; the cuts are scored against where the text's paragraphs begin, or where the reader marks a turn, by Pk and WindowDiff as exact fractions, beside cutting nowhere and at every gap; counted again on the page in exact whole numbers; the page ships with its first run already counted
- [Weigh the words](${SITE.url}${PLAY_WEIGH}): the playground's fifth play, run in the reader's browser in a Web Worker: a text is divided into parts and each sentence is a document of its part; multinomial naive Bayes is counted as a fold and compiled into a network of one layer, a weight a word a part, each a base 2 logarithm at a fixed point; a sentence, typed or picked in the text, is weighed word by word by a network written in the library's grammar and read back, and answered only where the leading part's lead passes a margin; every sentence of the text is weighed by a network counted without its hand of a seeded deal into five, and how many are answered and the risk of the answers are exact under each margin; counted again on the page in whole numbers; the page ships with its first run already counted
- [Learn by mistakes](${SITE.url}${PLAY_LEARN}): the playground's sixth play, run in the reader's browser in a Web Worker: a text is divided into parts, and a network of one layer written from all zeros in the library's grammar reads its sentences in a seeded order; where it gives a sentence to the wrong part, the sentence's words are added to the right part's row and taken from the wrong one's (the perceptron), pass after pass until a pass makes no mistake; the page plays the mistakes one at a time, every weight a whole number, with the sentences right after each; every sentence is then answered by the last weights and by the exactly averaged weights of a run that never read it, beside naive Bayes counted without it, and learning is held against counting by the exact McNemar test; counted again on the page in whole numbers; the page ships with its first run already counted
- [Write the rules](${SITE.url}${PLAY_WRITE}): the playground's seventh play, run in the reader's browser in a Web Worker: a text is divided into parts, and the reader writes an ordered list of rules, a word and a part each, the first rule whose word a sentence holds answering it; the library suggests each next rule by information gain over the sentences still unanswered; the list is compiled into a network of three layers, its size said by a law before it is compiled, tabulated at every way its words can stand and held against the list, and read back from the weights by structure and by position; the hidden units are then permuted and rescaled by seeded draws, which leaves every output as it was, the positional reader with nothing and the structural reader with the same list; lists suggested without a hand are held against naive Bayes on the sentences neither read by the exact McNemar test; counted again on the page in whole numbers and exact fractions; the page ships with its first run already counted
- [Squeeze the words](${SITE.url}${PLAY_SQUEEZE}): the playground's eighth play, run in the reader's browser in a Web Worker: a text is divided into parts and multinomial naive Bayes is counted from it by the hashing trick, each word's stem hashed by FNV-1a at 64 bits into one of a number of slots, a power of two, the words of a slot sharing one weight towards each part; the network is counted at every number of slots from two up to the first no fewer than the text's terms, each tested on sentences dealt into five hands and answered by a network counted without their hand, and held against the network where every word has a weight of its own by the exact McNemar test; the slots are drawn a square each with the words that share them, a word followed from slot to slot as the slots halve, and one sentence shown slot by slot; counted again on the page in whole numbers
- [Where it stops](${SITE.url}${PLAY_STOPS}): the playground's ninth play, run in the reader's browser in a Web Worker: a text (a pilot's log built in, its sentences known, or a file of the reader's own) is cut by the splitter's rules with their list of abbreviations taken out, at every full stop that could end a sentence, and the pieces are read one by one; after each, the first stage of Punkt (Kiss and Strunk, 2006) scores every type that stands before a full stop from two counts, with a full stop and without, each score enclosed between two doubles and a type made an abbreviation only where both ends reach the threshold; the text is cut again with the list as it stands at every step, and held against its own sentences: false ends and ends lost, beside the cut with no list and the cut with the list the rules deliver; a type is shown taken apart, its score at every step and the places it stands; counted again on the page in whole numbers, every score to ${stops.PLACES} binary places
- [LLD: the design of fastwsp](${SITE.url}/lld/): the library's low-level design, its design authority, read at ${V} and taken apart into pages to read through: its laws, its names, how each algorithm is scored and how the ${caps.length} rest on one another, and the design of the hard parts, a page for each (${SITE.url}/lld/6-1/ to ${SITE.url}/lld/6-${LLD.paths.filter((p) => /^\/lld\/6-/.test(p)).length}/); every heading keeps the anchor it has on GitHub, every section it cites and every algorithm it names is linked
- [The lab](${SITE.url}/lab/): a full-screen world with a place for each of several algorithms
- [Licences](${SITE.url}/licenses/): this site's own licence and how to credit it, and the licences and notices of what it serves
- [Source of the library](${SITE.repo})
- [Source of this site](${SITE.site})

## The design (LLD)
fastwsp's low-level design, read at ${V}: a page for each chapter, and for each of the hard parts §6 sets out, each opening with the question it answers.
${LLD.contents.map((c) => `${c.part ? "  " : ""}- [§${c.num} ${c.title}](${SITE.url}${c.path}): ${c.asks}`).join("\n")}

## People
${AZ.map((q) => `- [${q.name}](${SITE.url}/people/${q.slug}/)${q.credited !== q.name ? ` (credited as ${q.credited})` : ""}: ${q.works.map((w) => `${w.title} (${w.year})`).join("; ")}${q.bio ? `. ${q.bio}` : ""}`).join("\n")}${gone.size ? `\n\nCredited before, by no release since:\n${[...gone.values()].map((q) => `- [${q.name}](${SITE.url}/people/${q.slug}/)${q.credited !== q.name ? ` (credited as ${q.credited})` : ""}: ${q.before.map((w) => `${w.title} (${w.year}), up to ${w.until}`).join("; ")}`).join("\n")}` : ""}

## Algorithms
${L.strata.map((t) => `### ${t.name}: ${t.question}\n${caps.filter((c) => c.stratum === t.name).map((c) => `- [${name(c)}](${SITE.url}/algorithms/${slug(c.code)}/) (${c.code}, WSPDS ${c.cds} ${c.band}${c.credit ? `; ${c.credit}` : ""}): ${describe(c).replace(/\s*After .*$/, "")}${c.relation === "own" ? "" : ` It computes ${c.method}${c.relation === "extended" ? `, with a departure: ${c.departure.replace(/\.$/, "")}` : ", as published"}.`}`).join("\n")}`).join("\n\n")}
`);
console.log(`pages: ${out.length} written from fastwsp ${V} (${caps.filter(playOf).length} with a playground); sitemap ${all.length} urls`);
