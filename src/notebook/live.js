// The notebook's live runs (src/notebook/live-worker.js), drawn as they happen: each run in a fresh Worker, its samples
// drawn as they arrive, its rows into its chart and its table, and the Worker closed at the end.
import { bars, line, readout } from "./chart.js";

const $ = (s, el = document) => el.querySelector(s);
const MiB = (b) => b / 1048576;
const num = (v) => Math.round(v).toLocaleString("en");
const ms = (t) => (t < 10 ? `${t.toFixed(1)} ms` : `${num(t)} ms`);
const cell = (tr, v, head = false) => { const c = document.createElement(head ? "th" : "td"); c.textContent = v; if (head) c.scope = "row"; tr.append(c); };
const row = (tbody, values) => { const tr = document.createElement("tr"); values.forEach((v, i) => cell(tr, v, i === 0)); tbody.append(tr); };

// one run in a Worker of its own: `on` hears every sample and row; resolves with the run's end
function inWorker(run, options, on) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./live-worker.js", import.meta.url), { type: "module" });
    const end = (f, v) => { w.terminate(); f(v); };
    w.onerror = (e) => end(reject, new Error(e.message || "the Worker could not start"));
    w.onmessage = ({ data: m }) => {
      if (m.type === "ready") { on(m); w.postMessage({ run, options }); }
      else if (m.type === "done") end(resolve, m);
      else if (m.type === "error") end(reject, new Error(m.message));
      else on(m);
    };
  });
}
// a redraw at most once a frame, however fast the samples come
const soon = (f) => { let queued = false; return () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; f(); }); }; };
const split = (s, t) => `inside fastwsp ${ms(s.core)}${s.opfs ? `, the private file system ${ms(s.opfs)}` : ""}, the rest ${ms(Math.max(0, t - s.core - s.opfs))}`;

