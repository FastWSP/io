// Where it stops, the playground's ninth play, on its page (/play/stops/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the text a line a sentence as the list cuts it, the types with their
// scores against the threshold, one type taken apart, and the curve of the cut as the text is read (stops.js counts
// it, in the frame's Worker; stops-view.js writes what is shown, as it wrote the page's first run when the site was
// built). The play keeps the list as it stood after every step, so reading less or more of the text costs no run.
import { frame, $, el, svg, num, calm } from "./frame.js";
import { pointed } from "../site/pointed.js";
import { SHOWN } from "./words.js";
import { NAME, TEXT, KEY } from "./stops-text.js";
import { THRESHOLDS, DEFAULTS, ABBREVIATION, UNDECIDED, typesOf, orderOf, storyOf, cutAt, cutGiven, marksOf, sightsOf } from "./stops.js";
import { count, whatSays, sumSays, markOf, textHtml, stopSays, typesHtml, typesNote, typeSays, makeHtml, sightsHtml, typeChartSays, changesHtml, curveSays, stepSays, answerHtml, scoreSays, thresholdOf, drawnOf, SIGHTS_MOST } from "./stops-view.js";

const CURVE_LEAST = 200;                            // a chart's least height
const READ_MS = 6500, TICK_LEAST = 70, TICK_MOST = 260;   // the text read through in about so long, a step no shorter and no longer than these
const LISTED = SHOWN.terms;
const ui = {
  thr: $("pg-thr"), replay: $("pg-replay"), so: $("pg-so"), soOut: $("pg-so-out"), sum: $("pg-sum"), what: $("pg-what"),
  passages: $("pg-passages"), drawn: $("pg-drawn"),
  types: $("pg-types"), typesNote: $("pg-types-note"),
  typeCap: $("pg-type-cap"), make: $("pg-make"), tchart: $("pg-tchart"), sights: $("pg-sights"),
  curve: $("pg-curve"), rows: $("pg-rows"),
  view: { text: $("pg-view-text"), types: $("pg-view-types"), type: $("pg-view-type"), curve: $("pg-view-curve") },
  list: $("pg-list"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "stops",
  walking: "Reading the text piece by piece…",
  // the text this play opens with is its own: one with full stops inside its sentences, and its sentences known
  text: { name: NAME, text: TEXT },
  ask: () => ({ threshold: S.threshold, ...(S.name ? {} : { key: KEY }) }),
  onStart: () => stop(),
  // another text is another run: read from its start, with no type in view and no full stop stood at
  onText: () => { S.type = -1; S.cursor = -1; S.hot = -1; S.hotType = -1; S.at = -1; S.auto = !calm; asked = ""; askedAt = null; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.story = null; S.order = null; S.types = null; S.held = null; S.chart = null; S.tchart = null; S.sights = null;
    ui.passages.replaceChildren(); ui.drawn.textContent = ""; ui.types.replaceChildren(); ui.typesNote.textContent = ""; ui.make.replaceChildren(); ui.sights.replaceChildren(); ui.typeCap.textContent = "";
    ui.tchart.replaceChildren(); ui.curve.replaceChildren(); ui.rows.replaceChildren(); ui.read.textContent = ""; ui.sum.textContent = ""; ui.soOut.textContent = "–"; ui.so.disabled = true; ui.replay.disabled = true;
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; paint(view); says(); toAddress(); },
  listOf,
  onList: marksList,
  pick: (t) => pickType(t, true),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin, setView, drawList } = frame(play);
Object.assign(S, {
  threshold: DEFAULTS.threshold,                    // the dial
  at: -1,                                           // the step shown: how much of the text is read
  type: -1,                                         // the type in view
  cursor: -1, hot: -1, hotType: -1,                 // the full stop stood at in the text and the one pointed at (a piece each), the type pointed at
  story: null, order: null, types: null, held: null, sights: null,   // the run step by step, the types' one order, each stopper's type, the cut of the step shown, the places of the type in view
  chart: null, tchart: null,                        // the two charts drawn
  timer: 0, playing: false, auto: !calm,            // the text being read through, and whether a run is read through once it is in
});
let shown = "text";                                 // the view the address asks for
let asked = "", askedAt = null;                     // the type and the step the address asks for, until the text is read

// ---------------------------------------------------------------- the address: a run on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (THRESHOLDS.includes(q.get("thr"))) S.threshold = q.get("thr");
  if (q.get("view") in ui.view) shown = q.get("view");
  const at = Number(q.get("at"));
  if (q.has("at") && Number.isInteger(at) && at >= 0) askedAt = at;
  asked = (q.get("type") || "").trim().toLowerCase();
  // a link to a step or a type is stood at, not read through
  if (askedAt !== null || asked) S.auto = false;
}
// The address holds the dial, the view and the step: numbers alone, so it is the same on a text of a visitor's own.
// A type is put in it only on the text built in.
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("thr", S.threshold, DEFAULTS.threshold);
  set("view", S.view, "text");
  set("at", S.r && S.at >= 0 && S.at < S.r.steps ? String(S.at) : "", "");
  set("type", !S.name && S.r && S.type >= 0 && S.type !== S.order[0] ? S.r.words[S.type] : "", "");
  clearTimeout(resting);
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}
// a step is stood at with every move of a drag along the slider or a chart, so the address follows once that rests
let resting = 0;
function addressSoon() {
  clearTimeout(resting);
  resting = setTimeout(toAddress, 120);
}

