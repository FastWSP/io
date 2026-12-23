// Weigh the words, the playground's fifth play, on its page (/play/weigh/). The frame it stands in is every play's
// (frame.js); this is what is this play's own: the scale a sentence is weighed on word by word, the text with what
// the test says of each sentence, the words that tell the parts apart, the margins, and a sentence typed (weigh.js
// counts it, in the frame's Worker; weigh-view.js writes what is shown, as it wrote the page's first run when the
// site was built).
import { frame, $, el } from "./frame.js";
import { PARTS, DEALS, MARGINS, DEFAULTS, SAY_MOST, doc, partOf, leans, inBits } from "./weigh.js";
import { scaleHtml, scaleSays, scaleOf, rowSays, sentenceSays, textHtml, verdicts, markOf, weightsHtml, rowsHtml, gridHtml, gridSays, answerHtml, sumSays, whatOf, partName, partAt, marginOfId, NONE } from "./weigh-view.js";

const ui = {
  parts: $("pg-parts"), deal: $("pg-deal"), margin: $("pg-margin"), say: $("pg-say"), go: $("pg-go"), sum: $("pg-sum"), what: $("pg-what"),
  scale: $("pg-scale"), passages: $("pg-passages"), drawn: $("pg-drawn"), weights: $("pg-weights"), rows: $("pg-rows"), grid: $("pg-grid"), gridCap: $("pg-grid-cap"),
  view: { scale: $("pg-view-scale"), text: $("pg-view-text"), weights: $("pg-view-weights"), score: $("pg-view-score") },
  list: $("pg-list"), read: $("pg-read"), answer: $("pg-answer"),
};

// what the frame asks of this play
const play = {
  name: "weigh",
  walking: "Weighing…",
  listNote: "A word pressed is added to the sentence on the scale; beside a word, the part it leans to by a bit or more.",
  // the sentence typed goes with every run until it is cleared; else the sentence picked in the text
  ask: () => ({ parts: S.parts, deal: S.deal, pick: S.pick, ...(S.say ? { say: S.say } : {}) }),
  // another text is another run: nothing typed, its first sentence on the scale
  onText: () => { S.say = ""; ui.say.value = ""; S.pick = 0; S.at = -1; S.cursor = -1; },
  onWords: (fresh) => {
    if (!fresh) return;
    S.lean = null;
    ui.scale.replaceChildren(); ui.passages.replaceChildren(); ui.drawn.textContent = ""; ui.weights.replaceChildren(); ui.rows.replaceChildren(); ui.grid.replaceChildren(); ui.read.textContent = ""; ui.sum.textContent = "";
  },
  onDone: done,
  onCheck: drawAnswer,
  onView: () => { if (!S.r) return; says(); toAddress(); },
  wordMark,
  onList: marksList,
  pick: (t) => add(t),
};
// S is the frame's state (the text chosen and read, the result, the second count, the view); this play keeps its own beside it
const { S, run, begin, setView } = frame(play);
Object.assign(S, {
  parts: DEFAULTS.parts, deal: DEFAULTS.deal, margin: DEFAULTS.margin,   // the dials, and the margin the answers are shown under
  pick: 0, say: "",                                                       // the sentence of the text on the scale, or the sentence typed
  at: -1, cursor: -1,                                                     // the row picked on the scale, and the sentence stood at in the text
  lean: null,
});
let shown = "scale";                                                      // the view the address asks for

// ---------------------------------------------------------------- the address: a run on the text built in can be linked to
function fromAddress() {
  const q = new URLSearchParams(location.search);
  if (PARTS.includes(+q.get("parts"))) S.parts = +q.get("parts");
  const deal = Number(q.get("deal"));
  if (q.has("deal") && Number.isInteger(deal) && deal >= 1 && deal <= DEALS) S.deal = deal;
  if (MARGINS.some((m) => m.id === q.get("margin"))) S.margin = q.get("margin");
  if (q.get("view") in ui.view) shown = q.get("view");
  const s = Number(q.get("s"));
  if (q.has("s") && Number.isInteger(s) && s >= 1) S.pick = s - 1;
  const say = (q.get("say") || "").trim().slice(0, SAY_MOST);
  if (say) { S.say = say; ui.say.value = say; }
}
function toAddress() {
  const u = new URL(location.href), set = (k, v, plain) => (v === plain ? u.searchParams.delete(k) : u.searchParams.set(k, v));
  set("parts", String(S.parts), String(DEFAULTS.parts));
  set("deal", String(S.deal), String(DEFAULTS.deal));
  set("margin", S.margin, DEFAULTS.margin);
  set("view", S.view, "scale");
  set("s", S.say || !S.pick ? "" : String(S.pick + 1), "");
  // a word of a visitor's own text stays out of the address, and so does a sentence typed against it: there the
  // address holds the dials and a sentence's number alone
  set("say", S.name ? "" : S.say, "");
  // a browser may refuse an address written too often: the next change writes it
  try { history.replaceState(null, "", u); } catch { /* the address stays as it was */ }
}

