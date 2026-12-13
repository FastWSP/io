// Runs every algorithm's example in its three languages and records what each prints, so the page shows the
// program and its output, both checked against the library at the version the site pins.
//
//   examples/python/<slug>.py        Python, fastwsp from PyPI       FASTWSP_PYTHON=<a python with fastwsp>
//   examples/js/<slug>.mjs           JavaScript, @fastwsp/fastwsp    node, from this repo's node_modules
//   examples/rust/examples/<s>.rs    Rust, the fastwsp crate         cargo, in examples/rust (s: the slug, - as _)
//   examples/out/<slug>.<lang>.txt   what each one printed
//
// node tools/examples.mjs [--lang py,js,rs] [--only slug,slug]   run them and write the outputs
// node tools/examples.mjs --check [--lang js]                    run them and compare with the outputs written
// Any example that fails, prints nothing, or (with --check) prints something else, is named and the run exits 1.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ex = join(root, "examples"), out = join(ex, "out");
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const langs = (arg("--lang") || "py,js,rs").split(",");
const only = arg("--only") ? new Set(arg("--only").split(",")) : null;
const check = process.argv.includes("--check");
mkdirSync(out, { recursive: true });

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", timeout: 120000 });
  return { ok: r.status === 0 && !r.error, text: (r.stdout || "").replace(/\s+$/, ""), err: (r.stderr || String(r.error || "")).trim() };
};
const files = (dir, ext) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(ext) && !f.startsWith("_")).map((f) => f.slice(0, -ext.length)) : []);
const jobs = [];
if (langs.includes("py")) for (const s of files(join(ex, "python"), ".py")) jobs.push(["py", s, () => run(process.env.FASTWSP_PYTHON || "python3", ["-I", join(ex, "python", `${s}.py`)], root)]);
if (langs.includes("js")) for (const s of files(join(ex, "js"), ".mjs")) jobs.push(["js", s, () => run(process.execPath, [join(ex, "js", `${s}.mjs`)], root)]);
if (langs.includes("rs")) {
  const rs = files(join(ex, "rust", "examples"), ".rs");
  if (rs.length) {
    // with --only, just those examples are built, so one unfinished file never stops another's run
    const pick = only ? rs.filter((s) => only.has(s.replace(/_/g, "-"))) : null;
    const b = pick && !pick.length ? { ok: true } : run("cargo", ["build", "--quiet", ...(pick ? pick.flatMap((s) => ["--example", s]) : ["--examples"])], join(ex, "rust"));
    if (!b.ok) { console.error(`rust: the examples do not build\n${b.err}`); process.exit(1); }
    for (const s of rs) jobs.push(["rs", s.replace(/_/g, "-"), () => run(join(ex, "rust", "target", "debug", "examples", s), [], root)]);
  }
}
let bad = 0, n = 0;
// with --check, every algorithm of the library must have its Python and Rust examples and their outputs, and a
// JavaScript one whenever the npm package has one of its entries (one runs in JavaScript without that too: the
// keep text TABLE-KEEP declares is what the npm package's folds take, as Python's do)
if (check) {
  const L = JSON.parse(readFileSync(join(root, "src", "data", "library.json"), "utf8"));
  const api = await import("@fastwsp/fastwsp");
  const camel = (x) => x.replace(/_([a-z0-9])/g, (_, y) => y.toUpperCase());
  // a Rust enum the npm package takes as a string, its variant's name, in the class it sets up: socket::Setting::Healthy
  // is new host.socket.Session("healthy", ...)
  const AS_TEXT = { "socket::Setting": "Session" };
  const inJs = (c) => c.docs.some((d) => {
    const [mod, first] = d.entry.split("::"), o = api[c.stratum]?.[mod];
    return !!o && (AS_TEXT[`${mod}::${first}`] || (/^[A-Z]/.test(first) ? first : camel(first))) in o;
  });
  for (const c of L.capabilities) {
    const s = c.code.toLowerCase();
    const want = [["py", join(ex, "python", `${s}.py`)], ["rs", join(ex, "rust", "examples", `${s.replace(/-/g, "_")}.rs`)], ...(inJs(c) ? [["js", join(ex, "js", `${s}.mjs`)]] : [])];
    for (const [lang, f] of want) {
      if (!existsSync(f)) { bad++; console.error(`${c.code}: no ${lang} example (${f.slice(root.length + 1)})`); }
      else if (!existsSync(join(out, `${s}.${lang}.txt`))) { bad++; console.error(`${c.code}: its ${lang} example has no recorded output`); }
    }
  }
}
for (const [lang, slug, go] of jobs) {
  if (only && !only.has(slug)) continue;
  n++;
  const r = go(), file = join(out, `${slug}.${lang}.txt`);
  if (!r.ok || !r.text) { bad++; console.error(`${lang} ${slug}: ${r.ok ? "printed nothing" : "failed"}\n${r.err.split("\n").slice(-12).join("\n")}`); continue; }
  if (check) { const want = existsSync(file) ? readFileSync(file, "utf8").replace(/\s+$/, "") : null; if (want !== r.text) { bad++; console.error(`${lang} ${slug}: prints something else than examples/out records\n--- recorded\n${want}\n--- now\n${r.text}`); } }
  else writeFileSync(file, `${r.text}\n`);
}
console.log(`${n} examples ${check ? "checked" : "run"}, ${bad} failed`);
process.exit(bad ? 1 : 0);
