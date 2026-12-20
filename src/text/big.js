// The home page's second tool: a text of any size, through fastwsp, a megabyte at a time, in a Worker
// (src/text/stream-worker.js). A visitor picks a file, or a made-up text of a size; the page starts a Worker, sends it
// the file (the Worker reads it by slices, so the page never reads it either) and the question asked above, draws the
// Worker's memory as the text goes through, and shows the five sentences that answer best. The Worker is closed at
// the end, or by Stop, which gives its memory back.
import { line, readout } from "../notebook/chart.js";

const $ = (id) => document.getElementById(id);
const box = $("big");
const out = { status: $("big-status"), figure: $("big-chart"), svg: $("big-svg"), read: $("big-read"), ranked: $("big-ranked"), rank: $("big-rank"), facts: $("big-facts"), lines: $("big-lines"), files: $("big-files") };
const file = $("big-file"), stop = $("big-stop"), q = $("try-q");
const MB = 1 << 20;
const num = (n) => n.toLocaleString("en-US");
const mib = (b) => (b / MB).toFixed(2);
const sec = (t) => (t < 1000 ? `${t.toFixed(0)} ms` : `${(t / 1000).toFixed(1)} s`);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const save = (name, type, data) => {
  const a = el("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

let worker = null, table = null, chart = null;
const pts = [];
let pending = 0;
const draw = (total) => { chart = line(out.svg, pts, { xName: "MiB of text read", yName: "the Worker's WebAssembly memory, MiB", yUnit: " MiB", xMax: total / MB, digits: 2 }); };
const soon = (total) => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; draw(total); }); };
readout(out.svg, out.read, (x) => {
  if (!chart || x === null || !pts.length) { chart?.cross.setAttribute("visibility", "hidden"); return ""; }
  const p = chart.near(x);
  chart.cross.setAttribute("x1", chart.X(p[0])); chart.cross.setAttribute("x2", chart.X(p[0])); chart.cross.setAttribute("visibility", "visible");
  return `${p[0].toFixed(1)} MiB read, ${num(p[2])} sentences counted, ${num(p[3])} distinct stems: the module held ${p[1].toFixed(2)} MiB`;
});

const fact = (k, v) => { const tr = el("tr"); tr.append(el("th", "", k), el("td", "", v)); out.facts.append(tr); };

function end(w) {
  w.terminate();
  if (worker === w) worker = null;
  stop.hidden = true;
  for (const b of box.querySelectorAll("[data-mb], #big-file")) b.disabled = false;
}

