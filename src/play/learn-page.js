// Learn by mistakes, the playground's sixth play, on its page (/play/learn/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the mistakes played one after another, the weights as they stand after
// each, the text with what the network then says of every sentence, the curve of the sentences right, and the test
// (learn.js counts it, in the frame's Worker; learn-view.js writes what is shown, as it wrote the page's first run
// when the site was built). A step of the play costs no run: the page puts the mistakes on the weights itself.
import { frame, $, el, svg, num, calm } from "./frame.js";
import { PARTS, ORDERS, PASSES, DEFAULTS, sparse, standAt, givenAt, mistakenOf, leans, partAt } from "./learn.js";
import { stripHtml, stripSays, stripAt, mistakesBy, stepSays, sumSays, mistakeSays, wordSays, weightsHead, weightsHtml, weightsRows, weightsSays, textHtml, markOf, sentenceSays, rowsHtml, testSays, answerHtml, mistakesOf, partName, esc } from "./learn-view.js";

const PLAY_MS = 5000, FRAME_LEAST = 60, FRAME_MOST = 450, FRAMES_MOST = 90;   // the play's length, a mistake's time on the screen, the most steps played
const CURVE_LEAST = 200, DOTS_MOST = 80;            // the curve's least height; a dot a mistake as far as this many
const ui = {
  parts: $("pg-parts"), order: $("pg-order"), passes: $("pg-passes"), replay: $("pg-replay"), t: $("pg-t"), tOut: $("pg-t-out"), sum: $("pg-sum"),
  strip: $("pg-strip"), lanes: $("pg-lanes"), sx: $("pg-strip-x"), picked: $("pg-picked"), list: $("pg-list"),
  whead: $("pg-weights-head"), weights: $("pg-weights"), wcap: $("pg-weights-cap"), passages: $("pg-passages"), drawn: $("pg-drawn"), rows: $("pg-rows"), tcap: $("pg-test-cap"),
  view: { weights: $("pg-view-weights"), text: $("pg-view-text"), curve: $("pg-view-curve"), score: $("pg-view-score") },
  curve: $("pg-curve"), cnone: $("pg-curve-none"), ccap: $("pg-curve-cap"),
  read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "learn",
  walking: "Learning…",
  listNote: "A word pressed is followed through the mistakes; beside a word, the part its weights lean to at the end.",
  ask: () => ({ parts: S.parts, order: S.order, passes: S.passes }),
  onStart: stop,
  // another text is another run, its mistakes played from the first: a link's mistake is for the text it was made on.
  // The word followed and the sentence stood at are let go when the text is read (onWords)
  onText: () => { S.asked = null; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.st = null; S.given = null; S.chart = null; S.lean = null; S.word = -1; S.cursor = -1;
    ui.lanes.replaceChildren(); ui.weights.replaceChildren(); ui.passages.replaceChildren(); ui.drawn.textContent = ""; ui.rows.replaceChildren(); ui.curve.replaceChildren();
    ui.wcap.textContent = ""; ui.tcap.textContent = ""; ui.read.textContent = ""; ui.sum.textContent = ""; ui.tOut.textContent = "–"; ui.sx.hidden = true;
    ui.t.disabled = true; ui.replay.disabled = true;
    chip();
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; if (view === "curve") drawCurve(); says(); if (!S.playing) toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => follow(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin } = frame(play);
Object.assign(S, {
  parts: DEFAULTS.parts, order: DEFAULTS.order, passes: DEFAULTS.passes,   // the dials
  at: 0, asked: null, timer: 0, playing: false,                           // the mistakes on the weights, the step a link asks for, the play in time
  X: [], st: null, given: null, times: null, lean: null, col: new Map(),   // the sentences as the network takes them, and the weights as they stand
  word: -1, cursor: -1, chart: null,                                       // the term followed, the sentence stood at, the curve drawn
});
let shown = "weights";                                                     // the view the address asks for

// ---------------------------------------------------------------- the address: a run on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (PARTS.includes(+q.get("parts"))) S.parts = +q.get("parts");
  const order = Number(q.get("order"));
  if (q.has("order") && Number.isInteger(order) && order >= 1 && order <= ORDERS) S.order = order;
  if (PASSES.includes(+q.get("passes"))) S.passes = +q.get("passes");
  if (q.get("view") in ui.view) shown = q.get("view");
  const at = Number(q.get("at"));
  if (q.has("at") && Number.isInteger(at) && at >= 0) S.asked = at;
}
// The address holds the dials, the view and the mistake stood at: numbers alone, so it is the same on a text of a
// visitor's own. A word followed is never put in it.
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("parts", String(S.parts), String(DEFAULTS.parts));
  set("order", String(S.order), String(DEFAULTS.order));
  set("passes", String(S.passes), String(DEFAULTS.passes));
  set("view", S.view, "weights");
  set("at", S.r && S.at < mistakesOf(S.r) ? String(S.at) : "", "");
  clearTimeout(resting);
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}
// a mistake is picked at every move of a drag along the strip or the curve, so the address follows once the picking rests
let resting = 0;
function addressSoon() {
  clearTimeout(resting);
  resting = setTimeout(toAddress, 120);
}