// ---------------------------------------------------------------- a run done
function done() {
  const { r } = S, T = r.words.length;
  S.story = storyOf(r); S.order = orderOf(r); S.types = typesOf(r); S.chart = null; S.tchart = null; S.sights = null;
  S.hot = -1; S.hotType = -1;
  // the type the address asked for, where the text has it; else the type in view, or the one that ends with the highest score
  if (asked) { S.type = r.words.indexOf(asked); asked = ""; }
  if (!(S.type >= 0 && S.type < T)) S.type = T ? S.order[0] : -1;
  if (!(S.cursor >= 0 && S.cursor < r.n && r.single[S.cursor])) S.cursor = -1;
  ui.thr.value = S.threshold;
  ui.so.max = r.steps; ui.so.disabled = false; ui.replay.disabled = false;
  // the step to stand at: the one a link asks for, the one stood at before the dial moved, or the last
  const to = askedAt !== null ? Math.min(askedAt, r.steps) : S.at >= 0 && S.at <= r.steps ? S.at : r.steps;
  const [html, drawn] = textHtml(r, to);
  ui.passages.innerHTML = html;
  ui.drawn.textContent = drawn;
  ui.typesNote.textContent = typesNote(r, S.order);
  // the two columns of mistakes are there where the text's own sentences are known
  ui.view.curve.classList.toggle("nokey", !r.truth);
  drawList();
  drawAnswer();
  const read = S.auto && askedAt === null;
  S.auto = false; askedAt = null;
  if (read) walk(0);
  else { show(to); toAddress(); }
}
function drawAnswer() {
  if (S.r && S.story) ui.answer.innerHTML = answerHtml(S.r, S.story, S.c === null ? undefined : S.c);
}

