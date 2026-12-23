// Runs what the lab and the notebook show as code, in the three languages, against the release the site pins, and
// checks the lab's own exact arithmetic against the library:
//   - the notebook's code view (src/lab/code.js): every puzzle with no edit and with its repair, and on the truck
//     each fault repaired three eighths of the way, at the first situation the two decide differently;
//   - the lab's code panel (src/lab/labcode.js): the intervals scene on four boxes, the symmetry scene at four
//     settings;
//   - every item of the crate the lab names by its Rust path (socket::Session) is in the crate at the pin;
//   - the intervals scene's numbers, which interval.js takes from the npm package, on 729 boxes against
//     fastwsp.know.bound.interval, unit_status and fastwsp.know.shrink.drop_dead in Python; and the lab's own sym.js,
//     which draws the moves to the canonical form, on 60 moves against fastwsp.law.sym.rescale, permute and canonical.
// Each program must print what the page says it prints; Rust is built with warnings refused.
//
//   FASTWSP_PYTHON=<a python with fastwsp at the pin> node tools/lab-check.mjs
//
// It needs cargo and the network (the crate, once), and src/lab/version.js and registry.json (npm run build writes
// them). It works in .lab-check/, which is not committed, and changes nothing else.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const work = join(root, ".lab-check");
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];
const PYTHON = process.env.FASTWSP_PYTHON || "python3";
if (!existsSync(join(root, "src/lab/version.js"))) throw new Error("src/lab/version.js is missing: npm run build writes it");
const run = (cmd, args, opt = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 600000, ...opt });
  if (r.status !== 0 || r.error) throw new Error(`${cmd} ${args.join(" ")}: ${(r.stderr || String(r.error)).trim()}`);
  return r.stdout.replace(/\s+$/, "");
};
const pyVersion = run(PYTHON, ["-I", "-c", "import importlib.metadata as m; print(m.version('fastwsp'))"]);
if (pyVersion !== pin) throw new Error(`${PYTHON} has fastwsp ${pyVersion}; the site pins ${pin}`);

rmSync(work, { recursive: true, force: true });
for (const d of ["py", "js", "rust/src/bin"]) mkdirSync(join(work, d), { recursive: true });

// ---------------------------------------------------------------- the cases, from the lab's own modules
const lab = (f) => import(pathToFileURL(join(root, "src/lab", f)).href);
const fw = await import("@fastwsp/fastwsp");
const { ground, make } = fw;
const { programs } = await lab("code.js");
const { PUZZLES } = await lab("puzzles.js");
const { q, Q, add, sub, mul, str } = await lab("exact.js");
const { propagate, status, dropDead, params } = await lab("interval.js");
const { exact, rescale, permute, canonical, canonicalMoves, toText, nthOrder } = await lab("sym.js");
const { intervalsCode, symmetryCode } = await lab("labcode.js");