// ---------------------------------------------------------------- a run done
// the run came back: everything is drawn from it, and its mistakes are played from the first
function done() {
  const { W, r } = S, M = mistakesOf(r);
  S.X = r.k ? sparse(W, r.cols, r.hand) : [];
  S.col = new Map(Array.from(r.cols, (t, i) => [t, i]));
  S.lean = r.k ? leans(r) : null;
  S.times = r.k ? mistakenOf(r) : null;
  S.st = null; S.given = null; S.chart = null;
  if (!(S.cursor >= 0 && S.cursor < r.n)) S.cursor = -1;
  ui.parts.value = String(S.parts); ui.order.value = String(S.order); ui.passes.value = String(S.passes);
  ui.t.max = M; ui.t.disabled = !M; ui.replay.disabled = !M;
  ui.whead.innerHTML = weightsHead(r);
  ui.weights.innerHTML = weightsHtml(W, r, r.k ? standAt(r, S.X, 0) : null, S.word);
  ui.wcap.textContent = weightsSays(r);
  ui.wcap.parentElement.hidden = !r.k;
  const [html, drawn] = textHtml(W, r, null);
  ui.passages.innerHTML = html;
  ui.drawn.textContent = drawn;
  ui.view.text.scrollTop = 0; ui.view.weights.scrollTop = 0;
  ui.rows.innerHTML = rowsHtml(r);
  ui.tcap.textContent = testSays(r);
  strip();
  marksList();
  drawAnswer();
  if (S.view === "curve") drawCurve();
  // a link's mistake is stood at; else the mistakes are played, or (for a reader who asks for no motion) all stand
  const asked = S.asked;
  S.asked = null;
  if (asked !== null || calm || !M) { show(asked === null ? M : asked); toAddress(); }
  else steps(0);
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.c === null ? undefined : S.c);
}
// the strip, with a lane for the word followed, and the word's name over the picture
function strip() {
  const { W, r } = S;
  ui.lanes.innerHTML = stripHtml(W, r, S.word);
  ui.strip.setAttribute("aria-label", stripSays(r));
  chip();
}
function chip() {
  ui.picked.innerHTML = S.word >= 0 && S.W ? `<span class="pt on" data-t="${S.word}">${esc(S.W.shown[S.word])}</span>` : `<span class="pt none">no word yet</span>`;
}

