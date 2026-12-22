// Find and score, the playground's second play, on its page (/play/find/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: a question, the text's passages ranked for it, the marks a reader sets
// on the passages that answer it, and the ranking scored against those marks (find.js counts it, in the frame's
// Worker; find-view.js writes what is shown, as it wrote the page's first ranking when the site was built).
import { frame, $, el, svg, num } from "./frame.js";
import { SIZES, K1, B, KS, DEFAULTS, MOST_GAIN, gainsOf } from "./find.js";
import { TOPICS, marksOf } from "./topics.js";
import { termsHtml, rankedHtml, moreHtml, textHtml, answerHtml, markSays, points, shown, proved, frac, TICKS, SAID } from "./find-view.js";

const ASK_MOST = 300;                               // a question's most characters
const ui = {
  ask: $("pg-ask"), go: $("pg-go"), topic: $("pg-topic"), topicCtl: $("pg-topic-ctl"), size: $("pg-size"), k1: $("pg-k1"), k1Out: $("pg-k1-out"), b: $("pg-b"), bOut: $("pg-b-out"), k: $("pg-k"),
  clear: $("pg-clear"), marked: $("pg-marked"), terms: $("pg-terms"), ranked: $("pg-ranked"), more: $("pg-more"), inorder: $("pg-inorder"), drawn: $("pg-drawn"), list: $("pg-list"),
  view: { ranking: $("pg-view-ranking"), scores: $("pg-view-scores"), text: $("pg-view-text") }, chart: $("pg-chart"), cap: $("pg-chart-cap"), none: $("pg-chart-none"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "find",
  walking: "Ranking…",
  listNote: "A word pressed is in the question; the number in its ring is how many passages hold it.",
  ask: () => ({ question: S.question, start: S.start, size: S.size, k1: S.k1, b: S.b, k: S.k, marks: S.marks }),
  // another text: the one built in comes with its questions; a text of a visitor's own has none yet, and the play
  // starts from the two terms it holds most
  onText: () => {
    if (S.name) { S.topic = -1; S.question = ""; S.marks = new Uint8Array(0); S.start = true; }
    else { topic(0); S.start = false; }
    dials();
  },
  onWords,
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; if (view === "scores") drawChart(); else readout(S.hot); toAddress(); },
  wordMark: (t) => { const i = S.r ? S.r.distinct.indexOf(t) : -1; return { pressed: i >= 0, ring: i >= 0 ? String(S.r.holds[i]) : null }; },
  pick: toggle,
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, drawList, begin } = frame(play);
Object.assign(S, {
  topic: 0, question: TOPICS[0].q, marks: marksOf(TOPICS[0]), start: false,     // what is asked: marks, a gain a sentence
  size: DEFAULTS.size, k1: DEFAULTS.k1, b: DEFAULTS.b, k: DEFAULTS.k,
  rank: null, top: 0, hot: -1, at: 0, chart: null,                              // what is on the screen
});
let asked = "ranking";                                                          // the view the address asks for

function topic(i) {
  S.topic = i;
  S.question = TOPICS[i].q;
  S.marks = marksOf(TOPICS[i]);
}
// the dials as the state has them
function dials() {
  ui.ask.value = S.question;
  ui.topic.value = S.topic >= 0 ? String(S.topic + 1) : "own";
  ui.topicCtl.hidden = !!S.name;
  ui.size.value = String(S.size); ui.k.value = String(S.k);
  ui.k1.value = String(K1.indexOf(S.k1)); ui.k1Out.textContent = S.k1;
  ui.b.value = String(B.indexOf(S.b)); ui.bOut.textContent = S.b;
}

