#!/usr/bin/env node
// Writes src/data/wspds.json: the Weight-Space Programming Determinism Score (WSPDS) as fastwsp publishes it, at every
// release. fastwsp's design calls the score the Core Determinism Score (CDS); this site publishes it as WSPDS.
//   - the method: §4 of FASTWSP-SPEC-LLD.md at the pinned release's tag (the four components and their levels, the
//     five bands, the worked examples), and a fingerprint of it at every release, so a change of method shows;
//   - the scores: the index at the tag of every release up to the pinned one, row for row: CAPABILITIES.csv from
//     0.8.9, which carries the index's columns under their own names, FASTWSP-DETERMINISM-SCORE-INDEX.csv before it;
//     with what changed from the one before;
//   - the second scoring of the pinned release (the design's §4.5), which the index carries in its last columns.
// Run it after pinning a new release (it needs the network); commit what it writes. tools/pages.mjs refuses to build
// when the scores at the pinned release differ from the crate's registry in src/data/library.json.
import { createHash } from "node:crypto";
import { tenth } from "./site.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];
const REPO = "FastWSP/fastwsp";
const UA = { "User-Agent": "fastwsp.com site build" };

// GitHub answers 60 API calls an hour without a token, two a release: set GITHUB_TOKEN (gh auth token) past that
const auth = (url) => (process.env.GITHUB_TOKEN && url.startsWith("https://api.github.com/") ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {});
const get = async (url, kind = "text") => {
  const r = await fetch(url, { headers: { ...UA, ...auth(url) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return kind === "json" ? r.json() : r.text();
};
const raw = (tag, file) => get(`https://raw.githubusercontent.com/${REPO}/${tag}/${file}`);

// a CSV line, with quoted fields
const fields = (line) => {
  const out = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (ch === "," && !q) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
};
const scoresOf = (csv) => {
  const [head, ...rows] = csv.trim().split(/\r?\n/);
  const H = fields(head);
  for (const need of ["code", "class", "G", "K", "C", "S", "CDS", "band"]) if (!H.includes(need)) throw new Error(`the score index has no column ${need}`);
  return rows.map((r) => { const v = fields(r), o = Object.fromEntries(H.map((h, i) => [h, v[i]]));
    // how each capability stacks, where the index has the columns (from 0.8.2): what it rests on, carries and is
    // checked by, each a list of codes, and its level
    const codes = (v) => (v ? v.split(",").map((x) => x.trim()) : []);
    const stack = o.level !== undefined ? { rests_on: codes(o.rests_on), carries: codes(o.carries), checked_by: codes(o.checked_by), level: +o.level } : {};
    // the second scoring, where the index carries it (from 0.8.9; the design's §4.5): the first and the second score of
    // each part, the second scorer's reason for each of its own, how a disagreement was settled, and whether the
    // scorer could have seen how the capability had been read
    const second = o.second_reason_G !== undefined ? { second: { exposed: o.exposed === "yes", first: { class: o.first_class, k: +o.first_K, c: +o.first_C, s: +o.first_S, score: +o.first_CDS }, second: { class: o.second_class, k: +o.second_K, c: +o.second_C, s: +o.second_S, score: +o.second_CDS }, why: { g: o.second_reason_G, k: o.second_reason_K, c: o.second_reason_C, s: o.second_reason_S }, settled: { g: o.settled_G, k: o.settled_K, c: o.settled_C, s: o.settled_S } } } : {};
    return { code: o.code, name: o.name, stratum: o.stratum, module: o.module, class: o.class, g: +o.G, k: +o.K, c: +o.C, s: +o.S, score: +o.CDS, band: o.band, ...stack, ...second }; });
};

// §4 of the design: its markdown tables, read as rows of cells
const section4 = (spec) => {
  const at = spec.search(/^## 4\. /m), end = spec.search(/^## 5\. /m);
  if (at < 0 || end < at) throw new Error("the design has no §4 before §5");
  return spec.slice(at, end);
};
const tables = (text) => {
  const out = [];
  let cur = null;
  for (const line of text.split("\n")) {
    if (/^\|/.test(line)) {
      const cells = line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (!cur) { cur = { head: cells, rows: [] }; out.push(cur); } else cur.rows.push(cells);
    } else cur = null;
  }
  return out;
};
const strip = (s) => s.replace(/\*\*/g, "").trim();
const method = (spec) => {
  const s4 = section4(spec);
  const T = tables(s4);
  const part = (i, key, max) => ({
    key, max,
    rows: T[i].rows.map((r) => key === "g"
      ? { level: strip(r[0]).replace(/^([A-Z]) /, "$1 "), letter: strip(r[0]).charAt(0), points: +r[1], meaning: r[2] }
      : { points: +r[0], meaning: r[1] }),
  });
  // "**G, the guarantee: what the output promises.**", or with no clause, "**C, the cost law.**"
  const titleOf = (letter) => { const m = s4.match(new RegExp(`\\*\\*${letter}, ([^:*.]+)(?:: ([^*]+?))?\\.?\\*\\*`)); return m ? { name: m[1].trim(), says: m[2] || null } : null; };
  const parts = [part(0, "g", 40), part(1, "k", 25), part(2, "c", 20), part(3, "s", 15)];
  for (const p of parts) Object.assign(p, titleOf(p.key.toUpperCase()));
  const bands = T[4].rows.map((r) => ({ band: strip(r[0]), range: r[1], meaning: r[2] }));
  const examples = T[5].rows.map((r) => ({ code: r[0].split(",")[0].trim(), label: r[0], g: +r[1], k: +r[2], c: +r[3], s: +r[4], score: +strip(r[5]), reading: r[6] }));
  const question = (s4.match(/\*\*The question [^*]+\*\* ([^\n]+)/) || [])[1] || null;
  // what the method is, without what the release counts: the component tables and the bands' ranges and meanings
  const fingerprint = createHash("sha256").update(JSON.stringify({ parts: parts.map((p) => p.rows), bands })).digest("hex").slice(0, 16);
  return { question, parts, bands, examples, fingerprint };
};

// every release tag up to the pinned one, oldest first, with its date: the record is the pinned release's history
const order = (a, b) => a.split(".").map(Number).reduce((d, x, i) => d || x - b.split(".").map(Number)[i], 0);
const tags = ((await get(`https://api.github.com/repos/${REPO}/tags?per_page=100`, "json")) || [])
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t.name) && order(t.name.slice(1), pin) <= 0)
  .sort((a, b) => order(a.name.slice(1), b.name.slice(1)));
if (!tags.find((t) => t.name === `v${pin}`)) throw new Error(`no tag v${pin} in ${REPO}`);

const releases = [];
let before = null;
for (const t of tags) {
  const index = (await raw(t.name, "CAPABILITIES.csv")) ? "CAPABILITIES.csv" : "FASTWSP-DETERMINISM-SCORE-INDEX.csv";
  const csv = await raw(t.name, index);
  const spec = await raw(t.name, "FASTWSP-SPEC-LLD.md");
  if (!csv || !spec) { console.warn(`${t.name}: no score index or design at this tag; left out`); continue; }
  const commit = await get(`https://api.github.com/repos/${REPO}/commits/${t.commit.sha}`, "json");
  const scores = scoresOf(csv), m = method(spec);
  const mean = tenth(scores.reduce((a, x) => a + x.score, 0) / scores.length);
  const bands = Object.fromEntries(m.bands.map((b) => [b.band, scores.filter((x) => x.band === b.band).length]));
  const changes = before ? {
    added: scores.filter((x) => !before.scores.find((y) => y.code === x.code)).map((x) => x.code),
    removed: before.scores.filter((y) => !scores.find((x) => x.code === y.code)).map((y) => y.code),
    changed: scores.flatMap((x) => { const y = before.scores.find((z) => z.code === x.code); if (!y) return [];
      const parts = ["g", "k", "c", "s"].filter((k) => x[k] !== y[k]); return parts.length || x.band !== y.band ? [{ code: x.code, from: y.score, to: x.score, parts }] : []; }),
    method: before.method.fingerprint !== m.fingerprint,
  } : null;
  const r = { version: t.name.slice(1), date: commit.commit.committer.date.slice(0, 10), index, n: scores.length, mean, bands, method: m, scores, changes };
  releases.push(r);
  before = r;
  console.log(`${t.name} ${r.date}: ${r.n} scored, mean ${mean}, method ${m.fingerprint}${changes ? `, ${changes.changed.length} changed, ${changes.added.length} added, ${changes.removed.length} removed${changes.method ? ", the method changed" : ""}` : ""}`);
}
const current = releases.find((r) => r.version === pin);
if (!current) throw new Error(`no score index at v${pin}`);

const out = {
  version: pin,
  sources: {
    index: `https://github.com/${REPO}/blob/v${pin}/${current.index}`,
    design: `https://github.com/${REPO}/blob/v${pin}/FASTWSP-SPEC-LLD.md#4-the-core-determinism-score-cds`,
  },
  method: current.method,
  // the method's own number: it goes up each time the fingerprint changes from one release to the next
  methods: releases.reduce((a, r) => (a.length && a[a.length - 1].fingerprint === r.method.fingerprint ? a : [...a, { n: a.length + 1, fingerprint: r.method.fingerprint, since: r.version }]), []),
  // the second scoring of the pinned release's capabilities, as its index carries it: by code
  second: Object.fromEntries(current.scores.filter((x) => x.second).map((x) => [x.code, x.second])),
  // each release's rows as its index has them, so that its data is published as it was (tools/pages.mjs writes a CSV
  // for every release)
  releases: releases.map(({ method: m, scores, ...r }) => ({ ...r, fingerprint: m.fingerprint, scores: scores.map(({ code, name, stratum, module, class: cls, g, k, c, s, score, band, rests_on, carries, checked_by, level }) => ({ code, name, stratum, module, class: cls, g, k, c, s, score, band, ...(level !== undefined ? { rests_on, carries, checked_by, level } : {}) })) })),
};
mkdirSync(join(root, "src", "data"), { recursive: true });
writeFileSync(join(root, "src", "data", "wspds.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`src/data/wspds.json: fastwsp ${pin}, method ${out.methods.length} (${current.method.fingerprint}), ${releases.length} releases`);