// ---------------------------------------------------------------- a run done
// the run came back: the whole of it, or (`again`) another sentence of the text weighed by the networks as they stand
function done(again) {
  const { W, r } = S;
  if (!again) {
    S.lean = r.k ? leans(r) : null;
    const [html, drawn] = textHtml(W, r, S.margin);
    ui.passages.innerHTML = html;
    ui.drawn.textContent = drawn;
    ui.view.text.scrollTop = 0;
    ui.weights.innerHTML = weightsHtml(W, r);
    marksList();
  }
  // the text settles what was asked for: a sentence the text does not have is its first
  if (r.view && r.view.s >= 0) S.pick = r.view.s;
  if (!(S.cursor >= 0 && S.cursor < r.n)) S.cursor = -1;
  ui.view.scale.scrollTop = 0;
  paint();
  drawAnswer();
  toAddress();
}
function drawAnswer() {
  if (S.r) ui.answer.innerHTML = answerHtml(S.W, S.r, S.margin, S.c === null ? undefined : S.c);
}
// What the margin shown puts on what is drawn: the marks on the text's sentences, the table's row, the grid, the line
// of the test, and the scale with its band. The text is not written again, so a sentence under a finger stays there.
function paint() {
  const { W, r } = S;
  for (const b of ui.margin.children) b.setAttribute("aria-checked", b.dataset.margin === S.margin ? "true" : "false");
  ui.sum.textContent = sumSays(r, S.margin);
  ui.rows.innerHTML = rowsHtml(r, S.margin);
  ui.grid.innerHTML = gridHtml(W, r, S.margin);
  ui.gridCap.textContent = r.k ? gridSays(r, S.margin) : "";
  ui.what.textContent = r.view ? whatOf(r.view) : "nothing";
  if (r.k) {
    const to = verdicts(W, r, S.margin);
    for (const e of ui.passages.querySelectorAll(".ws")) {
      const s = +e.dataset.s, m = markOf(partAt(r, s), to[s]);
      e.className = `ws${m.cls}${s === r.view.s ? " on" : ""}${s === S.cursor ? " at" : ""}`;
      if (m.says) e.dataset.says = m.says; else delete e.dataset.says;
    }
  }
  drawScale();
  says();
}
function drawScale() {
  const { W, r } = S;
  if (!r.view) { ui.scale.innerHTML = NONE; ui.scale.removeAttribute("aria-label"); S.at = -1; return; }
  if (!(S.at < scaleOf(W, r, r.view).labels.length)) S.at = -1;
  ui.scale.innerHTML = scaleHtml(W, r, r.view, S.margin, S.at);
  ui.scale.setAttribute("aria-label", scaleSays(W, r, r.view, S.margin));
}
// what is read out under the view: of the row picked on the scale, of the sentence stood at in the text
function says() {
  const { W, r } = S;
  if (!r) { ui.read.textContent = ""; return; }
  if (!r.k) { ui.read.textContent = "The text is too short to divide into parts."; return; }
  if (S.view === "scale") { const [name, rest] = rowSays(W, r, r.view, S.at); ui.read.replaceChildren(...(name ? [el("b", "", name)] : []), rest); return; }
  if (S.view === "text") {
    const s = S.cursor >= 0 ? S.cursor : r.view.s;
    if (s < 0) { ui.read.textContent = "Press a sentence to read what the test says of it; press it again to put it on the scale."; return; }
    const [name, rest] = sentenceSays(W, r, s, S.margin);
    ui.read.replaceChildren(el("b", "", name), `${rest} ${s === r.view.s ? "It is on the scale." : "Press it again, or Enter, to put it on the scale."}`);
    return;
  }
  ui.read.textContent = S.view === "weights" ? "Press a word to add it to the sentence on the scale." : `Answering on ${marginOfId(S.margin).name}: ${sumSays(r, S.margin)}. A margin's name in the table shows the answers under it.`;
}

// ---------------------------------------------------------------- the words: which part each leans to
function wordMark(t) {
  const l = S.lean;
  return { pressed: false, ring: l && S.r && inBits(S.r, l.by[t]) >= 1 ? partName(l.to[t]) : null };
}
// each listed word's ring, set on what is drawn: the list is not made again, so the word under a finger is still the
// one there when the finger comes up
function marksList() {
  if (!S.lean || !S.W) return;
  for (const b of ui.list.querySelectorAll(".pg-word")) {
    const m = wordMark(+b.dataset.t);
    let ring = b.querySelector(".pg-place");
    if (m.ring) { if (!ring) { ring = el("span", "pg-place"); b.insertBefore(ring, b.querySelector(".pg-n")); } ring.textContent = m.ring; }
    else ring?.remove();
  }
}

