// What lights up, the playground's first play, on its page (/play/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the text with each term lit by the share of a walk's time it holds,
// from the word picked; the walk's first steps as they spread, then where it settles, its top k proved in order
// (lights.js counts it, in the frame's Worker).
import { frame, $, el, svg, num, pct, list, calm } from "./frame.js";
import { D, DEFAULTS, WINDOWS, KS } from "./lights.js";
import { SHOWN } from "./words.js";
import { ticks } from "../notebook/chart.js";

const BUILT_IN_SEED = "moon";
const DRAWN = SHOWN.sentences, WORDS = SHOWN.words, FRAME_MS = 70;   // sentences and words drawn, a step's time on the screen
const ui = {
  window: $("pg-window"), d: $("pg-d"), dOut: $("pg-d-out"), k: $("pg-k"), list: $("pg-list"), seed: $("pg-seed"), replay: $("pg-replay"), t: $("pg-t"), tOut: $("pg-t-out"),
  view: { text: $("pg-view-text"), steps: $("pg-view-steps"), table: $("pg-view-table") }, chart: $("pg-chart"), rows: $("pg-rows"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "lights",
  walking: "Walking…",
  listNote: "A number in a ring is a term's place around the word picked.",
  ask: () => ({ seed: S.seed, window: S.window, d: S.d, k: S.k }),
  onStart: () => clearTimeout(S.timer),
  // a word of another text is not this text's: the play starts from the text's commonest term, or from the word built in
  onText: () => { S.seed = S.name ? null : BUILT_IN_SEED; },
  onWords: (fresh) => { if (fresh) { S.chart = null; S.hot = -1; ui.rows.replaceChildren(); ui.chart.replaceChildren(); ui.read.textContent = ""; drawText(); } },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (view === "steps" && S.r) drawChart(); if (S.r) toAddress(); },
  wordMark: (t) => { const place = S.r && t !== S.r.seed && S.place.get(t); return { pressed: !!S.r && t === S.r.seed, ring: place ? String(place.at) : null }; },
  onList: () => { if (S.r) for (const b of ui.list.querySelectorAll(".pg-word")) b.style.setProperty("--lit", lit(valuesAt(S.at)[+b.dataset.t]).toFixed(3)); },
  pick,
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, drawList, begin } = frame(play);
Object.assign(S, {
  seed: BUILT_IN_SEED, window: DEFAULTS.window, d: DEFAULTS.d, k: DEFAULTS.k,   // what is asked for
  spans: [], lit: [], top: 1, place: new Map(),                                 // what is on the screen
  at: 0, timer: 0, hot: -1, chart: null,
});
let asked = "text";                                                             // the view the address asks for

// ---------------------------------------------------------------- the address: a play on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (q.get("seed")) S.seed = q.get("seed").slice(0, 60);
  if (WINDOWS.includes(+q.get("within"))) S.window = +q.get("within");
  if (D.includes(q.get("d"))) S.d = q.get("d");
  if (KS.includes(+q.get("k"))) S.k = +q.get("k");
  if (["text", "steps", "table"].includes(q.get("view"))) asked = q.get("view");
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  // a word of a visitor's own text stays out of the address
  set("seed", S.name ? BUILT_IN_SEED : S.r ? S.W.shown[S.r.seed] : S.seed, BUILT_IN_SEED);
  set("within", String(S.window), String(DEFAULTS.window));
  set("d", S.d, DEFAULTS.d);
  set("k", String(S.k), String(DEFAULTS.k));
  set("view", S.view, "text");
  history.replaceState(null, "", u);
}

// ---------------------------------------------------------------- a run done
// the play came back: everything is drawn from it and the steps are played (the frame asks for the second count)
function done() {
  const { W, r } = S;
  S.seed = W.shown[r.seed];
  S.place = new Map();
  let place = 1;
  for (const g of r.groups) { for (const v of g) S.place.set(v, { at: place, tie: g.length > 1 ? g : null }); place += g.length; }
  // the light's scale: the brightest term but the seed, where the walk settles, is full
  S.top = Math.max(1e-12, ...Array.from(r.estimates, (v, t) => (t === r.seed ? 0 : v)));
  ui.seed.textContent = S.seed;
  ui.t.max = r.ts.length; ui.t.disabled = false; ui.replay.disabled = false;
  for (const [t, spans] of S.spans.entries()) for (const sp of spans) { sp.classList.toggle("seed", t === r.seed); sp.classList.toggle("top", S.place.has(t) && t !== r.seed); }
  drawList(); drawTable(); drawAnswer();
  S.chart = null;
  if (S.view === "steps") drawChart();
  toAddress();
  steps(calm ? r.ts.length : 0);
}

