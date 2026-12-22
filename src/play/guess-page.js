// Ask to guess, the playground's third play, on its page (/play/guess/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: a passage hidden by the game's number, the questions asked of it, the
// passages falling away as each is answered, what every word is worth asking now, and the game against fastwsp's own
// (guess.js counts it, in the frame's Worker; guess-view.js writes what is shown, as it wrote the page's first game
// when the site was built).
import { frame, $, el, svg, num } from "./frame.js";
import { SIZES, DEFAULTS, MOST, SEEDS, left, ended, outAt } from "./guess.js";
import { askedHtml, textHtml, boardHtml, boardSize, boardSays, gameRowsHtml, answerHtml, leftSays, b2, b3 } from "./guess-view.js";

const PAUSE = 700;                                  // ms between fastwsp's own questions while it plays a game out
const ASK_MOST = 400;                               // the most characters of a link's words
const ui = {
  size: $("pg-size"), best: $("pg-best"), out: $("pg-out"), restart: $("pg-restart"), hide: $("pg-hide"), left: $("pg-left"), game: $("pg-game"),
  asked: $("pg-asked"), list: $("pg-list"), board: $("pg-board"), passages: $("pg-passages"), drawn: $("pg-drawn"), rows: $("pg-rows"),
  view: { text: $("pg-view-text"), worth: $("pg-view-worth"), game: $("pg-view-game") },
  worth: $("pg-worth"), wcap: $("pg-worth-cap"), wnone: $("pg-worth-none"), chart: $("pg-chart"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "guess",
  walking: "Asking…",
  listNote: "A word pressed is a question asked, with its answer; a number in a ring is what asking the word is worth now, in bits.",
  // the questions asked go as terms once the text is read; before that, a link's words
  ask: () => ({ size: S.size, seed: S.seed, ...(S.asked ? { asked: S.asked } : { ask: S.words }) }),
  onStart: () => clearTimeout(S.timer),
  // another text is another game: nothing asked yet
  onText: () => { stop(); S.asked = []; S.words = ""; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.hot = -1; S.wchart = null; S.gchart = null;
    ui.passages.replaceChildren(); ui.board.replaceChildren(); ui.drawn.textContent = ""; ui.rows.replaceChildren(); ui.asked.replaceChildren(); ui.worth.replaceChildren(); ui.chart.replaceChildren(); ui.read.textContent = ""; ui.left.textContent = "";
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; if (view === "worth") drawWorth(); else if (view === "game") drawGame(); else readout(S.hot); toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => ask(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin } = frame(play);
Object.assign(S, {
  seed: DEFAULTS.seed, size: DEFAULTS.size, asked: null, words: "",     // the game: its number, how the text is cut, what is asked
  auto: false, timer: 0,                                               // fastwsp playing the game out
  out: null, hot: -1, wat: -1, gat: 0, wchart: null, gchart: null,     // what is on the screen
});
let shown = "text";                                                    // the view the address asks for

// ---------------------------------------------------------------- the address: a game on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search), game = Number(q.get("game"));
  if (q.has("game") && Number.isInteger(game) && game >= 0 && game < SEEDS) S.seed = game;
  if (q.has("ask")) S.words = q.get("ask").trim().slice(0, ASK_MOST);
  const size = q.get("size") === "paragraph" ? 0 : +q.get("size");
  if (q.has("size") && SIZES.includes(size)) S.size = size;
  if (q.get("view") in ui.view) shown = q.get("view");
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("game", String(S.seed), String(DEFAULTS.seed));
  // a word of a visitor's own text stays out of the address: there it holds the game's number and the dials alone
  set("ask", S.name || !S.r ? "" : S.r.asked.map((t) => S.W.shown[t]).join(" "), "");
  set("size", S.size ? String(S.size) : "paragraph", String(DEFAULTS.size));
  set("view", S.view, "text");
  history.replaceState(null, "", u);
}

// ---------------------------------------------------------------- a run done
// the game came back: the whole of it, or (`again`) the questions just asked, on the game as it stood
function done(again) {
  const { W, r } = S, end = ended(r);
  S.asked = [...r.asked];
  S.out = outAt(r);
  if (!again) {
    const [html, drawn, count] = textHtml(W, r);
    ui.passages.innerHTML = html;
    ui.drawn.textContent = drawn;
    ui.board.innerHTML = boardHtml(count);
    ui.board.dataset.n = boardSize(count);
    ui.view.text.scrollTop = 0;
    S.hot = -1;
  }
  paint();
  marksList();
  ui.asked.innerHTML = askedHtml(W, r);
  ui.rows.innerHTML = gameRowsHtml(W, r);
  ui.left.textContent = leftSays(r);
  ui.game.textContent = `game ${num(r.seed)}`;
  ui.best.disabled = !!end;
  ui.out.disabled = !!end;
  ui.restart.disabled = !r.rounds.length;
  drawAnswer();
  S.wchart = null; S.gchart = null; S.wat = -1; S.gat = r.rounds.length;
  if (S.view === "worth") drawWorth();
  else if (S.view === "game") drawGame();
  else readout(S.hot);
  toAddress();
  // fastwsp plays on, a question at a time, until the game is over
  if (S.auto) { if (end) stop(); else S.timer = setTimeout(() => S.auto && S.r && ask(S.r.pick, true), PAUSE); }
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.c === null ? undefined : S.c);
}

// ---------------------------------------------------------------- the text: passages ruled out, words asked
// Set on what is drawn: a passage ruled out is dimmed and keeps the number of the question that did it, the hidden
// one is shown once the game is over, and each word asked is marked by its answer wherever it stands.
function paint() {
  const r = S.r, end = ended(r), yes = new Set(), no = new Set();
  for (const x of r.rounds) (x.answer ? yes : no).add(x.t);
  for (const e of ui.passages.querySelectorAll(".gp")) {
    const p = +e.dataset.p, out = S.out[p];
    e.classList.toggle("out", !!out);
    e.classList.toggle("it", !!end && p === r.hidden);
    if (out) e.dataset.q = out; else delete e.dataset.q;
  }
  // the same on the board, a tile a passage
  for (const e of ui.board.children) {
    const p = +e.dataset.p;
    e.classList.toggle("out", !!S.out[p]);
    e.classList.toggle("it", !!end && p === r.hidden);
  }
  ui.board.setAttribute("aria-label", boardSays(r, ui.board.children.length));
  for (const e of ui.passages.querySelectorAll(".pw")) { const t = +e.dataset.t; e.classList.toggle("ay", yes.has(t)); e.classList.toggle("an", no.has(t)); }
  // the passage found is brought into the text's view
  if (end) reveal(r.hidden);
}
// a passage read out: whether it is still possible, or which question ruled it out and why
function readout(p) {
  const { W, r } = S;
  if (!(p >= 0) || !r || !S.out) { ui.read.textContent = ""; return; }
  const out = S.out[p], end = ended(r), said = [el("b", "", `Passage ${num(p + 1)}`), ` of ${num(r.N)}`];
  if (out) {
    const x = r.rounds[out - 1];
    said.push(` was ruled out by question ${out}: it ${x.answer ? "does not hold" : "holds"} `, el("b", "", W.shown[x.t]), `, and the hidden passage ${x.answer ? "does" : "does not"}.`);
  } else if (end && p === r.hidden) said.push(" is the hidden passage.");
  else if (end) said.push(" was still possible when the game ended.");
  else said.push(r.rounds.length ? " is still possible: it answers every question as the hidden passage does." : " is possible: nothing is asked yet.");
  ui.read.replaceChildren(...said);
}
function hot(p) {
  if (p === S.hot) return;
  ui.passages.querySelector(".gp.hot")?.classList.remove("hot");
  ui.board.querySelector(".hot")?.classList.remove("hot");
  S.hot = p;
  if (p >= 0) {
    ui.passages.querySelector(`.gp[data-p="${p}"]`)?.classList.add("hot");
    ui.board.children[p]?.classList.add("hot");
  }
  readout(p);
}
// a passage brought into the text's view, where the text scrolls in its place
function reveal(p) {
  const at = ui.passages.querySelector(`.gp[data-p="${p}"]`), pane = ui.view.text;
  if (!at || S.view !== "text" || pane.scrollHeight <= pane.clientHeight + 1) return;
  const box = at.getBoundingClientRect(), frame = pane.getBoundingClientRect();
  if (box.top < frame.top || box.bottom > frame.bottom) pane.scrollTop += box.top - frame.top - frame.height / 3;
}

// ---------------------------------------------------------------- the words: what each is worth asking now
function wordMark(t) {
  const r = S.r;
  if (!r) return { pressed: false, ring: null };
  const i = r.asked.indexOf(t);
  if (i >= 0) return { pressed: true, ring: r.rounds[i].answer ? "yes" : "no" };
  const n = left(r), a = r.yes[t];
  return { pressed: false, ring: !ended(r) && a > 0 && a < n ? b2(r.splits.lo[r.splits.a.indexOf(a)]) : null };
}
// each listed word's ring and whether it is pressed, set on what is drawn: the list is not made again, so the word
// under a finger is still the one there when the finger comes up
function marksList() {
  const r = S.r;
  if (!r) return;
  const over = !!ended(r), n = left(r);
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const t = +b.dataset.t, m = wordMark(t);
    let ring = b.querySelector(".pg-place");
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    if (m.ring) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
    b.classList.toggle("no", m.ring === "no");
    b.classList.toggle("best", !over && !m.pressed && r.yes[t] > 0 && r.yes[t] < n && r.best.includes(r.yes[t]));
  }
}

