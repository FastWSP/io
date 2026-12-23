// Where it turns, the playground's fourth play, on its page (/play/turns/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the text in one run with a mark at every gap, the strip of the text
// end to end, the curve of every gap's score and depth, the probes of the two measures, and the turns a reader marks
// (turns.js counts it, in the frame's Worker; turns-view.js writes what is shown, as it wrote the page's first run
// when the site was built).
import { frame, $, el, svg, num } from "./frame.js";
import { WS, KS, CUTOFFS, DEFAULTS, TURNS_MOST, LANES, value, cutsOf, blocksOf, sidesOf, cutoffDepth, spread, probes, turnsOf } from "./turns.js";
import { textHtml, marksOf, stripHtml, stripSays, rowsHtml, answerHtml, sumSays, after, esc } from "./turns-view.js";

const WORDS_MOST = 200;                             // the most characters of a link's words
const CURVE_LEAST = 250, CURVE_TIGHT = 186;            // the curve's least height, and its least in a low place
const DOTS_MOST = 400;                              // a dot a gap as far as this many gaps; past it, the line alone
const ui = {
  w: $("pg-w"), k: $("pg-k"), cut: $("pg-cut"), mark: $("pg-mark"), reset: $("pg-reset"), sum: $("pg-sum"),
  strip: $("pg-strip"), lanes: $("pg-lanes"), sx: $("pg-strip-x"), picked: $("pg-picked"), list: $("pg-list"),
  passages: $("pg-passages"), drawn: $("pg-drawn"), rows: $("pg-rows"),
  view: { text: $("pg-view-text"), curve: $("pg-view-curve"), score: $("pg-view-score") },
  curve: $("pg-curve"), cnone: $("pg-curve-none"), ccap: $("pg-curve-cap"), cfloor: $("pg-curve-floor"), probes: $("pg-probes"), pcap: $("pg-probes-cap"),
  read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "turns",
  walking: "Cutting…",
  listNote: "A word pressed is followed along the strip over the text; a ring says in how many of the stretches the word stands.",
  // the turns marked go with every run; a link's words go until the text is read
  ask: () => ({ w: S.w, k: S.k, ...(S.turns ? { turns: S.turns } : {}), ...(S.follow ? { follow: S.follow } : {}) }),
  // another text is another run: no turn marked, no word followed, no gap picked
  onText: () => { S.turns = null; S.picked = []; S.follow = null; S.gap = -1; S.pat = -1; },
  onWords: (fresh) => {
    // the words a link said to follow, as terms of this text
    if (S.follow) { S.picked = [...new Set(S.W.asked.filter((t) => t >= 0))].slice(0, LANES); S.follow = null; }
    if (!fresh) return;
    S.cchart = null; S.pchart = null; S.spread = null;
    ui.passages.replaceChildren(); ui.lanes.replaceChildren(); ui.drawn.textContent = ""; ui.rows.replaceChildren(); ui.curve.replaceChildren(); ui.probes.replaceChildren(); ui.read.textContent = ""; ui.sum.textContent = ""; ui.sx.hidden = true;
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: (view) => { if (!S.r) return; draw(view); says(); toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => follow(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin } = frame(play);
Object.assign(S, {
  w: DEFAULTS.w, k: DEFAULTS.k, cut: DEFAULTS.cut,       // the dials, and the cutoff whose cuts are shown
  turns: null, follow: null, picked: [],                 // a reader's own turns (words), a link's words, the terms followed
  gap: -1, pat: -1,                                      // the gap picked, and the probe
  nums: null, spread: null, pr: null, cchart: null, pchart: null,
});
let shown = "text";                                      // the view the address asks for

// ---------------------------------------------------------------- the address: a run on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (WS.includes(+q.get("w"))) S.w = +q.get("w");
  if (KS.includes(+q.get("k"))) S.k = +q.get("k");
  if (CUTOFFS.some((c) => c.id === q.get("cut"))) S.cut = q.get("cut");
  if (q.get("view") in ui.view) shown = q.get("view");
  const gap = Number(q.get("gap"));
  if (q.has("gap") && Number.isInteger(gap) && gap >= 1) S.gap = gap - 1;
  if (q.has("turns")) S.turns = q.get("turns") === "none" ? [] : q.get("turns").split(".").slice(0, TURNS_MOST).map(Number).filter((x) => Number.isInteger(x) && x > 0);
  const words = (q.get("words") || "").trim().slice(0, WORDS_MOST).split(/\s+/).filter(Boolean).slice(0, LANES);
  if (words.length) S.follow = words;
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("w", String(S.w), String(DEFAULTS.w));
  set("k", String(S.k), String(DEFAULTS.k));
  set("cut", S.cut, DEFAULTS.cut);
  set("view", S.view, "text");
  set("gap", S.gap >= 0 ? String(S.gap + 1) : "", "");
  // a word of a visitor's own text stays out of the address, and so does where they say it turns: there the address
  // holds the dials alone
  set("turns", S.name || !S.turns ? "" : S.turns.length ? S.turns.join(".") : "none", "");
  set("words", S.name || !S.W ? "" : S.picked.map((t) => S.W.shown[t]).join(" "), "");
  clearTimeout(resting);
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}
// A gap is picked at every move of a drag along the strip or the curve, so the address follows once the picking rests
let resting = 0;
function addressSoon() {
  clearTimeout(resting);
  resting = setTimeout(toAddress, 120);
}

// ---------------------------------------------------------------- a run done
// the run came back: the whole of it, or (`again`) the cuts scored again against other turns
function done(again) {
  const { W, r } = S;
  if (!again) {
    const [html, drawn] = textHtml(W, r);
    ui.passages.innerHTML = html;
    ui.drawn.textContent = drawn;
    ui.view.text.scrollTop = 0;
    S.nums = { smoothed: r.smoothed.map((x) => value(x) / 2 ** r.f), depths: r.depths.map((x) => value(x) / 2 ** r.f) };
  }
  S.turns = r.own ? Array.from(r.turns) : null;
  if (!(S.gap >= 0 && S.gap < r.units - 1)) S.gap = -1;
  ui.w.value = String(r.w); ui.k.value = String(r.k);
  ui.rows.innerHTML = rowsHtml(r, S.cut);
  ui.reset.disabled = !r.own;
  paint();
  drawAnswer();
  toAddress();
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.cut, S.c === null ? undefined : S.c);
}
// What the cutoff shown and the turns put on what is drawn: the cuts and the turns on the text's gaps, the strip, the
// table's row, the line of the run, each word's ring, and the chart in view. Nothing under a pointer is made again
// but the strip and the chart, which are not pressed to change them.
function paint() {
  const { W, r } = S, m = marksOf(r, S.cut);
  for (const e of ui.passages.querySelectorAll(".tg")) {
    const g = +e.dataset.g;
    e.classList.toggle("cut", m.cuts.has(g));
    e.classList.toggle("turn", m.turns.has(g));
  }
  for (const b of ui.cut.children) b.setAttribute("aria-checked", b.dataset.cut === S.cut ? "true" : "false");
  for (const row of ui.rows.children) {
    row.classList.toggle("hot", row.dataset.cut === S.cut && !row.classList.contains("pg-facts"));
    row.querySelector(".pg-pick")?.setAttribute("aria-pressed", row.dataset.cut === S.cut ? "true" : "false");
  }
  ui.sum.textContent = sumSays(r, S.cut);
  S.spread = { of: spread(W, r, cutsOf(r, S.cut)), stretches: m.cuts.size + 1 };
  S.pr = null; S.cchart = null; S.pchart = null;
  strip();
  marksList();
  draw(S.view);
  pick(S.gap);
}
// the strip, the words followed along it, and the same words lit in the text
function strip() {
  const { W, r } = S, on = new Set(S.picked);
  ui.lanes.innerHTML = stripHtml(W, r, S.cut, S.picked);
  ui.strip.setAttribute("aria-label", stripSays(r, S.cut));
  for (const e of ui.passages.querySelectorAll(".pw")) e.classList.toggle("on", on.has(+e.dataset.t));
  ui.picked.innerHTML = S.picked.length ? S.picked.map((t) => `<span class="pt on" data-t="${t}">${esc(W.shown[t])}</span>`).join(" ") : `<span class="pt none">no word yet</span>`;
}
function draw(view) {
  if (view === "curve") drawCurve();
  else if (view === "score") drawProbes();
}

// ---------------------------------------------------------------- a gap picked
// The gap the page stands at: its mark in the text and the two blocks it compares, the line on the strip and on the
// curve, what the button would do there, and what is read out of it. A gap is picked by a press, never by passing
// over it, so the way from a gap to the button changes nothing.
function pick(g, show = false) {
  const { r } = S;
  ui.passages.querySelector(".tg.hot")?.classList.remove("hot");
  for (const e of ui.passages.querySelectorAll(".tq.bl, .tq.br")) e.classList.remove("bl", "br");
  S.gap = r && g >= 0 && g < r.units - 1 ? g : -1;
  const turn = S.gap >= 0 && r.seams.includes(S.gap);
  ui.mark.disabled = S.gap < 0;
  ui.mark.textContent = turn ? "Unmark this turn" : "Mark a turn here";
  ui.mark.setAttribute("aria-pressed", turn ? "true" : "false");
  ui.sx.hidden = S.gap < 0;
  if (S.gap >= 0) {
    const at = ui.passages.querySelector(`.tg[data-g="${S.gap}"]`), lo = Math.max(0, S.gap - r.k + 1), hi = Math.min(r.units - 1, S.gap + r.k);
    at?.classList.add("hot");
    for (let u = lo; u <= hi; u++) ui.passages.querySelector(`.tq[data-u="${u}"]`)?.classList.add(u <= S.gap ? "bl" : "br");
    ui.sx.style.setProperty("--at", String(Math.min(1, after(r, S.gap) / r.n)));
    if (show && at && S.view === "text") reveal(at);
  }
  markCurve();
  says();
  addressSoon();
}
// a gap's mark brought into the text's view, where the text scrolls in its place
function reveal(at) {
  const pane = ui.view.text;
  if (pane.scrollHeight <= pane.clientHeight + 1) return;
  const box = at.getBoundingClientRect(), place = pane.getBoundingClientRect();
  if (box.top < place.top || box.bottom > place.bottom) pane.scrollTop += box.top - place.top - place.height / 3;
}
// what is read out under the view: of the probe in the score, of the gap picked elsewhere
function says() {
  if (S.view === "score" && S.r?.rows) return markProbes();
  const { W, r } = S, g = S.gap;
  if (!r) { ui.read.textContent = ""; return; }
  if (r.units < 2) { ui.read.textContent = "The text is one sequence: there is no gap to pick."; return; }
  if (g < 0) { ui.read.textContent = "Press a gap, in the text, on the strip or on the curve, to see what it compares."; return; }
  const cut = cutsOf(r, S.cut).includes(g), turn = r.seams.includes(g), s = sidesOf(W, r, g);
  const names = (ts) => ts.slice(0, 3).map((t) => W.shown[t]).join(", ") || "no term";
  ui.read.replaceChildren(
    el("b", "", `Gap ${num(g + 1)}`), `, after word ${num(after(r, g))}: the blocks either side are ${(r.scores[g] / 2 ** r.f).toFixed(2)} alike, ${S.nums.smoothed[g].toFixed(2)} smoothed, at a depth of ${S.nums.depths[g].toFixed(2)}: `,
    el("b", "", cut ? "fastwsp cuts here" : "no cut here"), `${turn ? (r.own ? ", and you say it turns here" : ", and a paragraph begins nearest here") : ""}. `
      + `Both hold ${names(s.both)}; only before, ${names(s.before)}; only after, ${names(s.after)}.`,
  );
}

// ---------------------------------------------------------------- the words: followed along the text
function wordMark(t) {
  const sp = S.spread;
  return { pressed: S.picked.includes(t), ring: sp && sp.stretches > 1 ? `${sp.of[t]}/${sp.stretches}` : null };
}
// each listed word's ring and whether it is followed, set on what is drawn: the list is not made again, so the word
// under a finger is still the one there when the finger comes up
function marksList() {
  const sp = S.spread;
  if (!sp || !S.W) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const t = +b.dataset.t, m = wordMark(t);
    let ring = b.querySelector(".pg-place");
    b.setAttribute("aria-pressed", m.pressed ? "true" : "false");
    if (m.ring) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
    // a word of one stretch alone, and there more than once, is what a cut is made of
    b.classList.toggle("best", !m.pressed && sp.stretches > 1 && sp.of[t] === 1 && S.W.count[t] > 1);
  }
}
// a word followed, or let go: the one followed longest gives way to a fourth
function follow(t) {
  if (!S.r || !(t >= 0)) return;
  S.picked = S.picked.includes(t) ? S.picked.filter((x) => x !== t) : [...S.picked, t].slice(-LANES);
  strip();
  marksList();
  toAddress();
}