const SEED = 20261204;
const all = (o) => ({ python: o, javascript: o, rust: o });
const cases = [], intervals = [], syms = [];
for (const p of PUZZLES) {
  const table = make.data.fromRule(p.table, SEED);
  const faulty = make.fault.plant(table.reference, p.kind, p.place);
  const fix = String(ground.edit.diff(faulty, table.reference));
  const [x] = table.points.find(([x]) => ground.net.decide(faulty, x) !== ground.net.decide(table.reference, x));
  for (const [n, edit] of [["broken", ""], ["repaired", fix]]) {
    const mine = edit ? ground.edit.apply(faulty, edit) : faulty;
    const decision = ground.net.decide(mine, x);
    cases.push({ id: `${p.id.replace(/-/g, "_")}_${n}`, x: x.map(String), expect: all([String(decision)]),
      ...programs({ table: p.table, kind: p.kind, place: p.place, edit, x: x.map(String), decision, label: table.classes[decision] }) });
  }
}
const table = make.data.fromRule("D5", SEED), net = table.reference;
const full = table.points.map(([x]) => ground.net.decide(net, x));
const inBox = (bx, x) => x.every((v, i) => Number(v) >= bx[i][0] && Number(v) <= bx[i][1]);
// the intervals scene: four boxes, what its code panel shows for each
for (const [i, box] of [[[0, 1], [0, 7], [0, 7]], [[2, 3], [0, 7], [0, 7]], [[0, 7], [0, 7], [0, 7]], [[6, 7], [0, 3], [4, 7]]].entries()) {
  const small = dropDead(fw, net, box), n1 = small.net;
  const inside = table.points.map(([x], k) => [x, k]).filter(([x]) => inBox(box, x));
  const same = inside.filter(([x, k]) => ground.net.decide(n1, x) === full[k]).length;
  cases.push({ id: `lab_intervals_${i}`, x: [], ...intervalsCode({ box, status: status(fw, net, box)[0], p0: params(fw, net.widths.map(Number)), p1: params(fw, small.widths), same, inside: inside.length }) });
}
// the symmetry scene: as built, two rescales with orders, reversed orders, the canonical form's orders
const ex = exact(net), canon0 = toText(canonical(ex)), cm = canonicalMoves(ex).moves;
for (const [i, [scales, o1, o2]] of [[[], [0, 1, 2, 3, 4, 5], [0, 1, 2]], [[[3, "2"]], nthOrder(6, 77), nthOrder(3, 5)], [[[0, "1/2"], [4, "3"]], [5, 4, 3, 2, 1, 0], [2, 1, 0]], [[[1, "2/3"]], cm[0].order, cm[1].order]].entries()) {
  let n = ex; for (const [u, c] of scales) n = rescale(n, 0, u, c);
  const moved = permute(permute(n, 0, o1), 1, o2), text = toText(moved), n1 = ground.text.parse(text);
  const same = table.points.filter(([x], k) => ground.net.decide(n1, x) === full[k]).length;
  cases.push({ id: `lab_symmetry_${i}`, x: [], ...symmetryCode({ scales, o1, o2, same, canonicalSame: toText(canonical(moved)) === canon0 }) });
}
// the repair scene: each of the truck's faults, three eighths of the way back, at the first situation it gets wrong
for (const p of PUZZLES.filter((x) => x.table === "D5")) {
  const faulty = make.fault.plant(net, p.kind, p.place);
  const at = (a) => { const m = /^(\w+)\.(W|b)\[(\d+)(?:,\s*(\d+))?\]$/.exec(a); const [W, b] = faulty.layers()[faulty.names.indexOf(m[1])]; return q(m[2] === "W" ? W[+m[3]][+m[4]] : b[+m[3]]); };
  const edit = String(ground.edit.diff(faulty, net)).trim().split("\n").map((l) => { const [a, v] = l.split(/\s*=\s*/); const f = at(a); return `${a} = ${str(add(f, mul(sub(q(v), f), Q(3, 8))))}`; }).join("\n");
  const [x] = table.points.find(([x], k) => ground.net.decide(faulty, x) !== full[k]);
  const decision = ground.net.decide(ground.edit.apply(faulty, edit), x);
  cases.push({ id: `lab_repair_${p.id.replace(/-/g, "_")}`, x: x.map(String), expect: all([String(decision)]),
    ...programs({ table: "D5", kind: p.kind, place: p.place, edit, x: x.map(String), decision, label: table.classes[decision] }) });
}
// the intervals scene's numbers on 729 boxes, sym.js on 60 moves (rescales in both hidden layers)
const R = [[0, 7], [0, 1], [2, 3], [4, 5], [6, 7], [0, 3], [4, 7], [3, 3], [1, 6]];
for (const a of R) for (const b of R) for (const c of R) {
  const box = [a, b, c], iv = propagate(fw, net, box);
  intervals.push({ box, pre: iv.map((l) => l.pre.map(([lo, hi]) => [str(lo), str(hi)])), status: status(fw, net, box), small: dropDead(fw, net, box).text });
}
const CS = ["1/3", "1/2", "2/3", "3/2", "2", "3", "5/7"];
for (let i = 0; i < 60; i++) {
  const scales = [];
  for (let u = 0; u < 6; u++) if ((i + u) % 3 === 0) scales.push(["L1", u, CS[(i + u) % CS.length]]);
  if (i % 4 === 0) scales.push(["L2", i % 3, CS[i % CS.length]]);
  let n = ex; for (const [L, u, c] of scales) n = rescale(n, L === "L1" ? 0 : 1, u, c);
  const o1 = nthOrder(6, (i * 97) % 720), o2 = nthOrder(3, i % 6), moved = permute(permute(n, 0, o1), 1, o2);
  syms.push({ scales, o1, o2, moved: toText(moved), canonical: toText(canonical(moved)) });
}