// ---------------------------------------------------------------- the mistakes in time
// The weights as they stand after the first m mistakes, put on everything drawn: the stepper and the line of the run,
// each cell of the table, each sentence's mark, the line on the strip and on the curve, and what is read out. Nothing
// under a pointer is made again: cells and sentences are written in place.
function show(m) {
  const { W, r } = S, M = mistakesOf(r);
  S.at = Math.max(0, Math.min(M, Math.round(m)));
  ui.t.value = S.at;
  ui.tOut.textContent = stepSays(r, S.at);
  ui.sum.textContent = sumSays(r, S.at);
  ui.sx.hidden = !r.k;
  if (!r.k) { says(); return; }
  S.st = standAt(r, S.X, S.at, S.st);
  S.given = givenAt(r, S.X, S.st);
  // the table: the rows are the run's, so a cell is its number and its tint
  const rows = weightsRows(W, r, S.st), trs = ui.weights.children;
  for (let i = 0; i < rows.length && i < trs.length; i++) {
    const tds = trs[i].querySelectorAll("td.lw");
    rows[i].cells.forEach((c, j) => { const td = tds[j]; if (!td) return; if (td.textContent !== c.text) td.textContent = c.text; if (td.className !== c.cls) td.className = c.cls; });
  }
  // the text: each sentence's mark, and the sentence last mistaken
  const on = S.at > 0 ? r.taken[r.mistakes[3 * (S.at - 1) + 1]] : -1;
  for (const e of ui.passages.querySelectorAll(".ws")) {
    const s = +e.dataset.s, k = markOf(partAt(r, s), S.given[s]), cls = `ws${k.cls}${s === on ? " on" : ""}${s === S.cursor ? " at" : ""}`;
    if (e.className !== cls) e.className = cls;
    if (k.says) { if (e.dataset.says !== k.says) e.dataset.says = k.says; } else if (e.dataset.says) delete e.dataset.says;
  }
  ui.sx.style.setProperty("--at", String(Math.min(1, stripAt(r, S.at))));
  markCurve();
  says();
}
function stop() {
  clearTimeout(S.timer);
  S.playing = false;
  ui.replay.setAttribute("aria-pressed", "false");
  ui.replay.textContent = "Play the mistakes";
}
// the mistakes played from one of them to the last: each a while on the screen, a long run in strides
function steps(from = 0) {
  stop();
  const M = mistakesOf(S.r);
  if (!M) return show(0);
  const stride = Math.max(1, Math.ceil(M / FRAMES_MOST)), wait = Math.max(FRAME_LEAST, Math.min(FRAME_MOST, PLAY_MS / M));
  S.playing = true;
  ui.replay.setAttribute("aria-pressed", "true");
  ui.replay.textContent = "Stop";
  const tick = (m) => {
    show(m);
    if (m < M) S.timer = setTimeout(() => tick(Math.min(M, m + stride)), wait);
    else { stop(); toAddress(); }
  };
  tick(Math.min(from, M));
}
// a mistake stood at by hand: the play stops there
function stand(m, soon = false) {
  if (!S.r) return;
  stop();
  show(m);
  if (soon) addressSoon(); else toAddress();
}

// what is read out under the view: of the word followed, of the sentence stood at in the text, of the last mistake
function says() {
  const { W, r } = S;
  if (!r) { ui.read.textContent = ""; return; }
  if (!r.k) { ui.read.textContent = "The text is too short to divide into parts."; return; }
  if (S.view === "score") { ui.read.textContent = "The test is the whole run made again five times, each time without one hand of the sentences: it does not move with the mistakes above."; return; }
  const [name, rest] = S.view === "text" && S.cursor >= 0 ? sentenceSays(r, S.cursor, S.given, S.times)
    : S.view === "weights" && S.word >= 0 ? wordSays(W, r, S.word, S.st)
      : mistakeSays(W, r, S.at);
  ui.read.replaceChildren(...(name ? [el("b", "", name)] : []), rest);
}

// ---------------------------------------------------------------- the words: which part each leans to, and one followed
function wordMark(t) {
  const i = S.col.get(t), l = S.lean;
  return { pressed: t === S.word, ring: l && i !== undefined && l.by[i] > 0 ? partName(l.to[i]) : null };
}
// each listed word's ring and whether it is followed, set on what is drawn: the list is not made again, so the word
// under a finger is still the one there when the finger comes up
function marksList() {
  if (!S.W) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const m = wordMark(+b.dataset.t);
    let ring = b.querySelector(".pg-place");
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    if (m.ring) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
  }
}
// a word followed, or let go: its lane on the strip, its row in the table, and its weights read out as they stand
function follow(t) {
  if (!S.r?.k || !(t >= 0)) return;
  S.word = S.word === t ? -1 : t;
  strip();
  marksList();
  for (const tr of ui.weights.children) {
    const on = S.word >= 0 && +tr.dataset.t === S.word;
    tr.classList.toggle("on", on);
    tr.querySelector(".pg-pick")?.setAttribute("aria-pressed", on ? "true" : "false");
  }
  says();
}

