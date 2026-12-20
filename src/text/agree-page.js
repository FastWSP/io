// The home page's agreement tool (src/text/agree.js): two columns of labels, counted in a Worker
// (src/text/agree-worker.js) that closes after, and drawn as the table of who put what where, its diagonal the items
// both put in one kind; then kappa and pi as exact fractions, and the lines the three programs print.
const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const form = { text: $("ag-text"), named: $("ag-named"), go: $("ag-go") };
const out = { status: $("ag-status"), figure: $("ag-figure"), svg: $("ag-svg"), cap: $("ag-cap"), facts: $("ag-facts"), lines: $("ag-lines"), dl: $("ag-dl") };
const ms = (t) => (t < 1 ? `${t.toFixed(2)} ms` : `${t.toFixed(1)} ms`);
const MiB = (b) => `${(b / 1048576).toFixed(2)} MiB`;
const num = (v) => v.toLocaleString("en");
const about = (q) => { const [n, d = "1"] = String(q).split("/"); return (Number(n) / Number(d)).toFixed(4).replace("-", "−"); };
const svgNode = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const DRAWN = 12;   // kinds: past this the table is in the numbers, not drawn
const short = (s, n = 14) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

let tsv = null, worker = null, ran = false;

// the table: a row a kind the first person chose, a column a kind the second chose, each cell its count, shaded by it
function draw(r, coders) {
  const k = r.names.length;
  if (k > DRAWN) { out.figure.hidden = true; return; }
  const C = Math.max(34, Math.min(50, Math.floor(300 / k))), LEFT = 12 + 7 * Math.max(...r.names.map((n) => short(n).length)), TOP = 34 + 7 * Math.max(...r.names.map((n) => short(n).length)) * 0.72;
  const W = LEFT + k * C + 4 + 0.8 * 7 * short(r.names.at(-1)).length, H = TOP + k * C + 4, max = Math.max(1, ...r.table.flat());
  const svg = out.svg;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  svg.append(svgNode("text", { x: LEFT + (k * C) / 2, y: 12, class: "ag-who", "text-anchor": "middle" }, `${coders[1]} put it in`));
  svg.append(svgNode("text", { x: 0, y: TOP - 6, class: "ag-who" }, `${coders[0]}:`));
  r.names.forEach((name, j) => {
    const x = LEFT + j * C + C / 2;
    const t = svgNode("text", { x, y: TOP - 6, class: "ag-name", transform: `rotate(-38 ${x} ${TOP - 6})` }, short(name));
    t.append(svgNode("title", {}, name));
    svg.append(t);
  });
  r.names.forEach((name, i) => {
    const y = TOP + i * C;
    const t = svgNode("text", { x: LEFT - 8, y: y + C / 2 + 4, class: "ag-name", "text-anchor": "end" }, short(name));
    t.append(svgNode("title", {}, name));
    svg.append(t);
    r.table[i].forEach((n, j) => {
      const g = svgNode("g", { class: i === j ? "ag-cell ag-same" : "ag-cell" });
      g.append(svgNode("rect", { x: LEFT + j * C + 1, y: y + 1, width: C - 2, height: C - 2, rx: 4, "fill-opacity": n ? (0.1 + 0.5 * (n / max)).toFixed(3) : 0 }));
      if (n) g.append(svgNode("text", { x: LEFT + j * C + C / 2, y: y + C / 2 + 4, "text-anchor": "middle" }, num(n)));
      g.append(svgNode("title", {}, `${num(n)} item${n === 1 ? "" : "s"}: “${name}” to ${coders[0]}, “${r.names[j]}” to ${coders[1]}`));
      svg.append(g);
    });
  });
  out.cap.textContent = `Who put what where: a row for each kind ${coders[0]} chose, a column for each kind ${coders[1]} chose. The outlined cells are where they agree, ${num(r.agreed)} items of ${num(r.items)}.`;
  out.figure.hidden = false;
}

function facts(r, read, coders) {
  const rows = [
    ["Items", `${num(r.items)}, of which ${num(r.agreed)} put in one kind by both: ${r.observed}`],
    ["Agreement by chance, Cohen's", `${r.cohenExpected}, about ${about(r.cohenExpected)}: each person sorting by their own shares`],
    ["Cohen's kappa", `${r.kappa}, about ${about(r.kappa)}`],
    ["Agreement by chance, Scott's", `${r.scottExpected}, about ${about(r.scottExpected)}: both sorting by the shares of the two together`],
    ["Scott's pi", `${r.pi}, about ${about(r.pi)}`],
    ["Kinds", `${num(r.names.length)}, numbered in the order they first appear: ${r.names.join(", ")}`],
  ];
  if (read.skipped) rows.push(["Lines left out", `${num(read.skipped)}, with no two labels on them`]);
  out.facts.replaceChildren(...rows.map(([k, v]) => { const tr = document.createElement("tr"), th = document.createElement("th"), td = document.createElement("td"); th.scope = "row"; th.textContent = k; td.textContent = v; tr.append(th, td); return tr; }));
  out.facts.parentElement.hidden = false;
  out.facts.parentElement.dataset.kappa = r.kappa; out.facts.parentElement.dataset.pi = r.pi;
}

function run() {
  const text = form.text.value, named = form.named.checked;
  if (!text.trim()) { out.status.textContent = "Paste two columns of labels first."; return; }
  ran = true;
  worker?.terminate();
  out.status.textContent = "Starting a Worker…";
  form.go.disabled = true;
  const w = new Worker(new URL("./agree-worker.js", import.meta.url), { type: "module" });
  worker = w;
  const t0 = performance.now();
  const end = () => { w.terminate(); if (worker === w) worker = null; form.go.disabled = false; };
  w.onerror = (e) => { out.status.textContent = `The Worker failed: ${e.message || "it could not start"}`; out.status.dataset.done = "error"; end(); };
  w.onmessage = ({ data: m }) => {
    if (m.type === "ready") {
      out.status.textContent = `A Worker loaded fastwsp ${m.version} in ${ms(m.loadMs)}. Counting…`;
      w.postMessage({ text, named });
    } else if (m.type === "done") {
      const r = m.result, coders = m.read.coders;
      tsv = m.tsv;
      draw(r, coders); facts(r, m.read, coders);
      out.lines.textContent = m.lines.join("\n");
      out.status.textContent = `${num(r.items)} items, two people, ${num(r.names.length)} kinds: counted in ${ms(m.ms)}, the module holding ${MiB(m.memory)}, given back as the Worker closed. ${ms(performance.now() - t0)} in all.`;
      out.status.dataset.done = "ok";
      end();
    } else if (m.type === "error") {
      out.status.textContent = `Stopped: ${m.message}.`;
      out.status.dataset.done = "error";
      out.figure.hidden = true; out.facts.parentElement.hidden = true; out.lines.textContent = "";
      end();
    }
  };
}

form.go.addEventListener("click", run);
out.dl.addEventListener("click", () => {
  if (!tsv) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([tsv], { type: "text/tab-separated-values" })); a.download = "labels.tsv";
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
// once the page is idle, a first run on the sample, so the table is there to see
(window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => { if (!ran) run(); });