function start(what, label) {
  worker?.terminate();
  const question = q.value;
  pts.length = 0; table = null;
  out.rank.replaceChildren(); out.facts.replaceChildren(); out.lines.textContent = "";
  out.ranked.hidden = true; out.files.hidden = true; out.figure.hidden = false;
  out.read.dataset.rest = ""; out.read.textContent = "";
  delete box.dataset.done;
  for (const b of box.querySelectorAll("[data-mb], #big-file")) b.disabled = true;
  stop.hidden = false;
  out.status.textContent = `Starting a Worker for ${label}…`;
  const total = what.file ? what.file.size : what.made;
  draw(total);
  const w = new Worker(new URL("./stream-worker.js", import.meta.url), { type: "module" });
  worker = w;
  const t0 = performance.now();
  let first = 0;
  w.onerror = (e) => { out.status.textContent = `The Worker failed: ${e.message || "it could not start"}.`; box.dataset.done = "error"; end(w); };
  w.onmessage = ({ data: m }) => {
    if (m.type === "ready") {
      first = m.memory;
      pts.push([0, m.memory / MB, 0, 0]);
      out.status.textContent = `A Worker loaded fastwsp ${m.version}; its module holds ${mib(m.memory)} MiB. Reading ${label}…`;
      w.postMessage({ ...what, question });
    } else if (m.type === "progress") {
      if (m.pass === 1) {
        pts.push([m.done / MB, m.memory / MB, m.sentences, m.distinct]);
        soon(total);
        out.status.textContent = `Pass 1 of 3, counting: ${mib(m.done)} of ${mib(m.total)} MiB, ${num(m.sentences)} sentences, ${num(m.distinct)} distinct stems, the module at ${mib(m.memory)} MiB…`;
      } else {
        out.status.textContent = m.pass === 2 ? `Pass 2 of 3, scoring every sentence: ${mib(m.done)} of ${mib(m.total)} MiB of numbers read back…` : `Pass 3 of 3, finding the best five's words: ${mib(m.done)} MiB read…`;
      }
    } else if (m.type === "done") {
      const r = m.result;
      table = m.table;
      draw(total);
      const t = performance.now() - t0, spread = Math.max(...pts.slice(1).map((p) => p[1])) - Math.min(...pts.slice(1).map((p) => p[1]));
      out.read.dataset.rest = `From the first megabyte to the last, the module's memory moved by ${spread.toFixed(2)} MiB: it holds the counts, not the text.`;
      out.read.textContent = out.read.dataset.rest;
      const found = r.best.map(([i, s], k) => [i, s, r.texts[k]]).filter(([, s]) => BigInt(s) > 0n);
      // a made-up text says the same thing many times: the same words are shown once, with every place they are
      const groups = [];
      for (const [i, s, text] of found) { const g = groups.find((x) => x.text === text && x.s === s); if (g) g.at.push(i); else groups.push({ text, s, at: [i] }); }
      out.rank.replaceChildren(...groups.map((g) => {
        const li = el("li");
        li.append(el("q", "", g.text), el("span", "try-score", `sentence${g.at.length > 1 ? "s" : ""} ${g.at.map((i) => num(i + 1)).join(", ")} · BM25 ${(Number(g.s) / 65536).toFixed(4)} · ${g.s} at 2^-16`));
        return li;
      }));
      if (!groups.length) out.rank.append(el("li", "try-none", `No sentence holds a word of the question that is rare in the text${r.asked.length ? `: ${r.asked.map((w) => `“${w}”`).join(", ")} are in most sentences or in none` : ""}.`));
      out.ranked.hidden = false;
      fact("text read", `${mib(total)} MiB, a megabyte at a time`);
      fact("paragraphs, sentences, words", `${num(r.paragraphs)}, ${num(r.sentences)}, ${num(r.words)}`);
      fact("distinct stems", num(r.distinct));
      if (r.cuts) fact("cut inside a paragraph", `${num(r.cuts)} time${r.cuts > 1 ? "s" : ""}, at a line end: a paragraph longer than 4 MiB`);
      fact("the stems' numbers", m.opfs.where === "opfs" ? `${mib(m.opfs.bytes)} MiB written to the private file system and read back` : `${mib(m.opfs.bytes)} MiB kept in the Worker: ${m.opfs.why}`);
      fact("sentences scored by fastwsp", `${num(r.scored)}, those holding a word of the question; the rest score 0`);
      fact("the module's memory", `${mib(first)} MiB loaded, ${mib(m.peak)} MiB at most, given back as the Worker closed`);
      fact("time, pass by pass", `${sec(m.ms[0])} counting, ${sec(m.ms[1])} scoring, ${sec(m.ms[2])} finding; ${sec(t)} in all`);
      out.lines.textContent = m.lines.join("\n");
      out.files.hidden = false;
      out.status.textContent = `Done: ${label}, ${mib(total)} MiB in ${sec(t)}.`;
      box.dataset.done = "ok";
      box.dataset.lines = JSON.stringify(m.lines);
      box.dataset.spread = spread.toFixed(4);
      box.dataset.where = m.opfs.where;
      end(w);
    } else if (m.type === "error") {
      out.status.textContent = `Stopped: ${m.message}.`;
      box.dataset.done = "error";
      end(w);
    }
  };
}

if (box) {
  for (const b of box.querySelectorAll("[data-mb]")) b.addEventListener("click", () => start({ made: +b.dataset.mb * MB }, `a made-up text of ${b.dataset.mb} MB`));
  file.addEventListener("change", () => { const f = file.files[0]; if (f) start({ file: f }, `“${f.name}”`); file.value = ""; });
  stop.addEventListener("click", () => {
    if (!worker) return;
    const w = worker;
    out.status.textContent = "Stopped. Closing the Worker gave its memory back.";
    box.dataset.done = "stopped";
    end(w);
  });
  $("big-dl").addEventListener("click", () => table && save("stems.tsv", "text/tab-separated-values", "stem\tsentences\n" + table.map(([s, n]) => `${s}\t${n}`).join("\n") + "\n"));
}