// ---------------------------------------------------------------- the steps in time
// position f: the walk after the f-th of the steps drawn; one past the last, where it settles
const valuesAt = (f) => (f >= S.r.ts.length ? S.r.estimates : S.r.frames[f]);
function show(f) {
  S.at = f;
  ui.t.value = f;
  const r = S.r, settled = f >= r.ts.length;
  ui.tOut.textContent = settled ? `settled, after ${r.steps}` : `${r.ts[f]} of ${r.ts[r.ts.length - 1]}`;
  light(valuesAt(f));
  markChart();
  if (S.hot >= 0) readout(S.hot);
}
function steps(from = 0) {
  clearTimeout(S.timer);
  const last = S.r.ts.length;
  const tick = (f) => { show(f); if (f < last) S.timer = setTimeout(() => tick(f + 1), FRAME_MS); };
  tick(Math.min(from, last));
}

// ---------------------------------------------------------------- the text, lit
// a term's light from its share: full at the brightest but the seed, falling off faster than the share does not (a
// term at a tenth of the brightest still shows, at about a quarter), and none under a 250th of it
const lit = (v) => { const f = v / S.top; return f < 0.004 ? 0 : Math.min(1, f ** 0.6); };
function drawText() {
  const W = S.W, kept = document.createDocumentFragment();
  S.spans = W.terms.map(() => []); S.lit = new Float32Array(W.terms.length);
  // drawn: the text's first sentences, up to DRAWN of them and to the sentence that passes WORDS words; a sentence
  // longer than that alone (a text with no full stop in it) is drawn as far as its WORDS-th word
  let s = 0, words = 0;
  for (const n of W.paragraphs) {
    const p = el("p");
    for (let i = 0; i < n; i++, s++) {
      if (s >= DRAWN || words >= WORDS) continue;
      const text = W.sentences[s], end = Math.min(W.first[s + 1], W.first[s] + WORDS);
      let from = 0;
      for (let w = W.first[s]; w < end; w++) {
        const t = W.term[w], a = W.at[w];
        if (t < 0 || a < 0) continue;
        if (a > from) p.append(text.slice(from, a));
        const span = el("span", "pw", text.slice(a, a + W.len[w]));
        span.dataset.t = t;
        S.spans[t].push(span);
        p.append(span);
        from = a + W.len[w];
      }
      words += end - W.first[s];
      if (end < W.first[s + 1]) p.append(W.at[end] > from ? text.slice(from, W.at[end]) : "", "… ");
      else p.append(`${text.slice(from)} `);
    }
    if (p.childNodes.length) kept.append(p);
  }
  if (words < W.term.length) kept.append(el("p", "pg-more", `The first ${num(words)} of the text's ${num(W.term.length)} words are drawn; the play counts them all.`));
  ui.view.text.replaceChildren(kept);
  ui.view.text.scrollTop = 0;
}
function light(values) {
  for (let t = 0; t < S.spans.length; t++) {
    const v = lit(values[t]);
    if (v === S.lit[t]) continue;
    S.lit[t] = v;
    for (const sp of S.spans[t]) sp.style.setProperty("--lit", v.toFixed(3));
  }
  for (const b of ui.list.querySelectorAll(".pg-word")) b.style.setProperty("--lit", lit(values[+b.dataset.t]).toFixed(3));
}