// ---------------------------------------------------------------- the address: a play on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (q.get("topic") === "own") { S.topic = -1; S.question = ""; S.marks = new Uint8Array(0); }
  else if (TOPICS[+q.get("topic") - 1]) topic(+q.get("topic") - 1);
  if (q.has("q")) S.question = q.get("q").trim().slice(0, ASK_MOST);
  const size = q.get("size") === "paragraph" ? 0 : +q.get("size");
  if (q.has("size") && SIZES.includes(size)) S.size = size;
  if (K1.includes(q.get("k1"))) S.k1 = q.get("k1");
  if (B.includes(q.get("b"))) S.b = q.get("b");
  if (KS.includes(+q.get("k"))) S.k = +q.get("k");
  if (q.get("view") in ui.view) asked = q.get("view");
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  // a word of a visitor's own text stays out of the address, and so does a question asked of it: there the address
  // holds the dials alone
  const own = !!S.name;
  set("topic", own || S.topic === 0 ? "1" : S.topic > 0 ? String(S.topic + 1) : "own", "1");
  set("q", own ? "" : S.question, own ? "" : S.topic >= 0 ? TOPICS[S.topic].q : "");
  set("size", S.size ? String(S.size) : "paragraph", String(DEFAULTS.size));
  set("k1", S.k1, DEFAULTS.k1);
  set("b", S.b, DEFAULTS.b);
  set("k", String(S.k), String(DEFAULTS.k));
  set("view", S.view, "ranking");
  history.replaceState(null, "", u);
}

// ---------------------------------------------------------------- a run
function onWords(fresh) {
  // the marks, a gain a sentence of this text
  const n = S.W.sentences.length;
  if (S.marks.length !== n) { const m = new Uint8Array(n); m.set(S.marks.subarray(0, Math.min(n, S.marks.length))); S.marks = m; }
  if (!fresh) return;
  S.rank = null; S.chart = null; S.hot = -1;
  ui.terms.replaceChildren(); ui.ranked.replaceChildren(); ui.more.textContent = ""; ui.inorder.replaceChildren(); ui.drawn.textContent = ""; ui.chart.replaceChildren(); ui.read.textContent = ""; ui.marked.textContent = "";
}
// what each passage is worth by the marks as they stand now, and the same down the ranking
const worth = () => gainsOf(S.marks, S.r.first);
const ranked = () => { const w = worth(); return Array.from(S.r.order, (p) => w[p]); };
// the marks or k changed: the ranking stands, and only its measures are counted again
const rescore = () => (S.r ? run({ gains: ranked() }) : run());

// the play came back: the whole of it, or (`again`) its measures alone
function done(again) {
  const { W, r } = S;
  if (S.start) { S.start = false; S.question = r.words.map(([w]) => w).join(" "); ui.ask.value = S.question; }
  if (!again) {
    S.rank = new Uint32Array(r.N);
    r.order.forEach((p, i) => { S.rank[p] = i; });
    S.top = Math.max(0, points(r, r.scores[0]));
    S.hot = -1;
    ui.terms.innerHTML = termsHtml(W, r);
    ui.ranked.innerHTML = rankedHtml(W, r);
    const [rows, drawn] = textHtml(W, r, S.rank);
    ui.inorder.innerHTML = rows;
    ui.drawn.textContent = drawn;
    ui.view.ranking.scrollTop = 0;
    ui.read.textContent = "";
    drawList();
  }
  marks();
  ui.more.textContent = moreHtml(r);
  drawAnswer();
  S.chart = null;
  S.at = Math.min(r.k, r.precisions.length) - 1;
  if (S.view === "scores") drawChart();
  toAddress();
}