// ---------------------------------------------------------------- what a visitor does
// a sentence stood at in the text: what the run and the test say of it is read out
function sentence(s, show = false) {
  const last = ui.passages.querySelectorAll(".ws").length - 1;
  if (last < 0 || !S.r?.k) return;
  S.cursor = Math.max(0, Math.min(last, s));
  for (const e of ui.passages.querySelectorAll(".ws.at")) e.classList.remove("at");
  const at = ui.passages.querySelector(`.ws[data-s="${S.cursor}"]`);
  at?.classList.add("at");
  if (show) at?.scrollIntoView({ block: "nearest" });
  says();
}
// the next mistake made on a sentence, after the one stood at; from the first again after the last
function mistakeOn(s) {
  const { r } = S, on = [];
  for (let m = 0; m < mistakesOf(r); m++) if (r.taken[r.mistakes[3 * m + 1]] === s) on.push(m + 1);
  if (on.length) stand(on.find((m) => m > S.at) ?? on[0]);
}
function overStrip(e) {
  const lane = ui.lanes.querySelector(".ts-l");
  if (!lane || !S.r?.k || (e.type === "pointermove" && !e.buttons)) return;
  const box = lane.getBoundingClientRect();
  stand(mistakesBy(S.r, Math.max(0, Math.min(1, (e.clientX - box.left) / box.width))), true);
}
// the mistakes by the keyboard, in the weights and on the curve: a key a mistake
function stepKeys(e) {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const M = mistakesOf(S.r), to = { ArrowLeft: S.at - 1, ArrowRight: S.at + 1, Home: 0, End: M }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  stand(to);
}
ui.parts.addEventListener("change", () => { S.parts = +ui.parts.value; run(); });
ui.order.addEventListener("change", () => { S.order = +ui.order.value; run(); });
ui.passes.addEventListener("change", () => { S.passes = +ui.passes.value; run(); });
ui.replay.addEventListener("click", () => { if (!S.r) return; if (S.playing) { stop(); toAddress(); } else steps(0); });
ui.t.addEventListener("input", () => stand(+ui.t.value, true));
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) follow(+w.dataset.t); });
ui.weights.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) follow(+b.dataset.t); });
ui.strip.addEventListener("pointerdown", overStrip);
ui.strip.addEventListener("pointermove", overStrip);
ui.view.weights.addEventListener("keydown", stepKeys);
ui.view.curve.addEventListener("keydown", stepKeys);
// a sentence pressed is stood at; pressed again, the play goes to the next mistake made on it
ui.view.text.addEventListener("click", (e) => {
  const at = e.target.closest(".ws");
  if (!at || !S.r?.k) return;
  const s = +at.dataset.s;
  if (s === S.cursor) mistakeOn(s); else sentence(s);
});
ui.view.text.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const now = Math.max(0, S.cursor);
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (S.cursor < 0) sentence(0, true); else mistakeOn(S.cursor); return; }
  const to = { ArrowUp: now - 1, ArrowLeft: now - 1, ArrowDown: now + 1, ArrowRight: now + 1, Home: 0, End: Infinity }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  sentence(S.cursor < 0 && e.key.startsWith("Arrow") ? now : to, true);
});