// ---------------------------------------------------------------- the lab's own arithmetic, against Python's
writeFileSync(join(work, "cases.json"), JSON.stringify({ intervals, sym: syms }));
writeFileSync(join(work, "twin.py"), `import json, sys
from fractions import Fraction
from fastwsp.know import bound, shrink
from fastwsp.law import sym
from fastwsp.make.data import from_rule
data = json.load(open(sys.argv[1]))
net = from_rule("D5").reference
s = lambda v: str(Fraction(v))
out = {"intervals": [], "sym": []}
for c in data["intervals"]:
    box = [tuple(r) for r in c["box"]]
    pre = [[[s(lo), s(hi)] for lo, hi in layer] for layer in bound.interval(net, box, layers=True)]
    out["intervals"].append({"pre": pre, "status": bound.unit_status(net, box), "small": str(shrink.drop_dead(net, box)).strip()})
for c in data["sym"]:
    m = net
    for layer, u, k in c["scales"]:
        m = sym.rescale(m, layer, u, Fraction(k))
    m = sym.permute(sym.permute(m, "L1", c["o1"]), "L2", c["o2"])
    out["sym"].append({"moved": str(m).strip(), "canonical": str(sym.canonical(m)).strip()})
print(json.dumps(out))
`);
const twin = JSON.parse(run(PYTHON, ["-I", join(work, "twin.py"), join(work, "cases.json")], { cwd: work }));
const J = JSON.stringify;
const ivBad = intervals.filter((c, i) => J(c.pre) !== J(twin.intervals[i].pre) || J(c.status) !== J(twin.intervals[i].status) || c.small.trim() !== twin.intervals[i].small);
const symBad = syms.filter((c, i) => c.moved.trim() !== twin.sym[i].moved || c.canonical.trim() !== twin.sym[i].canonical);
let failed = 0;
if (ivBad.length) { failed++; console.error(`the npm package's intervals (interval.js) differ from Python's, fastwsp ${pin}, on ${ivBad.length} of ${intervals.length} boxes, first ${J(ivBad[0].box)}`); }
if (symBad.length) { failed++; console.error(`sym.js differs from fastwsp ${pin} (Python) on ${symBad.length} of ${syms.length} moves, first ${J(symBad[0])}`); }
if (!ivBad.length && !symBad.length) console.log(`the npm package's intervals (interval.js) agree with Python's, fastwsp ${pin}, on ${intervals.length} boxes (intervals, unit states, dead units taken out); sym.js on ${syms.length} moves (rescale, permute, canonical)`);