// ---------------------------------------------------------------- the marks
// Each passage's mark and the line under the first k, set on what is drawn: nothing is made again, so the mark under
// a finger is still the one there when the finger comes up.
function marks() {
  const r = S.r, w = worth();
  const set = (e) => {
    const p = +e.dataset.p, i = S.rank[p], b = e.querySelector(".pr-mark");
    e.dataset.g = w[p];
    b.textContent = TICKS[w[p]];
    b.setAttribute("aria-label", markSays(i + 1, w[p]));
    return i;
  };
  for (const li of ui.ranked.children) { const i = set(li); li.classList.toggle("cut", i + 1 === S.k && i + 1 < r.N); }
  for (const li of ui.inorder.children) set(li);
  const n = w.reduce((sum, g) => sum + (g > 0), 0);
  ui.marked.textContent = n ? `${num(n)} passage${n === 1 ? "" : "s"} marked` : "Nothing marked";
  ui.clear.disabled = !n;
}
// a passage's mark pressed: not marked, marked, marked twice, and round again. Every sentence of the passage takes
// the mark, so it holds when the passages are cut another way.
function mark(p) {
  if (!S.r || !S.rank) return;
  const r = S.r, next = (worth()[p] + 1) % (MOST_GAIN + 1);
  S.marks.fill(next, r.first[p], r.first[p + 1]);
  marks();
  rescore();
}

// ---------------------------------------------------------------- the scores: each measure after each rank
function drawChart() {
  const { r } = S, pane = ui.view.scores, cs = getComputedStyle(pane);
  const empty = !r.relevant;
  ui.none.hidden = !empty;
  ui.chart.toggleAttribute("hidden", empty);
  if (empty) { S.chart = null; ui.read.textContent = ""; return; }
  // drawn at the size of its place, so its words are the page's size on a phone as on a laptop
  const width = Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
  // and as tall as its place leaves it over its caption, where the frame sets the place's height; on a narrow
  // screen the place is as tall as what it holds, and the chart takes its height from its width
  const left = cs.maxHeight === "none" ? Math.floor(pane.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - ui.cap.offsetHeight - 22) : 420;
  const height = Math.max(210, Math.min(420, Math.floor(width * 0.52), left));
  const n = r.precisions.length, m = { l: 38, r: 74, t: 20, b: 58 };
  const pw = width - m.l - m.r, ph = height - m.t - m.b;
  const x = (i) => m.l + (n > 1 ? (pw * i) / (n - 1) : pw / 2), y = (v) => m.t + ph - ph * v;   // i: a rank, less one
  const P = r.precisions.map(frac), G = Array.from(r.ndcg.lo);
  const g = [];
  for (const v of [0, 0.25, 0.5, 0.75, 1]) g.push(svg("line", { class: "ch-grid", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, String(v)));
  // the ranks named under the axis: the first, and round numbers as far apart as the width lets them stand
  const room = Math.max(1, Math.floor(pw / 34)), step = [1, 2, 5, 10, 20, 25, 50].find((s) => n / s <= room) || 50;
  for (let rank = 1; rank <= n; rank += rank === 1 && step > 1 ? step - 1 : step) g.push(svg("text", { class: "ch-tick", x: x(rank - 1), y: m.t + ph + 16, "text-anchor": "middle" }, String(rank)));
  g.push(svg("line", { class: "ch-axis", x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }), svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "rank, the highest score first"));
  // where the first k end
  if (r.k <= n) g.push(svg("line", { class: "pg-kline", x1: x(r.k - 1), x2: x(r.k - 1), y1: m.t - 6, y2: m.t + ph }), svg("text", { class: "ch-tick", x: x(r.k - 1), y: m.t - 9, "text-anchor": r.k - 1 > n / 2 ? "end" : "start" }, `k = ${r.k}`));
  // the marked passages, each a dot under its rank, a larger one where it is marked twice
  for (let i = 0; i < n; i++) if (r.gains[i] > 0) g.push(svg("circle", { class: "pg-hit", cx: x(i), cy: m.t + ph + 30, r: r.gains[i] > 1 ? 4.5 : 3 }));
  const path = (vs) => `M${vs.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}`;
  g.push(svg("path", { class: "pg-line pg-s1", d: path(P) }), svg("path", { class: "pg-line pg-s2", d: path(G) }));
  // each line's name at its right end, the two moved apart where they would stand on each other
  const ends = [{ name: "precision", y: y(P[n - 1]) + 4 }, { name: "nDCG", y: y(G[n - 1]) + 4 }].sort((a, b) => a.y - b.y);
  if (ends[1].y - ends[0].y < 15) { const mid = (ends[0].y + ends[1].y) / 2; ends[0].y = mid - 7.5; ends[1].y = mid + 7.5; }
  for (const e of ends) g.push(svg("text", { class: "pg-lab on", x: m.l + pw + 9, y: e.y }, e.name));
  // where the pointer stands
  const cross = svg("line", { class: "ch-cross", y1: m.t, y2: m.t + ph }), d1 = svg("circle", { class: "ch-dot pg-d1", r: 4.5 }), d2 = svg("circle", { class: "ch-dot pg-d2", r: 4.5 });
  g.push(cross, d1, d2);
  ui.chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.chart.setAttribute("width", width); ui.chart.setAttribute("height", height);
  ui.chart.replaceChildren(...g);
  S.chart = { n, x, y, x0: m.l, pw, P, G, cross, d1, d2 };
  S.at = Math.max(0, Math.min(n - 1, S.at));
  markChart();
}
// the rank the chart stands at, set on what is drawn, and read out
function markChart() {
  const c = S.chart, r = S.r;
  if (!c || !r || S.view !== "scores") return;
  const i = S.at, at = c.x(i);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.d1.setAttribute("cx", at); c.d1.setAttribute("cy", c.y(c.P[i]));
  c.d2.setAttribute("cx", at); c.d2.setAttribute("cy", c.y(c.G[i]));
  const hits = Array.from(r.gains.slice(0, i + 1)).filter((g) => g > 0).length;
  ui.read.replaceChildren(
    el("b", "", `After rank ${i + 1}`), `: ${hits} of ${i + 1} marked, precision ${r.precisions[i]}. The gain cumulated is ${r.cg[i]}, ${r.ncg[i]} of the best order's; discounted by rank, nDCG is ${c.G[i].toFixed(4)}. `
      + `The passage at rank ${i + 1} is ${SAID[r.gains[i]].replace(/:.*/, "")}.`,
  );
}
function overChart(e) {
  const c = S.chart;
  if (!c) return;
  const box = ui.chart.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.chart.viewBox.baseVal.width) / box.width;
  S.at = Math.max(0, Math.min(c.n - 1, Math.round(((px - c.x0) * (c.n - 1)) / c.pw)));
  markChart();
}

