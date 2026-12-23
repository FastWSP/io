// The notebook's live runs (src/notebook/live-worker.js), drawn as they happen: each run in a fresh Worker, its samples
// drawn as they arrive, its rows into its chart and its table, and the Worker closed at the end.
import { actmap, bars, boxmap, funnel, hist, line, netmap, plane, readout, tiles, vanmap } from "./chart.js";
import { pointed } from "../site/pointed.js";
import { POINTS, TOP, answer, parse, which } from "./rules.js";
import { W as SEQ, F as PLACES, CUTOFFS, blocks, checkScores, depthStage, probeCount } from "./tiling.js";
import { POINTS as VAN, answer as rule, ruleOf, RULES as VAN_RULES, FAULTS, WAYS, BUDGET, LABELS, decideExactly, recovery, frac } from "./repair.js";

const $ = (s, el = document) => el.querySelector(s);
const MiB = (b) => b / 1048576;
const num = (v) => Math.round(v).toLocaleString("en");
const ms = (t) => (t < 10 ? `${t.toFixed(1)} ms` : `${num(t)} ms`);
const cell = (tr, v, head = false) => { const c = document.createElement(head ? "th" : "td"); c.textContent = v; if (head) c.scope = "row"; tr.append(c); };
const fx = (t) => { const [n, d = "1"] = String(t).split("/"); return Number(n) / Number(d); };
const cap = (t) => t.replace(/^./, (c) => c.toUpperCase());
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
// exact fractions in BigInt: a number written p/q read as the pair, and a pair kept in lowest terms
const Q = (t) => { const [p, q = "1"] = String(t).split("/"); return [BigInt(p), BigInt(q)]; };
const lowest = ([p, q]) => { let a = p < 0n ? -p : p, b = q; while (b) [a, b] = [b, a % b]; const g = a || 1n; return [p / g, q / g]; };
// a network of relu and linear layers run at whole inputs, exactly: each unit its bias plus its weights times what the
// column before holds; its outputs written as fastwsp writes them
const exact = (layers, x) => {
  let h = x.map((v) => [BigInt(v), 1n]);
  for (const [W, b, act] of layers) {
    if (act !== "relu" && act !== "linear") throw new Error(`the page runs relu and linear layers only, not ${act}`);
    h = W.map((row, i) => {
      let z = Q(b[i]);
      row.forEach((w, j) => { const [a, c] = Q(w), [u, v] = h[j]; z = lowest([z[0] * c * v + a * u * z[1], z[1] * c * v]); });
      return act === "relu" && z[0] < 0n ? [0n, 1n] : z;
    });
  }
  return h.map(([p, q]) => (q === 1n ? `${p}` : `${p}/${q}`)).join(" ");
};
// the 256 points of the 16 by 16 square, the first input fastest, as the worker runs them
const SQUARE = Array.from({ length: 256 }, (_, k) => [k % 16, Math.floor(k / 16)]);
// a step's layer names, from its text, where a layer was added between two others
const layerNames = (s) => { const m = /^arch .*? layers (.+)$/m.exec(s.text); return m ? m[1].trim().split(/\s+/) : s.layers.map((_, k) => `L${k + 1}`); };
// a unit of the network shown read by pointer: its weights in and its bias, and what the next layer gives it
const readUnits = (svg, read, el, now) => readout(svg, read, (x, y) => {
  const { s, places } = now();
  if (x === null || el.classList.contains("running") || !s || !places.length) return "";
  const near = places.reduce((b, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(b.x - x, b.y - y) ? p : b), places[0]);
  if (Math.hypot(near.x - x, near.y - y) > 14) return "";
  if (near.layer < 0) return `Input x${"₁₂₃₄"[near.unit] || near.unit + 1}.`;
  const [W, bias, act] = s.layers[near.layer], next = s.layers[near.layer + 1];
  const heard = next ? next[0].map((r) => r[near.unit]) : null;
  return `${s.names[near.layer]}, unit ${near.unit + 1} (${act}): weights ${W[near.unit].join(", ")} and bias ${bias[near.unit]}${heard ? `; the next layer gives it ${heard.join(", ")}` : "; an output"}.`;
});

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

  async lp(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const TURNS = 360, PER_FRAME = 3;
    let rows = [], corners = [], shown = -1, at = [0, 0];
    const steps = [], queue = [], seen = new Map();   // seen: a corner's exact text → its row in the table
    const show = (t) => String(t).replace("-", "−");
    const pricedOf = (st) => st.u.flatMap((u, r) => (u === "0" ? [] : [r]));
    const draw = (st) => {
      at = plane(svg, { rows, corners, seen: [...seen.values()].map((c) => c.xf), step: st && { g: st.g, v: fx(st.value), x: st.x.map(fx) }, priced: st ? pricedOf(st) : [] });
    };
    const say = (st) => {
      const p = pricedOf(st), xs = `(${st.x.map(show).join(", ")})`, deg = Math.round((st.k * 360) / TURNS);
      const why = p.length === 1
        ? `g points the way row ${p[0] + 1} faces, so all of its edge ties for best; the answer is one corner of it, priced by row ${p[0] + 1} alone at ${st.u[p[0]]}`
        : `where rows ${p.map((r) => r + 1).join(" and ")} meet, priced at ${p.map((r) => st.u[r]).join(" and ")}`;
      return `g = (${st.g.map(show).join(", ")}), ${deg}°: the best is x = ${xs}, ${why}. So g · x = u · β = ${show(st.value)}${String(st.value).includes("/") ? `, about ${fx(st.value).toFixed(2)}` : ""}, and no point does better; ${st.verified && st.own ? "both checks hold" : "a check FAILED"}.`;
    };
    // the pointer's angle round 0 picks a direction, and the figure shows its answer
    const pick = (e) => {
      if (steps.length < TURNS) return;
      const r = svg.getBoundingClientRect(), sx = r.width / svg.viewBox.baseVal.width;
      const phi = Math.atan2(-(e.clientY - r.top - at[1] * sx), e.clientX - r.left - at[0] * sx);
      const k = ((Math.round((phi * TURNS) / (2 * Math.PI)) % TURNS) + TURNS) % TURNS;
      if (k === shown) return;
      shown = k; draw(steps[k]); read.textContent = say(steps[k]);
    };
    const leave = () => { if (steps.length < TURNS) return; shown = -1; draw(null); read.textContent = read.dataset.rest || ""; };
    // listened for once; each run hands in its own reading
    if (!svg.lp) for (const [ev, f] of [["pointermove", "pick"], ["pointerdown", "pick"], ["pointerleave", "leave"]]) svg.addEventListener(ev, (e) => svg.lp[f](e));
    svg.lp = { pick, leave };
    const take = (st) => {
      steps[st.k] = st;
      const key = st.x.join(",");
      if (!seen.has(key)) {
        const c = { x: st.x, xf: st.x.map(fx), meet: pricedOf(st), n: 0, ok: 0, tr: document.createElement("tr") };
        seen.set(key, c); body.append(c.tr);
      }
      const c = seen.get(key);
      c.n++; if (st.verified && st.own) c.ok++;
      if (pricedOf(st).length > c.meet.length) c.meet = pricedOf(st);
      c.tr.replaceChildren();
      [`(${c.x.map(show).join(", ")})`, c.meet.map((r) => r + 1).join(" and "), `${c.n}`, c.ok === c.n ? "all" : `${c.ok} of ${c.n}`].forEach((v, i) => cell(c.tr, v, i === 0));
    };
    body.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    // the answers come faster than a screen can show them: they wait in a queue, and each frame draws the next few
    let played, drained = new Promise((r) => { played = r; }), going = false, over = false;
    const play = () => {
      for (let i = 0; i < PER_FRAME && queue.length; i++) take(queue.shift());
      const last = steps.filter(Boolean).at(-1);
      if (last) { draw(last); read.textContent = say(last); status.textContent = `${num(seen.size)} corners after ${num(steps.filter(Boolean).length)} of ${num(TURNS)} directions…`; }
      if (queue.length || !over) requestAnimationFrame(play); else played();
    };
    const end = await inWorker("lp", { turns: TURNS }, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Turning g…`;
      if (m.type === "rows") {
        rows = m.rows;
        // the polygon's corners, in floats, for the drawing only: each pair of rows' crossing that meets every row
        const pts = [];
        for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
          const [[a, b], p] = rows[i], [[c, d], q] = rows[j], det = a * d - b * c;
          if (!det) continue;
          const pt = [(p * d - b * q) / det, (a * q - p * c) / det];
          if (rows.every(([[u, v], w]) => u * pt[0] + v * pt[1] <= w + 1e-9) && !pts.some((o) => Math.hypot(o[0] - pt[0], o[1] - pt[1]) < 1e-9)) pts.push(pt);
        }
        const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        corners = pts.sort((u, v) => Math.atan2(u[1] - my, u[0] - mx) - Math.atan2(v[1] - my, v[0] - mx));
        draw(null);
      }
      if (m.type === "step") { queue.push(m.step); if (!going) { going = true; requestAnimationFrame(play); } }
    });
    over = true;
    if (!going) played();
    await drained;
    const all = steps.length === TURNS && steps.every((st) => st && st.verified && st.own);
    const priced = new Set(steps.flatMap(pricedOf)), never = rows.map((_, r) => r).filter((r) => !priced.has(r));
    const us = steps.reduce((a, st) => a + st.us, 0) / steps.length;
    read.dataset.rest = `Turned once round, g found the polygon's ${num(seen.size)} corners, and ${all ? `each of the ${num(TURNS)} answers came with a certificate that held twice` : "NOT every answer's certificate held"}: by the library's own check, and in whole numbers on this page.${never.length ? ` Row${never.length > 1 ? "s" : ""} ${never.map((r) => r + 1).join(" and ")} never carr${never.length > 1 ? "y" : "ies"} a price: ${never.length > 1 ? "they lie" : "it lies"} outside the polygon the others make.` : ""} Point at the figure, or tap it, to turn g by hand.`;
    read.textContent = read.dataset.rest;
    draw(null);
    el.dataset.checked = steps.filter((st) => st.verified && st.own).length;
    el.dataset.corners = seen.size;
    status.textContent = `Done: ${num(TURNS)} linear programs, each solved and checked by the library in ${us.toFixed(0)} µs, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return all;
  },

  async perm(el) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    let setup = null, bins = [], hits = [], k = 0, extreme = 0;
    const share = (n, of) => `${((100 * n) / of).toFixed(n / of < 0.01 ? 2 : 1)}%`;
    const draw = soon(() => { if (setup) hits = hist(svg, bins, { observed: setup.observed, xName: "the new feed's total, cm", yName: "arrangements" }); });
    readout(svg, read, (x) => {
      const h = x === null ? null : hits.find((b) => x >= b.x0 && x < b.x1);
      return h ? `A total of ${h.v} cm: ${num(h.c)} of the ${num(k)} arrangements dealt (${share(h.c, k)})${h.v >= setup.observed ? ", as large as the observed or larger" : ""}.` : "";
    });
    body.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    const end = await inWorker("perm", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Dealing…`;
      if (m.type === "setup") { setup = m; }
      if (m.type === "bins") {
        bins = m.bins; k = m.k; extreme = m.extreme; draw();
        status.textContent = `${num(k)} of ${num(setup.m)} arrangements dealt, ${num(extreme)} as large as the observed total or larger…`;
      }
      if (m.type === "row") {
        const r = m.row, j = r.judged;
        // the p this page counts: (b + 1)/(m + 1), in lowest terms
        const gcd = (a, b) => (b ? gcd(b, a % b) : a), g = gcd(r.extreme + 1, r.m + 1), mine = `${(r.extreme + 1) / g}/${(r.m + 1) / g}`;
        row(body, ["the observed total, new feed", `${r.observed} cm`]);
        row(body, ["arrangements within the beds, besides the data's own", `${num(r.m)}: every one (${j.exact ? "exact" : "NOT exact"})`]);
        row(body, ["as large as the observed or larger", `${num(r.extreme)} counted here, ${num(j.extreme)} by fastwsp`]);
        row(body, ["p, fastwsp's", `${j.p}, about ${fx(j.p).toFixed(4)}`]);
        row(body, ["p, counted on this page", `${mine}: ${mine === j.p && r.extreme === j.extreme ? "the same" : "DIFFERENT"}`]);
        for (const d of r.drawn) row(body, [`p from 999 drawn, seed ${d.seed}`, `${d.p}, about ${fx(d.p).toFixed(4)}`]);
        el.dataset.p = j.p; el.dataset.same = String(mine === j.p && r.extreme === j.extreme);
        const ps = r.drawn.map((d) => fx(d.p));
        read.dataset.rest = `Of the ${num(r.m)} ways to relabel the plants within their beds, ${num(r.extreme)} give the new feed a total as large as the one observed, or larger: p = ${j.p}, about ${fx(j.p).toFixed(4)}, and this page's own count gives the same. Drawn 999 at a time instead, p came to between ${Math.min(...ps).toFixed(4)} and ${Math.max(...ps).toFixed(4)} over ${r.drawn.length} seeds, and by (b + 1)/(m + 1) it is never 0.`;
        read.textContent = read.dataset.rest;
      }
    });
    status.textContent = `Done: ${num(setup.m)} arrangements dealt and judged, and ${num(end.items - setup.m)} drawn from seeds, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return el.dataset.same === "true";
  },

  // TextTiling: the gaps scored one by one with the two blocks each compares lit in the text, then the smoothed
  // scores and the cuts under the cutoff chosen, which the reader may switch; the page counts every score and cut again
  async tiling(el, { own = false } = {}) {
    const svg = $(".live-svg", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el), strip = $(".tl-text", el);
    const box = $(".tl-own textarea", el), text = own && box ? box.value : "";
    if (own && !text.trim()) { box?.focus(); throw new Error("there is no text in the box to tile"); }
    const scale = 2 ** PLACES, pause = (t) => new Promise((res) => setTimeout(res, t));
    body.replaceChildren(); read.textContent = ""; delete read.dataset.rest; strip.replaceChildren(); el._tl = null;
    let r = null;
    const end = await inWorker("tiling", { text }, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Tiling…`;
      if (m.type === "row") r = m.row;
    });
    const nw = r.words.length, n = r.scores.length, scores = r.scores.map(Number);
    // the text, one span a token-sequence, a ▲ where a passage of the sample began
    const began = new Set(r.starts.filter((x) => x > 0)), seqs = [];
    for (let j = 0; j * SEQ < nw; j++) {
      const e = document.createElement("span"), w0 = j * SEQ, w1 = Math.min(nw, w0 + SEQ);
      e.className = "tl-seq";
      let from = r.at[w0];
      for (let k = w0; k < w1; k++) if (began.has(k)) {
        e.append(r.text.slice(from, r.at[k]));
        const b = document.createElement("span"); b.className = "tl-began"; b.textContent = "▲"; b.title = "a passage began here";
        e.append(b); from = r.at[k];
      }
      e.append(r.text.slice(from, w1 < nw ? r.at[w1] : r.text.length));
      seqs.push(e);
    }
    strip.replaceChildren(...seqs);
    el.dataset.words = nw;
    if (!n) {
      status.textContent = `${num(nw)} words: fewer than two sequences of ${SEQ}, so there is no gap to score. A longer text has seams to find.`;
      return true;
    }
    // the page's own count: each score against its floor, then the depth stage under each cutoff
    const bad = checkScores(r.tokens, r.scores);
    const same = r.cuts.every((c) => { const m = depthStage(r.scores, c.id); return JSON.stringify([m.smoothed, m.depths, m.boundaries]) === JSON.stringify([c.smoothed, c.depths, c.boundaries]); });
    // and, for the sample, each cutoff's Pk and WindowDiff against the seams, counted again probe by probe
    const KEYS = ["probes", "pkPenalties", "windowDiffPenalties", "pk", "windowDiff"], keyed = (p) => KEYS.map((x) => p[x]).join(" ");
    const probed = r.cuts.filter((c) => c.probe).every((c) => keyed(c.probe) === keyed(probeCount(c.probe.units, c.probe.seams, c.boundaries, c.probe.k)));
    el.dataset.held = String(n - bad.length);
    el.dataset.same = String(!bad.length && same && probed);

    let at = null, upto = 0, done = false, gx = [];
    const cutoff = () => r.cuts.find((c) => c.id === ($(".tl-cut input:checked", el)?.value || CUTOFFS[0].id)) || r.cuts[0];
    const draw = () => { const c = cutoff(); gx = tiles(svg, { words: nw, w: SEQ, scale, scores, upto, smoothed: done ? c.smoothed.map(fx) : null, at, band: at === null ? null : blocks(nw, at), cuts: done ? c.boundaries : [], starts: r.starts }); };
    const mark = (g) => {
      for (const e of seqs) e.classList.remove("tl-l", "tl-r");
      if (g === null) return;
      const b = blocks(nw, g);
      for (let j = b.left[0] / SEQ; j < b.left[1] / SEQ; j++) seqs[j].classList.add("tl-l");
      for (let j = b.right[0] / SEQ; j < Math.ceil(b.right[1] / SEQ); j++) seqs[j].classList.add("tl-r");
    };
    // the text scrolled, inside its own box, to the gap's place
    const follow = (g) => { const e = seqs[g + 1]; if (e && (e.offsetTop < strip.scrollTop || e.offsetTop > strip.scrollTop + strip.clientHeight - 24)) strip.scrollTop = Math.max(0, e.offsetTop - strip.clientHeight / 2); };
    const cuts = () => {
      for (const m of strip.querySelectorAll(".tl-cut-mark")) m.remove();
      for (const g of cutoff().boundaries) { const m = document.createElement("span"); m.className = "tl-cut-mark"; m.title = `cut at gap ${g + 1}`; seqs[g + 1].prepend(m); }
    };
    const v = (x) => (fx(x) / scale).toFixed(3);
    const say = (g) => { const c = cutoff(); return `Gap ${g + 1}, after word ${num((g + 1) * SEQ)}: the blocks either side have a cosine of ${v(r.scores[g])} (${num(scores[g])} of ${num(scale)}), ${v(c.smoothed[g])} smoothed, in a valley ${v(c.depths[g])} deep${c.boundaries.includes(g) ? ": a cut" : ""}.`; };
    readout(svg, read, (x) => {
      if (!done) return "";
      if (x === null) { at = null; mark(null); draw(); return ""; }
      const g = gx.reduce((b, p, i) => (Math.abs(p - x) < Math.abs(gx[b] - x) ? i : b), 0);
      if (g !== at) { at = g; mark(g); follow(g); draw(); }
      return say(g);
    });
    const summary = () => {
      const c = cutoff(), name = CUTOFFS.find((k) => k.id === c.id).name.split(":")[0], after = c.boundaries.map((g) => num((g + 1) * SEQ));
      const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
      let out = c.boundaries.length ? `Under the ${name} cutoff the text is cut after words ${list(after)}: ${c.boundaries.length + 1} pieces.` : `Under the ${name} cutoff no valley is deep enough to cut: one piece.`;
      if (r.starts.length > 1) {
        const near = r.starts.slice(1).map((s0) => { const d = Math.min(...c.boundaries.map((g) => Math.abs((g + 1) * SEQ - s0))); return Number.isFinite(d) ? `${num(s0)} (${d ? `${d} words off` : "exactly"})` : `${num(s0)} (none near)`; });
        out += ` The passages begin at words ${list(near)}: a cut can fall only between sequences of ${SEQ} words.`;
      }
      const p = c.probe;
      if (p) out += ` Scored against those seams, the gaps nearest them (${list(p.seams.map((g) => num(g + 1)))} of ${num(p.units - 1)}), with a probe of ${p.k} sequences, half a mean passage: Pk ${p.pk}, ${p.pkPenalties} of ${p.probes} probes wrong on whether a seam falls between their ends, and WindowDiff ${p.windowDiff}, ${p.windowDiffPenalties} wrong on how many; 0 would be every probe right.`;
      out += ` ${el.dataset.same === "true" ? `This page counted all ${num(n)} scores against their floors, and smoothed, measured and cut them again three ways itself${p ? ", and counted every probe again" : ""}: the same.` : bad.length || !same ? `This page's own count DIFFERS: ${bad.length} scores do not hold.` : `This page's own count of the probes DIFFERS from fastwsp's.`}`;
      el.dataset.cuts = JSON.stringify(c.boundaries);
      if (p) Object.assign(el.dataset, { pk: p.pk, wd: p.windowDiff }); else { delete el.dataset.pk; delete el.dataset.wd; }
      read.dataset.rest = out; read.textContent = out;
      body.replaceChildren();
      for (let g = 0; g < n; g++) row(body, [`${g + 1}`, num((g + 1) * SEQ), v(r.scores[g]), v(c.smoothed[g]), v(c.depths[g]), c.boundaries.includes(g) ? "cut" : ""]);
    };
    // the gaps one by one, about three seconds in all whatever the text's length; at once where motion is reduced
    const per = matchMedia("(prefers-reduced-motion: reduce)").matches ? n : Math.max(1, Math.ceil(n / 90)), wait = Math.min(100, 3000 / Math.ceil(n / per));
    for (let g = 0; g < n; g += per) {
      at = Math.min(n - 1, g + per - 1); upto = at + 1;
      mark(at); follow(at); draw();
      status.textContent = `Gap ${num(at + 1)} of ${num(n)}, after word ${num((at + 1) * SEQ)}: the ${num(Math.min(at + 1, 6))} sequences before it against the ${num(Math.min(Math.ceil(nw / SEQ) - at - 1, 6))} after…`;
      if (per < n) await pause(wait);
    }
    at = null; done = true; mark(null); draw(); cuts(); summary();
    el._tl = { recut: () => { draw(); cuts(); summary(); } };
    status.textContent = `Done: ${num(nw)} words, ${num(r.terms)} terms, ${num(n)} gaps scored and cut three ways in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return el.dataset.same === "true";
  },

  // The bounds: a box grown from a point, the output yes bounded over it three ways at each size, revealed a size at a
  // time on the map and in the funnel; the page holds the three nested, exactly, and each exact bound to the network's
  // own output at its certificate's point
  async bounds(el) {
    const mapSvg = $(".bd-map", el), svg = $(".bd-funnel", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    const KINDS = [{ key: "interval", name: "intervals" }, { key: "linear", name: "linear" }, { key: "exact", name: "exact" }];
    const pause = (t) => new Promise((res) => setTimeout(res, t));
    // exact order on fractions written p/q
    const le = (a, b) => { const [p, q] = Q(a), [r, s] = Q(b); return p * s <= r * q; };
    const nested = (s) => le(s.interval[0], s.linear[0]) && le(s.linear[0], s.exact[0]) && le(s.exact[0], s.exact[1]) && le(s.exact[1], s.linear[1]) && le(s.linear[1], s.interval[1]);
    const attained = (s) => s.atHi === s.exact[1] && s.atLo === s.exact[0];
    // the box worked out here from its radius, the square of that radius about the centre cut at 0 and 15, and both
    // certificates' points inside it
    const framed = (s) => {
      if (!map) return false;
      const want = map.centre.map((c) => [Math.max(0, c - s.r), Math.min(15, c + s.r)]);
      const cut = map.centre.map((c) => [c - s.r < 0, c + s.r > 15]);
      const half = (v) => `${v * 2}/2`, eq = (a, b) => le(a, b) && le(b, a);
      const same = s.box.every(([a, b], i) => eq(a, half(want[i][0])) && eq(b, half(want[i][1])));
      const inside = (x) => x.every((v, i) => le(s.box[i][0], v) && le(v, s.box[i][1]));
      return same && JSON.stringify(s.cut) === JSON.stringify(cut) && inside(s.hiX) && inside(s.loX);
    };
    const sound = (s) => s.verified && attained(s) && nested(s) && framed(s);
    let map = null, all = [], shown = [], at = null, xs = [];
    body.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    const draw = () => {
      const s = at === null ? shown.at(-1) : shown[at];
      if (map) boxmap(mapSvg, { decisions: map.decisions, yes: map.classes.indexOf("yes"), centre: map.centre, box: s?.box, cut: s?.cut, hi: s?.hiX, lo: s?.loX });
      xs = funnel(svg, shown, { top: map ? map.top : 8, at: at === null ? null : shown[at].r, kinds: KINDS });
    };
    const pt = (x) => `(${x.join(", ")})`;
    // where the square's edge cut the box short, as "x₁ at 15 and x₂ at 0"
    const cuts = (s) => s.cut.flatMap(([lo, hi], i) => [lo && `x${"₁₂"[i]} at 0`, hi && `x${"₁₂"[i]} at 15`]).filter(Boolean);
    const say = (s) => `Radius ${s.r}: the box ${s.box.map(([a, b]) => `${a} to ${b}`).join(" by ")}${cuts(s).length ? `, cut short where the square ends (${cuts(s).join(" and ")})` : ""}, where yes lies in [${s.interval.join(", ")}] by intervals, [${s.linear.join(", ")}] by linear relaxation, and [${s.exact.join(", ")}] exactly, by branch and bound (${num(s.leaves)} leaves): the most at ${pt(s.hiX)}, the least at ${pt(s.loX)}.`;
    readout(svg, read, (x) => {
      if (!shown.length || el.classList.contains("running")) return "";
      if (x === null) { at = null; draw(); return ""; }
      const k = xs.reduce((b, p, i) => (Math.abs(p - x) < Math.abs(xs[b] - x) ? i : b), 0);
      if (k !== at) { at = k; draw(); }
      return say(shown[k]);
    });
    const end = await inWorker("bounds", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Bounding…`;
      if (m.type === "map") { map = m; draw(); }
      if (m.type === "step") all.push(m.step);
    });
    // a size at a time, about two seconds in all; at once where motion is reduced
    const slow = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const s of all) {
      shown.push(s); draw();
      status.textContent = `Radius ${s.r}: yes in [${s.interval.join(", ")}] by intervals, [${s.linear.join(", ")}] linear, [${s.exact.join(", ")}] exact…`;
      row(body, [String(s.r), s.box.map(([a, b]) => `${a}–${b}`).join(" × "), `[${s.interval.join(", ")}]`, `[${s.linear.join(", ")}]`, `[${s.exact.join(", ")}]`, num(s.leaves), sound(s) ? "all four" : "NO"]);
      if (slow) await pause(120);
    }
    const good = all.filter(sound).length;
    el.dataset.steps = all.length;
    el.dataset.checked = good;
    const w = (b) => { const [p, q] = Q(b[1]), [r, t] = Q(b[0]); return Number(p * t - r * q) / Number(q * t); };
    const last = all.at(-1), first = all[0], fall = all.find((s) => s.exact[0] !== first.exact[0]);
    const loose = all.find((s) => s.linear[0] !== s.exact[0] || s.linear[1] !== s.exact[1]);
    el.dataset.widths = JSON.stringify(KINDS.map((k) => w(last[k.key])));
    el.dataset.loose = loose ? loose.r : "";
    read.dataset.rest = `From the point (${map.centre.join(", ")}) to a box of radius ${last.r}, the range intervals give yes grew to ${w(last.interval)} wide, linear relaxation's to ${w(last.linear)}, and the exact range to ${w(last.exact)}${fall ? `; the least of yes first falls at radius ${fall.r}, from ${first.exact[0]} to ${fall.exact[0]}` : ""}${loose ? `; linear relaxation's range is the exact one until radius ${loose.r}, where it first grows wider` : ""}. ${good === all.length ? `At every one of the ${all.length} sizes both certificates were verified, the network gives each exact bound at its certificate's point, which lies in the box, and the three ranges nest, intervals round linear round exact, counted exactly on this page.` : `At ${all.length - good} of the ${all.length} sizes a check FAILED.`}`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${all.length} boxes, each bounded three ways, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return good === all.length;
  },

  // Grow and shrink: each step's network drawn with what it added or changed lit, a step at a time; the page runs every
  // network itself over the 256 points of the square in exact fractions, counts its parameters, and compares the last
  // network's text with the first's
  async grow(el) {
    const svg = $(".gr-net", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el), strip = $(".gr-steps", el);
    const steps = [];
    body.replaceChildren(); strip.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    const end = await inWorker("grow", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Growing…`;
      if (m.type === "step") steps.push(m.step);
    });
    const want = SQUARE.map((x) => exact(steps[0].layers, x));
    // the page's forward pass held to fastwsp's own outputs for the first network, at every point
    const agreed = want.filter((o, k) => o === steps[0].outputs[k]).length;
    el.dataset.forward = agreed;
    const count = (s) => s.layers.reduce((n, [W, b]) => n + W.length * W[0].length + b.length, 0);
    for (const s of steps) {
      s.names = layerNames(s);
      s.held = SQUARE.filter((x, k) => exact(s.layers, x) === want[k]).length;
      s.counted = count(s) === Number(s.params);
    }
    let at = 0, places = [];
    const show = (k) => {
      at = k;
      const s = steps[k], p = k ? steps[k - 1] : null;
      places = netmap(svg, { layers: s.layers, names: s.names, prev: p && p.layers, prevNames: p ? p.names : [] });
      for (const [i, b] of [...strip.children].entries()) b.setAttribute("aria-pressed", String(i === k));
    };
    const say = (s) => `${s.does}: ${num(Number(s.params))} parameters, ${s.same ? "the same outputs" : "OTHER OUTPUTS"} at every point of the square by fastwsp, and at ${s.held} of 256 by this page${s.back ? "; the first network again, weight for weight" : ""}.`;
    // a step at a time, about six seconds in all; at once where motion is reduced
    const slow = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [k, s] of steps.entries()) {
      const b = document.createElement("button");
      b.type = "button"; b.className = `gr-step gr-${s.kind}`;
      b.innerHTML = `<span class="gr-k"></span><b></b>`;
      b.firstChild.textContent = s.short; b.lastChild.textContent = num(Number(s.params));
      b.addEventListener("click", () => { show(k); read.textContent = say(s); });
      pointed(b, ".gr-step", () => { show(k); read.textContent = say(s); });
      strip.append(b);
      show(k);
      status.textContent = `${s.does}…`;
      row(body, [s.short, s.text.split("\n")[0].replace(/^arch /, ""), num(Number(s.params)), `${s.same ? "same" : "OTHER"}, ${s.held} of 256`, s.back ? "yes" : "no"]);
      if (slow && k < steps.length - 1) await new Promise((res) => setTimeout(res, 850));
    }
    readUnits(svg, read, el, () => ({ s: steps[at], places }));
    const good = agreed === 256 ? steps.filter((s) => s.same && s.held === 256 && s.counted).length : 0, last = steps.at(-1);
    const top = Math.max(...steps.map((s) => Number(s.params)));
    el.dataset.steps = steps.length;
    el.dataset.same = good;
    el.dataset.params = JSON.stringify(steps.map((s) => Number(s.params)));
    el.dataset.back = String(last.back && last.text === steps[0].text);
    read.dataset.rest = `Grown from ${steps[0].params} parameters to ${top} and shrunk back to ${last.params}. ${good === steps.length ? `At every one of the ${steps.length} steps the network gives the first one's outputs at all 256 points of the square, as fastwsp says and as this page's own exact forward pass counts, a pass that gives fastwsp's outputs for the first network at every point, and its parameters are the ones fastwsp counts` : `At ${steps.length - good} of the ${steps.length} steps a check FAILED`}. ${el.dataset.back === "true" ? "Shrinking gave back the very network it grew from, weight for weight and name for name: its text is the first one's to the character." : "Shrinking did NOT give back the network it grew from."}`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${steps.length} networks, each checked at 256 points, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return good === steps.length && el.dataset.back === "true";
  },

  // The symmetries: the network moved three times by hand, then copied at random and brought to its canonical form, a
  // step at a time on the map, what each step moved lit; the page runs every network over the 256 points of the square
  // in exact fractions and counts for itself the weights that moved from the first network's
  async sym(el) {
    const svg = $(".gr-net", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el), strip = $(".gr-steps", el);
    const steps = [];
    body.replaceChildren(); strip.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    const end = await inWorker("sym", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Moving…`;
      if (m.type === "step") steps.push(m.step);
    });
    const want = SQUARE.map((x) => exact(steps[0].layers, x));
    const agreed = want.filter((o, k) => o === steps[0].outputs[k]).length;
    el.dataset.forward = agreed;
    // the weights in the one order, layer by layer, W row by row and then b, each in lowest terms
    const flat = (layers) => layers.flatMap(([W, b]) => [...W.flat(), ...b]).map((t) => lowest(Q(t)).join("/"));
    const start = flat(steps[0].layers);
    for (const s of steps) {
      s.names = layerNames(s);
      s.held = SQUARE.filter((x, k) => exact(s.layers, x) === want[k]).length;
      const w = flat(s.layers);
      s.counted = w.length === start.length ? w.filter((v, i) => v !== start[i]).length : -1;
      s.moved = Number(s.moved);
    }
    // the copy is made from the start, so its step is lit against the start's network
    const before = (k) => (steps[k].kind === "copy" ? steps[0] : k ? steps[k - 1] : null);
    let at = 0, places = [];
    const show = (k) => {
      at = k;
      const s = steps[k], p = before(k);
      places = netmap(svg, { layers: s.layers, names: s.names, prev: p && p.layers, prevNames: p ? p.names : [] });
      for (const [i, b] of [...strip.children].entries()) b.setAttribute("aria-pressed", String(i === k));
    };
    const say = (s) => `${s.does}: ${s.moved} of its ${s.weights} weights other than the start's, ${s.same ? "the same outputs" : "OTHER OUTPUTS"} at every point of the square by fastwsp, and at ${s.held} of 256 by this page; ${s.canon ? "the start's canonical form" : "ANOTHER canonical form"}${s.back ? ", and the start itself, weight for weight" : ""}.`;
    const slow = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [k, s] of steps.entries()) {
      const b = document.createElement("button");
      b.type = "button"; b.className = `gr-step gr-${s.kind}`;
      b.innerHTML = `<span class="gr-k"></span><b></b>`;
      b.firstChild.textContent = s.short; b.lastChild.textContent = `${s.moved} of ${s.weights}`;
      b.addEventListener("click", () => { show(k); read.textContent = say(s); });
      pointed(b, ".gr-step", () => { show(k); read.textContent = say(s); });
      strip.append(b);
      show(k);
      status.textContent = `${s.does}…`;
      row(body, [s.short, `${s.moved} of ${s.weights}${s.counted === s.moved ? "" : `, the page counts ${s.counted}`}`, `${s.same ? "same" : "OTHER"}, ${s.held} of 256`, s.canon ? "the start's" : "OTHER"]);
      if (slow && k < steps.length - 1) await new Promise((res) => setTimeout(res, 850));
    }
    readUnits(svg, read, el, () => ({ s: steps[at], places }));
    const good = agreed === 256 ? steps.filter((s) => s.same && s.held === 256 && s.canon && s.counted === s.moved).length : 0;
    const last = steps.at(-1), copy = steps.find((s) => s.kind === "copy"), byHand = steps.filter((s) => s.kind === "move").at(-1);
    const form = last.text === steps[0].form;
    el.dataset.steps = steps.length;
    el.dataset.same = good;
    el.dataset.moved = JSON.stringify(steps.map((s) => s.moved));
    el.dataset.form = String(form);
    read.dataset.rest = `Three moves by hand left ${byHand.moved} of the ${byHand.weights} weights other than the start's, and the copy made at random ${copy.moved}. ${good === steps.length ? `At every one of the ${steps.length} steps the network gives the start's outputs at all 256 points of the square, as fastwsp says and as this page's own exact forward pass counts, a pass that gives fastwsp's outputs for the start at every point, and it has the start's canonical form; the weights that moved are the ones this page counts` : `At ${steps.length - good} of the ${steps.length} steps a check FAILED`}. ${form ? "The copy's canonical form is the start's, to the character: one network stands for every network its symmetries reach." : "The copy's canonical form is NOT the start's."}`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${steps.length} networks, each checked at 256 points, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return good === steps.length && form;
  },

  // A rule list of the reader's own (src/notebook/rules.js): read on the page, compiled by fastwsp both ways in a Worker,
  // and both networks held to the list at all 256 points of the square, the list decided by the page itself
  async rules(el) {
    const map = $(".rl-map", el), svg = $(".gr-net", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el);
    body.replaceChildren(); read.textContent = ""; delete read.dataset.rest;
    // a list that does not read is refused here, its line named, before any Worker starts
    const list = parse($(".rl-text", el).value);
    const rows = [];
    const end = await inWorker("rules", { list: { rules: list.rules, def: list.def } }, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Compiling…`;
      if (m.type === "row") rows.push(m.row);
    });
    const own = POINTS.map((x) => answer(list, x));
    for (const r of rows) r.agree = r.decisions.filter((d, k) => d === own[k]).length;
    const [w, l] = rows;
    const cells = actmap(map, { decisions: w.decisions, own, n: TOP });
    netmap(svg, { layers: w.layers, names: w.layers.map((_, k) => `L${k + 1}`) });
    for (const r of rows) row(body, [r.layout, r.text.split("\n")[0].replace(/^arch /, ""), num(Number(r.params)), `${r.agree} of 256`]);
    // a point read by pointer, or by the arrow keys once the map has focus: the rule that answers there, and what both
    // networks decide
    const at = (k) => {
      const p = POINTS[k], i = which(list, p);
      return `x₁ = ${p[0]}, x₂ = ${p[1]}: ${i < 0 ? `no rule holds, so the default answers ${list.def}` : `rule ${i + 1}, ${list.texts[i]}, answers ${own[k]}`}; the weighted network decides ${w.decisions[k]} and the layered one ${l.decisions[k]}.`;
    };
    readout(map, read, (x, y) => {
      if (x === null || el.classList.contains("running")) { cells.mark(-1); return ""; }
      const k = cells.at(x, y);
      cells.mark(k);
      return k < 0 ? "" : at(k);
    });
    let cur = -1;
    map.tabIndex = 0;
    map.onkeydown = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d || el.classList.contains("running")) return;
      e.preventDefault();
      const a = cur < 0 ? 0 : Math.min(TOP, Math.max(0, (cur % (TOP + 1)) + d[0])), b = cur < 0 ? 0 : Math.min(TOP, Math.max(0, Math.floor(cur / (TOP + 1)) + d[1]));
      cur = b * (TOP + 1) + a;
      cells.mark(cur);
      read.textContent = at(cur);
    };
    map.onblur = () => { cells.mark(-1); read.textContent = read.dataset.rest || ""; };
    const both = rows.every((r) => r.agree === 256);
    el.dataset.agree = JSON.stringify(rows.map((r) => r.agree));
    el.dataset.params = JSON.stringify(rows.map((r) => Number(r.params)));
    read.dataset.rest = `${list.rules.length} rule${list.rules.length === 1 ? "" : "s"} and a default, compiled two ways: weighted, ${num(Number(w.params))} parameters, and layered, ${num(Number(l.params))}. ${both ? "Both networks decide as the list does at every one of the 256 points, counted on this page against the list itself." : `A network does NOT decide as the list does: the weighted one agrees at ${w.agree} points and the layered one at ${l.agree}.`} Point at the map for the rule that answers at a point.`;
    read.textContent = read.dataset.rest;
    status.textContent = `Done: two networks, 512 decisions, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return both;
  },

  // The repair run (src/notebook/repair.js): five faults planted in D5's network and nine ways to mend each, all run at
  // once; the fault picked shown a way at a time on the map of the 512 situations and in the bars, and the page counting
  // everything again: the rules, each network's decisions by its own exact forward pass, each held-out score and each
  // recovery
  async repair(el) {
    const map = $(".rp-map", el), chart = $(".rp-bars", el), read = $(".live-read", el), status = $(".live-status", el), body = $("tbody", el), strip = $(".gr-steps", el), picker = $(".rp-fault", el);
    body.replaceChildren(); strip.replaceChildren(); read.textContent = ""; delete read.dataset.rest; el._rp = null;
    let setup = null;
    const steps = [];
    const end = await inWorker("repair", {}, (m) => {
      if (m.type === "ready") status.textContent = `fastwsp ${m.version} loaded in a Worker in ${ms(m.loadMs)}. Planting five faults and mending each nine ways…`;
      if (m.type === "setup") setup = m;
      if (m.type === "step") { steps.push(m.step); status.textContent = `${steps.length} of ${FAULTS.length * (WAYS.length + 1)} networks…`; }
    });
    // the page's own count: the rules at every situation, every network decided by its own exact forward pass (each
    // network once), each held-out score on the host's 130 points and each recovery
    const own = VAN.map(rule), A = setup.classes, n = setup.report.length;
    const table = own.every((v, k) => v === setup.table[k]);
    const memo = new Map(), held = (d) => frac(setup.report.filter((k) => d[k] === own[k]).length, n);
    for (const s of steps) {
      if (!memo.has(s.text)) memo.set(s.text, VAN.map((x) => decideExactly(s.layers, x)));
      const d = memo.get(s.text);
      s.held = held(d);
      s.same = d.every((v, k) => v === s.decisions[k]);
      s.counted = d.filter((v, k) => v === own[k]).length;
      if (s.way !== "fault") {
        const f = steps.find((x) => x.fault === s.fault && x.way === "fault");
        s.heldOk = s.held === s.reported && f.held === s.start;
        s.recOk = recovery(s.start, s.reported, s.ceiling) === s.recovery;
      }
      s.ok = s.same && s.counted === s.right && s.heldOk !== false && s.recOk !== false;
    }
    const checked = steps.filter((s) => s.ok).length, good = table && checked === steps.length;
    const wayOf = (s) => WAYS.find((w) => w.id === s.way), faultOf = (id) => FAULTS.find((f) => f.id === id);
    const of = (id) => steps.filter((s) => s.fault === id);
    const label = (s) => (s.way === "fault" ? "the fault" : wayOf(s).short);
    const weights = (e) => `${num(e.length)} weight${e.length === 1 ? "" : "s"}`;
    const changed = (s) => (s.way !== "fault" && wayOf(s).reads === "rules" ? (s.move ? s.move.join("; ") : "not mended") : !s.edit.length ? "nothing" : s.edit.length <= 2 ? s.edit.join("; ") : weights(s.edit));
    const say = (s) => {
      if (s.way === "fault") return `${cap(faultOf(s.fault).name)}: ${s.edit.join("; ")}. ${s.invisible ? "The same numbers in other places, so nothing that reads a layer's weights without their places can see it" : "Numbers changed, so the fault can be seen"}. It decides as the rules do at ${s.right} of the 512 situations, and at ${s.held} of the host's held-out points.`;
      const w = wayOf(s), tail = `It decides as the rules do at ${s.right} of 512, as fastwsp decides and as this page counts; held out, ${s.start} before and ${s.reported} after, a recovery of ${s.recovery ?? "none"}.`;
      if (w.reads === "rules") return s.move ? `${w.does}. It made: ${s.move.join("; ")}. ${tail}` : `${w.does}. Nothing it tried agrees everywhere, so the network is left as it was. ${tail}`;
      return `${w.does}. ${s.edit.length ? `It changed ${s.edit.length <= 2 ? s.edit.join("; ") : weights(s.edit)}` : "It changed nothing"}${s.calls ? `, with ${s.calls} calls to the host` : ""}. ${tail}`;
    };
    let fault = picker.querySelector("input:checked")?.value || FAULTS[0].id, at = 0, cells = null;
    const show = (k, upto = WAYS.length) => {
      at = k;
      const list = of(fault), s = list[k];
      cells = vanmap(map, { decisions: s.decisions, own });
      for (const [i, b] of [...strip.children].entries()) b.setAttribute("aria-pressed", String(i === k));
      const bar = (x) => ({ label: label(x), value: x.right });
      bars(chart, [
        { name: "Reading the rules", note: "right of 512", bars: list.slice(0, Math.min(upto, 3) + 1).map(bar) },
        ...(upto > 3 ? [{ name: "The host's arms", bars: list.slice(4, upto + 1).map(bar) }] : []),
      ], { digits: 0, label: 104 });
    };
    const sum = () => {
      const list = of(fault), f = list[0], F = faultOf(fault);
      const mended = list.filter((s) => s.way !== "fault" && wayOf(s).reads === "rules" && s.right === 512).map(label);
      const by = (id) => list.find((s) => s.way === id);
      return `${cap(F.name)}, ${f.invisible ? "invisible" : "visible"}: it decides as the rules do at ${f.right} of 512. ${mended.length ? `Mended everywhere ${mended.join(" and ")}` : "No way that reads the rules mends it"}; of the host's arms, random search reaches ${by("search").right} with ${BUDGET} calls and the network trained on ${LABELS} labels ${by("trained").right}. ${good ? `This page counted it all again: the rules at every situation, each of the ${steps.length} networks' 512 decisions by its own exact forward pass, every held-out score and every recovery, and all of it is fastwsp's` : `A check FAILED: ${steps.length - checked} of ${steps.length} networks${table ? "" : ", and the table is not the rules"}`}. Point at the map for a situation; pick another fault above.`;
    };
    const fill = () => {
      body.replaceChildren();
      for (const s of of(fault)) row(body, [label(s), changed(s), `${s.right}`, s.way === "fault" ? s.held : `${s.start} → ${s.reported}`, s.way === "fault" ? "" : s.recovery ?? "none", s.way === "fault" ? "" : String(s.calls)]);
    };
    const build = () => {
      strip.replaceChildren();
      for (const [k, s] of of(fault).entries()) {
        const b = document.createElement("button");
        b.type = "button"; b.className = `gr-step rp-${s.way === "fault" ? "fault" : wayOf(s).reads}`;
        b.innerHTML = `<span class="gr-k"></span><b></b>`;
        b.firstChild.textContent = label(s); b.lastChild.textContent = String(s.right);
        b.addEventListener("click", () => { show(k); read.textContent = say(s); });
        pointed(b, ".gr-step", () => { show(k); read.textContent = say(s); });
        strip.append(b);
      }
    };
    // a situation read by pointer, or by the keys once the map has focus: the rule that answers there, and what the
    // network shown decides
    const there = (k) => {
      const x = VAN[k], s = of(fault)[at], d = s.decisions[k];
      return `Fuel ${x[0]}, load ${x[1]}, distance ${x[2]}: the rules say ${A[own[k]]} (${VAN_RULES[ruleOf(x)]}); ${label(s)} decides ${A[d]}${d === own[k] ? "" : ", NOT the rules' answer"}.`;
    };
    readout(map, read, (x, y) => {
      if (x === null || el.classList.contains("running") || !cells) { cells?.mark(-1); return ""; }
      const k = cells.at(x, y);
      cells.mark(k);
      return k < 0 ? "" : there(k);
    });
    let cur = -1;
    map.tabIndex = 0;
    map.onkeydown = (e) => {
      const d = { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 0, 1], ArrowDown: [0, 0, -1], PageUp: [0, 1, 0], PageDown: [0, -1, 0] }[e.key];
      if (!d || el.classList.contains("running") || !cells) return;
      e.preventDefault();
      const x = cur < 0 ? [0, 0, 0] : VAN[cur].map((v, i) => Math.min(7, Math.max(0, v + d[i])));
      cur = (x[0] * 8 + x[1]) * 8 + x[2];
      cells.mark(cur);
      read.textContent = there(cur);
    };
    map.onblur = () => { cells?.mark(-1); read.textContent = read.dataset.rest || ""; };
    // another fault picked: shown at once, the fault first
    el._rp = { pick: (id) => { fault = id; build(); show(0); fill(); read.dataset.rest = sum(); read.textContent = read.dataset.rest; } };
    // the fault picked, a way at a time, about five seconds in all; at once where motion is reduced
    build(); fill();
    const slow = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let k = 0; k <= WAYS.length; k++) {
      show(k, k);
      read.textContent = say(of(fault)[k]);
      if (slow && k < WAYS.length) await new Promise((res) => setTimeout(res, 520));
    }
    show(0);
    el.dataset.steps = steps.length;
    el.dataset.checked = String(table ? checked : 0);
    el.dataset.right = JSON.stringify(steps.map((s) => s.right));
    el.dataset.recovery = JSON.stringify(steps.map((s) => s.recovery ?? null));
    read.dataset.rest = sum();
    read.textContent = read.dataset.rest;
    status.textContent = `Done: ${FAULTS.length} faults, ${steps.length} networks, ${num(steps.length * VAN.length)} decisions, in ${ms(end.t)}: ${split(end.spent, end.t)}.`;
    return good;
  },
};