// ---------------------------------------------------------------- what a visitor does
// a sentence of the text put on the scale: only that sentence is weighed, by the networks as they stand
function weighSentence(s, show = false) {
  const { W, r } = S;
  if (!r || !r.k || !(s >= 0 && s < r.n)) return;
  S.say = ""; ui.say.value = ""; S.pick = s; S.cursor = s; S.at = -1;
  if (show) setView("scale");
  run(partOf(r, doc(W, s), s));
}
// the sentence typed, weighed: the text's reader reads it as it reads the text, so the whole play runs
function weighSay() {
  const say = ui.say.value.trim().slice(0, SAY_MOST);
  if (!say) { if (S.say) weighSentence(S.pick); return; }
  S.say = say; S.at = -1;
  setView("scale");
  run();
}
// a word of the text added to the sentence typed, and the sentence weighed
function add(t) {
  if (!S.W || !(t >= 0)) return;
  const now = ui.say.value.trim(), next = `${now}${now ? " " : ""}${S.W.shown[t]}`;
  if (next.length > SAY_MOST) return;
  ui.say.value = next;
  weighSay();
}
function margin(id) {
  if (!S.r || id === S.margin || !MARGINS.some((m) => m.id === id)) return;
  S.margin = id;
  paint();
  drawAnswer();
  toAddress();
}
// a row of the scale picked: set on what is drawn, and read out
function pickRow(i, show = false) {
  const n = ui.scale.querySelectorAll(".wg-w").length;
  if (!n) return;
  S.at = Math.max(0, Math.min(n - 1, i));
  for (const e of ui.scale.querySelectorAll("[data-i]")) e.classList.toggle("on", +e.dataset.i === S.at);
  if (show) ui.scale.querySelector(`.wg-w[data-i="${S.at}"]`)?.scrollIntoView({ block: "nearest" });
  says();
}
// a sentence stood at in the text: what the test says of it is read out, and nothing runs
function stand(s, show = false) {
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
ui.deal.addEventListener("change", () => { S.deal = +ui.deal.value; S.at = -1; run(); });
ui.margin.addEventListener("click", (e) => { const b = e.target.closest("[data-margin]"); if (b) margin(b.dataset.margin); });
ui.margin.addEventListener("keydown", (e) => {
  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, ids = MARGINS.map((m) => m.id);
  if (!step) return;
  e.preventDefault();
  const next = ids[(ids.indexOf(S.margin) + step + ids.length) % ids.length];
  margin(next);
  ui.margin.querySelector(`[data-margin="${next}"]`).focus();
});
ui.rows.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) margin(b.dataset.margin); });
ui.go.addEventListener("click", weighSay);
ui.say.addEventListener("keydown", (e) => { if (e.key === "Enter") weighSay(); });
// the box emptied, by its own cross or by hand: the text's sentence is back on the scale
ui.say.addEventListener("input", () => { if (!ui.say.value.trim() && S.say) weighSentence(S.pick); });
ui.list.addEventListener("click", (e) => { const w = e.target.closest(".pg-word"); if (w) add(+w.dataset.t); });
ui.weights.addEventListener("click", (e) => { const b = e.target.closest(".pg-pick"); if (b) add(+b.dataset.t); });
ui.scale.addEventListener("click", (e) => { const row = e.target.closest("[data-i]"); if (row) pickRow(+row.dataset.i); });
ui.view.scale.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget) return;
  const last = ui.scale.querySelectorAll(".wg-w").length - 1, to = { ArrowUp: S.at - 1, ArrowLeft: S.at - 1, ArrowDown: S.at + 1, ArrowRight: S.at + 1, Home: 0, End: last }[e.key];
  if (to === undefined || last < 0) return;
  e.preventDefault();
  pickRow(to, true);
});
// a sentence pressed is stood at; pressed again, it goes on the scale
ui.view.text.addEventListener("click", (e) => {
  const at = e.target.closest(".ws");
  if (!at || !S.r?.k) return;
  const s = +at.dataset.s;
  if (s === S.cursor) weighSentence(s, true); else stand(s);
});
ui.view.text.addEventListener("keydown", (e) => {
  if (e.target !== e.currentTarget || !S.r?.k) return;
  const now = S.cursor >= 0 ? S.cursor : Math.max(0, S.r.view.s);
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return weighSentence(now, true); }
  const to = { ArrowUp: now - 1, ArrowLeft: now - 1, ArrowDown: now + 1, ArrowRight: now + 1, Home: 0, End: Infinity }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  stand(S.cursor < 0 && e.key.startsWith("Arrow") ? now : to, true);
});

// ---------------------------------------------------------------- begin
fromAddress();
ui.parts.value = String(S.parts); ui.deal.value = String(S.deal);
for (const b of ui.margin.children) b.setAttribute("aria-checked", b.dataset.margin === S.margin ? "true" : "false");
await begin(shown);
