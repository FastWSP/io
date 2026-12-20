// The home page's proof of one answer in three languages: every algorithm's JavaScript example a browser can run, run
// here one after another in one Worker, and each output's digest compared with the digest of what Node printed when the
// site was built. Python's and Rust's outputs were compared with Node's then; each cell carries how (tools/run.mjs).
// It starts by itself the first time the grid is half in view, or at the button.
const sec = document.getElementById("three");
if (sec) {
  const cells = [...sec.querySelectorAll(".th-grid a")], bySlug = new Map(cells.map((c) => [c.dataset.s, c]));
  const go = sec.querySelector(".th-go"), said = sec.querySelector(".th-said"), read = sec.querySelector(".th-read");
  const ms = (t) => (t < 1 ? `${(t * 1000).toFixed(0)} µs` : t < 1000 ? `${t.toFixed(t < 100 ? 1 : 0)} ms` : `${(t / 1000).toFixed(2)} s`);
  const mib = (b) => `${(b / 1048576).toFixed(1)} MiB`;
  const hex = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  const KIND = { same: "the same bytes", spelling: "the same values, in its own spelling", other: "more: the npm package lacks a part this program uses", none: "no program" };
  const tell = (c) => `${c.getAttribute("aria-label")}: ${c.dataset.ran ? (c.dataset.ran === "same" ? `run here in ${ms(Number(c.dataset.ms))}, byte for byte what Node printed` : "run here, and NOT what Node printed") : "not run yet"}. Python printed ${KIND[c.dataset.py]}; Rust, ${KIND[c.dataset.rs]}.`;
  for (const c of cells) {
    c.addEventListener("pointerenter", () => { read.textContent = tell(c); });
    c.addEventListener("focus", () => { read.textContent = tell(c); });
  }
  sec.querySelector(".th-grid").addEventListener("pointerleave", () => { read.textContent = read.dataset.rest || ""; });
  const run = () => {
    if (sec.dataset.done === "running") return;
    sec.dataset.done = "running";
    go.disabled = true;
    for (const c of cells) delete c.dataset.ran;
    read.textContent = ""; delete read.dataset.rest;
    said.textContent = "Loading fastwsp in a Worker…";
    const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
    let n = 0, node = 0, chain = Promise.resolve();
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
        w.terminate();
        const count = (k) => cells.filter((c) => c.dataset.py === k || c.dataset.rs === k).length;
        const three = cells.filter((c) => c.dataset.py === "same" && c.dataset.rs === "same").length, other = count("other"), spelled = cells.length - three - other;
        sec.dataset.node = node;
        sec.dataset.done = node === cells.length ? "ok" : "bad";
        said.textContent = `${cells.length} programs in ${ms(m.ms)}, in ${mib(m.memory)} of WebAssembly memory.`;
        read.dataset.rest = `${node === cells.length ? `All ${cells.length} printed, byte for byte, what Node printed when this site was built.` : `${cells.length - node} of ${cells.length} did NOT print what Node printed.`} ${three} also print the very bytes Python and Rust print; ${spelled} the same values, each language writing true or True, null or None, 0 or 0.0 its own way; and ${other} print more in Python and Rust, which have a part the npm package does not yet. Point at a square for its algorithm.`;
        read.textContent = read.dataset.rest;
        go.disabled = false;
      }
    };
    w.onmessage = ({ data }) => { chain = chain.then(() => handle(data)); };
    w.onerror = (e) => { said.textContent = `The Worker could not start: ${e.message || "no reason was given"}.`; sec.dataset.done = "error"; go.disabled = false; };
  };
  go.addEventListener("click", run);
  const grid = sec.querySelector(".th-grid");
  const auto = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { auto.disconnect(); if (!sec.dataset.done) run(); } }, { threshold: 0.5 });
  auto.observe(grid);
}
