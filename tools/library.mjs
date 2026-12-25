#!/usr/bin/env node
// Writes src/data/library.json, everything the site says about the library, taken from the library itself at the
// version package.json pins:
//   - the capability index (fastwsp::registry): run by tools/library/, a Rust program on the crates.io crate;
//   - what each capability does: the doc comments of its entries, and of its module, in that crate's source;
//   - who it rests on: ATTRIBUTIONS.md at the release's tag in FastWSP/fastwsp, each work with its authors, year,
//     title, link, venue and the capabilities it is credited in.
// Run it after pinning a new release (it needs cargo and the network); commit what it writes. verify.sh refuses a
// build whose library.json is of another version than the pinned package.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { personId } from "./person.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];
const manifest = join(root, "tools", "library", "Cargo.toml");
const cargoPin = readFileSync(manifest, "utf8").match(/fastwsp = "=([^"]+)"/)[1];
if (cargoPin !== pin) throw new Error(`tools/library/Cargo.toml pins fastwsp ${cargoPin}, package.json ${pin}`);

// the index, as the crate holds it
const index = JSON.parse(execFileSync("cargo", ["run", "-q", "--release", "--manifest-path", manifest], { encoding: "utf8", maxBuffer: 1 << 26 }));
if (index.version !== pin) throw new Error(`the crate says ${index.version}, the pin is ${pin}`);

// with --python <a Python with fastwsp from PyPI>: which entries the Python package has, and at which version
const pyArg = process.argv.indexOf("--python");
let python = null;
if (pyArg > 0) {
  const prog = `import fastwsp, importlib, json, sys
names = json.loads(sys.stdin.read()); has = []
for n in names:
    parts = n.split("."); mod, rest = parts[:2], parts[2:]
    try:
        o = importlib.import_module("fastwsp." + ".".join(mod))
        for p in rest: o = getattr(o, p)
        has.append(n)
    except Exception: pass
print(json.dumps({"version": fastwsp.__version__, "has": has}))`;
  const names = [];
  for (const c of index.capabilities) { let m = c.module; for (let part of c.entry) { part = part.replace(/\s*\(.*\)\s*$/, "").trim(); let s = part.split("::"); if (s.length > 1 && /^[a-z_]+$/.test(s[0])) { m = s[0]; s = s.slice(1); } names.push(`${c.stratum}.${m}.${s.join(".")}`); } }
  python = JSON.parse(execFileSync(process.argv[pyArg + 1], ["-I", "-c", prog], { input: JSON.stringify(names), encoding: "utf8" }));
}

// the crate's source, where cargo unpacked it
const meta = JSON.parse(execFileSync("cargo", ["metadata", "--format-version", "1", "--manifest-path", manifest], { encoding: "utf8", maxBuffer: 1 << 26 }));
const crate = meta.packages.find((p) => p.name === "fastwsp" && p.version === pin);
const src = join(dirname(crate.manifest_path), "src");