// ---------------------------------------------------------------- the home page's tool: your text, through fastwsp
// src/text/text.js is the pipeline the home page's Worker runs and the program it shows in each language; on its sample
// text and question, at each number of slots it offers, the three programs must print the lines the pipeline gives.
// They read the rules the site serves (public/text/) and the text from where they run.
{
  const home = await import(pathToFileURL(join(root, "src/text/text.js")).href);
  const rules = { splitter: readFileSync(join(root, "public/text/lex-splitter.txt"), "utf8"), porter: readFileSync(join(root, "public/text/lex-porter-1980.txt"), "utf8") };
  writeFileSync(join(work, "lex-splitter.txt"), rules.splitter);
  writeFileSync(join(work, "lex-porter-1980.txt"), rules.porter);
  writeFileSync(join(work, "text.txt"), home.SAMPLE);
  for (const slots of home.SLOTS) {
    const r = home.run(fw, rules, { text: home.SAMPLE, question: home.QUESTION, slots });
    cases.push({ id: `home_text_${slots}`, x: [], expect: all(home.lines(r)), ...home.programs({ question: home.QUESTION, slots }) });
  }
}

// ---------------------------------------------------------------- the home page's agreement tool: two people's labels
// src/text/agree.js reads a paste into labels.tsv and counts it; its program, the same for any labels, must print in
// each language the lines the Worker gives, on the sample and on labels with spaces, quotes, commas and other scripts
{
  const ag = await import(pathToFileURL(join(root, "src/text/agree.js")).href);
  const pastes = [
    ["sample", ag.SAMPLE, true],
    ["mixed", 'first coder, second coder\n"yes", yes\nno,maybe\n  maybe ,  no \nyes,yes\nnot sure,not  sure\nja,да\nда,да\n\nno,no\n', true],
  ];
  for (const [name, text, named] of pastes) {
    const read = ag.read(text, { named }), r = ag.run(fw, read);
    writeFileSync(join(work, `labels-${name}.tsv`), ag.tsv(read));
    const p = ag.programs();
    const on = (code) => code.replaceAll("labels.tsv", `labels-${name}.tsv`);
    cases.push({ id: `home_agree_${name}`, x: [], expect: all(ag.lines(r)), python: on(p.python), javascript: on(p.javascript), rust: on(p.rust) });
  }
}

// ---------------------------------------------------------------- every program, in its three languages
const rs = join(work, "rust");
writeFileSync(join(rs, "Cargo.toml"), `[package]\nname = "fastwsp-lab-check"\nversion = "0.0.0"\nedition = "2021"\npublish = false\n\n[dependencies]\nfastwsp = "=${pin}"\n`);
for (const c of cases) {
  if (c.python) writeFileSync(join(work, "py", `${c.id}.py`), c.python);
  if (c.javascript) writeFileSync(join(work, "js", `${c.id}.mjs`), c.javascript);
  if (c.rust) writeFileSync(join(rs, "src", "bin", `${c.id}.rs`), c.rust);
}
run("cargo", ["build", "--release", "--quiet"], { cwd: rs, stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, CARGO_TARGET_DIR: join(rs, "target"), RUSTFLAGS: "-D warnings" } });

