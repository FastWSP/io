// The home page's proof of one answer in three languages: every algorithm's JavaScript example a browser can run, run
// here one after another in one Worker, and each output's digest compared with the digest of what Node printed when the
// site was built. Python's and Rust's outputs were compared with Node's then; each cell carries how (tools/run.mjs).
// Then the library's own examples, the ones its docs give, in the same Worker: each checks itself, and holds here when
// every assert holds and it made as many as it made in Node (examples/docs/ran.json, through the same assert).
// It starts by itself the first time the grid is half in view, or at the button.
import { pointed } from "./pointed.js";

const sec = document.getElementById("three");
if (sec) {
  const cells = [...sec.querySelectorAll(".th-grid:not(.th-docs) a")], bySlug = new Map(cells.map((c) => [c.dataset.s, c]));
  const docs = [...sec.querySelectorAll(".th-docs a")], byDoc = new Map(docs.map((c) => [c.dataset.d, c]));
  const go = sec.querySelector(".th-go"), said = sec.querySelector(".th-said"), read = sec.querySelector(".th-read");
  const ms = (t) => (t < 1 ? `${(t * 1000).toFixed(0)} µs` : t < 1000 ? `${t.toFixed(t < 100 ? 1 : 0)} ms` : `${(t / 1000).toFixed(2)} s`);
  const mib = (b) => `${(b / 1048576).toFixed(1)} MiB`;
  const asserts = (n) => `${n} assert${n === 1 ? "" : "s"}`;
  const hex = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  const KIND = { same: "the same bytes", spelling: "the same values, in its own spelling", other: "more: the npm package lacks a part this program uses", none: "no program" };
  const tell = (c) => `${c.getAttribute("aria-label")}: ${c.dataset.ran ? (c.dataset.ran === "same" ? `run here in ${ms(Number(c.dataset.ms))}, byte for byte what Node printed` : "run here, and NOT what Node printed") : "not run yet"}. Python printed ${KIND[c.dataset.py]}; Rust, ${KIND[c.dataset.rs]}.`;
  const tellDoc = (c) => `${c.getAttribute("aria-label")}: ${!c.dataset.held ? `${asserts(Number(c.dataset.a))} in Node; not run here yet` : c.dataset.held === "yes" ? `run here in ${ms(Number(c.dataset.ms))}, ${asserts(Number(c.dataset.a))}, every one holding, as many as in Node` : `run here, and NOT as in Node: ${c.dataset.why}`}.`;
  for (const [list, say] of [[cells, tell], [docs, tellDoc]]) {
    for (const c of list) {
      pointed(c, "a", () => { read.textContent = say(c); });
      c.addEventListener("focus", () => { read.textContent = say(c); });
    }
  }
  for (const g of sec.querySelectorAll(".th-grid")) g.addEventListener("pointerleave", () => { read.textContent = read.dataset.rest || ""; });
  const run = () => {
    if (sec.dataset.done === "running") return;
    sec.dataset.done = "running";
    go.disabled = true;
    for (const c of cells) delete c.dataset.ran;
    for (const c of docs) { delete c.dataset.held; delete c.dataset.why; }
    delete sec.dataset.node; delete sec.dataset.held;
    read.textContent = ""; delete read.dataset.rest;
    said.textContent = "Loading fastwsp in a Worker…";
    const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
    let n = 0, node = 0, d = 0, held = 0, made = 0, programs = null, chain = Promise.resolve();
    const finish = (docMs, memory) => {
      w.terminate();
      const count = (k) => cells.filter((c) => c.dataset.py === k || c.dataset.rs === k).length;
      const three = cells.filter((c) => c.dataset.py === "same" && c.dataset.rs === "same").length, other = count("other"), spelled = cells.length - three - other;
      sec.dataset.node = node;
      sec.dataset.held = held;
      sec.dataset.done = node === cells.length && held === docs.length ? "ok" : "bad";
      said.textContent = `${cells.length} programs${docs.length ? ` and ${docs.length} examples` : ""} in ${ms(programs + docMs)}, in ${mib(memory)} of WebAssembly memory.`;
      read.dataset.rest = `${node === cells.length ? `All ${cells.length} printed, byte for byte, what Node printed when this site was built.` : `${cells.length - node} of ${cells.length} did NOT print what Node printed.`} ${three} also print the very bytes Python and Rust print; ${spelled} the same values, each language writing true or True, null or None, 0 or 0.0 its own way; and ${other} print more in Python and Rust, which have a part the npm package does not yet.${docs.length ? ` ${held === docs.length ? `And the library's own ${docs.length} examples made ${made} asserts here, every one holding, each example as many as in Node.` : `${docs.length - held} of the library's own ${docs.length} examples did NOT hold here as they held in Node.`}` : ""} Point at a square for its algorithm.`;
      read.textContent = read.dataset.rest;
      go.disabled = false;
    };
    const handle = async (m) => {
      if (m.type === "ready") { said.textContent = `fastwsp ${m.version} loaded in ${ms(m.loadMs)}. Running ${cells.length} programs…`; w.postMessage({ slugs: cells.map((c) => c.dataset.s) }); return; }
      if (m.type === "one") {
        const c = bySlug.get(m.slug), ok = !m.error && (await hex(m.lines.join("\n").replace(/\s+$/, ""))) === c.dataset.j;
        c.dataset.ran = ok ? "same" : "other";
        c.dataset.ms = m.ms ?? 0;
        n++; if (ok) node++;
        said.textContent = `${n} of ${cells.length} run…`;
        return;
      }
      if (m.type === "all") {
        programs = m.ms;
        if (!docs.length) { finish(0, m.memory); return; }
        said.textContent = `${cells.length} programs run. Now the library's own ${docs.length} examples…`;
        w.postMessage({ docs: docs.map((c) => c.dataset.d) });
        return;
      }
      if (m.type === "doc") {
        const c = byDoc.get(m.slug), want = Number(c.dataset.a);
        const ok = !m.error && m.asserts === want;
        c.dataset.held = ok ? "yes" : "no";
        c.dataset.ms = m.ms ?? 0;
        if (!ok) c.dataset.why = !m.error ? `${asserts(m.asserts)} here, ${want} in Node` : m.name === "AssertionError" ? `assert ${m.asserts} failed: ${m.error}` : `${m.name} after ${asserts(m.asserts)}: ${m.error}`;
        d++; if (ok) { held++; made += m.asserts; }
        said.textContent = `${d} of ${docs.length} examples run…`;
        return;
      }
      if (m.type === "docs") finish(m.ms, m.memory);
    };
    w.onmessage = ({ data }) => { chain = chain.then(() => handle(data)); };
    w.onerror = (e) => { said.textContent = `The Worker could not start: ${e.message || "no reason was given"}.`; sec.dataset.done = "error"; go.disabled = false; };
  };
  go.addEventListener("click", run);
  const grid = sec.querySelector(".th-grid");
  const auto = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { auto.disconnect(); if (!sec.dataset.done) run(); } }, { threshold: 0.5 });
  auto.observe(grid);
}