// ---------------------------------------------------------------- the text read as far as a step
// A step put on everything drawn: the slider and the line of the run, the list's marks, the view shown, and what is
// read out. Of the text, only classes and a few words change: a word under a finger stays where it is.
function show(i) {
  const { r } = S;
  S.at = Math.max(0, Math.min(r.steps, Math.round(i)));
  S.held = cutAt(r, S.at, S.types);
  ui.so.value = S.at;
  ui.soOut.textContent = num(r.at[S.at]);
  ui.what.textContent = whatSays(r, S.at);
  ui.sum.textContent = sumSays(r, S.story[S.at]);
  marksList();
  paint(S.view);
  says();
}
// what a view shows of the step stood at
function paint(view) {
  const { r } = S;
  if (!r || !S.story) return;
  if (view === "text") {
    for (const e of ui.passages.querySelectorAll(".ws-p")) e.classList.toggle("un", +e.dataset.x >= r.at[S.at]);
    for (const e of ui.passages.querySelectorAll(".ws-m")) {
      const x = +e.dataset.x, m = markOf(r, x, !!S.held[x]), cls = `ws-m${m.cls}`;
      if (e.className !== cls) e.className = cls;
      if (m.says) { if (e.dataset.says !== m.says) e.dataset.says = m.says; } else if (e.dataset.says) delete e.dataset.says;
    }
    for (const e of ui.passages.querySelectorAll(".ws-e")) {
      const x = +e.dataset.x, cls = `ws-e${S.held[x] ? " on" : ""}${S.types[r.word[x]] === S.type && S.type >= 0 ? " pk" : ""}${x === S.cursor ? " at" : ""}${x === S.hot ? " hot" : ""}`;
      if (e.className !== cls) e.className = cls;
    }
    for (const e of ui.passages.querySelectorAll(".ws-t")) e.classList.toggle("pk", +e.dataset.t === S.type);
  } else if (view === "types") {
    ui.types.innerHTML = typesHtml(r, S.order, S.at, S.type);
    if (S.hotType >= 0) for (const tr of ui.types.querySelectorAll(`tr[data-t="${S.hotType}"]`)) tr.classList.add("hot");
  } else if (view === "type") {
    const [name, rest] = typeSays(r, S.at, S.type);
    ui.typeCap.replaceChildren(...(name ? [el("b", "", name)] : []), rest);
    ui.make.innerHTML = makeHtml(r, S.at, S.type);
    if (S.type >= 0 && S.sights?.t !== S.type) S.sights = { t: S.type, found: sightsOf(r, S.type, SIGHTS_MOST) };
    ui.sights.innerHTML = S.type >= 0 ? sightsHtml(r, S.type, S.at, S.sights.found) : "";
    if (S.tchart?.t === S.type) markType(); else drawType();
  } else if (view === "curve") {
    ui.rows.innerHTML = changesHtml(r, S.story, S.at);
    if (S.chart) markCurve(); else drawCurve();
  }
}
// what is read out under the view: of the full stop pointed at or stood at, of a type, of the step
function says() {
  const { r } = S;
  if (!r || !S.story) { ui.read.textContent = ""; return; }
  const [name, rest] = S.view === "text" ? stopSays(r, S.at, S.hot >= 0 ? S.hot : S.cursor, S.types, S.held)
    : S.view === "types" ? typeSays(r, S.at, S.hotType >= 0 ? S.hotType : S.type)
    : S.view === "type" ? ["", S.type >= 0 ? `Above, the score of ${r.words[S.type]} as far as the text is read, and the places it stands. Press a place, or the chart, to read the text as far as there.` : "No word of this text stands before a single full stop."]
    : stepSays(r, S.story, S.at);
  ui.read.replaceChildren(...(name ? [el("b", "", name)] : []), rest);
}
function stop() {
  clearTimeout(S.timer);
  S.playing = false;
  ui.replay.setAttribute("aria-pressed", "false");
  ui.replay.textContent = "Read it again";
}
// the text read through from a step to its end, each step a while on the screen
function walk(from = 0) {
  stop();
  const last = S.r.steps, wait = Math.max(TICK_LEAST, Math.min(TICK_MOST, READ_MS / last));
  S.playing = true;
  ui.replay.setAttribute("aria-pressed", "true");
  ui.replay.textContent = "Stop";
  const tick = (i) => {
    show(i);
    if (i < last) S.timer = setTimeout(() => tick(i + 1), wait);
    else { stop(); toAddress(); }
  };
  tick(Math.min(from, last));
}
// a step stood at by hand: the reading stops there
function stand(i, soon = false) {
  if (!S.r || !S.story) return;
  stop();
  show(i);
  if (soon) addressSoon(); else toAddress();
}