// doc comments: the /// block over an item, and the //! block at the head of a module
const fileCache = new Map();
const lines = (stratum, module) => {
  const f = join(src, stratum, `${module}.rs`);
  if (!fileCache.has(f)) fileCache.set(f, existsSync(f) ? readFileSync(f, "utf8").split("\n") : null);
  return fileCache.get(f);
};
const moduleDoc = (stratum, module) => {
  const L = lines(stratum, module) || [];
  const out = [];
  for (const l of L) { if (/^\/\/!/.test(l)) out.push(l.replace(/^\/\/! ?/, "")); else if (out.length) break; }
  return out.join("\n").trim();
};
const itemDoc = (stratum, module, path) => {
  const L = lines(stratum, module);
  if (!L) return null;
  const segs = path.split("::"), name = segs[segs.length - 1], owner = segs.length > 1 ? segs[segs.length - 2] : null;
  const item = new RegExp(`^\\s*pub (?:const |unsafe |async )*(?:fn|struct|enum|trait|type|static|const) ${name}\\b`);
  // a method is looked for first inside the impl blocks of its owner, each to its closing brace: an owner may have
  // several, and another type's block between them may have a method of the same name; then after its owner's first
  // block, and then anywhere
  let at = -1, from = 0;
  if (owner) {
    const head = new RegExp(`^\\s*impl(?:<[^>]*>)? ${owner}\\b`);
    for (let i = 0; i < L.length && at < 0; i++) {
      if (!head.test(L[i])) continue;
      const indent = L[i].search(/\S/);
      const end = L.findIndex((l, j) => j > i && /^\s*}\s*$/.test(l) && l.search(/\S/) <= indent);
      at = L.findIndex((l, j) => j > i && (end < 0 || j < end) && item.test(l));
    }
    const first = L.findIndex((l) => head.test(l));
    if (first >= 0) from = first;
  }
  // an item with no owner is the module's own, so a line at the margin is looked for first: a method of the same
  // name may come before it (`in_force`, since 0.9.10)
  if (at < 0 && !owner) at = L.findIndex((l) => item.test(l) && !/^\s/.test(l));
  if (at < 0) at = L.findIndex((l, i) => i >= from && item.test(l));
  if (at < 0) at = L.findIndex((l) => item.test(l));
  // a variant of an enum, `socket::Setting::Once` (since 0.4.0): the line that names it in the enum's body
  let variant = false;
  if (at < 0 && owner) {
    const head = L.findIndex((l) => new RegExp(`^\\s*pub enum ${owner}\\b`).test(l));
    const end = head < 0 ? -1 : L.findIndex((l, i) => i > head && /^\s*}\s*$/.test(l) && l.search(/\S/) <= L[head].search(/\S/));
    if (end > head) at = L.findIndex((l, i) => i > head && i < end && new RegExp(`^\\s*${name}\\s*(?:[,({]|$)`).test(l));
    variant = at >= 0;
  }
  if (at < 0) return null;
  const doc = [];
  for (let i = at - 1; i >= 0; i--) {
    const t = L[i].trim();
    if (t.startsWith("///")) doc.unshift(t.replace(/^\/\/\/ ?/, ""));
    else if (t.startsWith("#[") || t.startsWith("#![")) continue;
    else break;
  }
  if (variant) return { doc: doc.join("\n").trim() || null, sig: `${owner}::${L[at].trim().replace(/,$/, "")}` };
  // its signature: the item's lines up to its body or its end
  const sig = [];
  for (let i = at; i < L.length && sig.length < 12; i++) { const l = L[i]; sig.push(l.trim()); if (/[{;]\s*$/.test(l) || /\)\s*->.*\{$/.test(l)) break; }
  return { doc: doc.join("\n").trim() || null, sig: sig.join(" ").replace(/\s*\{$/, "").replace(/\(\s+/g, "(").replace(/,\s*\)/g, ")").trim() };
};
const docsOf = (c) => {
  const out = [];
  let module = c.module;
  // each path of its entry, module::name, as the registry gives them (a list since 0.5.0)
  for (let part of c.entry) {
    part = part.replace(/\s*\(.*\)\s*$/, "").trim();
    let segs = part.split("::");
    if (segs.length > 1 && /^[a-z_]+$/.test(segs[0]) && lines(c.stratum, segs[0])) { module = segs[0]; segs = segs.slice(1); }
    const path = segs.join("::");
    const it = itemDoc(c.stratum, module, path) || { doc: null, sig: null };
    out.push({ entry: `${module}::${path}`, doc: it.doc, sig: it.sig, python: python ? python.has.includes(`${c.stratum}.${module}.${path.replace(/::/g, ".")}`) : null });
  }
  return out;
};

// the attributions at the release's tag
const url = `https://raw.githubusercontent.com/FastWSP/fastwsp/v${pin}/ATTRIBUTIONS.md`;
const res = await fetch(url);
if (!res.ok) throw new Error(`${url}: ${res.status}`);
const md = await res.text();
const codes = new Set(index.capabilities.map((c) => c.code));
const works = [];
let section = null;
for (const block of md.split(/\n(?=- |#)/)) {
  const h = block.match(/^(#{2,3}) (.+)/);
  if (h) { section = h[2].trim(); continue; }
  if (!block.startsWith("- ") || !section) continue;
  const text = block.replace(/^- /, "").replace(/\n\s+/g, " ").trim();
  const m = text.match(/^(?:([A-Za-z0-9 .-]+): )?(.+?) \((\d{4})([^)]*)\)\. (.*)$/);
  if (!m) continue;
  const [, label, authors, year, when, rest] = m;
  let title, link = null, after;
  // a link's address may hold balanced parentheses, as Markdown allows: the DOI 10.1016/0167-6423(82)90012-0
  const lm = rest.match(/^\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)\.?\s*(.*)$/);
  if (lm) [, title, link, after] = lm;
  else { const t = rest.match(/^(.+?\.)\s+(.*)$/); title = t ? t[1].replace(/\.$/, "") : rest; after = t ? t[2] : ""; }
  // a person is a family name and a given name: initials, or names written out, each a capital and lower-case letters
  // with no full stop ("Edmonds, Jack", "Karp, Richard M."); a word followed by a comma and an initial is a family
  // name, not a given one, so "Steele, G. L., Jr., Lea, D." is Steele and Lea
  const people = [...authors.matchAll(/(?:^|,\s*(?:&\s*)?)([^,&]+?),\s*((?:(?:[A-Z][a-z]?\.|[A-Z][a-z]+(?![a-z.])(?!\s*,\s*[A-Z][a-z]?\.))\s*-?\s*)+)/g)].map((x) => ({ family: x[1].replace(/^&\s*/, "").trim(), given: x[2].trim() }));
  // a work whose author is a body, not people, "NIST (2007).": no person is read from it, and it is named, and credited,
  // by the body's name, without the full stop the attributions may write after a name that ends in a word
  // ("Wikipedia contributors. (2026).")
  const org = authors.trim().replace(/(?<=[a-z]{2})\.$/, "");
  works.push({ section, label: label || null, authors, people, ...(people.length ? {} : { org }), year: +year, when: when.replace(/^,\s*/, "").trim() || null, title, link, note: after.trim(), credited: [] });
}
// a work's anchor is its first author's, or its body's, and its year; where an earlier work holds that pair, the work's
// title is added, so the earlier keeps the plain anchor (Wikipedia's two articles of 2026). An anchor once published
// stays with its work: the works the library.json this run replaces showed with an anchor (those credited, and those
// credited before) keep theirs, and a new work takes its title where any of them holds the pair. A work is the same in
// two releases where its first author or body, its year and its title are; or, where one such work of that author and
// year stands in each release, where its author and year are (a title corrected between two releases). A work shown
// before is the same as one work only, the first: the attributions may list one paper twice, once credited and once
// not (Tarjan's of 1972), and the second takes its title as it did when it came
const libFile = join(root, "src", "data", "library.json");
const was = existsSync(libFile) ? JSON.parse(readFileSync(libFile, "utf8")) : null;
const baseOf = (w) => `${w.people[0] ? `${w.people[0].family}, ${w.people[0].given}` : w.org} ${w.year}`;
const titleOf = (w) => w.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shownBefore = was ? [...(was.earlier || []), ...was.works.filter((x) => x.credited.length).map((x) => ({ ...x, until: was.version }))] : [];
const sameWork = (a, b) => baseOf(a) === baseOf(b) && (titleOf(a) === titleOf(b) || (shownBefore.filter((x) => baseOf(x) === baseOf(a)).length === 1 && works.filter((x) => baseOf(x) === baseOf(a)).length === 1));
{
  const held = new Set(shownBefore.map((x) => baseOf(x) + (x.also ? ` ${x.also}` : ""))), matched = new Set();
  for (const w of works) {
    const p = shownBefore.find((x) => !matched.has(x) && sameWork(x, w));
    if (p) { matched.add(p); if (p.also) w.also = p.also; continue; }
    if (held.has(baseOf(w))) w.also = titleOf(w);
    held.add(baseOf(w) + (w.also ? ` ${w.also}` : ""));
  }
}
// a person's id is the family name and the initials (tools/site.mjs personId); where people.json already gives that id
// to a person written otherwise ("A. Dasgupta" and "A. DasGupta"), this one takes the next number after it that is
// free or written as this one is, so the person already shown keeps the id and its page
{
  const known = JSON.parse(readFileSync(join(root, "src/data/people.json"), "utf8")).people;
  const plain = (p) => personId({ ...p, also: undefined });
  for (const w of works) for (const p of w.people) {
    const base = plain(p), written = `${p.given} ${p.family}`;
    if (!known[base] || known[base].credited === written) continue;
    let n = 2;
    while (known[`${base}-${n}`] && known[`${base}-${n}`].credited !== written) n++;
    p.also = String(n);
  }
}
// a capability's credit, "Chen, Goodfellow & Shlens 2015; …", names each work by its first author and its year
for (const c of index.capabilities) {
  for (const part of c.credit ? c.credit.split(/;\s*/) : []) {
    const m = part.match(/^(.+?)\s+(\d{4})\b/);
    const first = m && m[1].split(/,|&| et al\./)[0].trim();
    // a body may be named by its first words, its article left out: "Regents of the University of California 1992" is
    // The Regents of the University of California (1992), "Wikipedia 2026" Wikipedia contributors (2026)
    // and a family name that begins with a particle is capitalised where it opens the credit: "Van Rijsbergen 1979" is
    // van Rijsbergen, C. J. (1979)
    const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const named = (w) => (w.people[0] ? [w.people[0].family, up(w.people[0].family)].includes(first) : [w.org, w.org.replace(/^The /, "")].some((o) => o === first || o.startsWith(first + " ")));
    let hit = m && works.filter((w) => w.year === +m[2] && named(w) && !w.label);
    // one name and year that are two works: the one whose entry says it is credited in this capability
    const says = (w) => ((w.note.match(/Credited in ([^.:]*)/) || [])[1] || "").includes("`" + c.code + "`");
    if (hit && hit.length > 1) hit = hit.filter(says);
    if (!hit || hit.length !== 1) throw new Error(`${c.code}: "${part}" names ${hit ? hit.length : 0} works in ATTRIBUTIONS.md`);
    if (!hit[0].credited.includes(c.code)) hit[0].credited.push(c.code);
  }
}

// the published method each computes, and how (since 0.4.0): the crate's registry and the index the release publishes
// at its tag must say the same, word for word, or nothing is written
if (index.capabilities.some((c) => "relation" in c)) {
  // CAPABILITIES.csv since 0.8.9, the index's columns under the names they had in FASTWSP-DETERMINISM-SCORE-INDEX.csv
  const at = `https://raw.githubusercontent.com/FastWSP/fastwsp/v${pin}/CAPABILITIES.csv`;
  const r = await fetch(at);
  if (!r.ok) throw new Error(`${at}: ${r.status}`);
  const fields = (line) => {
    const o = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === "," && !q) { o.push(cur); cur = ""; } else cur += ch;
    }
    return [...o, cur];
  };
  const [head, ...rows] = (await r.text()).trim().split(/\r?\n/);
  const H = fields(head), byCode = new Map(rows.map((l) => { const v = fields(l); return [v[H.indexOf("code")], Object.fromEntries(H.map((h, i) => [h, v[i]]))]; }));
  for (const c of index.capabilities) {
    const row = byCode.get(c.code);
    if (!row) throw new Error(`${c.code} is in the crate's registry and not in ${at}`);
    for (const f of ["method", "relation", "departure"]) if (row[f] !== c[f]) throw new Error(`${c.code}: the crate's ${f} is "${c[f]}", the index at the tag says "${row[f]}"`);
  }
  if (byCode.size !== index.capabilities.length) throw new Error(`${at} has ${byCode.size} rows, the crate's registry ${index.capabilities.length}`);
}

// the modules of each stratum, each with the notes at its head. Before the capabilities: a module that cannot be read
// is said so by its own name, not by the first of its entries found to have no doc
const modules = {};
for (const t of index.strata) for (const m of t.modules) {
  // one file a module, src/<stratum>/<module>.rs, is how the crate has laid every module out so far, and all this reader
  // knows: a module laid out another way stops it, where it would otherwise be read as a module with nothing to say
  if (!lines(t.name, m)) throw new Error(`${t.name}::${m} is in the crate's index and src/${t.name}/${m}.rs is not in its source`);
  if (m in modules) throw new Error(`two strata have a module named ${m}: ${modules[m].stratum} and ${t.name}`);
  modules[m] = { stratum: t.name, doc: moduleDoc(t.name, m) };
  if (!modules[m].doc) throw new Error(`${t.name}::${m} has no doc comment at its head`);
}

// every credit names work that is in the attributions
const capabilities = index.capabilities.map((c) => ({
  ...c,
  docs: docsOf(c),
  works: works.map((w, i) => (w.credited.includes(c.code) ? i : -1)).filter((i) => i >= 0),
}));
// how the capabilities stack (the registry since 0.8.2): what each rests on, carries and is checked by, and its level
// as Parnas defines levels (Proc. 3rd ICSE, 1978): 0 for one that rests on nothing, else one above the highest it
// rests on; resting on has no loop, which the crate's tests hold, and this refuses one
const byCodeOut = new Map(capabilities.map((c) => [c.code, c]));
const levelOf = (c, seen = new Set()) => {
  if (c.level !== undefined) return c.level;
  if (seen.has(c.code)) throw new Error(`${c.code} rests on itself`);
  seen.add(c.code);
  for (const r of [...c.rests_on, ...c.carries, ...c.checked_by]) if (!byCodeOut.has(r)) throw new Error(`${c.code} names ${r}, which the registry does not hold`);
  return (c.level = c.rests_on.length ? 1 + Math.max(...c.rests_on.map((r) => levelOf(byCodeOut.get(r), seen))) : 0);
};
for (const c of capabilities) levelOf(c);
for (const c of capabilities) {
  if (c.credit && !c.works.length) throw new Error(`${c.code} credits "${c.credit}" but no work in ATTRIBUTIONS.md names it`);
  for (const d of c.docs) if (!d.doc) throw new Error(`${c.code}: no doc comment found for ${d.entry}`);
}
// the works a release before this one credited and this one does not, each as the last release that credited it wrote
// it, with the codes it was credited in then and that release (`until`), and the anchor it was shown under: kept so that
// their anchors and their people's pages stay, since no address the site has published may disappear. They are read
// from the library.json this run replaces, so the list is carried from pin to pin; a work credited again leaves it
const earlier = [];
for (const w of shownBefore) {
  if (works.some((x) => x.credited.length && sameWork(w, x)) || earlier.some((e) => sameWork(e, w))) continue;
  if (works.some((x) => sameWork(w, x))) throw new Error(`${w.title}: credited up to ${w.until}, and listed now with no credit: decide how the site shows it`);
  earlier.push(w);
}
{
  const anchors = [...works.filter((w) => w.credited.length), ...earlier].map((w) => baseOf(w) + (w.also ? ` ${w.also}` : ""));
  if (new Set(anchors).size !== anchors.length) throw new Error("two works shown on /people/ would share an anchor");
}
const out = {
  version: pin,
  sources: { crate: `fastwsp ${pin} (crates.io)`, attributions: url, python: python ? `fastwsp ${python.version} (PyPI)` : null },
  strata: index.strata, bands: index.bands, notebook: index.notebook, modules, works, earlier, capabilities,
};
mkdirSync(join(root, "src", "data"), { recursive: true });
writeFileSync(join(root, "src", "data", "library.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`src/data/library.json: fastwsp ${pin}, ${capabilities.length} capabilities, ${works.length} works (${earlier.length} credited before), ${capabilities.filter((c) => c.docs.some((d) => d.doc)).length} with docs`);