// ---------------------------------------------------------------- what a visitor does
// A question asked: does the hidden passage hold term t? It is asked of the game as it stands, with any question
// still on its way, so two pressed at once are both asked, in order.
function ask(t, auto = false) {
  if (!auto) stop();
  const r = S.r;
  if (!r || !S.asked || !(t >= 0) || S.asked.includes(t) || S.asked.length >= MOST || ended(r)) return;
  S.asked = [...S.asked, t];
  const { N, at, into, hidden, alive, yes, splits, best, multiplied, pick, rounds, bits } = r;
  run({ N, at, into, hidden, alive, yes, splits, best, multiplied, pick, rounds, bits, ask: S.asked.slice(r.asked.length) });
}
function stop() {
  S.auto = false;
  clearTimeout(S.timer);
  ui.out.textContent = "Play it out";
  ui.out.setAttribute("aria-pressed", "false");
}
function playOut() {
  if (S.auto) return stop();
  if (!S.r || ended(S.r)) return;
  S.auto = true;
  ui.out.textContent = "Stop";
  ui.out.setAttribute("aria-pressed", "true");
  ask(S.r.pick, true);
}
// a game's number, drawn here: which passage it hides is fastwsp's draw from it
function another() {
  const x = new Uint32Array(1);
  let seed;
  do { crypto.getRandomValues(x); seed = 1 + (x[0] % (SEEDS - 1)); } while (seed === S.seed);
  return seed;
}
function fresh(change) {
  stop();
  change();
  S.asked = S.asked && [];
  S.words = "";
  run();
}
ui.best.addEventListener("click", () => S.r && ask(S.r.pick));
ui.out.addEventListener("click", playOut);
ui.restart.addEventListener("click", () => fresh(() => {}));
ui.hide.addEventListener("click", () => fresh(() => { S.seed = another(); }));
// the text cut another way is other passages, and so another game
ui.size.addEventListener("change", () => fresh(() => { S.size = +ui.size.value; }));
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) ask(+w.dataset.t); });
ui.view.text.addEventListener("click", (e) => { const w = e.target.closest(".pw"); if (w) ask(+w.dataset.t); });
ui.view.text.addEventListener("pointerover", (e) => { const at = e.target.closest(".gp"); if (at) hot(+at.dataset.p); });
// a tile of the board points at its passage, and a press brings the passage into view
ui.board.addEventListener("pointerover", (e) => { const at = e.target.closest("li"); if (at) hot(+at.dataset.p); });
ui.board.addEventListener("click", (e) => { const at = e.target.closest("li"); if (at) { hot(+at.dataset.p); reveal(+at.dataset.p); } });