// ---------------------------------------------------------------- the types, to pick from
// a type in the list: whether it is the one in view, a ring where the step makes it an abbreviation, and its counts
function wordMark(t) {
  const { r } = S, x = Math.max(0, S.at) * r.words.length + t, k = r.k[x], v = r.v[x];
  return { pressed: t === S.type, ring: v === ABBREVIATION ? "abbr" : v === UNDECIDED ? "?" : null, n: k ? `${k}/${k + r.c[x]}` : "–" };
}
// what the frame lists for this play: the types that stand before a full stop, in their one order
function listOf(want) {
  const { r } = S;
  if (!r || !S.order) return { rows: [], note: "The words that stand before a full stop are listed here once the play has run." };
  const ts = want ? S.order.filter((t) => r.words[t].includes(want)) : S.order, T = r.words.length;
  return {
    rows: ts.slice(0, LISTED).map((t) => ({ t, word: r.words[t], ...wordMark(t) })),
    note: want ? `${num(ts.length)} of the text's ${count(T, "type")}${ts.length > LISTED ? `, the first ${LISTED} listed` : ""}.`
      : `${count(T, "type")} before a full stop, among ${count(r.tokens[r.steps], "token")}${T > LISTED ? `: the ${LISTED} that end with the highest scores are listed, and Find reaches the rest` : ""}. Beside each, how often it has stood before a full stop, of the times it has stood at all, as far as the text is read. Ringed: an abbreviation by its counts.`,
  };
}
// each listed type's marks, set on what is drawn: the list is not made again, so the type under a finger is still
// the one there when the finger comes up
function marksList() {
  if (!S.r || !S.order) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const m = wordMark(+b.dataset.t), n = b.querySelector(".pg-n");
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    let ring = b.querySelector(".pg-place");
    if (m.ring !== null) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, n); } if (ring.textContent !== m.ring) ring.textContent = m.ring; }
    else ring?.remove();
    if (n.textContent !== m.n) n.textContent = m.n;
  }
}