// ---------------------------------------------------------------- the table: where the walk settles
function drawTable() {
  const { W, r } = S;
  const rows = [];
  let place = 1;
  for (const g of r.groups) {
    g.forEach((v, i) => {
      const tr = el("tr", v === r.seed ? "seed" : "");
      tr.dataset.t = v;
      const where = g.length > 1 ? `${place}–${place + g.length - 1}, a tie` : String(place);
      if (i === 0) { const td = el("td", "pg-at", where); if (g.length > 1) td.rowSpan = g.length; tr.append(td); }
      const term = el("td"), b = el("button", "pg-pick", W.shown[v]);
      b.type = "button"; b.dataset.t = v;
      const joined = `${r.links[v]} term${r.links[v] === 1 ? "" : "s"}`;
      // on a narrow screen the last two columns are not shown, and what they say stands under the term
      term.append(b, el("small", "", v === r.seed ? " the word picked" : W.terms[v] === W.shown[v] ? "" : ` stem ${W.terms[v]}`), el("small", "pg-facts", `×${W.count[v]} in the text, joined to ${joined}`));
      const share = el("td", "n pg-share", pct(r.estimates[v]));
      share.style.setProperty("--w", `${Math.min(100, (100 * r.estimates[v]) / Math.max(r.estimates[r.seed], S.top)).toFixed(1)}%`);
      tr.append(term, share, el("td", "n pg-wide", `×${W.count[v]}`), el("td", "n pg-wide", joined));
      rows.push(tr);
    });
    place += g.length;
  }
  ui.rows.replaceChildren(...rows);
}