// any run on the page: the notebook's five, or the one or two on an algorithm's page
const sec = document.querySelector(".live-run") ? document : null;
if (sec) {
  const go = async (name, btn, opts) => {
    const el = document.getElementById(`run-${name}`);
    for (const b of sec.querySelectorAll(".live-go, .tl-go, #live-all")) b.disabled = true;
    el.classList.add("running");
    try {
      const ok = await RUNS[name](el, opts);
      el.dataset.done = ok ? "ok" : "bad";
    } catch (e) {
      $(".live-status", el).textContent = `Stopped: ${e.message}`;
      el.dataset.done = "error";
    } finally {
      el.classList.remove("running");
      for (const b of sec.querySelectorAll(".live-go, .tl-go, #live-all")) b.disabled = false;
      btn?.focus();
    }
  };
  for (const b of sec.querySelectorAll(".live-go")) b.addEventListener("click", () => go(b.dataset.run, b));
  // TextTiling's own text, and its cutoff switched after a run without running again
  for (const b of sec.querySelectorAll(".tl-go")) b.addEventListener("click", () => go("tiling", b, { own: true }));
  for (const f of sec.querySelectorAll(".tl-cut")) f.addEventListener("change", () => f.closest(".live-run")._tl?.recut());
  // the repair run's fault switched after a run without running again
  for (const f of sec.querySelectorAll(".rp-fault")) f.addEventListener("change", (e) => f.closest(".live-run")._rp?.pick(e.target.value));
  document.getElementById("live-all")?.addEventListener("click", async (e) => { for (const name of ["forward", "stream", "tables", "int8", "lp", "perm", "tiling", "bounds", "grow", "sym", "rules", "repair"]) await go(name); e.target.focus(); });
  // a run set to start by itself (the home page's) starts the first time half of its chart is in view, unless it has run;
  // one that comes into view while another runs waits its turn
  let turn = Promise.resolve();
  const auto = new IntersectionObserver((seen) => {
    for (const e of seen) if (e.isIntersecting) {
      auto.unobserve(e.target);
      const run = e.target.closest(".live-run");
      turn = turn.then(async () => {
        while (sec.querySelector(".live-run.running")) await new Promise((res) => setTimeout(res, 200));
        if (!run.dataset.done) await go(run.id.replace(/^run-/, ""));
      });
    }
  }, { threshold: 0.5 });
  for (const el of sec.querySelectorAll("[data-autorun] .live-run .live-chart")) auto.observe(el);
  // on an algorithm's page, that algorithm ringed in each run's map of how it stacks
  const here = document.querySelector("article.algo")?.dataset.code;
  if (here) for (const n of document.querySelectorAll(`.live-run .sm-node[data-code="${here}"]`)) n.classList.add("here");
  // the charts' empty frames, sized to their places, until a run fills them
  for (const svg of sec.querySelectorAll(".live-line")) line(svg, [], { xName: svg.dataset.x, yName: svg.dataset.y, xMax: +svg.dataset.xmax });
}