// ---------------------------------------------------------------- the crate's items the lab names, by their Rust path
// the lab's prose and code name items of the library as Rust does (socket::Session, fastwsp::make::data); each must be
// in the crate the site pins, so that a release that removes or renames one fails here (0.4.0 removed
// socket::Programmer, which the socket place still named)
const meta = JSON.parse(run("cargo", ["metadata", "--format-version", "1", "--manifest-path", join(rs, "Cargo.toml")]));
const crateSrc = join(dirname(meta.packages.find((p) => p.name === "fastwsp" && p.version === pin).manifest_path), "src");
const { modules } = JSON.parse(readFileSync(join(root, "src/data/library.json"), "utf8"));
const source = (...p) => { const f = join(crateSrc, ...p); return existsSync(f) ? readFileSync(f, "utf8") : null; };
const item = (text, name) => new RegExp(`^\\s*pub (?:const |unsafe |async )*(?:fn|struct|enum|trait|type|static|const) ${name}\\b`, "m").test(text);
const variantOrMethod = (text, name) => item(text, name) || new RegExp(`^\\s+${name}\\s*(?:[,({]|$)`, "m").test(text);
const resolves = (path) => {
  let segs = path.split("::");
  if (segs[0] === "fastwsp") {
    segs = segs.slice(1);
    if (segs.length === 1) return /^[A-Z]/.test(segs[0]) ? new RegExp(`^pub use [\\w:]+::${segs[0]};`, "m").test(source("lib.rs")) : existsSync(join(crateSrc, segs[0]));
    if (!source(segs[0], `${segs[1]}.rs`)) return false;
    segs = segs.slice(1);
  }
  const m = modules[segs[0]], text = m && source(m.stratum, `${segs[0]}.rs`);
  if (!text) return false;
  return segs.length === 1 || (item(text, segs[1]) && segs.slice(2).every((n) => variantOrMethod(text, n)));
};
const cited = new Map();
const scan = (d) => { for (const n of readdirSync(join(root, d))) { const p = `${d}/${n}`; if (statSync(join(root, p)).isDirectory()) scan(p); else if (/\.(js|html)$/.test(n)) for (const x of readFileSync(join(root, p), "utf8").matchAll(/(?<![\w:.])[a-z_]+(?:::[A-Za-z_]\w*)+/g)) if (!/^(?:std|core|alloc)::/.test(x[0])) cited.set(x[0], [...(cited.get(x[0]) || []), p]); } };
scan("src/lab"); scan("lab"); scan("notebook");
// a form is not an item: the second notebook's own text says a law names its test "as path::function", and the page
// shows that text as the library stores it. The form is let through on that page and nowhere else, and it is an error
// to let through what the page no longer says, so that this list cannot outlive its reason
const FORMS = new Map([["path::function", "notebook/scaffold/index.html"]]);
const form = (path, where) => FORMS.has(path) && where.every((p) => p === FORMS.get(path));
const stale = [...FORMS].filter(([path, at]) => !(cited.get(path) || []).includes(at));
for (const [path, at] of stale) console.error(`BAD the form ${path} is let through in ${at}, which no longer says it`);
const items = [...cited].filter(([path, where]) => !form(path, where));
const unknown = items.filter(([path]) => !resolves(path));
for (const [path, where] of unknown) console.error(`BAD ${path}, named in ${[...new Set(where)].join(", ")}, is not in fastwsp ${pin}`);
if (unknown.length || stale.length) failed++;
else console.log(`the ${items.length} Rust paths the lab names are all in fastwsp ${pin}`);

let bad = 0, runs = 0;
for (const c of cases) {
  const got = {};
  if (c.python) got.python = run(PYTHON, ["-I", join(work, "py", `${c.id}.py`)], { cwd: work });
  if (c.javascript) got.javascript = run(process.execPath, [join(work, "js", `${c.id}.mjs`)], { cwd: work });
  if (c.rust) got.rust = run(join(rs, "target", "release", c.id), [], { cwd: work });
  const wrong = Object.entries(got).filter(([l, v]) => v !== c.expect[l].join("\n"));
  runs += Object.keys(got).length;
  if (wrong.length) bad++;
  const said = Object.entries(got).map(([l, v]) => `${l} ${v.replace(/\n/g, " | ")}`).join("; ");
  console.log(`${wrong.length ? "BAD" : "ok "} ${c.id.padEnd(40)} ${c.x.length ? `at [${c.x.join(", ")}] ` : ""}${said}${wrong.length ? `  (the page says ${wrong.map(([l]) => `${l} ${c.expect[l].join(" | ")}`).join("; ")})` : ""}`);
}
if (bad) { failed++; console.error(`${bad} of ${cases.length} programs print something other than the page says`); }
else console.log(`${cases.length} programs, ${runs} runs in Python, JavaScript and Rust against fastwsp ${pin}: each prints what the page says`);
// the last line is the verdict: a reader of the end of this output alone must not take a failed part above for a pass
if (failed) console.error(`lab-check FAILED: ${failed} of its parts, each on a line above that starts BAD or says what differs`);
else console.log("lab-check ok");
process.exit(failed ? 1 : 0);