// ---------------------------------------------------------------- the steps: each top term's share after each step
function drawChart() {
  const { W, r } = S, cs = getComputedStyle(ui.view.steps);
  // drawn at the size of its place, so its words are the page's size on a phone as on a laptop
  const width = Math.max(200, Math.floor(ui.view.steps.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
  const height = Math.max(250, Math.min(440, Math.floor(width * 0.56)));
  const named = r.groups.flat().filter((v) => v !== r.seed), F = r.ts.length, last = r.ts[F - 1];
  const narrow = width < 520, most = width < 300 ? 8 : narrow ? 10 : 16;   // a name's most letters, the rest cut
  const longest = Math.max(4, ...named.slice(0, 10).map((v) => Math.min(most, W.shown[v].length)));
  const m = { l: 46, r: 16 + Math.ceil(longest * 7.4), t: 14, b: 40 };
  const pw = width - m.l - m.r, ph = height - m.t - m.b;
  const yMax = Math.max(1e-9, ...named.flatMap((v) => [r.estimates[v], ...r.frames.map((f) => f[v])]));
  const yt = ticks(yMax, 4), top = yt[yt.length - 1];
  const x = (step) => m.l + (pw * step) / last, y = (v) => m.t + ph - (ph * v) / top;
  const g = [];
  for (const v of yt) g.push(svg("line", { class: "ch-grid", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, pct(v).replace(/\.0+%$/, "%")));
  for (const step of [0, 8, 16, 24, 32].filter((s) => s <= last)) g.push(svg("text", { class: "ch-tick", x: x(step), y: m.t + ph + 16, "text-anchor": "middle" }, String(step)));
  g.push(svg("line", { class: "ch-axis", x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }), svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 6, "text-anchor": "middle" }, "steps of the walk"));
  // a line a term, each point of it kept, so a step draws it that far
  const lines = new Map(named.map((v) => [v, { path: svg("path", { class: "pg-line" }), points: r.frames.map((f, i) => `${x(r.ts[i]).toFixed(1)} ${y(f[v]).toFixed(1)}`) }]));
  for (const l of lines.values()) g.push(l.path);
  // where the pointer or the slider stands
  const cross = svg("line", { class: "ch-cross", y1: m.t, y2: m.t + ph }), dot = svg("circle", { class: "ch-dot", r: 4.5 });
  g.push(cross, dot);
  // each line's name at its right end, moved apart where two would stand on each other; past ten, the rest unnamed
  const labels = named.slice(0, 10).map((v) => ({ v, y: y(r.frames[F - 1][v]) + 4 })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 14);
  for (let i = labels.length - 1, floor = m.t + ph + 4; i >= 0; i--) { labels[i].y = Math.min(labels[i].y, floor); floor = labels[i].y - 14; }
  for (const l of labels) {
    l.text = svg("text", { class: "pg-lab", x: m.l + pw + 8, y: l.y }, W.shown[l.v].length > most ? `${W.shown[l.v].slice(0, most - 1)}…` : W.shown[l.v]);
    l.text.dataset.t = l.v;
    g.push(l.text);
  }
  ui.chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.chart.setAttribute("width", width); ui.chart.setAttribute("height", height);
  ui.chart.replaceChildren(...g);
  S.chart = { x0: m.l, pw, last, named, x, y, lines, cross, dot, labels };
  markChart();
}
// The step the chart stands at and the one line told apart, set on what is drawn: nothing is made again, so the name
// under a pointer is still the one there when the pointer's button comes up.
function markChart() {
  const c = S.chart, r = S.r;
  if (!c || !r || S.view !== "steps") return;
  // the one line told apart: the term under the pointer where it is among them, or the first
  const on = c.named.includes(S.hot) ? S.hot : c.named[0];
  const upto = Math.min(S.at, r.ts.length - 1);
  for (const [v, l] of c.lines) {
    l.path.setAttribute("d", `M${l.points.slice(0, upto + 1).join("L")}`);
    l.path.classList.toggle("on", v === on);
  }
  // it is drawn over the others
  if (on !== undefined && c.lines.get(on).path.nextSibling !== c.cross) c.cross.before(c.lines.get(on).path);
  c.cross.setAttribute("x1", c.x(r.ts[upto])); c.cross.setAttribute("x2", c.x(r.ts[upto]));
  c.dot.toggleAttribute("hidden", on === undefined);
  if (on !== undefined) { c.dot.setAttribute("cx", c.x(r.ts[upto])); c.dot.setAttribute("cy", c.y(r.frames[upto][on])); }
  for (const l of c.labels) l.text.classList.toggle("on", l.v === on);
}
// the pointer over the chart: the step under it, and the line nearest it there
function overChart(e) {
  if (!S.r || !S.chart) return;
  const box = ui.chart.getBoundingClientRect(), c = S.chart, r = S.r;
  const px = ((e.clientX - box.left) * ui.chart.viewBox.baseVal.width) / box.width, py = ((e.clientY - box.top) * ui.chart.viewBox.baseVal.height) / box.height;
  const label = e.target.closest?.(".pg-lab");
  const step = Math.max(0, Math.min(c.last, ((px - c.x0) * c.last) / c.pw));
  const f = label ? S.at : r.ts.reduce((best, t, i) => (Math.abs(t - step) < Math.abs(r.ts[best] - step) ? i : best), 0);
  const near = label ? +label.dataset.t : c.named.reduce((best, v) => (Math.abs(c.y(r.frames[Math.min(f, r.ts.length - 1)][v]) - py) < Math.abs(c.y(r.frames[Math.min(f, r.ts.length - 1)][best]) - py) ? v : best), c.named[0]);
  clearTimeout(S.timer);
  S.hot = near ?? -1;
  show(f);
  if (S.hot >= 0) readout(S.hot);
}

// ---------------------------------------------------------------- a term read out, and the answer
function readout(t) {
  const { W, r } = S;
  if (t < 0 || !r) { ui.read.textContent = ""; return; }
  const settled = S.at >= r.ts.length, v = valuesAt(S.at)[t], place = S.place.get(t);
  const near = r.near[t]?.map(([u, c]) => `${W.shown[u]}${c > 1 ? ` ×${c}` : ""}`);
  ui.read.replaceChildren(
    el("b", "", W.shown[t]), ` holds ${pct(v)} of the walk ${settled ? "where it settles" : `after step ${r.ts[S.at]}`}`,
    t === r.seed ? ", as the word picked" : place ? `, place ${place.tie ? `${place.at} to ${place.at + place.tie.length - 1}, in a tie` : place.at} of the top ${r.k}` : "",
    `. Written ${W.count[t]} time${W.count[t] === 1 ? "" : "s"}, joined to ${r.links[t]} term${r.links[t] === 1 ? "" : "s"}${near?.length ? `, most to ${list(near.slice(0, 4))}` : ""}.`,
  );
}
function hot(t) {
  if (t === S.hot) return;
  for (const sp of S.spans[S.hot] || []) sp.classList.remove("hot");
  S.hot = t;
  for (const sp of S.spans[t] || []) sp.classList.add("hot");
  for (const tr of ui.rows.children) tr.classList.toggle("hot", +tr.dataset.t === t);
  readout(t);
  markChart();
}
function drawAnswer() {
  const { W, r, c } = S, name = (v) => W.shown[v];
  const others = r.groups.map((g) => g.filter((v) => v !== r.seed)).filter((g) => g.length);
  const ties = others.filter((g) => g.length > 1);
  const first = el("p", "pg-said");
  first.append(el("b", "", name(r.seed)), others.length ? ` lights up ${list(others.map((g) => (g.length > 1 ? `${g.map(name).join(" = ")}` : name(g[0]))))}${ties.length ? "." : ", in that order."}` : " lights up nothing: no term stands near it.");
  const proof = el("p", "pg-proof");
  proof.textContent = `fastwsp settled it in ${r.steps} steps: every share is proved within ${r.radius.toExponential(1)} of the true PageRank over ${num(r.nodes)} terms and ${num(r.joins)} joins`
    + (r.decided ? `, and no two of the top ${r.k} are close enough for that to change their order.` : `. ${ties.length === 1 ? "One group" : `${ties.length} groups`} it could not tell apart ${ties.length === 1 ? "is" : "are"} given whole, written with =: ${ties.map((g) => g.map(name).join(" = ")).join("; ")}.`);
  const again = el("p", "pg-again");
  if (!c) again.textContent = "Counting it again in plain numbers…";
  else if (!c.ok) { again.classList.add("no"); again.textContent = `The second count could not run: ${c.why}.`; }
  else {
    const all = c.frames && c.estimates && c.order;
    again.classList.add(all ? "ok" : "no");
    const mark = (ok, text) => { const s = el("span", ok ? "pg-yes" : "pg-not", `${ok ? "✓" : "✗"} ${text}`); return s; };
    again.append("Counted again in plain numbers, with nothing of fastwsp's: ", mark(c.frames, "every step drawn within its slack"), ", ", mark(c.estimates, "every share within the proved distance"), ", ", mark(c.order, "the same order"), ".");
  }
  ui.answer.replaceChildren(first, proof, again);
}

// ---------------------------------------------------------------- what a visitor does
function pick(t) {
  if (!S.W || !(t >= 0)) return;
  S.seed = S.W.shown[t];             // a word as written: the Worker reads it as it reads the text
  run();
}
for (const where of [ui.view.text, ui.list, ui.rows]) {
  where.addEventListener("click", (e) => { const w = e.target.closest("[data-t]"); if (w && (w.matches(".pw, .pg-word, .pg-pick") || w.closest(".pg-word"))) pick(+w.dataset.t); });
  where.addEventListener("pointerover", (e) => { const w = e.target.closest("[data-t]"); if (w) hot(+w.dataset.t); });
  where.addEventListener("focusin", (e) => { const w = e.target.closest("[data-t]"); if (w) hot(+w.dataset.t); });
}
ui.view.text.addEventListener("pointerleave", () => hot(-1));
ui.chart.addEventListener("pointermove", overChart);
ui.chart.addEventListener("pointerdown", overChart);
ui.chart.addEventListener("click", (e) => { const l = e.target.closest(".pg-lab"); if (l) pick(+l.dataset.t); });
ui.window.addEventListener("change", () => { S.window = +ui.window.value; run(); });
ui.k.addEventListener("change", () => { S.k = +ui.k.value; run(); });
ui.d.addEventListener("input", () => { ui.dOut.textContent = D[+ui.d.value]; });
ui.d.addEventListener("change", () => { S.d = D[+ui.d.value]; run(); });
ui.t.addEventListener("input", () => { clearTimeout(S.timer); if (S.r) show(+ui.t.value); });
ui.replay.addEventListener("click", () => S.r && steps(0));
new ResizeObserver(() => { if (S.view === "steps" && S.r) requestAnimationFrame(drawChart); }).observe(ui.view.steps);

// ---------------------------------------------------------------- begin
fromAddress();
ui.window.value = String(S.window); ui.k.value = String(S.k); ui.d.value = String(D.indexOf(S.d)); ui.dOut.textContent = S.d;
await begin(asked);