// ---------------------------------------------------------------- the curve: the sentences right after each mistake
// a chart drawn at the size of its place, so its words are the page's size on a phone as on a laptop
function placeOf(pane) {
  const cs = getComputedStyle(pane);
  return { cs, width: Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))) };
}
const nice = (most, room) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((s) => most / s <= room) || 100000;
function drawCurve() {
  const { r } = S, pane = ui.view.curve, none = !r.k;
  ui.cnone.hidden = !none;
  ui.curve.toggleAttribute("hidden", none);
  ui.ccap.hidden = none;
  if (none) { S.chart = null; return; }
  const { cs, width } = placeOf(pane), M = mistakesOf(r), N = r.taken.length;
  // as tall as its place leaves it over its caption, where the frame sets the place's height
  const room = cs.maxHeight === "none" ? Math.floor(pane.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - ui.ccap.offsetHeight - 22) : 360;
  const height = Math.max(CURVE_LEAST, Math.min(360, Math.floor(width * 0.56), room));
  const m = { l: 44, r: 16, t: 24, b: 40 }, pw = width - m.l - m.r, ph = height - m.t - m.b;
  const x = (i) => m.l + (M ? (pw * i) / M : 0), y = (v) => m.t + ph - (ph * v) / N;
  const g = [];
  // every sentence right, the line the run climbs to
  const ys = nice(N, Math.max(2, Math.floor(ph / 34)));
  for (let v = 0; v < N - ys / 2; v += ys) g.push(svg("line", { class: v ? "ch-grid" : "ch-axis", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, num(v)));
  g.push(svg("line", { class: "pg-kline", x1: m.l, x2: m.l + pw, y1: y(N), y2: y(N) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(N) + 4, "text-anchor": "end" }, num(N)));
  g.push(svg("text", { class: "ch-tick", x: m.l - 36, y: m.t - 11 }, "right"));
  const xs = nice(M, Math.max(2, Math.floor(pw / 52)));
  for (let v = 0; v <= M; v += xs) g.push(svg("text", { class: "ch-tick", x: x(v), y: m.t + ph + 16, "text-anchor": "middle" }, num(v)));
  g.push(svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "mistakes made"));
  // where a pass ends: a line down, between its last mistake and the next pass's first
  const ends = [];
  for (let i = 1; i < M; i++) if (r.mistakes[3 * i] !== r.mistakes[3 * (i - 1)]) ends.push(i);
  if (ends.length) g.push(svg("path", { class: "tc-cut", d: ends.map((i) => `M${x(i - 0.5).toFixed(1)} ${m.t - 4}V${m.t + ph}`).join("") }));
  g.push(svg("path", { class: "pg-line pg-s1", d: `M${Array.from(r.right, (v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}` }));
  if (M <= DOTS_MOST) for (let i = 0; i <= M; i++) g.push(svg("circle", { class: "pg-d1 gg-pt", cx: x(i), cy: y(r.right[i]), r: 3.2 }));
  const cross = svg("line", { class: "ch-cross", y1: m.t - 4, y2: m.t + ph }), ring = svg("circle", { class: "tc-ring", r: 6 });
  g.push(cross, ring);
  ui.curve.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.curve.setAttribute("width", width); ui.curve.setAttribute("height", height);
  ui.curve.replaceChildren(...g);
  S.chart = { x, y, x0: m.l, pw, cross, ring, M };
  markCurve();
}
// the mistake stood at, set on what is drawn
function markCurve() {
  const c = S.chart, { r } = S;
  if (!c || !r || S.view !== "curve") return;
  const at = c.x(S.at);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.ring.setAttribute("cx", at); c.ring.setAttribute("cy", c.y(r.right[S.at]));
}
function overCurve(e) {
  const c = S.chart;
  if (!c || !c.M || (e.type === "pointermove" && !e.buttons)) return;
  const box = ui.curve.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.curve.viewBox.baseVal.width) / box.width;
  stand(Math.round(((px - c.x0) * c.M) / c.pw), true);
}
ui.curve.addEventListener("pointerdown", overCurve);
ui.curve.addEventListener("pointermove", overCurve);
new ResizeObserver(() => { if (S.view === "curve" && S.r) requestAnimationFrame(drawCurve); }).observe(ui.view.curve);

// ---------------------------------------------------------------- begin
fromAddress();
ui.parts.value = String(S.parts); ui.order.value = String(S.order); ui.passes.value = String(S.passes);
await begin(shown);