// ---------------------------------------------------------------- a passage read out, and the answer
function readout(p) {
  const { W, r } = S;
  if (!(p >= 0) || !r || !S.rank) { ui.read.textContent = ""; return; }
  const i = S.rank[p], said = [el("b", "", `Rank ${num(i + 1)}`), ` of ${num(r.N)} scores ${shown(points(r, r.scores[i]))}`];
  if (r.parts[i] && r.query.length) {
    // each of the question's terms gives its own part of the score, as often as the question asks it
    const often = (t) => r.query.filter((x) => x === t).length;
    const parts = r.distinct.map((t, j) => [W.shown[t], points(r, r.parts[i][j]) * often(t)]).filter(([, v]) => Math.abs(v) >= 0.005);
    if (parts.length > 1) said.push(`: ${parts.map(([w, v]) => `${w} ${shown(v)}`).join(", ")}`);
    else if (parts.length === 1) said.push(`, all of it for ${parts[0][0]}`);
  }
  said.push(`. It is ${num(r.lengths[p])} term${r.lengths[p] === 1 ? "" : "s"} long, where a passage is ${(r.L / r.N).toFixed(1)} on average.`);
  if (i + 1 < r.N && r.scores[i] !== "0") said.push(r.scores[i] === r.scores[i + 1] ? ` It scores the same as rank ${i + 2}, and stands first by its place in the text.`
    : proved(r, i) ? ` Its lead over rank ${i + 2} is more than the fixed point could hide.` : ` Its lead over rank ${i + 2} is less than the fixed point could hide.`);
  ui.read.replaceChildren(...said);
}
function hot(p) {
  if (p === S.hot) return;
  for (const e of document.querySelectorAll(".pr.hot")) e.classList.remove("hot");
  S.hot = p;
  if (p >= 0) for (const e of document.querySelectorAll(`.pr[data-p="${p}"]`)) e.classList.add("hot");
  readout(p);
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.c === null ? undefined : S.c);
}

