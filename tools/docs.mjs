// Runs the library's own examples, the one its docs give for each capability under "# Example", in three languages:
// the Rust as the docs give it, with every line rustdoc runs (the ones it hides too), and Python and JavaScript
// written here to take the same steps and assert the same things. Each must run to its end with every assert holding.
//
//   the Rust                        src/data/library.json, each one a function of examples/rust/examples/_docs.rs,
//                                   written here on every run (it is not kept), built by cargo in examples/rust
//   examples/docs/python/<slug>.py  Python, fastwsp from PyPI        FASTWSP_PYTHON=<a python with fastwsp>
//   examples/docs/js/<slug>.mjs     JavaScript, @fastwsp/fastwsp     node, from this repo's node_modules
//   examples/docs/ran.json          the version they ran against, which ran clean in each language, and how many
//                                   asserts each JavaScript one makes as a page runs it (tools/run.mjs, src/site/assert.js)
//
// node tools/docs.mjs [--lang rs,py,js] [--only slug,slug]   run them and write ran.json
// node tools/docs.mjs --check                                run them all and compare with ran.json
// Any that fails is named and the run exits 1; so, with --check, does any whose result is not the one ran.json keeps.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runnableDoc, wrapDoc } from "./run.mjs";
import { strict } from "../src/site/assert.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "examples", "docs"), ranAt = join(dir, "ran.json");
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const langs = (arg("--lang") || "rs,py,js").split(",");
const only = arg("--only") ? new Set(arg("--only").split(",")) : null;
const check = process.argv.includes("--check");
const L = JSON.parse(readFileSync(join(root, "src", "data", "library.json"), "utf8"));
const pin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies["@fastwsp/fastwsp"];