// ---------------------------------------------------------------- what a visitor does
// a type put in view: marked wherever it stands; `open` shows it taken apart
function pickType(t, open = false) {
  const { r } = S;
  if (!r || !S.order || !(t >= 0 && t < r.words.length)) return;
  S.type = t; S.hotType = -1;
  marksList();
  if (open && S.view !== "type") setView("type");
  else { paint(S.view); says(); toAddress(); }
  if (S.view === "types") ui.types.querySelector(`tr[data-t="${t}"]`)?.scrollIntoView({ block: "nearest" });
}
// a full stop pointed at in the text: read out while the pointer is on it, and the one stood at left where it is
function hot(x) {
  if (x === S.hot) return;
  ui.passages.querySelector(".ws-e.hot")?.classList.remove("hot");
  S.hot = x;
  if (x >= 0) ui.passages.querySelector(`.ws-e[data-x="${x}"]`)?.classList.add("hot");
  says();
}
// a full stop stood at, by a press or by the keys
function standAt(x, scroll = false) {
  const { r } = S;
  if (!r) return;
  ui.passages.querySelector(".ws-e.at")?.classList.remove("at");
  ui.passages.querySelector(".ws-e.hot")?.classList.remove("hot");
  S.cursor = x; S.hot = -1;
  const at = ui.passages.querySelector(`.ws-e[data-x="${x}"]`);
  at?.classList.add("at");
  if (scroll) at?.scrollIntoView({ block: "nearest" });
  says();
}
// a type pointed at in the table
function hotType(t) {
  if (t === S.hotType) return;
  for (const tr of ui.types.querySelectorAll("tr.hot")) tr.classList.remove("hot");
  S.hotType = t;
  if (t >= 0) for (const tr of ui.types.querySelectorAll(`tr[data-t="${t}"]`)) tr.classList.add("hot");
  says();
}
ui.thr.addEventListener("change", () => { S.threshold = ui.thr.value; run(); });
ui.replay.addEventListener("click", () => { if (!S.r || !S.story) return; if (S.playing) { stop(); toAddress(); } else walk(0); });
ui.so.addEventListener("input", () => stand(+ui.so.value, true));
pointed(ui.passages, ".ws-e", (e) => hot(+e.dataset.x));
pointed(ui.types, "tr[data-t]", (tr) => hotType(+tr.dataset.t));
// a word in bold pressed is stood at, and its type put in view; pressed again, the type is shown taken apart
ui.view.text.addEventListener("click", (e) => {
  const { r } = S;
  if (!r || !S.story) return;
  const end = e.target.closest(".ws-e"), other = e.target.closest(".ws-t");
  if (end) {
    const x = +end.dataset.x, t = S.types[r.word[x]], again = x === S.cursor;
    standAt(x);
    if (t >= 0) pickType(t, again);
  } else if (other) pickType(+other.dataset.t);
});
// the keys, on every view: left and right read less or more of the text
function stepKeys(e) {
  const { r } = S, to = { ArrowLeft: S.at - 1, ArrowRight: S.at + 1, Home: 0, End: r.steps }[e.key];
  if (to === undefined) return false;
  e.preventDefault();
  stand(to);
  return true;
}
ui.view.text.addEventListener("keydown", (e) => {
  const { r } = S;
  if (e.target !== e.currentTarget || !r || !S.story || stepKeys(e)) return;
  const ends = [...ui.passages.querySelectorAll(".ws-e")].map((b) => +b.dataset.x);
  if (!ends.length) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    const t = S.cursor >= 0 ? S.types[r.word[S.cursor]] : -1;
    if (t >= 0) pickType(t, true);
    return;
  }
  const now = ends.indexOf(S.cursor), to = { ArrowUp: now - 1, ArrowDown: now + 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  standAt(ends[now < 0 ? 0 : Math.max(0, Math.min(ends.length - 1, to))], true);
});
ui.view.types.addEventListener("keydown", (e) => {
  const { r } = S;
  if (e.target !== e.currentTarget || !r || !S.story || stepKeys(e)) return;
  const rows = drawnOf(S.order, S.type);
  if (!rows.length) return;
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return pickType(S.type, true); }
  const now = rows.indexOf(S.type), to = { ArrowUp: now - 1, ArrowDown: now + 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  pickType(rows[Math.max(0, Math.min(rows.length - 1, to))]);
});
// on the charts every arrow reads less or more
function chartKeys(e) {
  if (e.target !== e.currentTarget || !S.r || !S.story || stepKeys(e)) return;
  const to = { ArrowDown: S.at - 1, ArrowUp: S.at + 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  stand(to);
}
ui.view.type.addEventListener("keydown", chartKeys);
ui.view.curve.addEventListener("keydown", chartKeys);
ui.types.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) pickType(+b.dataset.t, b.getAttribute("aria-pressed") === "true"); });
ui.sights.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) stand(+b.dataset.step); });
ui.rows.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) stand(+b.dataset.step); });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) pickType(+w.dataset.t, +w.dataset.t === S.type); });

