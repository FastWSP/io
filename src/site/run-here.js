// "Run it here", on an algorithm's page: its JavaScript example run in a Worker in this browser, and what it prints set
// beside what the same program printed in Node, Python and Rust when the site was built, compared byte for byte.
const box = document.querySelector(".ed-here");
if (box) {
  const go = box.querySelector(".ed-go"), said = box.querySelector(".ed-said"), live = box.querySelector(".ed-live"), marks = box.querySelector(".ed-match");
  const ms = (t) => (t < 1 ? `${(t * 1000).toFixed(0)} µs` : t < 100 ? `${t.toFixed(1)} ms` : `${Math.round(t)} ms`);
  const mib = (b) => `${(b / 1048576).toFixed(1)} MiB`;
  // what each language printed, as the page shows it under each program
  const printed = (lang) => document.querySelector(`#ed-p-${lang} .ed-out pre code`)?.textContent ?? null;
  go.addEventListener("click", () => {
    go.disabled = true;
    delete box.dataset.done;
    said.textContent = "Loading fastwsp in a Worker…";
    const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
    const end = (how) => { w.terminate(); go.disabled = false; box.dataset.done = how; };
    w.onerror = (e) => { said.textContent = `The Worker could not start: ${e.message || "no reason was given"}.`; end("error"); };
    w.onmessage = ({ data: m }) => {
      if (m.type === "ready") { said.textContent = `fastwsp ${m.version} loaded in ${ms(m.loadMs)}. Running…`; w.postMessage({ slug: box.dataset.slug }); return; }
      if (m.type === "error") { said.textContent = `It stopped: ${m.message}`; end("error"); return; }
      const text = m.lines.join("\n").replace(/\s+$/, "");
      live.querySelector("code").textContent = text;
      live.hidden = false;
      const same = Object.fromEntries(["javascript", "python", "rust"].map((l) => { const p = printed(l); return [l, p === null ? "none" : p === text ? "same" : "other"]; }));
      for (const li of marks.children) { li.dataset.same = same[li.dataset.lang]; li.querySelector("span").textContent = { same: "the same bytes", other: "in its own words", none: "no program" }[same[li.dataset.lang]]; }
      marks.hidden = false;
      box.dataset.node = same.javascript;
      const all = same.python === "same" && same.rust === "same";
      said.textContent = same.javascript !== "same"
        ? `Ran here in ${ms(m.ms)}, but printed something other than Node did: a fault, which this site's tests are there to catch.`
        : `Ran here in ${ms(m.ms)}, in ${mib(m.memory)} of WebAssembly memory: byte for byte what Node printed${all ? ", and what Python and Rust printed" : ""} when this site was built.`;
      end(same.javascript === "same" ? "ok" : "bad");
    };
  });
}