// each capability's examples: the fenced code under the "# Example" heading of each of its entries' docs, the hidden
// lines kept. The first entry's is the capability's own and is named by the capability (align-edit); every other
// entry's is named by the capability and the entry (align-edit--edit-script), so that each example a page shows can
// have its Python and its JavaScript beside the Rust. Where an earlier entry of the capability has that name already,
// a method takes its owner's with it (Owner::method as owner-method), and where that is taken too, the kind its signature
// gives (the fn cover beside the struct Cover is cover-fn). The first to take a name keeps it, so none given changes
export function examples(lib = L) {
  const out = [], seen = new Set();
  for (const c of lib.capabilities) {
    const cap = c.code.toLowerCase();
    let own = true;
    for (const d of c.docs || []) {
      const after = d.doc.split(/^#+ Examples?\s*$/m)[1];
      const m = after && /^```(\w*)[^\n]*\n([\s\S]*?)^```\s*$/m.exec(after);
      if (!m || (m[1] && m[1] !== "rust")) continue;
      const parts = d.entry.split("::").slice(1).map((p) => p.toLowerCase().replace(/_/g, "-"));
      let slug = own ? cap : `${cap}--${parts.at(-1)}`;
      if (!own && seen.has(slug) && parts.length > 1) slug = `${cap}--${parts.join("-")}`;
      const kind = (/^pub\s+(?:const\s+|unsafe\s+)*(fn|struct|enum|const|type|trait|static)\b/.exec(d.sig || "") || [])[1];
      if (!own && seen.has(slug) && kind) slug = `${slug}-${kind}`;
      if (seen.has(slug)) throw new Error(`two examples of ${c.code} would both be named ${slug}`);
      seen.add(slug);
      out.push({ slug, cap, own, code: c.code, entry: d.entry, rust: m[2].replace(/\s+$/, "") });
      own = false;
    }
  }
  return out;
}

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", timeout: 180000 });
  return { ok: r.status === 0 && !r.error, text: (r.stdout || "").trim(), err: (r.stderr || String(r.error || "")).trim() };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = examples().filter((e) => !only || only.has(e.slug));
  const got = { rs: new Set(), py: new Set(), js: new Set() };
  const bad = [];
  if (langs.includes("rs")) {
    // the docs' Rust, a function each: rustdoc's hidden lines shown again ("# x" is x), the whole run in a closure so
    // its ? and its last line, Ok::<(), E>(()), work as they do in the doc test
    // an example that ends without its Ok::<(), E>(()), panicking where it fails (.unwrap()), is given one
    const ended = (rust) => (/^\s*#?\s*Ok(::<[^>]*>)?\(\(\)\)\s*$/m.test(rust.split("\n").filter((l) => l.trim()).at(-1)) ? rust : `${rust}\nOk::<(), fastwsp::Error>(())`);
    const fn = (e) => `fn ${e.slug.replace(/-/g, "_")}() -> Result<(), String> {\n    let r = (|| {\n${ended(e.rust).split("\n").map((l) => "        " + l.replace(/^(\s*)#(?: |$)/, "$1")).join("\n")}\n    })();\n    r.map_err(|e| format!("{e:?}"))\n}`;
    const src = `// written by tools/docs.mjs from the library's docs, each capability's example; not kept\n#![allow(unused)]\n\n${all.map(fn).join("\n\n")}\n\nfn main() {\n    let all: &[(&str, fn() -> Result<(), String>)] = &[${all.map((e) => `("${e.slug}", ${e.slug.replace(/-/g, "_")})`).join(", ")}];\n    let mut bad = 0;\n    for (name, f) in all {\n        match std::panic::catch_unwind(*f) {\n            Ok(Ok(())) => println!("ok {name}"),\n            Ok(Err(e)) => { bad += 1; println!("error {name}: {e}"); }\n            Err(_) => { bad += 1; println!("panicked {name}"); }\n        }\n    }\n    if bad > 0 { std::process::exit(1); }\n}\n`;
    writeFileSync(join(root, "examples", "rust", "examples", "_docs.rs"), src);
    const b = run("cargo", ["build", "--quiet", "--example", "_docs"], join(root, "examples", "rust"));
    if (!b.ok) { console.error(`rust: the docs' examples do not build\n${b.err}`); process.exit(1); }
    const r = run(join(root, "examples", "rust", "target", "debug", "examples", "_docs"), [], root);
    for (const line of r.text.split("\n")) {
      const [k, name] = line.split(/[ :]/);
      if (k === "ok") got.rs.add(name); else if (name) bad.push(`rs ${name}: ${line}`);
    }
  }
  for (const [lang, sub, ext, cmd, pre] of [["py", "python", ".py", process.env.FASTWSP_PYTHON || "python3", ["-I"]], ["js", "js", ".mjs", process.execPath, []]]) {
    if (!langs.includes(lang)) continue;
    for (const e of all) {
      const f = join(dir, sub, `${e.slug}${ext}`);
      if (!existsSync(f)) continue;
      const r = run(cmd, [...pre, f], root);
      if (r.ok) got[lang].add(e.slug); else bad.push(`${lang} ${e.slug}: ${r.err.split("\n").slice(-3).join(" | ")}`);
    }
  }
  // the JavaScript once more, here, as a page's Worker runs it: wrapped (tools/run.mjs) and given the page's own assert
  // (src/site/assert.js), which counts. A page says that as many held in the reader's browser
  const counts = {};
  if (langs.includes("js")) {
    const fw = await import("@fastwsp/fastwsp");
    for (const e of all) {
      const src = got.js.has(e.slug) && readFileSync(join(dir, "js", `${e.slug}.mjs`), "utf8");
      if (!src || !runnableDoc(src)) continue;
      const a = strict();
      try {
        await (await import(`data:text/javascript;base64,${Buffer.from(wrapDoc(e.slug, src)).toString("base64")}`)).default(fw, a);
        counts[e.slug] = a.count;
      } catch (err) {
        bad.push(`js ${e.slug}: as a page runs it: ${err.message}`);
      }
    }
  }
  // a file here that names no example of the library's is a mistake, as is one the version's docs no longer have
  const known = new Set(examples().map((e) => e.slug));
  for (const [sub, ext] of [["python", ".py"], ["js", ".mjs"]]) {
    for (const f of existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter((x) => x.endsWith(ext)) : []) {
      if (!known.has(f.slice(0, -ext.length))) bad.push(`${sub}/${f}: no example of fastwsp ${pin} has this name`);
    }
  }
  // where a binding cannot take an example's steps, rust-only.json says why, and a page shows the reason in that
  // language's tab: each names an example, a language, and one with no copy here
  const rustOnly = existsSync(join(dir, "rust-only.json")) ? JSON.parse(readFileSync(join(dir, "rust-only.json"), "utf8")) : {};
  for (const [k, why] of Object.entries(rustOnly)) {
    if (!known.has(k)) bad.push(`rust-only.json: no example of fastwsp ${pin} is named ${k}`);
    for (const [l, s] of Object.entries(why)) {
      const [sub, ext] = l === "python" ? ["python", ".py"] : l === "javascript" ? ["js", ".mjs"] : [];
      if (!sub) bad.push(`rust-only.json: ${k}: ${l} is not a language of the ports`);
      else if (existsSync(join(dir, sub, `${k}${ext}`))) bad.push(`rust-only.json: ${k} says ${l} cannot take its steps, and ${sub}/${k}${ext} does`);
      else if (typeof s !== "string" || s.length < 40 || !s.endsWith(".")) bad.push(`rust-only.json: ${k}: no reason for ${l}, in a sentence`);
    }
  }
  const kept = existsSync(ranAt) ? JSON.parse(readFileSync(ranAt, "utf8")) : { version: null, rs: [], py: [], js: [] };
  const merged = Object.fromEntries(["rs", "py", "js"].map((l) => {
    if (!langs.includes(l)) return [l, kept[l] || []];
    const keep = (kept[l] || []).filter((s) => only && !only.has(s));
    return [l, [...new Set([...keep, ...got[l]])].sort()];
  }));
  const keptCounts = kept.asserts || {};
  merged.asserts = !langs.includes("js") ? keptCounts : Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(keptCounts).filter(([k]) => only && !only.has(k))), ...counts }).sort(([a], [b]) => (a < b ? -1 : 1)));
  if (check) {
    if (langs.includes("js")) {
      for (const [k, n] of Object.entries(counts)) if (keptCounts[k] !== n) bad.push(`js ${k}: makes ${n} asserts as a page runs it; ran.json says ${keptCounts[k]}`);
      for (const k of Object.keys(keptCounts)) if ((!only || only.has(k)) && !(k in counts)) bad.push(`js ${k}: ran.json counts its asserts, and a page cannot run it now`);
    }
    if (kept.version !== pin) bad.push(`ran.json is for fastwsp ${kept.version}, not ${pin}: run node tools/docs.mjs`);
    for (const l of langs) {
      const want = (kept[l] || []).filter((s) => !only || only.has(s)), have = [...got[l]];
      const lost = want.filter((s) => !got[l].has(s)), fresh = have.filter((s) => !want.includes(s));
      if (lost.length) bad.push(`${l}: ran clean before and not now: ${lost.join(", ")}`);
      if (fresh.length) bad.push(`${l}: runs clean now and ran.json does not say so: ${fresh.join(", ")}`);
    }
  } else if (!bad.length) {
    writeFileSync(ranAt, JSON.stringify({ version: pin, ...merged }, null, 2) + "\n");
  }
  const n = (l) => (check ? got[l].size : merged[l].length);
  const asserts = Object.values(check ? counts : merged.asserts).reduce((a, b) => a + b, 0);
  console.log(`${all.length} examples from fastwsp ${pin}'s docs: ${n("rs")} in Rust, ${n("py")} in Python, ${n("js")} in JavaScript, each run to its end; ${asserts} asserts in the JavaScript as a page runs it${bad.length ? `; ${bad.length} FAILED` : ""}`);
  for (const b of bad) console.error(`  ${b}`);
  process.exit(bad.length ? 1 : 0);
}