// ---------------------------------------------------------------- the questions: what every word is worth now
// what a split of a share p tells, in bits: the curve every word's worth lies on
const h2 = (p) => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)));
const dot = (terms) => Math.min(9, 3 + 1.5 * Math.log2(terms));       // a split's dot, by how many words make it
// a chart drawn at the size of its place, so its words are the page's size on a phone as on a laptop
function placeOf(pane) {
  const cs = getComputedStyle(pane);
  return { cs, width: Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))) };
}
function drawWorth() {
  const { W, r } = S, pane = ui.view.worth, sp = r.splits, n = left(r), none = !!ended(r) || !sp.a.length;
  ui.wnone.hidden = !none;
  ui.worth.toggleAttribute("hidden", none);
  if (none) { S.wchart = null; ui.read.textContent = ""; return; }
  const { cs, width } = placeOf(pane);
  // as tall as its place leaves it over its caption, where the frame sets the place's height
  const room = cs.maxHeight === "none" ? Math.floor(pane.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - ui.wcap.offsetHeight - 22) : 420;
  const height = Math.max(210, Math.min(420, Math.floor(width * 0.52), room));
  const m = { l: 38, r: 20, t: 24, b: 44 }, pw = width - m.l - m.r, ph = height - m.t - m.b;
  const x = (v) => m.l + pw * v, y = (b) => m.t + ph - ph * b;
  const g = [];
  for (const v of [0, 0.25, 0.5, 0.75, 1]) g.push(svg("line", { class: "ch-grid", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, String(v)));
  for (const [v, name] of [[0, "none"], [0.25, "a quarter"], [0.5, "half"], [0.75, "three quarters"], [1, "all"]]) if (pw > 420 || v % 0.5 === 0) g.push(svg("text", { class: "ch-tick", x: x(v), y: m.t + ph + 16, "text-anchor": "middle" }, name));
  g.push(svg("line", { class: "ch-axis", x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }), svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, pw > 330 ? `of the ${num(n)} passages left, how many hold the word` : `of the ${num(n)} left, hold the word`));
  g.push(svg("text", { class: "ch-tick", x: m.l - 30, y: m.t - 10 }, "bits"));
  g.push(svg("path", { class: "gw-curve", d: `M${Array.from({ length: 101 }, (_, i) => `${x(i / 100).toFixed(1)} ${y(h2(i / 100)).toFixed(1)}`).join("L")}` }));
  // a dot a split, the best drawn last so they stand on top
  const order = Array.from(sp.a.keys()).sort((i, j) => r.best.includes(sp.a[i]) - r.best.includes(sp.a[j]));
  for (const i of order) g.push(svg("circle", { class: `gw-dot${r.best.includes(sp.a[i]) ? " best" : ""}`, cx: x(sp.a[i] / n), cy: y(sp.lo[i]), r: dot(sp.terms[i]) }));
  // the word the page would ask, named at its dot
  const bi = sp.a.indexOf(r.yes[r.pick]), bx = x(sp.a[bi] / n);
  g.push(svg("text", { class: "pg-lab on", x: bx, y: y(sp.lo[bi]) - dot(sp.terms[bi]) - 7, "text-anchor": bx < m.l + 70 ? "start" : bx > m.l + pw - 70 ? "end" : "middle" }, W.shown[r.pick]));
  const cross = svg("line", { class: "ch-cross", y1: m.t, y2: m.t + ph }), ring = svg("circle", { class: "gw-ring" });
  g.push(cross, ring);
  ui.worth.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.worth.setAttribute("width", width); ui.worth.setAttribute("height", height);
  ui.worth.replaceChildren(...g);
  S.wchart = { n, x, y, x0: m.l, pw, cross, ring };
  if (!(S.wat >= 0 && S.wat < sp.a.length)) S.wat = bi;
  markWorth();
}
// the split the chart stands at, set on what is drawn, and read out
function markWorth() {
  const c = S.wchart, { W, r } = S;
  if (!c || !r || S.view !== "worth") return;
  const sp = r.splits, i = S.wat, a = sp.a[i], at = c.x(a / c.n), k = sp.terms[i], words = [];
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.ring.setAttribute("cx", at); c.ring.setAttribute("cy", c.y(sp.lo[i])); c.ring.setAttribute("r", dot(k) + 3.5);
  for (let t = 0; t < r.yes.length; t++) if (r.yes[t] === a) words.push(t);
  words.sort((u, v) => W.count[v] - W.count[u] || u - v);
  const names = words.slice(0, 5).map((t) => W.shown[t]).join(", ");
  ui.read.replaceChildren(
    el("b", "", `${num(a)} of ${num(c.n)}`), ` hold it, ${num(c.n - a)} do not: asking is worth ${b3(sp.lo[i])} bits${r.best.includes(a) ? ", and no split is worth more" : ""}. `
      + `${k === 1 ? "One word splits" : `${num(k)} words split`} them so: ${names}${k > 5 ? ` and ${num(k - 5)} more` : ""}.`,
  );
}
function overWorth(e) {
  const c = S.wchart;
  if (!c) return;
  const box = ui.worth.getBoundingClientRect(), v = (((e.clientX - box.left) * ui.worth.viewBox.baseVal.width) / box.width - c.x0) / c.pw, a = S.r.splits.a;
  let near = 0;
  for (let i = 1; i < a.length; i++) if (Math.abs(a[i] / c.n - v) < Math.abs(a[near] / c.n - v)) near = i;
  S.wat = near;
  markWorth();
}

