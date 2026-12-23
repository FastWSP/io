// Squeeze the words, the playground's eighth play, on its page (/play/squeeze/). The frame it stands in is every
// play's (frame.js); this is what is this play's own: the slots a square each, the text with what the squeeze did to
// each sentence, the curve of every number of slots, and one sentence slot by slot (squeeze.js counts it, in the
// frame's Worker; squeeze-view.js writes what is shown, as it wrote the page's first run when the site was built).
// A move of the slots costs no run: the play counts every number of slots at once, and the page shows the one asked.
import { frame, $, el, svg, num } from "./frame.js";
import { pointed } from "../site/pointed.js";
import { PARTS, WAYS, SLOTS, DEFAULTS, partOf, reading, levelOf, slotIn } from "./squeeze.js";
import { gridHtml, gridSays, gridLabel, slotSays, wordSays, textHtml, markOf, sentenceSays, rowsHtml, curveSays, levelSays, ladderHtml, wordsHtml, viewSays, answerHtml, sumSays, whatOf, slotsSay, partAt, NONE } from "./squeeze-view.js";

const CURVE_LEAST = 200;                            // the curve's least height
const ui = {
  parts: $("pg-parts"), way: $("pg-way"), slots: $("pg-slots"), slotsOut: $("pg-slots-out"), sum: $("pg-sum"), what: $("pg-what"),
  grid: $("pg-grid"), gridCap: $("pg-grid-cap"), passages: $("pg-passages"), drawn: $("pg-drawn"),
  curve: $("pg-curve"), cnone: $("pg-curve-none"), ccap: $("pg-curve-cap"), table: $("pg-levels"), rows: $("pg-rows"),
  ladder: $("pg-ladder"), walk: $("pg-walk"), walkCap: $("pg-walk-cap"),
  view: { slots: $("pg-view-slots"), text: $("pg-view-text"), curve: $("pg-view-curve"), sentence: $("pg-view-sentence") },
  list: $("pg-list"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "squeeze",
  walking: "Squeezing…",
  listNote: "Beside a word, the slot it falls in. A word pressed is followed from slot to slot as the slots change.",
  ask: () => ({ parts: S.parts, way: S.way, pick: S.pick }),
  // another text is another run: its first sentence in view, no slot stood at and no word followed
  onText: () => { S.pick = 0; S.at = -1; S.hot = -1; S.word = -1; S.cursor = -1; asked = ""; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.read = []; S.chart = null;
    ui.grid.replaceChildren(); ui.gridCap.textContent = ""; ui.passages.replaceChildren(); ui.drawn.textContent = ""; ui.rows.replaceChildren(); ui.curve.replaceChildren();
    ui.ladder.replaceChildren(); ui.walk.replaceChildren(); ui.walkCap.textContent = ""; ui.read.textContent = ""; ui.sum.textContent = ""; ui.slotsOut.textContent = "–"; ui.slots.disabled = true;
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; if (view === "curve") drawCurve(); says(); toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => follow(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin, setView } = frame(play);
Object.assign(S, {
  parts: DEFAULTS.parts, way: DEFAULTS.way, slots: DEFAULTS.slots,   // the dials, and the number of slots shown
  pick: 0,                                                             // the sentence of the text in view
  at: -1, hot: -1, word: -1, cursor: -1,                               // the slot stood at and the one pointed at, the word followed, the sentence stood at in the text
  read: [], chart: null,                                               // each level as it was read, and the curve drawn
});
let shown = "slots";                                                   // the view the address asks for
let asked = "";                                                        // the word the address asks to follow, until the text is read

// the level shown: the one of the slots asked for, or the nearest the text has under it
const level = () => levelOf(S.r, S.slots);
// a level read, once: which words share each slot, and how each slot leans
const readOf = (i) => (S.read[i] ||= reading(S.W, S.r, i));

// ---------------------------------------------------------------- the address: a run on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (PARTS.includes(+q.get("parts"))) S.parts = +q.get("parts");
  const way = Number(q.get("way"));
  if (q.has("way") && Number.isInteger(way) && way >= 1 && way <= WAYS) S.way = way;
  if (SLOTS.includes(+q.get("slots"))) S.slots = +q.get("slots");
  if (q.get("view") in ui.view) shown = q.get("view");
  const s = Number(q.get("s"));
  if (q.has("s") && Number.isInteger(s) && s >= 1) S.pick = s - 1;
  asked = (q.get("word") || "").trim().toLowerCase();
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("parts", String(S.parts), String(DEFAULTS.parts));
  set("way", String(S.way), String(DEFAULTS.way));
  set("slots", String(S.slots), String(DEFAULTS.slots));
  set("view", S.view, "slots");
  set("s", S.pick ? String(S.pick + 1) : "", "");
  // a word of a visitor's own text stays out of the address: there it holds the dials and a sentence's number alone
  set("word", !S.name && S.W && S.word >= 0 ? S.W.shown[S.word] : "", "");
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}

// ---------------------------------------------------------------- a run done
// the run came back: the whole of it, or (`again`) another sentence of the text weighed by the networks as they stand
function done(again) {
  const { W, r } = S;
  if (!again) {
    S.read = [];
    S.hot = -1;
    // the word the address asked for, where the text has it
    if (asked) { const t = W.shown.indexOf(asked); S.word = t >= 0 ? t : W.terms.indexOf(asked); asked = ""; }
    if (!(S.word < r.terms)) S.word = -1;
    ui.slots.max = Math.max(0, r.levels.length - 1);
    ui.slots.disabled = !r.k;
    const [html, drawn] = textHtml(W, r, r.k ? level() : 0);
    ui.passages.innerHTML = html;
    ui.drawn.textContent = drawn;
    ui.view.text.scrollTop = 0;
    ui.view.slots.scrollTop = 0;
  }
  // the text settles what was asked for: a sentence the text does not have is its first
  if (r.view) S.pick = r.view.s;
  if (!(S.cursor >= 0 && S.cursor < r.n)) S.cursor = -1;
  paint();
  drawAnswer();
  toAddress();
}
function drawAnswer() {
  const { W, r } = S;
  if (r) ui.answer.innerHTML = answerHtml(W, r, r.k ? readOf(level()) : null, r.k ? level() : 0, S.c === null ? undefined : S.c);
}
// What the number of slots shown puts on what is drawn: the slider, the grid, the marks on the text's sentences, the
// table's row, the curve's mark, the sentence slot by slot, and each listed word's slot. The text is not written
// again, so a sentence under a finger stays there.
function paint() {
  const { W, r } = S;
  if (!r.k) {
    ui.slotsOut.textContent = "–"; ui.what.textContent = "nothing"; ui.sum.textContent = sumSays(r, 0);
    ui.grid.innerHTML = NONE; ui.grid.removeAttribute("aria-label"); ui.gridCap.textContent = "";
    ui.rows.innerHTML = rowsHtml(r, 0); ui.ladder.replaceChildren(); ui.walk.replaceChildren(); ui.walkCap.textContent = "The text is too short to divide into parts.";
    S.at = -1; S.word = -1;
    if (S.view === "curve") drawCurve();
    says();
    return;
  }
  const i = level(), R = readOf(i);
  // the word followed says which slot is stood at; a slot stood at that the slots no longer have is the one it fell into
  if (S.word >= 0) S.at = slotIn(r.low[S.word], R.slots);
  else if (S.at >= R.slots) S.at %= R.slots;
  ui.slots.value = i;
  ui.slotsOut.textContent = num(R.slots);
  ui.what.textContent = slotsSay(R.slots);
  ui.sum.textContent = sumSays(r, i);
  ui.grid.innerHTML = gridHtml(r, R, S.at);
  ui.grid.setAttribute("aria-label", gridLabel(r, R));
  ui.gridCap.textContent = gridSays(r, R);
  S.hot = -1;
  for (const e of ui.passages.querySelectorAll(".ws")) {
    const s = +e.dataset.s, m = markOf(partAt(r, s), r.at[i].to[s], r.own.to[s]);
    e.className = `ws${m.cls}${s === r.view.s ? " on" : ""}${s === S.cursor ? " at" : ""}`;
    if (m.says) e.dataset.says = m.says; else delete e.dataset.says;
  }
  ui.rows.innerHTML = rowsHtml(r, i);
  ui.ladder.innerHTML = ladderHtml(r, r.view, i);
  ui.walk.innerHTML = wordsHtml(W, r, R, r.view, i);
  ui.walkCap.textContent = viewSays(r, r.view, i);
  marksList();
  if (S.view === "curve") { if (S.chart) markCurve(); else drawCurve(); }
  says();
}
// what is read out under the view: of the slot pointed at or stood at, of the sentence stood at, of the level shown
function says() {
  const { W, r } = S;
  if (!r) { ui.read.textContent = ""; return; }
  if (!r.k) { ui.read.textContent = "The text is too short to divide into parts."; return; }
  const i = level(), R = readOf(i), put = ([name, rest]) => ui.read.replaceChildren(...(name ? [el("b", "", name)] : []), rest);
  if (S.view === "slots") return put(S.hot < 0 && S.word >= 0 ? wordSays(W, r, R, S.word) : slotSays(W, r, R, S.hot >= 0 ? S.hot : S.at));
  if (S.view === "text") {
    const s = S.cursor >= 0 ? S.cursor : r.view.s, [name, rest] = sentenceSays(r, i, s);
    return put([name, `${rest} ${s === r.view.s ? `It is the sentence in view: “the sentence” shows it slot by slot.` : "Press it again, or Enter, to see it slot by slot."}`]);
  }
  if (S.view === "curve") return put(levelSays(r, i));
  ui.read.textContent = `${whatOf(r.view)[0].toUpperCase()}${whatOf(r.view).slice(1)}, word by word. Press a number of slots to move the slots there, or a word to find its slot.`;
}

// ---------------------------------------------------------------- the words: the slot each falls in
function wordMark(t) {
  const r = S.r;
  return { pressed: t === S.word, ring: r?.k ? num(slotIn(r.low[t], r.levels[level()])) : null };
}
// each listed word's slot, set on what is drawn: the list is not made again, so the word under a finger is still the
// one there when the finger comes up
function marksList() {
  if (!S.r || !S.W) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const m = wordMark(+b.dataset.t);
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    let ring = b.querySelector(".pg-place");
    if (m.ring !== null) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
  }
}

// ---------------------------------------------------------------- what a visitor does
// the slots moved to another number: nothing runs, the page shows what the play counted there
function toLevel(i) {
  const r = S.r;
  if (!r?.k) return;
  const to = Math.max(0, Math.min(r.levels.length - 1, i));
  if (r.levels[to] === S.slots && to === level()) return;
  S.slots = r.levels[to];
  paint();
  drawAnswer();
  toAddress();
}
// a slot's square marked as the one stood at or pointed at, on what is drawn
const cell = (j) => ui.grid.querySelector(`.sq-c[data-j="${j}"]`);
// a slot pointed at: read out while the pointer is on it, and the slot stood at left where it is
function hot(j) {
  if (j === S.hot) return;
  ui.grid.querySelector(".sq-c.hot")?.classList.remove("hot");
  S.hot = j;
  if (j >= 0) cell(j)?.classList.add("hot");
  says();
}
// a slot stood at: by a press or by the keys. No word is followed then.
function stand(j, show = false) {
  const r = S.r;
  if (!r?.k) return;
  const last = Math.min(r.levels[level()], ui.grid.querySelectorAll(".sq-c").length) - 1;
  ui.grid.querySelector(".sq-c.on")?.classList.remove("on");
  ui.grid.querySelector(".sq-c.hot")?.classList.remove("hot");
  S.hot = -1; S.word = -1;
  S.at = Math.max(0, Math.min(last, j));
  const at = cell(S.at);
  at?.classList.add("on");
  if (show) at?.scrollIntoView({ block: "nearest" });
  marksList();
  says();
  toAddress();
}
// a word followed: its slot is the one stood at, at every number of slots
function follow(t) {
  const r = S.r;
  if (!r?.k || !(t >= 0 && t < r.terms)) return;
  S.word = t; S.hot = -1;
  setView("slots");
  paint();
  cell(S.at)?.scrollIntoView({ block: "nearest" });
  toAddress();
}
// a sentence of the text put in view: only that sentence is weighed, at every number of slots, by the networks as they stand
function weighSentence(s, show = false) {
  const { W, r } = S;
  if (!r?.k || !(s >= 0 && s < r.n)) return;
  S.pick = s; S.cursor = s;
  if (show) setView("sentence");
  run(partOf(W, r, s));
}
// a sentence stood at in the text: what the two networks say of it is read out, and nothing runs
function standAt(s, show = false) {
  const last = ui.passages.querySelectorAll(".ws").length - 1;
  if (last < 0) return;
  S.cursor = Math.max(0, Math.min(last, s));
  for (const e of ui.passages.querySelectorAll(".ws.at")) e.classList.remove("at");
  const at = ui.passages.querySelector(`.ws[data-s="${S.cursor}"]`);
  at?.classList.add("at");
  if (show) at?.scrollIntoView({ block: "nearest" });
  says();
}
ui.parts.addEventListener("change", () => { S.parts = +ui.parts.value; S.at = -1; run(); });
ui.way.addEventListener("change", () => { S.way = +ui.way.value; if (S.word < 0) S.at = -1; run(); });
ui.slots.addEventListener("input", () => toLevel(+ui.slots.value));
pointed(ui.grid, ".sq-c", (c) => hot(+c.dataset.j));
ui.grid.addEventListener("click", (e) => { const c = e.target.closest(".sq-c"); if (c) stand(+c.dataset.j); });
// the slots by the keyboard: a key a slot, a row up or down by the squares a row holds as it is drawn
ui.view.slots.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const cells = ui.grid.querySelectorAll(".sq-c"), last = cells.length - 1;
  if (last < 0) return;
  let row = 1;
  while (row <= last && cells[row].offsetTop === cells[0].offsetTop) row++;
  const now = Math.max(0, S.at), to = { ArrowLeft: now - 1, ArrowRight: now + 1, ArrowUp: now - row, ArrowDown: now + row, Home: 0, End: last }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  stand(S.at < 0 && e.key.startsWith("Arrow") ? 0 : to < 0 || to > last ? now : to, true);
});
// a sentence pressed is stood at; pressed again, it is put in view
ui.view.text.addEventListener("click", (e) => {
  const at = e.target.closest(".ws");
  if (!at || !S.r?.k) return;
  const s = +at.dataset.s;
  if (s === S.cursor) weighSentence(s, true); else standAt(s);
});
ui.view.text.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const now = S.cursor >= 0 ? S.cursor : S.r.view.s;
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return weighSentence(now, true); }
  const to = { ArrowUp: now - 1, ArrowLeft: now - 1, ArrowDown: now + 1, ArrowRight: now + 1, Home: 0, End: Infinity }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  standAt(S.cursor < 0 && e.key.startsWith("Arrow") ? now : to, true);
});
ui.rows.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) toLevel(+b.dataset.level); });
ui.ladder.addEventListener("click", (e) => { const b = e.target.closest(".sq-step"); if (b) toLevel(+b.dataset.level); });
ui.walk.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) follow(+b.dataset.t); });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) follow(+w.dataset.t); });
// the slots by the keyboard, on the curve and on the sentence: a key a number of slots
function levelKeys(e) {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const now = level(), to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, Home: 0, End: S.r.levels.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  toLevel(to);
}
ui.view.curve.addEventListener("keydown", levelKeys);
ui.view.sentence.addEventListener("keydown", levelKeys);