// ---------------------------------------------------------------- what a visitor does
// A turn marked at the gap picked, or the one there taken away. The turns are kept as words of the text, so they hold
// when a sequence is made another size; only the scoring runs again, on the cuts as they stand.
function toggle() {
  const r = S.r, g = S.gap;
  if (!r || g < 0) return;
  const gapOf = (s) => Math.round(s / r.w) - 1;
  const turns = r.seams.includes(g) ? Array.from(r.turns).filter((s) => gapOf(s) !== g) : [...r.turns, after(r, g)];
  S.turns = Array.from(turnsOf(turns, r.n));
  score();
}
function score() {
  const { n, w, units, starts, cuts } = S.r;
  run({ n, w, units, starts, cuts });
}
function cutoff(id) {
  if (!S.r || id === S.cut || !CUTOFFS.some((c) => c.id === id)) return;
  S.cut = id;
  paint();
  drawAnswer();
  toAddress();
}
// the gap nearest a place along the text, a share of its length
const gapAt = (v) => Math.max(0, Math.min(S.r.units - 2, Math.round((v * S.r.n) / S.r.w) - 1));
function overStrip(e) {
  const lane = ui.lanes.querySelector(".ts-l");
  if (!lane || !S.r || S.r.units < 2 || (e.type === "pointermove" && !e.buttons)) return;
  const box = lane.getBoundingClientRect();
  pick(gapAt((e.clientX - box.left) / box.width), e.type === "pointerdown");
}
ui.w.addEventListener("change", () => { S.w = +ui.w.value; S.gap = -1; S.pat = -1; run(); });
ui.k.addEventListener("change", () => { S.k = +ui.k.value; run(); });
ui.cut.addEventListener("click", (e) => { const b = e.target.closest("[data-cut]"); if (b) cutoff(b.dataset.cut); });
ui.cut.addEventListener("keydown", (e) => {
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, ids = CUTOFFS.map((c) => c.id);
  if (!step) return;
  e.preventDefault();
  const next = ids[(ids.indexOf(S.cut) + step + ids.length) % ids.length];
  cutoff(next);
  ui.cut.querySelector(`[data-cut="${next}"]`).focus();
});
ui.rows.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) cutoff(b.dataset.cut); });
ui.mark.addEventListener("click", toggle);
ui.reset.addEventListener("click", () => { if (S.r?.own) { S.turns = null; score(); } });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) follow(+w.dataset.t); });
ui.view.text.addEventListener("click", (e) => {
  const g = e.target.closest(".tg"), w = e.target.closest(".pw");
  if (g) pick(+g.dataset.g);
  else if (w) follow(+w.dataset.t);
});
ui.strip.addEventListener("pointerdown", overStrip);
ui.strip.addEventListener("pointermove", overStrip);
// the gaps by the keyboard, in the text and on the curve: a key a gap, and Enter marks a turn there
function gapKeys(e) {
  const r = S.r;
  if (!r || r.units < 2) return;
  if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); return toggle(); }
  const last = r.units - 2, to = { ArrowLeft: S.gap - 1, ArrowRight: S.gap + 1, Home: 0, End: last }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  pick(Math.max(0, Math.min(last, to)), true);
}
ui.view.text.addEventListener("keydown", gapKeys);
ui.view.curve.addEventListener("keydown", gapKeys);