// ---------------------------------------------------------------- the charts
// a chart drawn at the size of its place, so its words are the page's size on a phone as on a laptop
function placeOf(pane) {
  const cs = getComputedStyle(pane);
  return Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
}
const nice = (most, room) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((s) => most / s <= room) || 100000;
// a step between an axis's lines for numbers that need not be whole: one, two or five of a power of ten, and how many decimal places it has
function fine(range, room) {
  for (let e = -6; e < 9; e++) for (const m of [1, 2, 5]) if (range / (m * 10 ** e) <= room) return [m * 10 ** e, Math.max(0, -e)];
  return [10 ** 9, 0];
}
// how much is read, under the steps that have room for it
function stepsAxis(g, r, x, m, pw, ph, height) {
  const last = r.steps, every = Math.max(1, Math.ceil(46 / (pw / last)));
  for (let i = 0; i <= last; i++) if ((last - i) % every === 0) g.push(svg("text", { class: "ch-tick", x: x(i), y: m.t + ph + 16, "text-anchor": "middle" }, num(r.at[i])));
  g.push(svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "pieces read"));
}
// The curve: how many sentences the whole text is, cut with the list as it stands at each step. Its axis begins
// near the least of them, not at nought: the line is read by where it stands against the lines across.
function drawCurve() {
  const { r } = S, story = S.story, last = r.steps, width = placeOf(ui.view.curve);
  const height = Math.max(CURVE_LEAST, Math.min(300, Math.floor(width * 0.5)));
  const m = { l: 44, r: 16, t: 26, b: 40 }, pw = width - m.l - m.r, ph = height - m.t - m.b;
  const refs = [["the list delivered", marksOf(r, cutGiven(r)).sentences], ...(r.truth ? [["the text's own", r.key.length]] : [])];
  const all = [...story.map((s) => s.sentences), ...refs.map((x) => x[1])];
  const ys = nice(Math.max(1, Math.max(...all) - Math.min(...all)), Math.max(2, Math.floor(ph / 34)));
  const lo = Math.floor(Math.min(...all) / ys) * ys, hi = Math.max(lo + ys, Math.ceil(Math.max(...all) / ys) * ys);
  const x = (i) => m.l + (pw * i) / last, y = (v) => m.t + ph - (ph * (v - lo)) / (hi - lo);
  const g = [];
  for (let v = lo; v <= hi; v += ys) g.push(svg("line", { class: v === lo ? "ch-axis" : "ch-grid", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, num(v)));
  g.push(svg("text", { class: "ch-tick", x: m.l - 36, y: m.t - 13 }, "sentences"));
  // the cuts to hold it against: a dashed line each, named at its left end, the lower of two that lie close named under its line
  const lines = refs.map(([name, v]) => ({ name, v, at: y(v) })).sort((a, b) => a.at - b.at);
  lines.forEach((l, j) => {
    const under = j > 0 && l.at - lines[j - 1].at < 15;
    g.push(svg("line", { class: "pg-kline", x1: m.l, x2: m.l + pw, y1: l.at, y2: l.at }), svg("text", { class: "ch-tick ws-ref", x: m.l + 6, y: under ? l.at + 13 : l.at - 5 }, `${l.name}: ${num(l.v)}`));
  });
  stepsAxis(g, r, x, m, pw, ph, height);
  g.push(svg("path", { class: "pg-line pg-s1", d: `M${story.map((s) => `${x(s.i).toFixed(1)} ${y(s.sentences).toFixed(1)}`).join("L")}` }));
  // a dot where the list changed
  for (const s of story) if (s.joined.length || s.left.length) g.push(svg("circle", { class: "pg-d1 gg-pt", cx: x(s.i), cy: y(s.sentences), r: 4 }));
  const cross = svg("line", { class: "ch-cross", y1: m.t - 4, y2: m.t + ph }), ring = svg("circle", { class: "tc-ring", r: 7 });
  g.push(cross, ring);
  ui.curve.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.curve.setAttribute("width", width); ui.curve.setAttribute("height", height);
  ui.curve.setAttribute("aria-label", curveSays(r, story));
  ui.curve.replaceChildren(...g);
  S.chart = { x, y, x0: m.l, pw, cross, ring, last };
  markCurve();
}
// the step stood at, set on the curve
function markCurve() {
  const c = S.chart;
  if (!c || !S.story || S.view !== "curve") return;
  const at = c.x(S.at);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.ring.setAttribute("cx", at); c.ring.setAttribute("cy", c.y(S.story[S.at].sentences));
}
// One type's score at every step from its first full stop, with the threshold a line across: a dot where the type
// is read before a full stop, a square where without one. The axis reaches from nought, or from the least score
// where that is under nought, to the highest score, and no less far than a little over the threshold.
function drawType() {
  const { r } = S, t = S.type, none = !(t >= 0);
  ui.tchart.toggleAttribute("hidden", none);
  if (none) { S.tchart = null; ui.tchart.replaceChildren(); return; }
  const T = r.words.length, last = r.steps, width = placeOf(ui.view.type);
  const height = Math.max(190, Math.min(260, Math.floor(width * 0.42)));
  const m = { l: 56, r: 16, t: 26, b: 40 }, pw = width - m.l - m.r, ph = height - m.t - m.b, th = thresholdOf(r);
  let first = 1;
  while (first < last && !r.k[first * T + t]) first++;
  let least = 0, most = th * 1.25;
  for (let i = first; i <= last; i++) { const s = r.lo[i * T + t]; if (s < least) least = s; if (s > most) most = s; }
  const [ys, places] = fine(most - least, Math.max(2, Math.floor(ph / 34))), lo = Math.floor(least / ys + 1e-9) * ys, hi = Math.ceil(most / ys - 1e-9) * ys;
  const x = (i) => m.l + (pw * i) / last, y = (v) => m.t + ph - (ph * (v - lo)) / (hi - lo), at = (i) => y(r.lo[i * T + t]);
  const g = [];
  for (let j = 0; lo + j * ys <= hi + ys / 2; j++) {
    const v = lo + j * ys, zero = Math.abs(v) < ys / 2;
    g.push(svg("line", { class: zero ? "ch-axis" : "ch-grid", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, zero ? "0" : `${v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: places, maximumFractionDigits: places })}`));
  }
  g.push(svg("text", { class: "ch-tick", x: m.l - 48, y: m.t - 13 }, "score"));
  g.push(svg("line", { class: "pg-kline", x1: m.l, x2: m.l + pw, y1: y(th), y2: y(th) }), svg("text", { class: "ch-tick ws-ref", x: m.l + 6, y: y(th) - 5 }, `the threshold, ${r.threshold}`));
  stepsAxis(g, r, x, m, pw, ph, height);
  const pts = [];
  for (let i = first; i <= last; i++) pts.push(`${x(i).toFixed(1)} ${at(i).toFixed(1)}`);
  if (pts.length > 1) g.push(svg("path", { class: "pg-line pg-s1", d: `M${pts.join("L")}` }));
  for (let i = first; i <= last; i++) {
    const now = i * T + t, was = (i - 1) * T + t;
    if (r.c[now] > r.c[was] && r.k[was]) g.push(svg("rect", { class: "ws-sq gg-pt", x: x(i) - 4, y: at(i) - 4, width: 8, height: 8 }));
    if (r.k[now] > r.k[was]) g.push(svg("circle", { class: "pg-d1 gg-pt", cx: x(i), cy: at(i), r: 4 }));
  }
  const cross = svg("line", { class: "ch-cross", y1: m.t - 4, y2: m.t + ph }), ring = svg("circle", { class: "tc-ring", r: 7 });
  g.push(cross, ring);
  ui.tchart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.tchart.setAttribute("width", width); ui.tchart.setAttribute("height", height);
  ui.tchart.setAttribute("aria-label", typeChartSays(r, t));
  ui.tchart.replaceChildren(...g);
  S.tchart = { t, x, at, x0: m.l, pw, cross, ring, last, first };
  markType();
}
// the step stood at, set on the chart of one type: the ring where the type has been met by then
function markType() {
  const c = S.tchart;
  if (!c || S.view !== "type") return;
  const px = c.x(S.at), met = S.at >= c.first;
  c.cross.setAttribute("x1", px); c.cross.setAttribute("x2", px);
  c.ring.toggleAttribute("hidden", !met);
  if (met) { c.ring.setAttribute("cx", px); c.ring.setAttribute("cy", c.at(S.at)); }
}
// a press on a chart, or a drag along it, reads the text as far as the step under it
const over = (chart, of) => (e) => {
  const c = of();
  if (!c || (e.type === "pointermove" && !e.buttons)) return;
  const box = chart.getBoundingClientRect(), px = ((e.clientX - box.left) * chart.viewBox.baseVal.width) / box.width;
  stand(Math.round(((px - c.x0) * c.last) / c.pw), true);
};
for (const [chart, of] of [[ui.curve, () => S.chart], [ui.tchart, () => S.tchart]]) {
  chart.addEventListener("pointerdown", over(chart, of));
  chart.addEventListener("pointermove", over(chart, of));
}
new ResizeObserver(() => { if (S.view === "curve" && S.r && S.story) requestAnimationFrame(drawCurve); }).observe(ui.view.curve);
new ResizeObserver(() => { if (S.view === "type" && S.r && S.story) requestAnimationFrame(drawType); }).observe(ui.view.type);

// ---------------------------------------------------------------- begin
fromAddress();
ui.thr.value = S.threshold;
await begin(shown);