// ---------------------------------------------------------------- the curve: the sentences right at each number of slots
// a chart drawn at the size of its place, so its words are the page's size on a phone as on a laptop
function placeOf(pane) {
  const cs = getComputedStyle(pane);
  return Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
}
const nice = (most, room) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((s) => most / s <= room) || 100000;
function drawCurve() {
  const { r } = S, none = !r.k;
  ui.cnone.hidden = !none;
  ui.curve.toggleAttribute("hidden", none);
  ui.ccap.hidden = none;
  ui.table.hidden = none;
  if (none) { S.chart = null; return; }
  const width = placeOf(ui.view.curve), N = r.n, last = r.at.length - 1, own = r.own.right;
  const height = Math.max(CURVE_LEAST, Math.min(300, Math.floor(width * 0.5)));
  const m = { l: 44, r: 16, t: 26, b: 40 }, pw = width - m.l - m.r, ph = height - m.t - m.b;
  const x = (i) => m.l + (last ? (pw * i) / last : pw / 2), y = (v) => m.t + ph - (ph * v) / N;
  const g = [];
  const ys = nice(N, Math.max(2, Math.floor(ph / 34)));
  for (let v = 0; v <= N; v += ys) g.push(svg("line", { class: v ? "ch-grid" : "ch-axis", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, num(v)));
  g.push(svg("text", { class: "ch-tick", x: m.l - 36, y: m.t - 13 }, "right"));
  // every word its own: a dashed line across, named at its end
  g.push(svg("line", { class: "pg-kline", x1: m.l, x2: m.l + pw, y1: y(own), y2: y(own) }), svg("text", { class: "ch-tick sq-ownt", x: m.l + pw, y: y(own) - 6, "text-anchor": "end" }, `every word its own: ${num(own)}`));
  // a number of slots under each point, as many as have room
  const every = Math.max(1, Math.ceil(46 / (last ? pw / last : pw)));
  r.at.forEach((lv, i) => { if ((last - i) % every === 0) g.push(svg("text", { class: "ch-tick", x: x(i), y: m.t + ph + 16, "text-anchor": "middle" }, num(lv.slots))); });
  g.push(svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "slots"));
  if (last) g.push(svg("path", { class: "pg-line pg-s1", d: `M${r.at.map((lv, i) => `${x(i).toFixed(1)} ${y(lv.right).toFixed(1)}`).join("L")}` }));
  r.at.forEach((lv, i) => g.push(svg("circle", { class: "pg-d1 gg-pt", cx: x(i), cy: y(lv.right), r: 4 })));
  const cross = svg("line", { class: "ch-cross", y1: m.t - 4, y2: m.t + ph }), ring = svg("circle", { class: "tc-ring", r: 7 });
  g.push(cross, ring);
  ui.curve.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.curve.setAttribute("width", width); ui.curve.setAttribute("height", height);
  ui.curve.setAttribute("aria-label", curveSays(r));
  ui.curve.replaceChildren(...g);
  S.chart = { x, y, x0: m.l, pw, cross, ring, last };
  markCurve();
}
// the number of slots shown, set on what is drawn
function markCurve() {
  const c = S.chart, { r } = S;
  if (!c || !r?.k || S.view !== "curve") return;
  const i = level(), at = c.x(i);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.ring.setAttribute("cx", at); c.ring.setAttribute("cy", c.y(r.at[i].right));
}
function overCurve(e) {
  const c = S.chart;
  if (!c || !c.last || (e.type === "pointermove" && !e.buttons)) return;
  const box = ui.curve.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.curve.viewBox.baseVal.width) / box.width;
  toLevel(Math.round(((px - c.x0) * c.last) / c.pw));
}
ui.curve.addEventListener("pointerdown", overCurve);
ui.curve.addEventListener("pointermove", overCurve);
new ResizeObserver(() => { if (S.view === "curve" && S.r) requestAnimationFrame(drawCurve); }).observe(ui.view.curve);

// ---------------------------------------------------------------- begin
fromAddress();
ui.parts.value = String(S.parts); ui.way.value = String(S.way);
await begin(shown);