// ---------------------------------------------------------------- the curve: every gap's score, and its depth
// a chart drawn at the size of its place, so its words are the page's size on a phone as on a laptop
function placeOf(pane) {
  const cs = getComputedStyle(pane);
  return { cs, width: Math.max(200, Math.floor(pane.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))) };
}
const nice = (most, room) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000].find((s) => most / s <= room) || 1000000;
function drawCurve() {
  const { r } = S, pane = ui.view.curve, none = r.units < 2;
  ui.cnone.hidden = !none;
  ui.curve.toggleAttribute("hidden", none);
  ui.ccap.hidden = none;
  if (none) { S.cchart = null; return; }
  // a cutoff that follows the text's depths can fall under nought: its line then lies on the floor, and the caption
  // says so before the chart takes the room the caption leaves
  const off = cutoffDepth(r, S.cut) / 2 ** r.f;
  ui.cfloor.hidden = off > 0;
  const { cs, width } = placeOf(pane), gaps = r.units - 1, { smoothed, depths } = S.nums, cuts = cutsOf(r, S.cut), isCut = new Set(cuts);
  // as tall as its place leaves it over its caption, where the frame sets the place's height
  const room = cs.maxHeight === "none" ? Math.floor(pane.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - ui.ccap.offsetHeight - 22) : 400;
  // In a short window, with a lane for each word followed over it, the place is low: the chart gives up some of its
  // margins and some of its height before its caption is pushed out of sight.
  const tight = room < CURVE_LEAST;
  const height = Math.max(tight ? CURVE_TIGHT : CURVE_LEAST, Math.min(400, Math.floor(width * 0.58), room));
  const m = tight ? { l: 38, r: 14, t: 22, mid: 24, b: 37 } : { l: 38, r: 14, t: 26, mid: 30, b: 40 }, pw = width - m.l - m.r, low = Math.round((height - m.t - m.mid - m.b) * 0.32), high = height - m.t - m.mid - m.b - low;
  const x = (word) => m.l + (pw * word) / r.n, gx = (g) => x(Math.min(r.n, after(r, g)));
  const y = (v) => m.t + high - high * v, base = m.t + high + m.mid + low;
  const deep = Math.max(...depths, off, 0.1), top = [0.25, 0.5, 0.75, 1, 1.5, 2].find((v) => v >= deep) || 2;
  const yd = (v) => base - (low * v) / top;
  const g = [];
  // the two blocks of the gap picked, behind everything
  const before = svg("rect", { class: "tc-bl", y: m.t, height: high }), afterIt = svg("rect", { class: "tc-br", y: m.t, height: high });
  g.push(before, afterIt);
  for (const v of [0, 0.5, 1]) g.push(svg("line", { class: v ? "ch-grid" : "ch-axis", x1: m.l, x2: m.l + pw, y1: y(v), y2: y(v) }), svg("text", { class: "ch-tick", x: m.l - 7, y: y(v) + 4, "text-anchor": "end" }, String(v)));
  g.push(svg("text", { class: "ch-tick", x: m.l - 30, y: m.t - 12 }, "alike"));
  g.push(svg("line", { class: "ch-axis", x1: m.l, x2: m.l + pw, y1: base, y2: base }), svg("text", { class: "ch-tick", x: m.l - 7, y: base + 4, "text-anchor": "end" }, "0"), svg("text", { class: "ch-tick", x: m.l - 7, y: yd(top) + 4, "text-anchor": "end" }, String(top)));
  // in a low place the two panels stand close, and the caption alone says the lower one is the depths
  if (!tight) g.push(svg("text", { class: "ch-tick", x: m.l - 30, y: yd(top) - 11 }, "depth"));
  const xs = nice(r.n, Math.max(2, Math.floor(pw / 64)));
  for (let v = 0; v <= r.n; v += xs) g.push(svg("text", { class: "ch-tick", x: x(v), y: base + 16, "text-anchor": "middle" }, num(v)));
  g.push(svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "words read"));
  // each gap's depth a bar, the cut ones apart; the cutoff a line across them
  const bar = Math.max(1, Math.min(7, (pw / gaps) * 0.62)), bars = [[], []];
  for (let i = 0; i < gaps; i++) if (depths[i] > 0) bars[isCut.has(i) ? 1 : 0].push(`M${gx(i).toFixed(1)} ${base}V${yd(Math.min(top, depths[i])).toFixed(1)}`);
  if (bars[0].length) g.push(svg("path", { class: "tc-depth", "stroke-width": bar, d: bars[0].join("") }));
  if (bars[1].length) g.push(svg("path", { class: "tc-depth cut", "stroke-width": bar, d: bars[1].join("") }));
  const oy = yd(Math.max(0, Math.min(top, off)));
  g.push(svg("line", { class: "tc-off", x1: m.l, x2: m.l + pw, y1: oy, y2: oy }));
  // where the text turns, a flag over the plot; where fastwsp cuts, a line down through it
  const flags = Array.from(r.seams, (s) => { const at = gx(s); return `M${(at - 4.5).toFixed(1)} ${m.t - 10}h9l-4.5 7z`; });
  if (flags.length) g.push(svg("path", { class: "tc-turn", d: flags.join("") }));
  if (cuts.length) g.push(svg("path", { class: "tc-cut", d: cuts.map((c) => `M${gx(c).toFixed(1)} ${m.t - 2}V${base}`).join("") }));
  if (gaps <= DOTS_MOST) for (let i = 0; i < gaps; i++) g.push(svg("circle", { class: "tc-dot", cx: gx(i), cy: y(r.scores[i] / 2 ** r.f), r: 2.4 }));
  g.push(svg("path", { class: "pg-line pg-s1", d: `M${smoothed.map((v, i) => `${gx(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}` }));
  const cross = svg("line", { class: "ch-cross", y1: m.t - 2, y2: base }), ring = svg("circle", { class: "tc-ring", r: 5.5 });
  g.push(cross, ring);
  ui.curve.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.curve.setAttribute("width", width); ui.curve.setAttribute("height", height);
  ui.curve.replaceChildren(...g);
  S.cchart = { x, gx, y, x0: m.l, pw, cross, ring, before, afterIt };
  markCurve();
}
// the gap picked, set on what is drawn
function markCurve() {
  const c = S.cchart, { r } = S;
  if (!c || !r || S.view !== "curve") return;
  const g = S.gap, on = g >= 0;
  for (const e of [c.cross, c.ring, c.before, c.afterIt]) e.toggleAttribute("hidden", !on);
  if (!on) return;
  const at = c.gx(g), b = blocksOf(r, g);
  c.cross.setAttribute("x1", at); c.cross.setAttribute("x2", at);
  c.ring.setAttribute("cx", at); c.ring.setAttribute("cy", c.y(S.nums.smoothed[g]));
  c.before.setAttribute("x", c.x(b.left[0])); c.before.setAttribute("width", Math.max(0, c.x(b.left[1]) - c.x(b.left[0])));
  c.afterIt.setAttribute("x", c.x(b.right[0])); c.afterIt.setAttribute("width", Math.max(0, c.x(b.right[1]) - c.x(b.right[0])));
}
function overCurve(e) {
  const c = S.cchart;
  if (!c || (e.type === "pointermove" && !e.buttons)) return;
  const box = ui.curve.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.curve.viewBox.baseVal.width) / box.width;
  pick(gapAt((px - c.x0) / c.pw));
}

// ---------------------------------------------------------------- the score: every probe of the two measures
// how many boundaries each side puts inside each probe, under the cutoff shown: the page's own count
function probed() {
  const r = S.r;
  return (S.pr ||= probes(r.units, Array.from(r.seams), cutsOf(r, S.cut), r.probe));
}
function drawProbes() {
  const { r } = S, none = !r.rows;
  ui.probes.toggleAttribute("hidden", none);
  ui.pcap.hidden = none;
  if (none) { S.pchart = null; return; }
  const { width } = placeOf(ui.probes.parentNode), { ref, hyp } = probed(), P = ref.length, k = r.probe, cuts = cutsOf(r, S.cut);
  const named = width >= 420, m = { l: named ? 92 : 46, r: 12, t: 8, b: 38 }, pw = width - m.l - m.r;
  const lanes = [["turns", "t", 14], ["cuts", "c", 14], ["Pk", "Pk", 20], [named ? "WindowDiff" : "WD", "WD", 20]];
  const x = (u) => m.l + (pw * u) / r.units, g = [], tops = [];
  let yy = m.t;
  for (const [name, , h] of lanes) {
    tops.push(yy);
    g.push(svg("rect", { class: "tp-lane", x: m.l, y: yy, width: pw, height: h }), svg("text", { class: "ch-tick", x: m.l - 7, y: yy + h / 2 + 4, "text-anchor": "end" }, name));
    yy += h + (name === "cuts" ? 12 : 5);
  }
  const height = yy + m.b - 5;
  const tick = (gs, lane, cls) => { if (gs.length) g.push(svg("path", { class: cls, d: Array.from(gs, (s) => `M${x(s + 1).toFixed(1)} ${tops[lane]}v14`).join("") })); };
  tick(r.seams, 0, "tp-turn"); tick(cuts, 1, "tp-cut");
  // a probe stands at its middle; where there are more probes than room, each place is as dark as the share counted
  const bins = Math.max(1, Math.min(P, Math.floor(pw / 2)));
  [[2, (i) => (ref[i] > 0) !== (hyp[i] > 0)], [3, (i) => ref[i] !== hyp[i]]].forEach(([lane, wrong]) => {
    for (let b = 0; b < bins; b++) {
      const a = Math.floor((b * P) / bins), z = Math.max(a + 1, Math.floor(((b + 1) * P) / bins));
      let n = 0;
      for (let i = a; i < z; i++) n += wrong(i);
      if (n) g.push(svg("rect", { class: "tp-miss", x: x(a + k / 2), y: tops[lane], width: Math.max(1, x(z + k / 2) - x(a + k / 2) - (bins === P && pw / P > 4 ? 1 : 0)), height: 20, "fill-opacity": (0.35 + (0.65 * n) / (z - a)).toFixed(2) }));
    }
  });
  const xs = nice(r.units, Math.max(2, Math.floor(pw / 56)));
  for (let v = 0; v <= r.units; v += xs) g.push(svg("text", { class: "ch-tick", x: x(v), y: height - 22, "text-anchor": "middle" }, num(v)));
  g.push(svg("text", { class: "ch-name", x: m.l + pw / 2, y: height - 5, "text-anchor": "middle" }, "sequences read"));
  // the probe picked: its span over the turns and the cuts, and its place in each measure's lane
  const span = svg("rect", { class: "tp-win", y: tops[0] - 3, height: tops[1] + 14 + 6 - tops[0] }), at = [2, 3].map((lane) => svg("rect", { class: "tp-at", y: tops[lane] - 2, height: 24 }));
  g.push(span, ...at);
  ui.probes.setAttribute("viewBox", `0 0 ${width} ${height}`);
  ui.probes.setAttribute("width", width); ui.probes.setAttribute("height", height);
  ui.probes.replaceChildren(...g);
  S.pchart = { x, x0: m.l, pw, span, at, P };
  // it begins at the first probe the measures count, where there is one
  if (!(S.pat >= 0 && S.pat < P)) { S.pat = 0; for (let i = 0; i < P; i++) if (ref[i] !== hyp[i]) { S.pat = i; break; } }
  markProbes();
}
// the probe the chart stands at, set on what is drawn, and read out
function markProbes() {
  const c = S.pchart, { r } = S;
  if (!c || !r || !r.rows || S.view !== "score") return;
  const { ref, hyp } = probed(), i = S.pat, k = r.probe, a = ref[i], b = hyp[i], unit = c.pw / r.units;
  c.span.setAttribute("x", c.x(i + 0.5)); c.span.setAttribute("width", c.x(i + k + 0.5) - c.x(i + 0.5));
  for (const e of c.at) { e.setAttribute("x", c.x(i + k / 2) - 1.5); e.setAttribute("width", Math.max(4, unit + 2)); }
  const inside = (n) => (n ? `${num(n)} ${n === 1 ? "boundary" : "boundaries"}` : "no boundary"), pk = (a > 0) !== (b > 0), wd = a !== b;
  ui.read.replaceChildren(
    el("b", "", `Probe ${num(i + 1)}`), ` of ${num(c.P)}: its ends are sequences ${num(i + 1)} and ${num(i + k + 1)}. Between them the turns put ${inside(a)} and the cuts ${inside(b)}: `,
    el("b", "", pk ? "both measures count it" : wd ? "WindowDiff counts it, Pk does not" : "neither measure counts it"),
    pk ? ", one side with a boundary inside and the other with none." : wd ? ", since each side has one at least, and not as many." : ".",
  );
}
function overProbes(e) {
  const c = S.pchart;
  if (!c || (e.type === "pointermove" && !e.buttons)) return;
  const box = ui.probes.getBoundingClientRect(), px = ((e.clientX - box.left) * ui.probes.viewBox.baseVal.width) / box.width;
  S.pat = Math.max(0, Math.min(c.P - 1, Math.round(((px - c.x0) * S.r.units) / c.pw - S.r.probe / 2 - 0.5)));
  markProbes();
}
ui.curve.addEventListener("pointerdown", overCurve);
ui.curve.addEventListener("pointermove", overCurve);
ui.probes.addEventListener("pointerdown", overProbes);
ui.probes.addEventListener("pointermove", overProbes);
ui.view.score.addEventListener("keydown", (e) => {
  const c = S.pchart, to = { ArrowLeft: S.pat - 1, ArrowRight: S.pat + 1, Home: 0, End: c ? c.P - 1 : 0 }[e.key];
  if (!c || to === undefined || e.target !== e.currentTarget) return;
  e.preventDefault();
  S.pat = Math.max(0, Math.min(c.P - 1, to));
  markProbes();
});
new ResizeObserver(() => { if (S.view === "curve" && S.r) requestAnimationFrame(drawCurve); }).observe(ui.view.curve);
new ResizeObserver(() => { if (S.view === "score" && S.r) requestAnimationFrame(drawProbes); }).observe(ui.view.score);

// ---------------------------------------------------------------- begin
fromAddress();
ui.w.value = String(S.w); ui.k.value = String(S.k);
for (const b of ui.cut.children) b.setAttribute("aria-checked", b.dataset.cut === S.cut ? "true" : "false");
await begin(shown);