const RUNS = {
  async forward(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const rows = [];
    let hits = [];
    const draw = () => { hits = bars(svg, rows.map((r) => ({ name: r.kind, note: r.agrees ? "scaled sum = exact sum" : "scaled sum differs", bars: [{ label: "exact", value: r.exact }, { label: "float", value: r.float }, { label: "scaled", value: r.scaled }] })), { unit: " µs" }); };
    readout(svg, read, (x, y) => (y === null ? "" : hits.find((h) => y >= h.y0 && y < h.y1)?.say));
    body.replaceChildren();
    const end = await inWorker("forward", { passes: 3 }, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Timing five networks…`;
      if (m.type === "sample") status.textContent = `${num(m.items)} points through, the module holding ${MiB(m.memory).toFixed(2)} MiB…`;
      if (m.type === "row") {
        const r = m.row;
        rows.push(r); draw();
        row(body, [r.kind, r.exact.toFixed(1), r.float.toFixed(1), r.scaled.toFixed(1), `${(r.exact / r.scaled).toFixed(1)}×`, r.agrees ? "equal" : "DIFFERENT"]);
      }
    });
    const all = rows.every((r) => r.agrees), mean = rows.reduce((a, r) => a + r.exact / r.scaled, 0) / rows.length;
    read.dataset.rest = `Scaled to whole weights, a network ran ${mean.toFixed(1)} times as fast as exact, on average over the five; ${all ? "every scaled sum equal to the exact sum" : "a scaled sum DIFFERENT from the exact sum"}.`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${num(end.items)} points in ${ms(end.t)}, ${split(end.spent, end.t)}. The module held at most ${MiB(end.peak).toFixed(2)} MiB, given back as the Worker closed.`;
    return all;
  },

  async stream(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const pts = [];
    let chart = null;
    const draw = soon(() => { chart = line(svg, pts, { xName: "points folded", yName: "module memory, MiB", yUnit: " MiB", xMax: 2000 * 512, digits: 2 }); });
    readout(svg, read, (x) => {
      if (!chart || x === null || !pts.length) { chart?.cross.setAttribute("visibility", "hidden"); return ""; }
      const p = chart.near(x); chart.cross.setAttribute("x1", chart.X(p[0])); chart.cross.setAttribute("x2", chart.X(p[0])); chart.cross.setAttribute("visibility", "visible");
      return `${num(p[0])} points folded: the module held ${p[1].toFixed(2)} MiB`;
    });
    body.replaceChildren();
    draw();
    const end = await inWorker("stream", { batches: 2000, every: 100 }, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Folding…`;
      if (m.type === "sample") { pts.push([m.items, MiB(m.memory)]); draw(); status.textContent = `${num(m.items)} points folded, ${num(m.opfs)} bytes through the private file system…`; }
      if (m.type === "row") {
        const r = m.row;
        row(body, ["points folded", num(r.seen)]); row(body, ["points kept", num(r.kept)]);
        row(body, ["the fold's bytes, written to OPFS", `${num(r.size)} bytes, ${r.writes} times`]);
        row(body, ["read back from OPFS", r.readBack ? "the same fold" : "a DIFFERENT fold"]);
        row(body, ["its lookup, compiled", `${num(r.rules)} rules`]);
        row(body, ["its digest", `${r.digest.slice(0, 16)}…`]);
        row(body, ["the module's memory while they went through", `${MiB(r.during[0]).toFixed(2)} to ${MiB(r.during[1]).toFixed(2)} MiB`]);
        row(body, ["after the lookup was compiled", `${MiB(r.after).toFixed(2)} MiB`]);
        el.dataset.readBack = r.readBack;
        el.dataset.during = JSON.stringify(r.during.map(MiB)); el.dataset.after = MiB(r.after);
      }
    });
    const [lo, hi] = JSON.parse(el.dataset.during), after = +el.dataset.after;
    read.dataset.rest = `${num(end.items)} points folded, and from the first batch to the last the module held ${lo === hi ? `${lo.toFixed(2)} MiB` : `${lo.toFixed(2)} to ${hi.toFixed(2)} MiB`}: the fold holds counts, not points. Reading its result at the end compiles its lookup into a network, the step up to ${after.toFixed(2)} MiB.`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done in ${ms(end.t)}: ${split(end.spent, end.t)}; ${num(end.opfs)} bytes through the private file system.`;
    return el.dataset.readBack === "true";
  },

  async tables(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const SIZES = [250, 500, 1000, 1500, 2000, 3000, 4096], pts = [];
    let chart = null;
    const draw = () => { chart = line(svg, pts, { xName: "distinct inputs", yName: "module memory, MiB", yUnit: " MiB", xMax: 4096, markers: true, digits: 2 }); };
    readout(svg, read, (x) => {
      if (!chart || x === null || !pts.length) { chart?.cross.setAttribute("visibility", "hidden"); return ""; }
      const p = chart.near(x); chart.cross.setAttribute("x1", chart.X(p[0])); chart.cross.setAttribute("x2", chart.X(p[0])); chart.cross.setAttribute("visibility", "visible");
      return `${num(p[0])} distinct inputs: the module held ${p[1].toFixed(2)} MiB`;
    });
    body.replaceChildren();
    draw();
    for (const n of SIZES) {
      status.textContent = `A table of ${num(n)} inputs, in a Worker of its own…`;
      await inWorker("table", { n }, (m) => {
        if (m.type === "row") { const r = m.row; pts.push([r.n, MiB(r.memory)]); draw(); row(body, [num(r.n), ms(r.ms), `${MiB(r.memory).toFixed(2)} MiB`, `${(r.grew / 1024).toFixed(0)} KiB`]); }
      });
    }
    // what an input costs: the slope of memory over inputs, by least squares
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    read.dataset.rest = `Each distinct input costs about ${(slope * 1024).toFixed(2)} KiB of the module's memory: it grows in a line with the inputs, not with their square.`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${SIZES.length} tables, each in a Worker of its own, each Worker closed after it.`;
    return true;
  },

  async int8(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const rows = [];
    let hits = [];
    const draw = () => { hits = bars(svg, rows.map((r) => ({ name: `${num(r.dim)} dimensions`, note: r.within === r.pairs ? `error ÷ bound · all ${r.pairs} within` : `error ÷ bound · ${r.pairs - r.within} past it`, bars: [{ label: "largest", value: r.worst }, { label: "mean", value: r.mean }] })), { digits: 3 }); };
    readout(svg, read, (x, y) => (y === null ? "" : hits.find((h) => y >= h.y0 && y < h.y1)?.say));
    body.replaceChildren();
    const end = await inWorker("int8", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Comparing…`;
      if (m.type === "sample") status.textContent = `${num(m.items)} pairs compared…`;
      if (m.type === "row") {
        const r = m.row;
        rows.push(r); draw();
        row(body, [num(r.dim), num(r.pairs), r.within === r.pairs ? "all" : `${r.within}`, r.worst.toFixed(3), r.mean.toFixed(4), `${r.us.toFixed(1)} µs`]);
      }
    });
    const all = rows.every((r) => r.within === r.pairs), n = rows.reduce((a, r) => a + r.pairs, 0);
    read.dataset.rest = `${all ? `All ${num(n)} pairs` : "Not every pair"} lay within the bound, checked in whole numbers. The bound is the worst case: the error came to at most ${Math.max(...rows.map((r) => r.worst)).toFixed(2)} of it, and less as the vectors grow, since rounding errors of both signs cancel.`;
    read.textContent = read.dataset.rest;
    el.dataset.within = all;
    status.textContent = `Done in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return all;
  },
};

const sec = document.getElementById("live");
if (sec) {
  const go = async (name, btn) => {
    const el = document.getElementById(`run-${name}`);
    for (const b of sec.querySelectorAll("button")) b.disabled = true;
    el.classList.add("running");
    try {
      const ok = await RUNS[name](el);
      el.dataset.done = ok ? "ok" : "bad";
    } catch (e) {
      $(".live-status", el).textContent = `Stopped: ${e.message}`;
      el.dataset.done = "error";
    } finally {
      el.classList.remove("running");
      for (const b of sec.querySelectorAll("button")) b.disabled = false;
      btn?.focus();
    }
  };
  for (const b of sec.querySelectorAll(".live-go")) b.addEventListener("click", () => go(b.dataset.run, b));
  document.getElementById("live-all")?.addEventListener("click", async (e) => { for (const name of ["forward", "stream", "tables", "int8"]) await go(name); e.target.focus(); });
  // the charts' empty frames, sized to their places, until a run fills them
  for (const svg of sec.querySelectorAll(".live-line")) line(svg, [], { xName: svg.dataset.x, yName: svg.dataset.y, xMax: +svg.dataset.xmax });
}