// ---------------------------------------------------------------- the game: the bits still to find after each question
function drawGame() {
  const { r } = S, { width } = placeOf(ui.chart.parentNode), q = r.rounds.length, L = r.line.length;
  const height = Math.max(190, Math.min(270, Math.floor(width * 0.42)));
  const X = Math.max(q, L, 4), top = Math.max(1, Math.ceil(r.bits[0].lo - 1e-9));
  // each line is named at its end where there is room beside the plot; on a phone the caption's keys name them
  const named = width >= 460;
  const m = { l: 38, r: named ? 102 : 14, t: 18, b: 40 }, pw = width - m.l - m.r, ph = height - m.t - m.b;
  const x = (i) => m.l + (pw * i) / X, y = (b) => m.t + ph - (ph * b) / top;
  const mine = r.bits.map((b) => b.lo), own = r.lineBits.map((b) => b.lo);
  const g = [];
  const ys = [1, 2, 4, 5, 10].find((s) => top / s <= 6) || 10;
  for (let b = 0; b <= top; b += ys) g.push(svg("line", { class: "ch-grid", x1: m.l, x2: m.l + pw, y1: y(b), y2: y(b) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(b) + 4, "text-anchor": "end" }, String(b)));
  const xs = [1, 2, 5, 10].find((s) => X / s <= Math.max(2, Math.floor(pw / 30))) || 10;
  for (let i = 0; i <= X; i += xs) g.push(svg("text", { class: "ch-tick", x: x(i), y: m.t + ph + 16, "text-anchor": "middle" }, String(i)));
  g.push(svg("line", { class: "ch-axis", x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }), svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "questions asked"));
  g.push(svg("text", { class: "ch-tick", x: m.l - 30, y: m.t - 6 }, "bits to find"));
  // the possible halved by every question: a bit a question
  const far = Math.min(X, mine[0]);
  g.push(svg("line", { class: "gg-half", x1: x(0), y1: y(mine[0]), x2: x(far), y2: y(mine[0] - far) }));
  const path = (vs) => `M${vs.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}`;
  g.push(svg("path", { class: "pg-line pg-s2 gg-own", d: path(own) }));
  own.forEach((v, i) => g.push(svg("rect", { class: "pg-d2", x: x(i) - 3, y: y(v) - 3, width: 6, height: 6 })));
  g.push(svg("path", { class: "pg-line pg-s1", d: path(mine) }));
  mine.forEach((v, i) => g.push(svg("circle", { class: "pg-d1 gg-pt", cx: x(i), cy: y(v), r: 3.5 })));
  // each line's name at its end: where the two end together, one over the other
  const ends = [{ name: "as asked", x: x(q), y: y(mine[q]) - 9 }, { name: "fastwsp's best", x: x(L), y: y(own[L]) + 4 }];
  if (Math.abs(ends[0].x - ends[1].x) < 96 && ends[1].y - ends[0].y < 15) ends[1].y = ends[0].y + 15;
  if (named) for (const e of ends) g.push(svg("text", { class: "pg-lab on", x: e.x + 8, y: e.y }, e.name));
  const cross = svg("line", { class: "ch-cross", y1: m.t, y2: m.t + ph });
  g.push(cross);
  ui.chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.chart.setAttribute("width", width); ui.chart.setAttribute("height", height);
  ui.chart.replaceChildren(...g);
  S.gchart = { x, x0: m.l, pw, X, most: Math.max(q, L), cross };
  S.gat = Math.max(0, Math.min(S.gchart.most, S.gat));
  markGame();
}
// the question the chart stands at, set on what is drawn, and read out
function markGame() {
  const c = S.gchart, { W, r } = S;
  if (!c || !r || S.view !== "game") return;
  const i = S.gat, q = r.rounds.length, L = r.line.length, at = c.x(i);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  for (const row of ui.rows.children) row.classList.toggle("hot", +row.dataset.q === i);
  const said = [el("b", "", i ? `After question ${i}` : "Before any question"), ": "];
  if (i <= q) {
    const n = i ? r.rounds[i - 1].left : r.N, x = i ? r.rounds[i - 1] : null;
    said.push(`${num(n)} possible, ${b2(r.bits[i].lo)} bits to find.`);
    if (x) said.push(` It asked ${W.shown[x.t]}, and the answer was ${x.answer ? "yes" : "no"}: worth ${b3(x.lo)} bits before it was answered${x.tied ? ", the best then" : `, the best then ${b3(x.blo)}`}, and the answer told ${b3(r.bits[i - 1].lo - r.bits[i].lo)}.`);
  } else said.push("not asked yet.");
  if (i && i <= L) said.push(` fastwsp's own game has ${num(r.line[i - 1].left)} possible by then.`);
  ui.read.replaceChildren(...said);
}
function overGame(e) {
  const c = S.gchart;
  if (!c) return;
  const box = ui.chart.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.chart.viewBox.baseVal.width) / box.width;
  S.gat = Math.max(0, Math.min(c.most, Math.round(((px - c.x0) * c.X) / c.pw)));
  markGame();
}
ui.worth.addEventListener("pointermove", overWorth);
ui.worth.addEventListener("pointerdown", overWorth);
ui.chart.addEventListener("pointermove", overGame);
ui.chart.addEventListener("pointerdown", overGame);
// each chart by the keyboard: a split, or a question, a key
ui.view.worth.addEventListener("keydown", (e) => {
  const c = S.wchart, last = c ? S.r.splits.a.length - 1 : 0, to = { ArrowLeft: S.wat - 1, ArrowRight: S.wat + 1, Home: 0, End: last }[e.key];
  if (!c || to === undefined) return;
  e.preventDefault();
  S.wat = Math.max(0, Math.min(last, to));
  markWorth();
});
ui.view.game.addEventListener("keydown", (e) => {
  const c = S.gchart, to = { ArrowLeft: S.gat - 1, ArrowRight: S.gat + 1, Home: 0, End: c ? c.most : 0 }[e.key];
  if (!c || to === undefined) return;
  e.preventDefault();
  S.gat = Math.max(0, Math.min(c.most, to));
  markGame();
});
new ResizeObserver(() => { if (S.view === "worth" && S.r) requestAnimationFrame(drawWorth); }).observe(ui.view.worth);
new ResizeObserver(() => { if (S.view === "game" && S.r) requestAnimationFrame(drawGame); }).observe(ui.view.game);

// ---------------------------------------------------------------- begin
fromAddress();
ui.size.value = String(S.size);
await begin(shown);