// ---------------------------------------------------------------- what a visitor does
function ask() {
  S.question = ui.ask.value.trim().slice(0, ASK_MOST);
  S.start = false;
  run();
}
// a word of the list pressed: into the question, or out of it where the question holds it
function toggle(t) {
  if (!S.W || !S.r || !(t >= 0)) return;
  const r = S.r;
  S.question = (r.distinct.includes(t) ? r.words.filter(([, x]) => x !== t).map(([w]) => w).join(" ") : `${ui.ask.value.trim()} ${S.W.shown[t]}`).trim().slice(0, ASK_MOST);
  S.start = false;
  ui.ask.value = S.question;
  run();
}
ui.ask.addEventListener("keydown", (e) => { if (e.key === "Enter") ask(); });
ui.go.addEventListener("click", ask);
ui.topic.addEventListener("change", () => {
  // a question of a visitor's own begins with no mark; one of the text's comes with its own
  if (ui.topic.value === "own") { S.topic = -1; S.marks = new Uint8Array(S.marks.length); ui.ask.focus(); ui.ask.select(); }
  else topic(+ui.topic.value - 1);
  S.start = false;
  ui.ask.value = S.question;
  run();
});
ui.clear.addEventListener("click", () => {
  S.marks = new Uint8Array(S.marks.length);
  if (!S.name) { S.topic = -1; ui.topic.value = "own"; }
  if (S.r && S.rank) marks();
  rescore();
});
ui.size.addEventListener("change", () => { S.size = +ui.size.value; run(); });
ui.k1.addEventListener("input", () => { ui.k1Out.textContent = K1[+ui.k1.value]; });
ui.k1.addEventListener("change", () => { S.k1 = K1[+ui.k1.value]; run(); });
ui.b.addEventListener("input", () => { ui.bOut.textContent = B[+ui.b.value]; });
ui.b.addEventListener("change", () => { S.b = B[+ui.b.value]; run(); });
ui.k.addEventListener("change", () => { S.k = +ui.k.value; if (S.r && S.rank) marks(); rescore(); });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) toggle(+w.dataset.t); });
for (const where of [ui.view.ranking, ui.view.text]) {
  where.addEventListener("click", (e) => { const b = e.target.closest(".pr-mark"); if (b) mark(+b.dataset.p); });
  where.addEventListener("pointerover", (e) => { const at = e.target.closest(".pr"); if (at) hot(+at.dataset.p); });
  where.addEventListener("focusin", (e) => { const at = e.target.closest(".pr"); if (at) hot(+at.dataset.p); });
}
ui.chart.addEventListener("pointermove", overChart);
ui.chart.addEventListener("pointerdown", overChart);
// the chart by the keyboard: a rank a key
ui.view.scores.addEventListener("keydown", (e) => {
  const c = S.chart, to = { ArrowLeft: S.at - 1, ArrowRight: S.at + 1, Home: 0, End: c ? c.n - 1 : 0 }[e.key];
  if (!c || to === undefined) return;
  e.preventDefault();
  S.at = Math.max(0, Math.min(c.n - 1, to));
  markChart();
});
new ResizeObserver(() => { if (S.view === "scores" && S.r) requestAnimationFrame(drawChart); }).observe(ui.view.scores);

// ---------------------------------------------------------------- begin
fromAddress();
dials();
await begin(asked);
